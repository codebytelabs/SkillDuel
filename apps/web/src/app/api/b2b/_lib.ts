import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { getSqlClient } from "@skillduel/db";
import { getSessionFromHeaders, type SessionUser } from "@skillduel/auth";

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RecruiterOrgSummary {
  id: string;
  name: string;
  planTier: string;
  introCredits: number;
  ownerUserId: string | null;
}

export interface RadarCandidateRow {
  userId: string;
  pseudonym: string;
  arenaSlug: string;
  arenaTitle: string;
  displayElo: number;
  division: string;
  verifiedMatches: number;
  minCompBand: string;
  preferredRoles: string;
  proctoredVerified: boolean;
  latestMatchId: string | null;
  solveMs: number | null;
  stageSplitsMs: number[];
  integrityScore: number | null;
  hasReplay: boolean;
  receiptSigned: boolean;
  signatureAlg: string | null;
}

export interface LoiRecord {
  id: string;
  orgId: string | null;
  companyName: string;
  contactEmail: string;
  planTier: "b2b_starter" | "b2b_growth";
  quotedMonthlyUsd: number;
  targetRoles: string;
  setupIntentId: string;
  stripeMode: "setup_intent_mock";
  liveChargeCents: 0;
  disclosure: string;
  createdAt: string;
}

export interface CandidateProfilePreferences {
  pinnedMatchIds: string[];
  updatedAt: string;
}

export function resolveRepoRoot(): string {
  const cwd = process.cwd();
  if (existsSync(path.join(cwd, "pnpm-workspace.yaml"))) {
    return cwd;
  }
  const parent = path.resolve(cwd, "../..");
  if (existsSync(path.join(parent, "pnpm-workspace.yaml"))) {
    return parent;
  }
  return cwd;
}

export function getPrimaryLocalR2Dir(): string {
  if (process.env.LOCAL_R2_DIR) {
    return path.resolve(process.env.LOCAL_R2_DIR);
  }
  if (process.env.VERCEL) {
    return path.resolve("/tmp/skillduel-r2");
  }
  return path.join(resolveRepoRoot(), ".local-r2");
}

function getReplaySearchRoots(): string[] {
  const roots = new Set<string>();
  if (process.env.LOCAL_R2_DIR) {
    roots.add(path.resolve(process.env.LOCAL_R2_DIR));
  }
  if (process.env.VERCEL) {
    roots.add(path.resolve("/tmp/skillduel-r2"));
  }
  const repoRoot = resolveRepoRoot();
  roots.add(path.join(repoRoot, ".local-r2"));
  roots.add(path.join(repoRoot, "apps/web/.local-r2"));
  return Array.from(roots);
}

function sanitizeRelativeKey(key: string): string | null {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    return null;
  }
  return normalized;
}

export async function readReplayBufferFromLocalR2(
  replayKey: string | null,
  matchId: string
): Promise<{ key: string; rawText: string; isGzip: boolean } | null> {
  const candidateKeys: string[] = [];
  if (replayKey) {
    const safe = sanitizeRelativeKey(replayKey);
    if (safe) candidateKeys.push(safe);
  }
  if (UUID_REGEX.test(matchId)) {
    candidateKeys.push(`replays/${matchId}.json.gz`);
    candidateKeys.push(`replays/${matchId}.json`);
  }

  for (const root of getReplaySearchRoots()) {
    for (const key of candidateKeys) {
      const fullPath = path.resolve(root, key);
      const rel = path.relative(root, fullPath);
      if (rel.startsWith("..") || path.isAbsolute(rel)) {
        continue;
      }
      try {
        const buf = await readFile(fullPath);
        const isGzip = key.endsWith(".gz") || (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b);
        const rawText = isGzip ? gunzipSync(buf).toString("utf8") : buf.toString("utf8");
        return { key, rawText, isGzip };
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") {
          continue;
        }
        throw err;
      }
    }
  }
  return null;
}

export async function getAuthenticatedUser(
  request: Request
): Promise<SessionUser | null> {
  return getSessionFromHeaders(request.headers);
}

