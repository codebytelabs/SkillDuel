import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ForensicsPayloadSchema } from "@skillduel/shared";
import { getSqlClient } from "@skillduel/db";

export const DAILY_ROUND_COUNT = 10;
export const DEFAULT_ROUND_DURATION_MS = 12_000;
export const MAX_SPEED_BONUS = 50;
export const BASE_CORRECT_SCORE = 100;

export type ForensicsMode = "daily" | "ranked";
export type ForensicsVerdict = "real" | "ai";

export interface ForensicsDbRow {
  id: string;
  slug: string;
  title: string;
  difficulty_band: number;
  stage_order: number;
  prompt_markdown: string;
  payload_encrypted: unknown;
  expected_hash: string;
}

export interface ForensicsRoundDTO {
  roundId: string;
  roundIndex: number;
  puzzleId: string;
  roundToken: string;
  slug: string;
  title: string;
  kind: "image" | "audio" | "profile";
  mediaUrl: string;
  prompt: string;
  difficultyBand: number;
  durationMs: number;
}

export interface ForensicsSessionDTO {
  sessionId: string;
  mode: ForensicsMode;
  utcDate: string;
  roundCount: number;
  totalDurationMs: number;
  rounds: ForensicsRoundDTO[];
}

export interface ArtifactRegion {
  x: number;
  y: number;
  radius: number;
}

export interface ForensicsVerifyResultDTO {
  roundId: string;
  puzzleId: string;
  correct: boolean;
  trueLabel: ForensicsVerdict;
  explanation: string;
  roundScore: number;
  expectedHash: string;
  artifactRegion: ArtifactRegion;
  responseMs: number;
  timedOut: boolean;
  utcDate: string;
}

const UTC_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function getSigningSecret(): string {
  return (
    process.env.FORENSICS_SESSION_SECRET ??
    process.env.SESSION_SECRET ??
    "skillduel-local-forensics-hmac-v1"
  );
}

