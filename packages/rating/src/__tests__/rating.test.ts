import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, onTestFailed } from "vitest";
import { closeDb, getSqlClient } from "@skillduel/db";
import { DEFAULT_DISPLAY_ELO, DEFAULT_MU, DEFAULT_SIGMA, computeDivision } from "@skillduel/shared/domain";
import {
  createDefaultRating,
  deriveMatchOutcome,
  rateMatchPair,
  settleMatchRatings,
  toDisplayElo,
} from "../index.js";

const sql = getSqlClient();
const createdUserIds: string[] = [];
const createdMatchIds: string[] = [];
let failedTests = 0;

beforeEach(() => {
  onTestFailed(() => {
    failedTests += 1;
  });
});

async function createTempUser(label: string): Promise<string> {
  const id = crypto.randomUUID();
  const suffix = id.slice(0, 8);
  await sql`
    INSERT INTO users (id, handle, email, name, plan_tier, role)
    VALUES (
      ${id},
      ${`test_${label}_${suffix}`},
      ${`test_${label}_${suffix}@skillduel.local`},
      ${`Test ${label}`},
      'free',
      'player'
    )
  `;
  createdUserIds.push(id);
  return id;
}

describe("openskill display elo mapping", () => {
  it("maps default (mu=25, sigma=8.333) to exact Display Elo 1000 and Bronze", () => {
    const start = createDefaultRating();
    const elo = toDisplayElo(start);
    expect(elo).toBe(DEFAULT_DISPLAY_ELO);
    expect(computeDivision(elo)).toBe("Bronze");
  });

  it("maps all 6 divisions cleanly", () => {
    expect(computeDivision(1000)).toBe("Bronze");
    expect(computeDivision(1050)).toBe("Silver");
    expect(computeDivision(1250)).toBe("Gold");
    expect(computeDivision(1500)).toBe("Platinum");
    expect(computeDivision(1750)).toBe("Master");
    expect(computeDivision(2000)).toBe("Champion");
  });

  it("converges provisional high-sigma ratings faster than veteran low-sigma ratings", () => {
    const provisional = rateMatchPair(
      { mu: DEFAULT_MU, sigma: DEFAULT_SIGMA },
      { mu: DEFAULT_MU, sigma: DEFAULT_SIGMA },
      "player_a_win"
    );
    const veteran = rateMatchPair(
      { mu: 25, sigma: 2.5 },
      { mu: 25, sigma: 2.5 },
      "player_a_win"
    );

    const provMuShift = provisional.playerA.mu - DEFAULT_MU;
    const vetMuShift = veteran.playerA.mu - 25;
    expect(provMuShift).toBeGreaterThan(vetMuShift * 3);
    expect(provisional.playerA.displayElo).toBeGreaterThan(DEFAULT_DISPLAY_ELO);
    expect(provisional.playerB.displayElo).toBeLessThan(DEFAULT_DISPLAY_ELO);
    expect(provisional.playerA.sigma).toBeLessThan(DEFAULT_SIGMA);
  });

  it("derives outcome from rawScore then solveMs tiebreaker", () => {
    expect(
      deriveMatchOutcome({ rawScore: 300, solveMs: 60_000 }, { rawScore: 200, solveMs: 10_000 })
    ).toBe("player_a_win");
    expect(
      deriveMatchOutcome({ rawScore: 300, solveMs: 32_000 }, { rawScore: 300, solveMs: 41_000 })
    ).toBe("player_a_win");
    expect(
      deriveMatchOutcome({ rawScore: 300, solveMs: 50_000 }, { rawScore: 300, solveMs: 40_000 })
    ).toBe("player_b_win");
    expect(
      deriveMatchOutcome({ rawScore: 300, solveMs: 40_000 }, { rawScore: 300, solveMs: 40_000 })
    ).toBe("draw");
  });
});

