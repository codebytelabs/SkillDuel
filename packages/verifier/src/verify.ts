import { z } from "zod";
import { getSqlClient } from "@skillduel/db";
import {
  ArenaSlugSchema,
  PuzzlePayloadSchema,
  type ArenaSlug,
  type PuzzlePayload,
} from "@skillduel/shared/domain";
import {
  runBugHuntInSandbox,
  runSqlInSandbox,
  SANDBOX_TIMEOUT_MS,
} from "../../sandbox-wasm/src/index.js";
import {
  canonicalizeBugHuntOutputs,
  canonicalizeForensicsLabel,
  canonicalizeSqlRows,
  compareCanonicalHashes,
  hashCanonical,
} from "./canonicalize.js";

export const VerificationCodeSchema = z.enum([
  "OK",
  "HASH_MISMATCH",
  "TAMPER_DETECTED",
  "TIMEOUT",
  "NOT_FOUND",
]);
export type VerificationCode = z.infer<typeof VerificationCodeSchema>;

export const VerifySubmissionInputSchema = z
  .object({
    puzzleId: z.string().uuid().optional(),
    puzzleSlug: z.string().min(1).optional(),
    arenaSlug: ArenaSlugSchema.optional(),
    query: z.string().optional(),
    code: z.string().optional(),
    label: z.string().optional(),
    // Client claims are strictly untrusted and only inspected to detect tampering.
    claimedPassed: z.boolean().optional(),
    claimedScore: z.number().optional(),
    claimedHash: z.string().optional(),
    timeoutMs: z.number().int().positive().max(SANDBOX_TIMEOUT_MS).optional(),
    strictRowOrder: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.puzzleId || data.puzzleSlug), {
    message: "Either puzzleId or puzzleSlug is required.",
  });

export type VerifySubmissionInput = z.infer<typeof VerifySubmissionInputSchema>;

export interface VerifySubmissionResult {
  verified: boolean;
  code: VerificationCode;
  puzzleId: string | null;
  arenaSlug: ArenaSlug | null;
  computedHash: string | null;
  expectedHash: string | null;
  execMs: number;
  rowCount?: number;
  passedCount?: number;
  totalCount?: number;
  message: string;
}

export interface StoredPuzzleRecord {
  id: string;
  arenaSlug: ArenaSlug;
  slug: string;
  payload: PuzzlePayload;
  expectedHash: string;
  retired: boolean;
}

export interface VerifyOptions {
  puzzleLoader?: (ref: {
    puzzleId?: string;
    puzzleSlug?: string;
  }) => Promise<StoredPuzzleRecord | null>;
}

interface RawPuzzleRow {
  id: string;
  arena_slug: string;
  slug: string;
  payload_encrypted: unknown;
  expected_hash: string;
  retired: boolean;
}

async function loadPuzzleFromDb(ref: {
  puzzleId?: string;
  puzzleSlug?: string;
}): Promise<StoredPuzzleRecord | null> {
  const sql = getSqlClient();
  const rows = ref.puzzleId
    ? await sql<RawPuzzleRow[]>`
        SELECT id, arena_slug, slug, payload_encrypted, expected_hash, retired
        FROM puzzles
        WHERE id = ${ref.puzzleId}
        LIMIT 1
      `
    : await sql<RawPuzzleRow[]>`
        SELECT id, arena_slug, slug, payload_encrypted, expected_hash, retired
        FROM puzzles
        WHERE slug = ${ref.puzzleSlug ?? ""}
        LIMIT 1
      `;

  const row = rows[0];
  if (!row) return null;

  const arenaParsed = ArenaSlugSchema.safeParse(row.arena_slug);
  const payloadParsed = PuzzlePayloadSchema.safeParse(row.payload_encrypted);
  if (!arenaParsed.success || !payloadParsed.success) {
    throw new Error(`Corrupt puzzle payload in DB for puzzle ${row.id}`);
  }

  return {
    id: row.id,
    arenaSlug: arenaParsed.data,
    slug: row.slug,
    payload: payloadParsed.data,
    expectedHash: row.expected_hash,
    retired: row.retired,
  };
}

function hasOptimisticClientClaim(input: VerifySubmissionInput): boolean {
  return (
    input.claimedPassed === true ||
    (typeof input.claimedScore === "number" && input.claimedScore > 0) ||
    typeof input.claimedHash === "string"
  );
}