export function getUtcDateString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function isValidUtcDate(value: string): boolean {
  if (!UTC_DATE_RE.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function deterministicScore(seed: string, id: string, pass: number): string {
  return createHash("sha256")
    .update(`${seed}:${pass}:${id}`)
    .digest("hex");
}

function deterministicShuffle<T extends { id: string }>(
  items: readonly T[],
  seed: string,
  pass: number
): T[] {
  return items
    .map((item) => ({
      item,
      key: deterministicScore(seed, item.id, pass),
    }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((entry) => entry.item);
}

export function selectRoundSequence<T extends { id: string }>(
  items: readonly T[],
  seed: string,
  count: number = DAILY_ROUND_COUNT
): T[] {
  if (items.length === 0) {
    return [];
  }
  const sequence: T[] = [];
  let pass = 0;

  while (sequence.length < count) {
    const batch = deterministicShuffle(items, seed, pass);
    if (
      batch.length > 1 &&
      sequence.length > 0 &&
      batch[0].id === sequence[sequence.length - 1].id
    ) {
      // Avoid immediate back-to-back duplicate puzzle across cycle boundary.
      [batch[0], batch[1]] = [batch[1], batch[0]];
    }
    for (const item of batch) {
      if (sequence.length >= count) {
        break;
      }
      sequence.push(item);
    }
    pass += 1;
  }

  return sequence;
}

interface RoundTokenPayload {
  r: string;
  p: string;
  m: ForensicsMode;
  d: string;
}

export function signRoundToken(payload: {
  roundId: string;
  puzzleId: string;
  mode: ForensicsMode;
  utcDate: string;
}): string {
  const wire: RoundTokenPayload = {
    r: payload.roundId,
    p: payload.puzzleId,
    m: payload.mode,
    d: payload.utcDate,
  };
  const body = Buffer.from(JSON.stringify(wire), "utf8").toString("base64url");
  const sig = createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyRoundToken(
  token: string,
  expectedRoundId: string,
  expectedPuzzleId: string
): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }
  const [body, sig] = parts;
  if (!body || !sig) {
    return false;
  }
  const expectedSig = createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64url");
  const actualBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<RoundTokenPayload>;
    return parsed.r === expectedRoundId && parsed.p === expectedPuzzleId;
  } catch {
    return false;
  }
}

export function buildPublicRoundDTO(
  row: ForensicsDbRow,
  index: number,
  sessionSeed: string,
  mode: ForensicsMode,
  utcDate: string
): ForensicsRoundDTO {
  const payload = ForensicsPayloadSchema.parse(row.payload_encrypted);
  const roundId = createHash("sha256")
    .update(`round:${mode}:${sessionSeed}:${index}:${row.id}`)
    .digest("hex")
    .slice(0, 20);

  const durationMs = payload.round_time_ms ?? DEFAULT_ROUND_DURATION_MS;
  const roundToken = signRoundToken({
    roundId,
    puzzleId: row.id,
    mode,
    utcDate,
  });

  // Explicitly project ONLY public non-answer fields. Never spread raw DB rows.
  return {
    roundId,
    roundIndex: index,
    puzzleId: row.id,
    roundToken,
    slug: row.slug,
    title: row.title,
    kind: payload.media_type,
    mediaUrl: payload.media_url,
    prompt: row.prompt_markdown,
    difficultyBand: row.difficulty_band,
    durationMs,
  };
}

export async function listForensicsPuzzles(): Promise<ForensicsDbRow[]> {
  const sql = getSqlClient();
  const rows = await sql<ForensicsDbRow[]>`
    SELECT
      id,
      slug,
      title,
      difficulty_band,
      stage_order,
      prompt_markdown,
      payload_encrypted,
      expected_hash
    FROM puzzles
    WHERE arena_slug = 'ai-vs-real'
      AND retired = false
    ORDER BY stage_order ASC, id ASC
  `;
  return rows;
}

export async function getForensicsPuzzleById(puzzleId: string): Promise<ForensicsDbRow | null> {
  const sql = getSqlClient();
  const rows = await sql<ForensicsDbRow[]>`
    SELECT
      id,
      slug,
      title,
      difficulty_band,
      stage_order,
      prompt_markdown,
      payload_encrypted,
      expected_hash
    FROM puzzles
    WHERE id = ${puzzleId}
      AND arena_slug = 'ai-vs-real'
      AND retired = false
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export function createSessionSeed(mode: ForensicsMode, utcDate: string): string {
  if (mode === "daily") {
    return `skillduel:forensics:daily:${utcDate}`;
  }
  return `skillduel:forensics:ranked:${utcDate}:${randomBytes(8).toString("hex")}`;
}

export function createSessionId(mode: ForensicsMode, sessionSeed: string, utcDate: string): string {
  if (mode === "daily") {
    return `daily-${utcDate}`;
  }
  return `ranked-${createHash("sha256").update(sessionSeed).digest("hex").slice(0, 12)}`;
}

export function scoreForensicsVerdict(input: {
  groundTruthLabel: "real" | "synthetic";
  verdict: ForensicsVerdict | "timeout";
  responseMs: number;
  durationMs: number;
}): {
  correct: boolean;
  trueLabel: ForensicsVerdict;
  roundScore: number;
  timedOut: boolean;
} {
  const trueLabel: ForensicsVerdict =
    input.groundTruthLabel === "synthetic" ? "ai" : "real";
  const timedOut = input.verdict === "timeout" || input.responseMs > input.durationMs;

  if (timedOut) {
    return {
      correct: false,
      trueLabel,
      roundScore: 0,
      timedOut: true,
    };
  }

  const correct = input.verdict === trueLabel;
  if (!correct) {
    return {
      correct: false,
      trueLabel,
      roundScore: 0,
      timedOut: false,
    };
  }

  const clampedMs = Math.max(0, Math.min(input.durationMs, input.responseMs));
  const speedRatio = input.durationMs > 0 ? (input.durationMs - clampedMs) / input.durationMs : 0;
  const speedBonus = Math.round(speedRatio * MAX_SPEED_BONUS);

  return {
    correct: true,
    trueLabel,
    roundScore: BASE_CORRECT_SCORE + speedBonus,
    timedOut: false,
  };
}
