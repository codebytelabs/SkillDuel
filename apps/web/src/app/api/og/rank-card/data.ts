import { getSqlClient } from "@skillduel/db";
import {
  ML_DSA_PREVIEW_DISCLOSURE,
  getPublicKeySpkiBase64,
  verifyMatchReceipt,
  type CanonicalReceiptPayload,
  type VerifyReceiptResult,
} from "@skillduel/receipts";
import {
  INTEGRITY_THRESHOLD,
  computeDivision,
  type ArenaSlug,
  type Division,
  type MatchProofReceipt,
} from "@skillduel/shared/domain";

export type CardFormat = "og" | "square";

export type ReceiptVerificationState = "verified" | "failed" | "unsigned" | "demo";

export interface MatchVerificationBundle {
  matchId: string;
  arenaSlug: ArenaSlug;
  arenaTitle: string;
  mode: string;
  status: string;
  startedAt: string;
  endedAt: string | null;
  displayElo: number;
  eloBefore: number;
  eloDelta: number;
  division: Division;
  percentileTop: number | null;
  rated: boolean;
  isGhost: boolean;
  solveMs: number;
  stageSplitsMs: number[];
  integrityScore: number;
  receiptState: ReceiptVerificationState;
  verification: VerifyReceiptResult | null;
  receipt: MatchProofReceipt | null;
  payload: CanonicalReceiptPayload | null;
  pqPreviewDisclosure: string | null;
  verifyUrl: string;
  shortCode: string;
  isDemo: boolean;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const HEX_PREFIX_REGEX = /^[0-9a-f]{6,32}$/i;

export const DEMO_MATCH_ALIASES = new Set([
  "9f4a",
  "9f4a00",
  "9f4a0000-0000-4000-8000-000000000042",
]);

export function isDemoMatchLookupId(value: string): boolean {
  return DEMO_MATCH_ALIASES.has(value.trim().toLowerCase());
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isValidMatchLookupId(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (isValidUuid(trimmed)) return true;
  if (!/^[0-9a-f-]+$/i.test(trimmed) || /^-|-$|--/.test(trimmed)) {
    return false;
  }
  const compact = trimmed.replace(/-/g, "");
  return HEX_PREFIX_REGEX.test(compact);
}

export function formatArenaBadge(slug: string): string {
  switch (slug) {
    case "bug-hunt":
      return "BUG HUNT";
    case "sql-speedrun":
      return "SQL SPEEDRUN";
    case "ai-vs-real":
      return "AI VS REAL";
    default:
      return slug.replace(/-/g, " ").toUpperCase();
  }
}

export function formatSplitMs(ms: number): string {
  const safeMs = Math.max(0, Math.round(ms));
  const tenthsTotal = Math.floor(safeMs / 100);
  const tenths = tenthsTotal % 10;
  const totalSeconds = Math.floor(tenthsTotal / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

export function getShortMatchCode(matchId: string): string {
  const compact = matchId.replace(/-/g, "").toLowerCase();
  return compact.slice(0, 6);
}

export function getDemoRankCardData(
  baseUrl = "https://skillduel.xyz"
): MatchVerificationBundle {
  const matchId = "40000000-0000-4000-8000-000000000006";
  const shortCode = "9f4a";
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return {
    matchId,
    arenaSlug: "sql-speedrun",
    arenaTitle: "SQL Speedrun",
    mode: "ranked-1v1",
    status: "completed",
    startedAt: "2026-12-23T12:00:00.000Z",
    endedAt: "2026-12-23T12:01:14.900Z",
    displayElo: 1842,
    eloBefore: 1808,
    eloDelta: 34,
    division: "Master",
    percentileTop: null,
    rated: true,
    isGhost: false,
    solveMs: 74900,
    stageSplitsMs: [19800, 29600, 25500],
    integrityScore: 0.99,
    receiptState: "demo",
    verification: null,
    receipt: null,
    payload: null,
    pqPreviewDisclosure: null,
    verifyUrl: `${cleanBase}/v/9f4a`,
    shortCode,
    isDemo: true,
  };
}

interface DbMatchRow {
  id: string;
  arena_slug: ArenaSlug;
  arena_title: string | null;
  mode: string;
  status: string;
  started_at: Date | string;
  ended_at: Date | string | null;
  is_ghost: boolean | null;
  solve_ms: number | null;
  stage_splits_ms: number[] | null;
  integrity_score: number | null;
  elo_before: number | null;
  elo_after: number | null;
  elo_delta: number | null;
  rating_elo: number | null;
  rating_division: string | null;
}

interface DbReceiptRow {
  match_id: string;
  receipt_hash: string;
  receipt_json:
    | {
        receipt?: MatchProofReceipt;
        payload?: CanonicalReceiptPayload;
      }
    | Record<string, unknown>;
  signature_alg: string;
  signature_b64: string;
  public_key_b64: string | null;
  signed_at: Date | string;
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function extractReceiptEnvelope(row: DbReceiptRow): {
  receipt: MatchProofReceipt | null;
  payload: CanonicalReceiptPayload | null;
} {
  const json = row.receipt_json as
    | { receipt?: MatchProofReceipt; payload?: CanonicalReceiptPayload }
    | null
    | undefined;
  if (json?.receipt && json?.payload) {
    return { receipt: json.receipt, payload: json.payload };
  }
  return { receipt: null, payload: null };
}

export async function loadMatchVerificationData(
  rawId: string,
  baseUrl = "https://skillduel.xyz"
): Promise<MatchVerificationBundle | null> {
  const trimmed = rawId.trim();
  if (isDemoMatchLookupId(trimmed)) {
    return getDemoRankCardData(baseUrl);
  }
  if (!isValidMatchLookupId(trimmed)) {
    return null;
  }

  const isFullUuid = isValidUuid(trimmed);
  const hexPrefix = trimmed.replace(/-/g, "").toLowerCase();

  const sql = getSqlClient();
  const rows = await sql<DbMatchRow[]>`
    SELECT
      m.id,
      m.arena_slug,
      a.title AS arena_title,
      m.mode,
      m.status,
      m.started_at,
      m.ended_at,
      mp.is_ghost,
      mp.solve_ms,
      mp.stage_splits_ms,
      mp.integrity_score,
      mp.elo_before,
      mp.elo_after,
      mp.elo_delta,
      ar.display_elo AS rating_elo,
      ar.division AS rating_division
    FROM matches m
    LEFT JOIN arenas a ON a.slug = m.arena_slug
    LEFT JOIN LATERAL (
      SELECT *
      FROM match_participants p
      WHERE p.match_id = m.id
      ORDER BY p.is_ghost ASC, p.elo_after DESC NULLS LAST, p.submitted_at DESC NULLS LAST
      LIMIT 1
    ) mp ON true
    LEFT JOIN arena_ratings ar
      ON ar.user_id = mp.user_id AND ar.arena_slug = m.arena_slug
    ${
      isFullUuid
        ? sql`WHERE m.id = ${trimmed}::uuid LIMIT 1`
        : sql`WHERE replace(m.id::text, '-', '') LIKE ${hexPrefix + "%"} ORDER BY m.started_at DESC LIMIT 1`
    }
  `;

  const row = rows[0];
  if (!row) {
    return null;
  }

  const receiptRows = await sql<DbReceiptRow[]>`
    SELECT
      match_id,
      receipt_hash,
      receipt_json,
      signature_alg,
      signature_b64,
      public_key_b64,
      signed_at
    FROM match_receipts
    WHERE match_id = ${row.id}::uuid
    LIMIT 1
  `;

  const receiptRow = receiptRows[0];
  let receiptState: ReceiptVerificationState = "unsigned";
  let verification: VerifyReceiptResult | null = null;
  let receipt: MatchProofReceipt | null = null;
  let payload: CanonicalReceiptPayload | null = null;
  let pqPreviewDisclosure: string | null = null;

  if (receiptRow) {
    const envelope = extractReceiptEnvelope(receiptRow);
    receipt = envelope.receipt;
    payload = envelope.payload;

    if (receipt && payload) {
      const publicKey =
        receiptRow.public_key_b64 ??
        receipt.public_key_b64 ??
        getPublicKeySpkiBase64();
      verification = verifyMatchReceipt(receipt, payload, publicKey);
      receiptState = verification.valid ? "verified" : "failed";

      if (receipt.signature_alg === "Ed25519+ML-DSA-65-preview") {
        pqPreviewDisclosure =
          receipt.pq_preview_disclosure ?? ML_DSA_PREVIEW_DISCLOSURE;
      }
    } else {
      receiptState = "failed";
      verification = {
        valid: false,
        reason: "Stored receipt envelope is missing canonical payload fields.",
        algorithm: receiptRow.signature_alg,
        authoritativeAlgorithm: "Ed25519",
      };
    }
  }

  const displayElo = row.elo_after ?? row.rating_elo ?? 1000;
  const eloBefore = row.elo_before ?? displayElo;
  const eloDelta = payload?.elo_delta ?? row.elo_delta ?? displayElo - eloBefore;
  const integrityScore =
    payload?.integrity_score ?? row.integrity_score ?? 1.0;
  const rated =
    payload?.rated ??
    (row.status !== "unrated" && integrityScore >= INTEGRITY_THRESHOLD);
  const rawSplits = Array.isArray(payload?.stage_splits_ms)
    ? payload.stage_splits_ms
    : Array.isArray(row.stage_splits_ms)
      ? row.stage_splits_ms
      : [];
  const solveMs =
    payload?.solve_ms ??
    row.solve_ms ??
    rawSplits.reduce((sum, item) => sum + Number(item || 0), 0);

  const stageSplitsMs =
    rawSplits.length > 0
      ? rawSplits.map((v) => Math.max(0, Math.round(Number(v || 0))))
      : solveMs > 0
        ? [Math.round(solveMs)]
        : [0];

  // Honest percentile derived strictly from live Postgres arena_ratings rows.
  let percentileTop: number | null = null;
  const distRows = await sql<{ total_count: string; higher_count: string }[]>`
    SELECT
      COUNT(*)::text AS total_count,
      COUNT(*) FILTER (WHERE display_elo > ${displayElo})::text AS higher_count
    FROM arena_ratings
    WHERE arena_slug = ${row.arena_slug}
  `;
  const dist = distRows[0];
  const totalCount = dist ? Number(dist.total_count) : 0;
  const higherCount = dist ? Number(dist.higher_count) : 0;
  if (rated && totalCount >= 5) {
    const pct = Math.max(0.1, ((higherCount + 1) / totalCount) * 100);
    percentileTop = Number(pct.toFixed(1));
  }

  const cleanBase = baseUrl.replace(/\/+$/, "");
  const shortCode = getShortMatchCode(row.id);

  return {
    matchId: row.id,
    arenaSlug: row.arena_slug,
    arenaTitle: row.arena_title ?? formatArenaBadge(row.arena_slug),
    mode: row.mode,
    status: row.status,
    startedAt: toIso(row.started_at) ?? new Date().toISOString(),
    endedAt: toIso(row.ended_at),
    displayElo,
    eloBefore,
    eloDelta,
    division: computeDivision(displayElo),
    percentileTop,
    rated,
    isGhost: Boolean(row.is_ghost),
    solveMs,
    stageSplitsMs,
    integrityScore,
    receiptState,
    verification,
    receipt,
    payload,
    pqPreviewDisclosure,
    verifyUrl: `${cleanBase}/v/${shortCode}`,
    shortCode,
    isDemo: false,
  };
}
