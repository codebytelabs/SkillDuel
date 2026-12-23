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
  stageCount: z.number().int().positive().max(10).default(1),
});
export type IntegrityTelemetry = z.input<typeof IntegrityTelemetrySchema>;
export type ParsedIntegrityTelemetry = z.output<typeof IntegrityTelemetrySchema>;

export type IntegrityStatus = "verified" | "unrated";

export interface IntegrityBreakdownItem {
  code: string;
  label: string;
  delta: number; // negative penalty (e.g. -0.04) or 0 for clean check
  detail: string;
}

export interface IntegrityResult {
  integrityScore: number;
  status: IntegrityStatus;
  flags: string[];
  breakdown: IntegrityBreakdownItem[];
  threshold: number;
  explanation: string;
}

const LARGE_PASTE_CHARS = 80;
const HUGE_PASTE_CHARS = 180;
const MEDIUM_PASTE_CHARS = 30;
const POST_BLUR_PASTE_WINDOW_MS = 5_000;
const MIN_CADENCE_SAMPLES = 12;

function roundScore(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function clampScore(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return roundScore(clamped);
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
  const breakdown: IntegrityBreakdownItem[] = [];

  // 1. Tab focus blur frequency and duration
  if (telemetry.tabBlurCount > 0) {
    const blurCountPenalty = roundScore(Math.min(0.28, telemetry.tabBlurCount * 0.04));
    score -= blurCountPenalty;
    const blurCode =
      telemetry.tabBlurCount >= 3 ? "EXCESSIVE_TAB_BLURS" : "TAB_BLUR_DETECTED";
    flags.push(blurCode);
    breakdown.push({
      code: blurCode,
      label: "Tab Focus",
      delta: -blurCountPenalty,
      detail: `${telemetry.tabBlurCount} tab ${telemetry.tabBlurCount === 1 ? "switch" : "switches"} detected (-${blurCountPenalty.toFixed(2)})`,
    });
  }
  if (telemetry.tabBlurTotalMs > 5_000) {
    const excessRatio = (telemetry.tabBlurTotalMs - 5_000) / 30_000;
    const durationPenalty = roundScore(Math.min(0.16, excessRatio * 0.16));
    score -= durationPenalty;
    flags.push("EXTENDED_TAB_BLUR_DURATION");
    breakdown.push({
      code: "EXTENDED_TAB_BLUR_DURATION",
      label: "Focus Away Duration",
      delta: -durationPenalty,
      detail: `Tab unfocused for ${(telemetry.tabBlurTotalMs / 1000).toFixed(1)}s (-${durationPenalty.toFixed(2)})`,
    });
  }
  if (telemetry.tabBlurCount === 0 && telemetry.tabBlurTotalMs <= 5_000) {
    breakdown.push({
      code: "TAB_FOCUS_CLEAN",
      label: "Tab Focus",
      delta: 0,
      detail: "Zero tab switches detected",
    });
  }

  // 2. Paste bursts (heavily penalize large pastes, especially right after blur)
  let pastePenalty = 0;
  let sawLargePaste = false;
  let sawPostBlurLargePaste = false;
  let sawMediumPaste = false;
  let flaggedPasteCount = 0;
  let maxPasteChars = 0;

  for (const burst of telemetry.pasteBursts) {
    if (burst.chars >= LARGE_PASTE_CHARS) {
      sawLargePaste = true;
      flaggedPasteCount += 1;
      maxPasteChars = Math.max(maxPasteChars, burst.chars);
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
      flaggedPasteCount += 1;
      maxPasteChars = Math.max(maxPasteChars, burst.chars);
      pastePenalty += 0.05;
    }
  }

  if (pastePenalty > 0) {
    const appliedPastePenalty = roundScore(Math.min(0.65, pastePenalty));
    score -= appliedPastePenalty;
    let pasteCode = "MEDIUM_PASTE_BURST";
    let pasteDetail = `Medium paste detected (${flaggedPasteCount} ${flaggedPasteCount === 1 ? "burst" : "bursts"}, max ${maxPasteChars} chars, -${appliedPastePenalty.toFixed(2)})`;
    if (sawPostBlurLargePaste) {
      pasteCode = "POST_BLUR_LARGE_PASTE";
      pasteDetail = `Large paste after tab switch (${flaggedPasteCount} ${flaggedPasteCount === 1 ? "burst" : "bursts"}, max ${maxPasteChars} chars, -${appliedPastePenalty.toFixed(2)})`;
    } else if (sawLargePaste) {
      pasteCode = "LARGE_PASTE_BURST";
      pasteDetail = `Large paste detected (${flaggedPasteCount} ${flaggedPasteCount === 1 ? "burst" : "bursts"}, max ${maxPasteChars} chars, -${appliedPastePenalty.toFixed(2)})`;
    }
    flags.push(pasteCode);
    breakdown.push({
      code: pasteCode,
      label: "Paste Activity",
      delta: -appliedPastePenalty,
      detail: pasteDetail,
    });
  } else {
    breakdown.push({
      code: "PASTE_ACTIVITY_CLEAN",
      label: "Paste Activity",
      delta: 0,
      detail: "Zero large pastes detected",
    });
  }

  // 3. Keystroke cadence variance and typing speed
  if (telemetry.keystrokeIntervalsMs.length >= MIN_CADENCE_SAMPLES) {
    const stats = computeStats(telemetry.keystrokeIntervalsMs);
    const isInhumanlyUniform =
      stats.stdDev < 3 || stats.cv < 0.06 || stats.nearMedianRatio >= 0.85;
    const isSuperhumanSpeed = stats.mean > 0 && stats.mean < 18;

    if (isInhumanlyUniform) {
      score -= 0.32;
      flags.push("BOT_UNIFORM_KEYSTROKE_CADENCE");
      breakdown.push({
        code: "BOT_UNIFORM_KEYSTROKE_CADENCE",
        label: "Typing Cadence",
        delta: -0.32,
        detail: "Uniform keystroke intervals detected (-0.32)",
      });
    }

    if (isSuperhumanSpeed) {
      score -= 0.25;
      flags.push("SUPERHUMAN_TYPING_SPEED");
      breakdown.push({
        code: "SUPERHUMAN_TYPING_SPEED",
        label: "Typing Speed",
        delta: -0.25,
        detail: `Mean keystroke interval ${Math.round(stats.mean)}ms below 18ms floor (-0.25)`,
      });
    }

    if (!isInhumanlyUniform && !isSuperhumanSpeed) {
      breakdown.push({
        code: "TYPING_CADENCE_CLEAN",
        label: "Typing Cadence",
        delta: 0,
        detail: `Natural typing cadence (${telemetry.keystrokeIntervalsMs.length} samples)`,
      });
    }
  } else {
    breakdown.push({
      code: "TYPING_CADENCE_CLEAN",
      label: "Typing Cadence",
      delta: 0,
      detail:
        telemetry.keystrokeIntervalsMs.length > 0
          ? `Clean (${telemetry.keystrokeIntervalsMs.length} keystroke samples)`
          : "No typing cadence anomalies detected",
    });
  }

  // 4. Solve time floor relative to puzzle plausibility
  if (telemetry.solveMs < telemetry.minPlausibleSolveMs) {
    score -= 0.3;
    flags.push("SOLVE_BELOW_HUMAN_FLOOR");
    breakdown.push({
      code: "SOLVE_BELOW_HUMAN_FLOOR",
      label: "Solve Pacing",
      delta: -0.3,
      detail: `Solve time below ${(telemetry.minPlausibleSolveMs / 1000).toFixed(1)}s floor (-0.30)`,
    });
  } else {
    breakdown.push({
      code: "SOLVE_PACING_CLEAN",
      label: "Solve Pacing",
      delta: 0,
      detail: `Solve time ${(telemetry.solveMs / 1000).toFixed(1)}s meets plausibility floor`,
    });
  }

  // 5. Presence of arena-scoped rrweb DOM telemetry on live matches
  if (telemetry.isGhostReplay) {
    breakdown.push({
      code: "ARENA_TELEMETRY_GHOST",
      label: "Arena Telemetry",
      delta: 0,
      detail: "Ghost replay run (live telemetry exempt)",
    });
  } else if (telemetry.rrwebEventCount === 0) {
    score -= 0.25;
    flags.push("MISSING_RRWEB_TELEMETRY");
    breakdown.push({
      code: "MISSING_RRWEB_TELEMETRY",
      label: "Arena Telemetry",
      delta: -0.25,
      detail: "No arena telemetry events captured (-0.25)",
    });
  } else if (telemetry.rrwebEventCount < 3) {
    score -= 0.08;
    flags.push("SPARSE_RRWEB_TELEMETRY");
    breakdown.push({
      code: "SPARSE_RRWEB_TELEMETRY",
      label: "Arena Telemetry",
      delta: -0.08,
      detail: `Sparse arena telemetry (${telemetry.rrwebEventCount} events, -0.08)`,
    });
  } else {
    breakdown.push({
      code: "ARENA_TELEMETRY_CLEAN",
      label: "Arena Telemetry",
      delta: 0,
      detail: `Arena telemetry captured (${telemetry.rrwebEventCount} events)`,
    });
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
    breakdown,
    threshold: INTEGRITY_THRESHOLD,
    explanation,
  };
}
