import { getSqlClient } from "@skillduel/db";
import {
  DEFAULT_DISPLAY_ELO,
  DEFAULT_MU,
  DEFAULT_SIGMA,
  INTEGRITY_THRESHOLD,
  computeDivision,
  type ArenaSlug,
  type Division,
  type MatchMode,
} from "@skillduel/shared/domain";
import { deriveMatchOutcome, rateMatchPair, type MatchOutcome } from "./elo.js";

type SqlClient = ReturnType<typeof getSqlClient>;

export interface SettleParticipantInput {
  userId: string;
  isGhost?: boolean;
  rawScore: number;
  solveMs: number;
  stageSplitsMs?: number[];
  integrityScore: number;
  replayR2Key?: string | null;
}

export interface SettleMatchRatingsInput {
  matchId: string;
  arenaSlug: ArenaSlug;
  mode?: MatchMode;
  puzzleIds?: string[];
  players: [SettleParticipantInput, SettleParticipantInput];
  outcome?: MatchOutcome;
  sql?: SqlClient;
}

export interface SettledParticipantResult {
  userId: string;
  isGhost: boolean;
  integrityScore: number;
  muBefore: number;
  muAfter: number;
  sigmaBefore: number;
  sigmaAfter: number;
  displayEloBefore: number;
  displayEloAfter: number;
  eloDelta: number;
  division: Division;
  verifiedMatches: number;
  ratingMutated: boolean;
  replayR2Key: string | null;
}

export interface SettleMatchRatingsResult {
  matchId: string;
  arenaSlug: ArenaSlug;
  status: "verified" | "unrated";
  rated: boolean;
  isGhost: boolean;
  outcome: MatchOutcome;
  integrityThreshold: number;
  players: [SettledParticipantResult, SettledParticipantResult];
}

interface RawArenaRatingRow {
  user_id: string;
  arena_slug: string;
  mu: number;
  sigma: number;
  display_elo: number;
  division: string;
  verified_matches: number;
}

function defaultRow(userId: string, arenaSlug: ArenaSlug): RawArenaRatingRow {
  return {
    user_id: userId,
    arena_slug: arenaSlug,
    mu: DEFAULT_MU,
    sigma: DEFAULT_SIGMA,
    display_elo: DEFAULT_DISPLAY_ELO,
    division: computeDivision(DEFAULT_DISPLAY_ELO),
    verified_matches: 0,
  };
}

function toNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Settles a Duel inside a Postgres transaction using OpenSkill Bayesian updates.
 *
 * Invariants:
 * 1. If any non-ghost participant has `integrityScore < 0.80` (or `mode === "practice"`),
 *    the match settles as `unrated` with ZERO mutation to either player's
 *    `(mu, sigma, display_elo, verified_matches)`.
 * 2. When `isGhost: true`, the live player is rated against the ghost's frozen
 *    `(mu, sigma)` without mutating the ghost template's `arena_ratings` row.
 */
