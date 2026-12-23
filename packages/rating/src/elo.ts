import { ordinal, rate, rating, type Rating } from "openskill";
import {
  DEFAULT_DISPLAY_ELO,
  DEFAULT_MU,
  DEFAULT_SIGMA,
  computeDivision,
  type Division,
} from "@skillduel/shared/domain";

export const ELO_SCALE = 25;
export const MIN_DISPLAY_ELO = 100;
export const MAX_DISPLAY_ELO = 4000;

export interface RatingSnapshot {
  mu: number;
  sigma: number;
  displayElo: number;
  division: Division;
}

export type MatchOutcome = "player_a_win" | "player_b_win" | "draw";

/**
 * Returns the baseline OpenSkill rating tuple `(mu=25, sigma=25/3)` which maps
 * to Display Elo `1000` (`ordinal = 0`) and Division `Bronze`.
 */
export function createDefaultRating(): Rating {
  return rating({ mu: DEFAULT_MU, sigma: DEFAULT_SIGMA });
}

/**
 * Maps an OpenSkill Weng-Lin Bayesian `(mu, sigma)` tuple to an integer Display Elo.
 * Starting `(25, 8.333...)` has `ordinal = 0`, mapping to exact baseline `1000`.
 */
export function toDisplayElo(tuple: Pick<Rating, "mu" | "sigma">): number {
  const ord = ordinal({ mu: tuple.mu, sigma: tuple.sigma });
  const raw = Math.round(DEFAULT_DISPLAY_ELO + ord * ELO_SCALE);
  return Math.max(MIN_DISPLAY_ELO, Math.min(MAX_DISPLAY_ELO, raw));
}

export function toRatingSnapshot(tuple: Pick<Rating, "mu" | "sigma">): RatingSnapshot {
  const displayElo = toDisplayElo(tuple);
  return {
    mu: tuple.mu,
    sigma: tuple.sigma,
    displayElo,
    division: computeDivision(displayElo),
  };
}

/**
 * Derives deterministic 1v1 outcome from server-verified raw score (higher wins)
 * and solve time tiebreaker (faster wins).
 */
export function deriveMatchOutcome(
  playerA: { rawScore: number; solveMs: number },
  playerB: { rawScore: number; solveMs: number }
): MatchOutcome {
  if (playerA.rawScore !== playerB.rawScore) {
    return playerA.rawScore > playerB.rawScore ? "player_a_win" : "player_b_win";
  }
  if (playerA.solveMs !== playerB.solveMs) {
    return playerA.solveMs < playerB.solveMs ? "player_a_win" : "player_b_win";
  }
  return "draw";
}

/**
 * Computes updated OpenSkill `(mu, sigma)` snapshots for a 1v1 pair.
 * Pure function with zero DB side effects.
 */
export function rateMatchPair(
  playerA: Pick<Rating, "mu" | "sigma">,
  playerB: Pick<Rating, "mu" | "sigma">,
  outcome: MatchOutcome
): { playerA: RatingSnapshot; playerB: RatingSnapshot } {
  const rA = rating({ mu: playerA.mu, sigma: playerA.sigma });
  const rB = rating({ mu: playerB.mu, sigma: playerB.sigma });

  let nextA: Rating;
  let nextB: Rating;

  if (outcome === "player_a_win") {
    [[nextA], [nextB]] = rate([[rA], [rB]], { rank: [1, 2] });
  } else if (outcome === "player_b_win") {
    [[nextA], [nextB]] = rate([[rA], [rB]], { rank: [2, 1] });
  } else {
    [[nextA], [nextB]] = rate([[rA], [rB]], { rank: [1, 1] });
  }

  return {
    playerA: toRatingSnapshot(nextA),
    playerB: toRatingSnapshot(nextB),
  };
}
