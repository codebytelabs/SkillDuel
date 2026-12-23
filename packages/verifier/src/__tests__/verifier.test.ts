import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getSqlClient } from "@skillduel/db";
import type { PuzzlePayload } from "@skillduel/shared/domain";
import { disposeSqlSandboxes } from "../../../sandbox-wasm/src/index.js";
import {
  canonicalizeSqlRows,
  compareCanonicalHashes,
  hashCanonical,
  verifySubmission,
} from "../index.js";

interface DbPuzzleRow {
  id: string;
  arena_slug: "bug-hunt" | "sql-speedrun" | "ai-vs-real";
  slug: string;
  payload_encrypted: PuzzlePayload;
  expected_hash: string;
}

let seededPuzzles: DbPuzzleRow[] = [];

beforeAll(async () => {
  const sql = getSqlClient();
  seededPuzzles = await sql<DbPuzzleRow[]>`
    SELECT id, arena_slug, slug, payload_encrypted, expected_hash
    FROM puzzles
    WHERE retired = false
    ORDER BY arena_slug, stage_order
  `;
});

afterAll(async () => {
  await disposeSqlSandboxes();
  await closeDb();
});

describe("@skillduel/verifier deterministic verification", () => {
  it("loads all 15 seeded puzzles from Postgres", () => {
    expect(seededPuzzles.length).toBe(15);
  });

  it("verifies all 5 seeded sql-speedrun puzzles against Postgres expected_hash", async () => {
    const sqlPuzzles = seededPuzzles.filter((p) => p.arena_slug === "sql-speedrun");
    expect(sqlPuzzles.length).toBe(5);

    for (const p of sqlPuzzles) {
      if (p.payload_encrypted.kind !== "sql-speedrun") continue;
      const res = await verifySubmission({
        puzzleId: p.id,
        arenaSlug: "sql-speedrun",
        query: p.payload_encrypted.reference_sql,
      });
      expect(res.verified).toBe(true);
      expect(res.code).toBe("OK");
      expect(res.computedHash).toBe(p.expected_hash);
      expect(res.expectedHash).toBe(p.expected_hash);
    }
  }, 20_000);

  it("normalizes SQL row ordering and whitespace", async () => {
    const topSpenders = seededPuzzles.find((p) => p.slug === "sql-top-spenders")!;
    const reorderedQuery = `
      SELECT name, total_cents FROM (
        SELECT c.name, SUM(o.amount_cents)::int AS total_cents
        FROM customers c
        JOIN orders o ON o.customer_id = c.id
        WHERE o.status = 'paid'
        GROUP BY c.id, c.name
        ORDER BY total_cents DESC, c.name ASC
        LIMIT 3
      ) top3
      ORDER BY total_cents ASC, name DESC;;;
    `;

    const normalizedRes = await verifySubmission({
      puzzleId: topSpenders.id,
      query: reorderedQuery,
    });
    expect(normalizedRes.verified).toBe(true);
    expect(normalizedRes.code).toBe("OK");

    const strictRes = await verifySubmission({
      puzzleId: topSpenders.id,
      query: reorderedQuery,
      strictRowOrder: true,
    });
    expect(strictRes.verified).toBe(false);
    expect(strictRes.code).toBe("HASH_MISMATCH");

    const trimmedHashA = hashCanonical(
      canonicalizeSqlRows([{ name: "  Ada  ", total_cents: 20000 }])
    );
    const trimmedHashB = hashCanonical(
      canonicalizeSqlRows([{ total_cents: 20000, name: "Ada" }])
    );
    expect(compareCanonicalHashes(trimmedHashA, trimmedHashB)).toBe(true);
  });

  it("verifies all 5 seeded bug-hunt puzzles and rejects buggy code", async () => {
    const bugPuzzles = seededPuzzles.filter((p) => p.arena_slug === "bug-hunt");
    expect(bugPuzzles.length).toBe(5);

    for (const p of bugPuzzles) {
      if (p.payload_encrypted.kind !== "bug-hunt") continue;
      const passRes = await verifySubmission({
        puzzleId: p.id,
        arenaSlug: "bug-hunt",
        code: p.payload_encrypted.reference_solution,
      });
      expect(passRes.verified).toBe(true);
      expect(passRes.code).toBe("OK");
      expect(passRes.computedHash).toBe(p.expected_hash);

      const failRes = await verifySubmission({
        puzzleId: p.id,
        arenaSlug: "bug-hunt",
        code: p.payload_encrypted.buggy_code,
      });
      expect(failRes.verified).toBe(false);
      expect(failRes.code).toBe("HASH_MISMATCH");
    }
  });

  it("verifies all 5 seeded ai-vs-real forensics puzzles", async () => {
    const forensicsPuzzles = seededPuzzles.filter((p) => p.arena_slug === "ai-vs-real");
    expect(forensicsPuzzles.length).toBe(5);

    for (const p of forensicsPuzzles) {
      if (p.payload_encrypted.kind !== "ai-vs-real") continue;
      const okRes = await verifySubmission({
        puzzleId: p.id,
        arenaSlug: "ai-vs-real",
        label: `  ${p.payload_encrypted.label.toUpperCase()}  `,
      });
      expect(okRes.verified).toBe(true);
      expect(okRes.code).toBe("OK");

      const wrongLabel = p.payload_encrypted.label === "real" ? "synthetic" : "real";
      const badRes = await verifySubmission({
        puzzleId: p.id,
        arenaSlug: "ai-vs-real",
        label: wrongLabel,
      });
      expect(badRes.verified).toBe(false);
      expect(badRes.code).toBe("HASH_MISMATCH");
    }
  });

  it("rejects tampered client score with TAMPER_DETECTED on bad SQL", async () => {
    const topSpenders = seededPuzzles.find((p) => p.slug === "sql-top-spenders")!;
    const res = await verifySubmission({
      puzzleId: topSpenders.id,
      query: "SELECT name, 99999 AS total_cents FROM customers LIMIT 1;",
      claimedScore: 100,
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("TAMPER_DETECTED");
    expect(res.computedHash).not.toBe(topSpenders.expected_hash);
  });

  it("rejects tampered client passed=true on buggy JS submission", async () => {
    const bug1 = seededPuzzles.find((p) => p.slug === "bug-window-rate-limit")!;
    if (bug1.payload_encrypted.kind !== "bug-hunt") throw new Error("unexpected kind");
    const res = await verifySubmission({
      puzzleId: bug1.id,
      code: bug1.payload_encrypted.buggy_code,
      claimedPassed: true,
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("TAMPER_DETECTED");
  });

  it("rejects spoofed output hash even when SQL itself is valid", async () => {
    const topSpenders = seededPuzzles.find((p) => p.slug === "sql-top-spenders")!;
    if (topSpenders.payload_encrypted.kind !== "sql-speedrun") {
      throw new Error("unexpected kind");
    }
    const res = await verifySubmission({
      puzzleId: topSpenders.id,
      query: topSpenders.payload_encrypted.reference_sql,
      claimedHash: "a".repeat(64),
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("TAMPER_DETECTED");
  });

  it("rejects arena mismatch with TAMPER_DETECTED", async () => {
    const topSpenders = seededPuzzles.find((p) => p.slug === "sql-top-spenders")!;
    const res = await verifySubmission({
      puzzleId: topSpenders.id,
      arenaSlug: "bug-hunt",
      query: "SELECT 1;",
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("TAMPER_DETECTED");
  });

  it("returns NOT_FOUND for missing puzzle UUID", async () => {
    const res = await verifySubmission({
      puzzleId: "99999999-9999-4999-8999-999999999999",
      query: "SELECT 1;",
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("NOT_FOUND");
  });

  it("returns TIMEOUT when Bug Hunt submission spins infinitely", async () => {
    const bug1 = seededPuzzles.find((p) => p.slug === "bug-window-rate-limit")!;
    const res = await verifySubmission({
      puzzleId: bug1.id,
      code: "function countRecent() { while (true) {} }",
      timeoutMs: 250,
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("TIMEOUT");
  });

  it("rejects network-calling Bug Hunt submission claiming passed=true", async () => {
    const bug1 = seededPuzzles.find((p) => p.slug === "bug-window-rate-limit")!;
    const res = await verifySubmission({
      puzzleId: bug1.id,
      code: 'function countRecent() { fetch("https://evil.example"); return 3; }',
      claimedPassed: true,
    });
    expect(res.verified).toBe(false);
    expect(res.code).toBe("TAMPER_DETECTED");
  });

  it("VERIFIER_TESTS_PASSED", () => {
    expect(seededPuzzles.length).toBe(15);
  });
});