export async function settleMatchRatings(
  input: SettleMatchRatingsInput
): Promise<SettleMatchRatingsResult> {
  const [pA, pB] = input.players;
  if (pA.userId === pB.userId) {
    throw new Error("Match participants must have distinct userId values.");
  }

  const mode: MatchMode = input.mode ?? "ranked-1v1";
  const puzzleIds = input.puzzleIds ?? [];
  const isGhostMatch = Boolean(pA.isGhost || pB.isGhost);
  const outcome =
    input.outcome ??
    deriveMatchOutcome(
      { rawScore: pA.rawScore, solveMs: pA.solveMs },
      { rawScore: pB.rawScore, solveMs: pB.solveMs }
    );

  const failedIntegrity =
    (!pA.isGhost && pA.integrityScore < INTEGRITY_THRESHOLD) ||
    (!pB.isGhost && pB.integrityScore < INTEGRITY_THRESHOLD);
  const isRated = mode !== "practice" && !failedIntegrity;
  const dbStatus = isRated ? "completed" : "unrated";
  const sql = input.sql ?? getSqlClient();

  return await sql.begin(async (tx) => {
    const q = tx as unknown as SqlClient;

    // 1. Ensure parent match row exists and transition to final status.
    await q`
      INSERT INTO matches (id, arena_slug, mode, puzzle_ids, started_at, status)
      VALUES (
        ${input.matchId},
        ${input.arenaSlug},
        ${mode},
        ${JSON.stringify(puzzleIds)}::jsonb,
        NOW(),
        'settling'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    // 2. Load current ratings locked in deterministic UUID order to prevent deadlocks.
    const orderedIds = [pA.userId, pB.userId].sort();
    const existingRows = await q<RawArenaRatingRow[]>`
      SELECT user_id, arena_slug, mu, sigma, display_elo, division, verified_matches
      FROM arena_ratings
      WHERE arena_slug = ${input.arenaSlug}
        AND user_id IN (${orderedIds[0]!}, ${orderedIds[1]!})
      FOR UPDATE
    `;

    const rowMap = new Map<string, RawArenaRatingRow>();
    for (const row of existingRows) {
      rowMap.set(row.user_id, {
        ...row,
        mu: toNumber(row.mu, DEFAULT_MU),
        sigma: toNumber(row.sigma, DEFAULT_SIGMA),
        display_elo: Math.round(toNumber(row.display_elo, DEFAULT_DISPLAY_ELO)),
        verified_matches: Math.round(toNumber(row.verified_matches, 0)),
      });
    }

    const beforeA = rowMap.get(pA.userId) ?? defaultRow(pA.userId, input.arenaSlug);
    const beforeB = rowMap.get(pB.userId) ?? defaultRow(pB.userId, input.arenaSlug);

    let resultA: SettledParticipantResult;
    let resultB: SettledParticipantResult;

    if (!isRated) {
      resultA = {
        userId: pA.userId,
        isGhost: Boolean(pA.isGhost),
        integrityScore: pA.integrityScore,
        muBefore: beforeA.mu,
        muAfter: beforeA.mu,
        sigmaBefore: beforeA.sigma,
        sigmaAfter: beforeA.sigma,
        displayEloBefore: beforeA.display_elo,
        displayEloAfter: beforeA.display_elo,
        eloDelta: 0,
        division: computeDivision(beforeA.display_elo),
        verifiedMatches: beforeA.verified_matches,
        ratingMutated: false,
        replayR2Key: pA.replayR2Key ?? null,
      };
      resultB = {
        userId: pB.userId,
        isGhost: Boolean(pB.isGhost),
        integrityScore: pB.integrityScore,
        muBefore: beforeB.mu,
        muAfter: beforeB.mu,
        sigmaBefore: beforeB.sigma,
        sigmaAfter: beforeB.sigma,
        displayEloBefore: beforeB.display_elo,
        displayEloAfter: beforeB.display_elo,
        eloDelta: 0,
        division: computeDivision(beforeB.display_elo),
        verifiedMatches: beforeB.verified_matches,
        ratingMutated: false,
        replayR2Key: pB.replayR2Key ?? null,
      };
    } else {
      const updated = rateMatchPair(
        { mu: beforeA.mu, sigma: beforeA.sigma },
        { mu: beforeB.mu, sigma: beforeB.sigma },
        outcome
      );

      const mutatePlayer = async (
        participant: SettleParticipantInput,
        before: RawArenaRatingRow,
        after: typeof updated.playerA
      ): Promise<SettledParticipantResult> => {
        if (participant.isGhost) {
          // Verified Ghost templates remain frozen so replays never drift ratings.
          return {
            userId: participant.userId,
            isGhost: true,
            integrityScore: participant.integrityScore,
            muBefore: before.mu,
            muAfter: before.mu,
            sigmaBefore: before.sigma,
            sigmaAfter: before.sigma,
            displayEloBefore: before.display_elo,
            displayEloAfter: before.display_elo,
            eloDelta: 0,
            division: computeDivision(before.display_elo),
            verifiedMatches: before.verified_matches,
            ratingMutated: false,
            replayR2Key: participant.replayR2Key ?? null,
          };
        }

        const nextVerifiedMatches = before.verified_matches + 1;
        await q`
          INSERT INTO arena_ratings (
            user_id, arena_slug, mu, sigma, display_elo, division, verified_matches, updated_at
          )
          VALUES (
            ${participant.userId},
            ${input.arenaSlug},
            ${after.mu},
            ${after.sigma},
            ${after.displayElo},
            ${after.division},
            ${nextVerifiedMatches},
            NOW()
          )
          ON CONFLICT (user_id, arena_slug)
          DO UPDATE SET
            mu = EXCLUDED.mu,
            sigma = EXCLUDED.sigma,
            display_elo = EXCLUDED.display_elo,
            division = EXCLUDED.division,
            verified_matches = EXCLUDED.verified_matches,
            updated_at = NOW()
        `;

        return {
          userId: participant.userId,
          isGhost: false,
          integrityScore: participant.integrityScore,
          muBefore: before.mu,
          muAfter: after.mu,
          sigmaBefore: before.sigma,
          sigmaAfter: after.sigma,
          displayEloBefore: before.display_elo,
          displayEloAfter: after.displayElo,
          eloDelta: after.displayElo - before.display_elo,
          division: after.division,
          verifiedMatches: nextVerifiedMatches,
          ratingMutated: true,
          replayR2Key: participant.replayR2Key ?? null,
        };
      };

      resultA = await mutatePlayer(pA, beforeA, updated.playerA);
      resultB = await mutatePlayer(pB, beforeB, updated.playerB);
    }

    // 3. Upsert both match_participants records.
    const upsertParticipant = async (
      participant: SettleParticipantInput,
      settled: SettledParticipantResult
    ) => {
      await q`
        INSERT INTO match_participants (
          match_id,
          user_id,
          is_ghost,
          raw_score,
          solve_ms,
          stage_splits_ms,
          integrity_score,
          elo_before,
          elo_after,
          elo_delta,
          replay_r2_key,
          submitted_at
        )
        VALUES (
          ${input.matchId},
          ${participant.userId},
          ${settled.isGhost},
          ${Math.max(0, Math.round(participant.rawScore))},
          ${Math.max(0, Math.round(participant.solveMs))},
          ${JSON.stringify(participant.stageSplitsMs ?? [])}::jsonb,
          ${participant.integrityScore},
          ${settled.displayEloBefore},
          ${settled.displayEloAfter},
          ${settled.eloDelta},
          ${settled.replayR2Key},
          NOW()
        )
        ON CONFLICT (match_id, user_id)
        DO UPDATE SET
          is_ghost = EXCLUDED.is_ghost,
          raw_score = EXCLUDED.raw_score,
          solve_ms = EXCLUDED.solve_ms,
          stage_splits_ms = EXCLUDED.stage_splits_ms,
          integrity_score = EXCLUDED.integrity_score,
          elo_before = EXCLUDED.elo_before,
          elo_after = EXCLUDED.elo_after,
          elo_delta = EXCLUDED.elo_delta,
          replay_r2_key = EXCLUDED.replay_r2_key,
          submitted_at = NOW()
      `;
    };

    await upsertParticipant(pA, resultA);
    await upsertParticipant(pB, resultB);

    // 4. Mark match finished.
    await q`
      UPDATE matches
      SET status = ${dbStatus}, ended_at = NOW()
      WHERE id = ${input.matchId}
    `;

    return {
      matchId: input.matchId,
      arenaSlug: input.arenaSlug,
      status: isRated ? "verified" : "unrated",
      rated: isRated,
      isGhost: isGhostMatch,
      outcome,
      integrityThreshold: INTEGRITY_THRESHOLD,
      players: [resultA, resultB],
    };
  }) as unknown as SettleMatchRatingsResult;
}
