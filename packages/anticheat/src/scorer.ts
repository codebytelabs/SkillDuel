import { z } from "zod";
import { INTEGRITY_THRESHOLD } from "@skillduel/shared/domain";

export { INTEGRITY_THRESHOLD };

export const PasteBurstSchema = z.object({
  chars: z.number().int().nonnegative(),
  elapsedFromBlurMs: z.number().finite().nonnegative().optional(),
  stageIndex: z.number().int().nonnegative(),
});
export type PasteBurst = z.infer<typeof PasteBurstSchema>;

export const IntegrityTelemetrySchema = z.object({
  tabBlurCount: z.number().int().nonnegative().default(0),
  tabBlurTotalMs: z.number().finite().nonnegative().default(0),
  pasteBursts: z.array(PasteBurstSchema).default([]),
  keystrokeIntervalsMs: z.array(z.number().finite().nonnegative()).default([]),
  solveMs: z.number().finite().nonnegative(),
  minPlausibleSolveMs: z.number().finite().positive().default(2_500),
  rrwebEventCount: z.number().int().nonnegative().default(0),
  isGhostReplay: z.boolean().default(false),
  stageCount: z.number().int().positive().max(5).default(1),
});
export type IntegrityTelemetry = z.input<typeof IntegrityTelemetrySchema>;
export type ParsedIntegrityTelemetry = z.output<typeof IntegrityTelemetrySchema>;

export type IntegrityStatus = "verified" | "unrated";

export interface IntegrityResult {
  integrityScore: number;
  status: IntegrityStatus;
  flags: string[];
  threshold: number;
  explanation: string;
}

const LARGE_PASTE_CHARS = 80;
const HUGE_PASTE_CHARS = 180;
const MEDIUM_PASTE_CHARS = 30;
const POST_BLUR_PASTE_WINDOW_MS = 5_000;
const MIN_CADENCE_SAMPLES = 12;

function clampScore(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return Math.round(clamped * 10_000) / 10_000;
}

function computeStats(samples: number[]): {
  mean: number;
  stdDev: number;
  cv: number;
  nearMedianRatio: number;
} {
  const n = samples.length;
  const mean = samples.reduce((acc, v) => acc + v, 0) / n;
  const variance = samples.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / Math.max(mean, 1);

  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
  const nearMedianCount = samples.filter((v) => Math.abs(v - median) <= 2).length;
  const nearMedianRatio = nearMedianCount / n;

  return { mean, stdDev, cv, nearMedianRatio };
}

/**
 * Computes a deterministic behavioral integrity score in `[0.0, 1.0]`.
 * Matches scoring below `0.80` settle calmly as `Unrated` without issuing
 * harsh first-offense bans or mutating opponent ratings.
 */
export function computeIntegrityScore(rawTelemetry: IntegrityTelemetry): IntegrityResult {
  const telemetry = IntegrityTelemetrySchema.parse(rawTelemetry);
  let score = 1.0;
  const flags: string[] = [];

  // 1. Tab focus blur frequency and duration
  if (telemetry.tabBlurCount > 0) {
    const blurCountPenalty = Math.min(0.28, telemetry.tabBlurCount * 0.04);
    score -= blurCountPenalty;
    flags.push(
      telemetry.tabBlurCount >= 3 ? "EXCESSIVE_TAB_BLURS" : "TAB_BLUR_DETECTED"
    );
  }
  if (telemetry.tabBlurTotalMs > 5_000) {
    const excessRatio = (telemetry.tabBlurTotalMs - 5_000) / 30_000;
    const durationPenalty = Math.min(0.16, excessRatio * 0.16);
    score -= durationPenalty;
    flags.push("EXTENDED_TAB_BLUR_DURATION");
  }

  // 2. Paste bursts (heavily penalize large pastes, especially right after blur)
  let pastePenalty = 0;
  let sawLargePaste = false;
  let sawPostBlurLargePaste = false;
  let sawMediumPaste = false;

  for (const burst of telemetry.pasteBursts) {
    if (burst.chars >= LARGE_PASTE_CHARS) {
      sawLargePaste = true;
      pastePenalty += 0.22;
      if (burst.chars >= HUGE_PASTE_CHARS) {
        pastePenalty += 0.08;
      }
      if (
        burst.elapsedFromBlurMs !== undefined &&
        burst.elapsedFromBlurMs <= POST_BLUR_PASTE_WINDOW_MS
      ) {
        sawPostBlurLargePaste = true;
        pastePenalty += 0.16;
      }
    } else if (burst.chars >= MEDIUM_PASTE_CHARS) {
      sawMediumPaste = true;
      pastePenalty += 0.05;
    }
  }

  if (pastePenalty > 0) {
    score -= Math.min(0.65, pastePenalty);
    if (sawPostBlurLargePaste) {
      flags.push("POST_BLUR_LARGE_PASTE");
    } else if (sawLargePaste) {
      flags.push("LARGE_PASTE_BURST");
    } else if (sawMediumPaste) {
      flags.push("MEDIUM_PASTE_BURST");
    }
  }

  // 3. Keystroke cadence variance and typing speed
  if (telemetry.keystrokeIntervalsMs.length >= MIN_CADENCE_SAMPLES) {
    const stats = computeStats(telemetry.keystrokeIntervalsMs);
    const isInhumanlyUniform =
      stats.stdDev < 3 || stats.cv < 0.06 || stats.nearMedianRatio >= 0.85;

    if (isInhumanlyUniform) {
      score -= 0.32;
      flags.push("BOT_UNIFORM_KEYSTROKE_CADENCE");
    }

    if (stats.mean > 0 && stats.mean < 18) {
      score -= 0.25;
      flags.push("SUPERHUMAN_TYPING_SPEED");
    }
  }

  // 4. Solve time floor relative to puzzle plausibility
  if (telemetry.solveMs < telemetry.minPlausibleSolveMs) {
    score -= 0.3;
    flags.push("SOLVE_BELOW_HUMAN_FLOOR");
  }

  // 5. Presence of arena-scoped rrweb DOM telemetry on live matches
  if (!telemetry.isGhostReplay) {
    if (telemetry.rrwebEventCount === 0) {
      score -= 0.25;
      flags.push("MISSING_RRWEB_TELEMETRY");
    } else if (telemetry.rrwebEventCount < 3) {
      score -= 0.08;
      flags.push("SPARSE_RRWEB_TELEMETRY");
    }
  }

  const integrityScore = clampScore(score);
  const status: IntegrityStatus =
    integrityScore >= INTEGRITY_THRESHOLD ? "verified" : "unrated";

  const explanation =
    status === "verified"
      ? "Integrity check passed. This Duel is eligible for ranked OpenSkill rating updates."
      : "This Duel settled as Unrated because automated telemetry checks flagged unusual input or focus patterns. No account penalty was applied, and opponent ratings were left unchanged.";

  return {
    integrityScore,
    status,
    flags,
    threshold: INTEGRITY_THRESHOLD,
    explanation,
  };
}
