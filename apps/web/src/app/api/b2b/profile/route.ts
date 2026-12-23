import { NextResponse } from "next/server";
import { z } from "zod";
import { getSqlClient } from "@skillduel/db";
import {
  UUID_REGEX,
  derivePseudonym,
  getAuthenticatedUser,
  readCandidateProfilePrefs,
  writeCandidateProfilePrefs,
} from "../_lib";

export const dynamic = "force-dynamic";

const UpdateProfileSchema = z.object({
  openToIntros: z.boolean(),
  minCompBand: z.string().trim().min(3).max(80),
  preferredRoles: z.string().trim().min(2).max(240),
  pinnedMatchIds: z.array(z.string().regex(UUID_REGEX)).max(6).optional(),
});

export async function GET(request: Request): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const sql = getSqlClient();
  const profileRows = await sql<
    Array<{
      user_id: string;
      open_to_intros: boolean;
      min_comp_band: string;
      preferred_roles: string;
      proctored_verified: boolean;
      pseudonym: string;
      updated_at: Date;
    }>
  >`
    SELECT
      user_id,
      open_to_intros,
      min_comp_band,
      preferred_roles,
      proctored_verified,
      pseudonym,
      updated_at
    FROM talent_profiles
    WHERE user_id = ${user.id}
    LIMIT 1
  `;

  const matches = await sql<
    Array<{
      match_id: string;
      arena_slug: string;
      arena_title: string;
      solve_ms: number;
      integrity_score: number;
      elo_before: number | null;
      elo_after: number | null;
      replay_r2_key: string | null;
      is_ghost: boolean;
      submitted_at: Date | null;
    }>
  >`
    SELECT
      mp.match_id,
      m.arena_slug,
      a.title AS arena_title,
      mp.solve_ms,
      mp.integrity_score,
      mp.elo_before,
      mp.elo_after,
      mp.replay_r2_key,
      mp.is_ghost,
      mp.submitted_at
    FROM match_participants mp
    INNER JOIN matches m ON m.id = mp.match_id
    INNER JOIN arenas a ON a.slug = m.arena_slug
    WHERE mp.user_id = ${user.id}
      AND mp.integrity_score >= 0.80
    ORDER BY mp.submitted_at DESC NULLS LAST, mp.solve_ms ASC
    LIMIT 12
  `;

  const prefs = await readCandidateProfilePrefs(user.id);
  const row = profileRows[0];

  return NextResponse.json({
    profile: row
      ? {
          userId: row.user_id,
          openToIntros: row.open_to_intros,
          minCompBand: row.min_comp_band,
          preferredRoles: row.preferred_roles,
          proctoredVerified: row.proctored_verified,
          pseudonym: row.pseudonym,
          pinnedMatchIds: prefs.pinnedMatchIds,
          updatedAt: row.updated_at,
        }
      : {
          userId: user.id,
          openToIntros: false,
          minCompBand: "$150k-$180k",
          preferredRoles: "Software Engineer",
          proctoredVerified: false,
          pseudonym: derivePseudonym(user.id),
          pinnedMatchIds: prefs.pinnedMatchIds,
          updatedAt: null,
        },
    replays: matches.map((m) => ({
      matchId: m.match_id,
      arenaSlug: m.arena_slug,
      arenaTitle: m.arena_title,
      solveMs: m.solve_ms,
      integrityScore: m.integrity_score,
      elo: m.elo_after ?? m.elo_before ?? null,
      hasReplay: Boolean(m.replay_r2_key),
      isGhost: m.is_ghost,
      pinned: prefs.pinnedMatchIds.includes(m.match_id),
      submittedAt: m.submitted_at,
    })),
  });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid talent profile payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const sql = getSqlClient();
  const pseudonym = derivePseudonym(user.id);

  const upserted = await sql<
    Array<{
      user_id: string;
      open_to_intros: boolean;
      min_comp_band: string;
      preferred_roles: string;
      proctored_verified: boolean;
      pseudonym: string;
      updated_at: Date;
    }>
  >`
    INSERT INTO talent_profiles (
      user_id,
      open_to_intros,
      min_comp_band,
      preferred_roles,
      proctored_verified,
      pseudonym,
      updated_at
    )
    VALUES (
      ${user.id},
      ${parsed.data.openToIntros},
      ${parsed.data.minCompBand},
      ${parsed.data.preferredRoles},
      false,
      ${pseudonym},
      NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      open_to_intros = EXCLUDED.open_to_intros,
      min_comp_band = EXCLUDED.min_comp_band,
      preferred_roles = EXCLUDED.preferred_roles,
      updated_at = NOW()
    RETURNING
      user_id,
      open_to_intros,
      min_comp_band,
      preferred_roles,
      proctored_verified,
      pseudonym,
      updated_at
  `;

  let pinnedMatchIds: string[];
  if (parsed.data.pinnedMatchIds) {
    // Only allow pinning match IDs owned by this authenticated user.
    const ownedRows = await sql<Array<{ match_id: string }>>`
      SELECT match_id
      FROM match_participants
      WHERE user_id = ${user.id}
    `;
    const ownedSet = new Set(ownedRows.map((r) => r.match_id));
    const filtered = parsed.data.pinnedMatchIds.filter((id) => ownedSet.has(id));
    const saved = await writeCandidateProfilePrefs(user.id, filtered);
    pinnedMatchIds = saved.pinnedMatchIds;
  } else {
    const current = await readCandidateProfilePrefs(user.id);
    pinnedMatchIds = current.pinnedMatchIds;
  }

  const row = upserted[0];
  return NextResponse.json({
    profile: {
      userId: row.user_id,
      openToIntros: row.open_to_intros,
      minCompBand: row.min_comp_band,
      preferredRoles: row.preferred_roles,
      proctoredVerified: row.proctored_verified,
      pseudonym: row.pseudonym,
      pinnedMatchIds,
      updatedAt: row.updated_at,
    },
  });
}