function finalizeOutcome(params: {
  input: VerifySubmissionInput;
  puzzle: StoredPuzzleRecord;
  serverMatched: boolean;
  computedHash: string | null;
  execMs: number;
  rowCount?: number;
  passedCount?: number;
  totalCount?: number;
  failureMessage: string;
}): VerifySubmissionResult {
  const {
    input,
    puzzle,
    serverMatched,
    computedHash,
    execMs,
    rowCount,
    passedCount,
    totalCount,
    failureMessage,
  } = params;

  // Reject spoofed client hash even if server execution happened to pass.
  if (
    typeof input.claimedHash === "string" &&
    !compareCanonicalHashes(input.claimedHash, computedHash)
  ) {
    return {
      verified: false,
      code: "TAMPER_DETECTED",
      puzzleId: puzzle.id,
      arenaSlug: puzzle.arenaSlug,
      computedHash,
      expectedHash: puzzle.expectedHash,
      execMs,
      rowCount,
      passedCount,
      totalCount,
      message: "Client-supplied output hash does not match server verification hash.",
    };
  }

  if (serverMatched) {
    return {
      verified: true,
      code: "OK",
      puzzleId: puzzle.id,
      arenaSlug: puzzle.arenaSlug,
      computedHash,
      expectedHash: puzzle.expectedHash,
      execMs,
      rowCount,
      passedCount,
      totalCount,
      message: "Server verification passed.",
    };
  }

  const tampered = hasOptimisticClientClaim(input);
  return {
    verified: false,
    code: tampered ? "TAMPER_DETECTED" : "HASH_MISMATCH",
    puzzleId: puzzle.id,
    arenaSlug: puzzle.arenaSlug,
    computedHash,
    expectedHash: puzzle.expectedHash,
    execMs,
    rowCount,
    passedCount,
    totalCount,
    message: tampered
      ? "Client claim rejected: server re-execution disagreed with claimed result."
      : failureMessage,
  };
}

/**
 * Deterministic server-side submission verifier.
 * Zero client score trust: always loads canonical expected_hash from Postgres
 * and re-executes the submission inside isolated server sandboxes.
 */