export async function getRecruiterOrg(
  userId: string
): Promise<RecruiterOrgSummary | null> {
  const sql = getSqlClient();
  const rows = await sql<
    Array<{
      id: string;
      name: string;
      plan_tier: string;
      intro_credits: number;
      owner_user_id: string | null;
    }>
  >`
    SELECT id, name, plan_tier, intro_credits, owner_user_id
    FROM b2b_orgs
    WHERE owner_user_id = ${userId}
    ORDER BY created_at ASC
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    planTier: r.plan_tier,
    introCredits: r.intro_credits,
    ownerUserId: r.owner_user_id,
  };
}

export interface RadarQueryFilters {
  arena?: string;
  minElo?: number;
  minClean?: number;
  proctoredOnly?: boolean;
  compBand?: string;
}

/**
 * Queries opted-in candidates ONLY (`tp.open_to_intros = true`).
 * Never selects or returns emails, real names, or handles.
 */
export async function queryOptedInRadarCandidates(
  filters: RadarQueryFilters = {}
): Promise<RadarCandidateRow[]> {
  const sql = getSqlClient();
  const arenaFilter =
    filters.arena && ["bug-hunt", "sql-speedrun", "ai-vs-real"].includes(filters.arena)
      ? filters.arena
      : null;
  const minElo =
    typeof filters.minElo === "number" && Number.isFinite(filters.minElo)
      ? Math.max(0, Math.round(filters.minElo))
      : 0;
  const minClean =
    typeof filters.minClean === "number" && Number.isFinite(filters.minClean)
      ? Math.max(0, Math.round(filters.minClean))
      : 0;
  const proctoredOnly = Boolean(filters.proctoredOnly);
  const compBandSearch = filters.compBand?.trim().toLowerCase() ?? "";

  const rows = await sql<
    Array<{
      user_id: string;
      pseudonym: string;
      arena_slug: string;
      arena_title: string;
      display_elo: number;
      division: string;
      verified_matches: number;
      min_comp_band: string;
      preferred_roles: string;
      proctored_verified: boolean;
      latest_match_id: string | null;
      solve_ms: number | null;
      stage_splits_ms: number[] | null;
      integrity_score: number | null;
      replay_r2_key: string | null;
      signature_alg: string | null;
    }>
  >`
    SELECT
      tp.user_id,
      tp.pseudonym,
      ar.arena_slug,
      a.title AS arena_title,
      ar.display_elo,
      ar.division,
      ar.verified_matches,
      tp.min_comp_band,
      tp.preferred_roles,
      tp.proctored_verified,
      best_mp.match_id AS latest_match_id,
      best_mp.solve_ms,
      best_mp.stage_splits_ms,
      best_mp.integrity_score,
      best_mp.replay_r2_key,
      mr.signature_alg
    FROM talent_profiles tp
    INNER JOIN LATERAL (
      SELECT arena_slug, display_elo, division, verified_matches
      FROM arena_ratings
      WHERE user_id = tp.user_id
        AND (${arenaFilter}::text IS NULL OR arena_slug = ${arenaFilter}::text)
      ORDER BY
        display_elo DESC,
        verified_matches DESC,
        CASE arena_slug
          WHEN 'sql-speedrun' THEN 0
          WHEN 'bug-hunt' THEN 1
          WHEN 'ai-vs-real' THEN 2
          ELSE 3
        END,
        arena_slug ASC
      LIMIT 1
    ) ar ON TRUE
    INNER JOIN arenas a ON a.slug = ar.arena_slug
    LEFT JOIN LATERAL (
      SELECT
        mp.match_id,
        mp.solve_ms,
        mp.stage_splits_ms,
        mp.integrity_score,
        mp.replay_r2_key
      FROM match_participants mp
      INNER JOIN matches m ON m.id = mp.match_id
      WHERE mp.user_id = tp.user_id
        AND mp.integrity_score >= 0.80
        AND (${arenaFilter}::text IS NULL OR m.arena_slug = ${arenaFilter}::text)
      ORDER BY
        CASE WHEN m.arena_slug = ar.arena_slug THEN 0 ELSE 1 END,
        mp.replay_r2_key IS NOT NULL DESC,
        mp.integrity_score DESC,
        mp.solve_ms ASC
      LIMIT 1
    ) best_mp ON TRUE
    LEFT JOIN match_receipts mr ON mr.match_id = best_mp.match_id
    WHERE tp.open_to_intros = true
      AND ar.display_elo >= ${minElo}
      AND ar.verified_matches >= ${minClean}
      AND (${proctoredOnly}::boolean = false OR tp.proctored_verified = true)
    ORDER BY ar.display_elo DESC, ar.verified_matches DESC, tp.pseudonym ASC
  `;

  const mapped = rows.map<RadarCandidateRow>((row) => ({
    userId: row.user_id,
    pseudonym: row.pseudonym,
    arenaSlug: row.arena_slug,
    arenaTitle: row.arena_title,
    displayElo: row.display_elo,
    division: row.division,
    verifiedMatches: row.verified_matches,
    minCompBand: row.min_comp_band,
    preferredRoles: row.preferred_roles,
    proctoredVerified: row.proctored_verified,
    latestMatchId: row.latest_match_id,
    solveMs: row.solve_ms,
    stageSplitsMs: Array.isArray(row.stage_splits_ms) ? row.stage_splits_ms : [],
    integrityScore: row.integrity_score,
    hasReplay: Boolean(row.replay_r2_key),
    receiptSigned: Boolean(row.signature_alg),
    signatureAlg: row.signature_alg,
  }));

  if (!compBandSearch) {
    return mapped;
  }
  return mapped.filter((c) => c.minCompBand.toLowerCase().includes(compBandSearch));
}

export function derivePseudonym(userId: string): string {
  const clean = userId.replace(/-/g, "").toUpperCase();
  return `Candidate #${clean.slice(-4)}`;
}