describe("postgres transactional match settlement", () => {
  beforeAll(async () => {
    await sql`SELECT 1`;
  });

  afterAll(async () => {
    if (createdMatchIds.length > 0) {
      for (const id of createdMatchIds) {
        await sql`DELETE FROM matches WHERE id = ${id}`;
      }
    }
    if (createdUserIds.length > 0) {
      for (const id of createdUserIds) {
        await sql`DELETE FROM users WHERE id = ${id}`;
      }
    }
    await closeDb();
    if (failedTests === 0) {
      console.log("ANTICHEAT_RATING_PASSED");
    }
  });

  it("settles a clean 1v1 Duel and persists updated mu, sigma, display_elo, division, verified_matches, and replay_r2_key", async () => {
    const winnerId = await createTempUser("winner");
    const loserId = await createTempUser("loser");
    const matchId = crypto.randomUUID();
    createdMatchIds.push(matchId);
    const replayKey = `replays/${matchId}.json.gz`;

    const result = await settleMatchRatings({
      matchId,
      arenaSlug: "sql-speedrun",
      players: [
        {
          userId: winnerId,
          rawScore: 300,
          solveMs: 28_000,
          stageSplitsMs: [9_000, 10_000, 9_000],
          integrityScore: 0.96,
          replayR2Key: replayKey,
        },
        {
          userId: loserId,
          rawScore: 200,
          solveMs: 45_000,
          stageSplitsMs: [15_000, 30_000],
          integrityScore: 0.94,
          replayR2Key: null,
        },
      ],
    });

    expect(result.status).toBe("verified");
    expect(result.rated).toBe(true);
    expect(result.isGhost).toBe(false);
    expect(result.outcome).toBe("player_a_win");
    expect(result.players[0].displayEloAfter).toBeGreaterThan(DEFAULT_DISPLAY_ELO);
    expect(result.players[0].eloDelta).toBeGreaterThan(0);
    expect(result.players[0].verifiedMatches).toBe(1);
    expect(result.players[0].ratingMutated).toBe(true);
    expect(result.players[1].displayEloAfter).toBeLessThan(DEFAULT_DISPLAY_ELO);
    expect(result.players[1].eloDelta).toBeLessThan(0);
    expect(result.players[1].verifiedMatches).toBe(1);

    const dbRatings = await sql<
      Array<{ user_id: string; mu: number; sigma: number; display_elo: number; division: string; verified_matches: number }>
    >`
      SELECT user_id, mu, sigma, display_elo, division, verified_matches
      FROM arena_ratings
      WHERE arena_slug = 'sql-speedrun' AND user_id IN (${winnerId}, ${loserId})
    `;
    expect(dbRatings).toHaveLength(2);
    const winnerRow = dbRatings.find((r) => r.user_id === winnerId)!;
    expect(winnerRow.display_elo).toBe(result.players[0].displayEloAfter);
    expect(winnerRow.division).toBe(result.players[0].division);
    expect(winnerRow.verified_matches).toBe(1);

    const [participantRow] = await sql<Array<{ replay_r2_key: string | null }>>`
      SELECT replay_r2_key FROM match_participants
      WHERE match_id = ${matchId} AND user_id = ${winnerId}
    `;
    expect(participantRow?.replay_r2_key).toBe(replayKey);
  });

  it("rates live player against Verified Ghost without mutating the ghost template row", async () => {
    const playerId = await createTempUser("liveplayer");
    const ghostId = await createTempUser("ghost");
    const matchId = crypto.randomUUID();
    createdMatchIds.push(matchId);

    const frozenMu = 27.5;
    const frozenSigma = 4.2;
    const frozenElo = toDisplayElo({ mu: frozenMu, sigma: frozenSigma });
    await sql`
      INSERT INTO arena_ratings (user_id, arena_slug, mu, sigma, display_elo, division, verified_matches)
      VALUES (
        ${ghostId},
        'bug-hunt',
        ${frozenMu},
        ${frozenSigma},
        ${frozenElo},
        ${computeDivision(frozenElo)},
        14
      )
    `;

    const result = await settleMatchRatings({
      matchId,
      arenaSlug: "bug-hunt",
      players: [
        {
          userId: playerId,
          isGhost: false,
          rawScore: 300,
          solveMs: 31_000,
          integrityScore: 0.95,
          replayR2Key: `replays/${matchId}.json.gz`,
        },
        {
          userId: ghostId,
          isGhost: true,
          rawScore: 300,
          solveMs: 42_000,
          integrityScore: 0.97,
        },
      ],
    });

    expect(result.status).toBe("verified");
    expect(result.isGhost).toBe(true);
    expect(result.players[0].ratingMutated).toBe(true);
    expect(result.players[0].displayEloAfter).toBeGreaterThan(DEFAULT_DISPLAY_ELO);
    expect(result.players[1].isGhost).toBe(true);
    expect(result.players[1].ratingMutated).toBe(false);
    expect(result.players[1].eloDelta).toBe(0);

    const [ghostAfter] = await sql<
      Array<{ mu: number; sigma: number; display_elo: number; verified_matches: number }>
    >`
      SELECT mu, sigma, display_elo, verified_matches
      FROM arena_ratings
      WHERE user_id = ${ghostId} AND arena_slug = 'bug-hunt'
    `;
    expect(ghostAfter!.mu).toBeCloseTo(frozenMu, 6);
    expect(ghostAfter!.sigma).toBeCloseTo(frozenSigma, 6);
    expect(ghostAfter!.display_elo).toBe(frozenElo);
    expect(ghostAfter!.verified_matches).toBe(14);
  });

  it("CRITICAL: integrityScore = 0.62 settles Unrated with ZERO mutation to opponent mu/sigma/display_elo", async () => {
    const flaggedId = await createTempUser("flagged");
    const opponentId = await createTempUser("opponent");
    const matchId = crypto.randomUUID();
    createdMatchIds.push(matchId);

    const oppMu = 28.4;
    const oppSigma = 5.1;
    const oppElo = toDisplayElo({ mu: oppMu, sigma: oppSigma });
    const oppVerified = 9;

    await sql`
      INSERT INTO arena_ratings (user_id, arena_slug, mu, sigma, display_elo, division, verified_matches)
      VALUES (
        ${opponentId},
        'sql-speedrun',
        ${oppMu},
        ${oppSigma},
        ${oppElo},
        ${computeDivision(oppElo)},
        ${oppVerified}
      )
    `;

    const result = await settleMatchRatings({
      matchId,
      arenaSlug: "sql-speedrun",
      players: [
        {
          userId: flaggedId,
          rawScore: 300,
          solveMs: 12_000,
          integrityScore: 0.62,
          replayR2Key: `replays/${matchId}.json.gz`,
        },
        {
          userId: opponentId,
          rawScore: 200,
          solveMs: 49_000,
          integrityScore: 0.96,
        },
      ],
    });

    expect(result.status).toBe("unrated");
    expect(result.rated).toBe(false);
    expect(result.players[0].ratingMutated).toBe(false);
    expect(result.players[0].eloDelta).toBe(0);
    expect(result.players[1].ratingMutated).toBe(false);
    expect(result.players[1].eloDelta).toBe(0);
    expect(result.players[1].displayEloBefore).toBe(oppElo);
    expect(result.players[1].displayEloAfter).toBe(oppElo);

    const [oppAfter] = await sql<
      Array<{ mu: number; sigma: number; display_elo: number; verified_matches: number }>
    >`
      SELECT mu, sigma, display_elo, verified_matches
      FROM arena_ratings
      WHERE user_id = ${opponentId} AND arena_slug = 'sql-speedrun'
    `;
    expect(oppAfter!.mu).toBeCloseTo(oppMu, 6);
    expect(oppAfter!.sigma).toBeCloseTo(oppSigma, 6);
    expect(oppAfter!.display_elo).toBe(oppElo);
    expect(oppAfter!.verified_matches).toBe(oppVerified);

    const flaggedRows = await sql<Array<{ user_id: string }>>`
      SELECT user_id FROM arena_ratings
      WHERE user_id = ${flaggedId} AND arena_slug = 'sql-speedrun'
    `;
    expect(flaggedRows).toHaveLength(0);

    const [matchRow] = await sql<Array<{ status: string }>>`
      SELECT status FROM matches WHERE id = ${matchId}
    `;
    expect(matchRow?.status).toBe("unrated");
  });

  it("rejects duplicate userId in a 1v1 match settlement", async () => {
    const id = crypto.randomUUID();
    await expect(
      settleMatchRatings({
        matchId: crypto.randomUUID(),
        arenaSlug: "sql-speedrun",
        players: [
          { userId: id, rawScore: 100, solveMs: 10_000, integrityScore: 1 },
          { userId: id, rawScore: 100, solveMs: 10_000, integrityScore: 1 },
        ],
      })
    ).rejects.toThrow(/distinct userId/);
  });
});