export async function verifySubmission(
  rawInput: VerifySubmissionInput,
  options: VerifyOptions = {}
): Promise<VerifySubmissionResult> {
  const parsed = VerifySubmissionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      verified: false,
      code: "HASH_MISMATCH",
      puzzleId: rawInput.puzzleId ?? null,
      arenaSlug: rawInput.arenaSlug ?? null,
      computedHash: null,
      expectedHash: null,
      execMs: 0,
      message: parsed.error.issues[0]?.message ?? "Invalid verification input.",
    };
  }

  const input = parsed.data;
  const loader = options.puzzleLoader ?? loadPuzzleFromDb;
  const puzzle = await loader({
    puzzleId: input.puzzleId,
    puzzleSlug: input.puzzleSlug,
  });

  if (!puzzle || puzzle.retired) {
    return {
      verified: false,
      code: "NOT_FOUND",
      puzzleId: input.puzzleId ?? null,
      arenaSlug: input.arenaSlug ?? null,
      computedHash: null,
      expectedHash: null,
      execMs: 0,
      message: "Puzzle not found or retired.",
    };
  }

  if (input.arenaSlug && input.arenaSlug !== puzzle.arenaSlug) {
    return {
      verified: false,
      code: "TAMPER_DETECTED",
      puzzleId: puzzle.id,
      arenaSlug: puzzle.arenaSlug,
      computedHash: null,
      expectedHash: puzzle.expectedHash,
      execMs: 0,
      message: `Arena mismatch: expected ${puzzle.arenaSlug}, got ${input.arenaSlug}.`,
    };
  }

  const payload = puzzle.payload;

  if (payload.kind === "sql-speedrun") {
    const query = input.query ?? "";
    const run = await runSqlInSandbox({
      schemaSql: payload.schema_sql,
      seedSql: payload.seed_sql,
      query,
      timeoutMs: input.timeoutMs ?? SANDBOX_TIMEOUT_MS,
      sortRows: false,
    });

    if (run.errorCode === "TIMEOUT") {
      return {
        verified: false,
        code: "TIMEOUT",
        puzzleId: puzzle.id,
        arenaSlug: puzzle.arenaSlug,
        computedHash: null,
        expectedHash: puzzle.expectedHash,
        execMs: run.execMs,
        message: run.error ?? "SQL execution timed out.",
      };
    }

    if (!run.ok) {
      return finalizeOutcome({
        input,
        puzzle,
        serverMatched: false,
        computedHash: null,
        execMs: run.execMs,
        rowCount: 0,
        failureMessage: run.error ?? "SQL query failed during server verification.",
      });
    }

    const orderedRows = canonicalizeSqlRows(run.rows, { sortRows: false });
    const orderedHash = hashCanonical(orderedRows);
    let serverMatched = compareCanonicalHashes(orderedHash, puzzle.expectedHash);
    let computedHash = orderedHash;

    if (!serverMatched && !input.strictRowOrder) {
      const sortedRows = canonicalizeSqlRows(run.rows, { sortRows: true });
      const sortedHash = hashCanonical(sortedRows);
      const expectedSorted = canonicalizeSqlRows(payload.expected_rows, {
        sortRows: true,
      });
      const expectedOrderedHash = hashCanonical(
        canonicalizeSqlRows(payload.expected_rows, { sortRows: false })
      );
      const expectedSortedHash = hashCanonical(expectedSorted);

      if (
        compareCanonicalHashes(expectedOrderedHash, puzzle.expectedHash) &&
        compareCanonicalHashes(sortedHash, expectedSortedHash)
      ) {
        serverMatched = true;
        computedHash = expectedSortedHash;
      }
    }

    return finalizeOutcome({
      input,
      puzzle,
      serverMatched,
      computedHash,
      execMs: run.execMs,
      rowCount: run.rowCount,
      failureMessage: "SQL result rows did not match expected canonical hash.",
    });
  }

  if (payload.kind === "bug-hunt") {
    const code = input.code ?? "";
    const run = await runBugHuntInSandbox({
      code,
      entryFn: payload.entry_fn,
      testCases: payload.test_cases,
      timeoutMs: input.timeoutMs ?? SANDBOX_TIMEOUT_MS,
    });

    if (run.errorCode === "TIMEOUT") {
      return {
        verified: false,
        code: "TIMEOUT",
        puzzleId: puzzle.id,
        arenaSlug: puzzle.arenaSlug,
        computedHash: null,
        expectedHash: puzzle.expectedHash,
        execMs: run.execMs,
        passedCount: 0,
        totalCount: payload.test_cases.length,
        message: run.error ?? "Bug Hunt execution timed out.",
      };
    }

    const canonicalOutputs = canonicalizeBugHuntOutputs(run.outputs);
    const computedHash = run.ok ? hashCanonical(canonicalOutputs) : null;
    const serverMatched =
      run.ok &&
      run.allPassed &&
      compareCanonicalHashes(computedHash, puzzle.expectedHash);

    return finalizeOutcome({
      input,
      puzzle,
      serverMatched,
      computedHash,
      execMs: run.execMs,
      passedCount: run.passedCount,
      totalCount: run.totalCount,
      failureMessage:
        run.error ?? "Bug Hunt submission failed one or more test cases.",
    });
  }

  // ai-vs-real forensics label verification
  const start = performance.now();
  const normalizedLabel = canonicalizeForensicsLabel(input.label ?? "");
  if (!normalizedLabel) {
    return finalizeOutcome({
      input,
      puzzle,
      serverMatched: false,
      computedHash: null,
      execMs: performance.now() - start,
      failureMessage: "Forensics label must be 'real' or 'synthetic'.",
    });
  }

  const computedHash = hashCanonical({ label: normalizedLabel });
  const serverMatched = compareCanonicalHashes(computedHash, puzzle.expectedHash);
  return finalizeOutcome({
    input,
    puzzle,
    serverMatched,
    computedHash,
    execMs: performance.now() - start,
    failureMessage: "Forensics classification did not match expected label hash.",
  });
}

export async function verifySubmissionBatch(
  inputs: VerifySubmissionInput[],
  options: VerifyOptions = {}
): Promise<VerifySubmissionResult[]> {
  return Promise.all(inputs.map((input) => verifySubmission(input, options)));
}