export async function readCandidateProfilePrefs(
  userId: string
): Promise<CandidateProfilePreferences> {
  if (!UUID_REGEX.test(userId)) {
    return { pinnedMatchIds: [], updatedAt: new Date(0).toISOString() };
  }
  const filePath = path.join(getPrimaryLocalR2Dir(), "profiles", `${userId}.json`);
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<CandidateProfilePreferences>;
    return {
      pinnedMatchIds: Array.isArray(parsed.pinnedMatchIds)
        ? parsed.pinnedMatchIds.filter((id): id is string => typeof id === "string")
        : [],
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return { pinnedMatchIds: [], updatedAt: new Date(0).toISOString() };
    }
    throw err;
  }
}

export async function writeCandidateProfilePrefs(
  userId: string,
  pinnedMatchIds: string[]
): Promise<CandidateProfilePreferences> {
  if (!UUID_REGEX.test(userId)) {
    throw new Error("Invalid userId for profile preferences.");
  }
  const dir = path.join(getPrimaryLocalR2Dir(), "profiles");
  await mkdir(dir, { recursive: true });
  const record: CandidateProfilePreferences = {
    pinnedMatchIds: Array.from(new Set(pinnedMatchIds)).slice(0, 6),
    updatedAt: new Date().toISOString(),
  };
  await writeFile(
    path.join(dir, `${userId}.json`),
    JSON.stringify(record, null, 2),
    "utf8"
  );
  return record;
}

export async function writeLocalLoiRecord(record: LoiRecord): Promise<string> {
  const dir = path.join(getPrimaryLocalR2Dir(), "loi");
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, `${record.id}.json`);
  await writeFile(filePath, JSON.stringify(record, null, 2), "utf8");
  return filePath;
}

export async function listLocalLoiRecords(orgId?: string | null): Promise<LoiRecord[]> {
  const dir = path.join(getPrimaryLocalR2Dir(), "loi");
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
  const records: LoiRecord[] = [];
  for (const name of entries) {
    if (!name.endsWith(".json")) continue;
    try {
      const raw = await readFile(path.join(dir, name), "utf8");
      const parsed = JSON.parse(raw) as LoiRecord;
      if (!orgId || parsed.orgId === orgId) {
        records.push(parsed);
      }
    } catch {
      continue;
    }
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
