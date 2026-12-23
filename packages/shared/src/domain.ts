import { z } from "zod";

export const ARENA_SLUGS = ["bug-hunt", "sql-speedrun", "ai-vs-real"] as const;
export const ArenaSlugSchema = z.enum(ARENA_SLUGS);
export type ArenaSlug = z.infer<typeof ArenaSlugSchema>;

export const RUNTIME_TYPES = ["js-worker", "pglite-wasm", "forensics-media"] as const;
export const RuntimeTypeSchema = z.enum(RUNTIME_TYPES);
export type RuntimeType = z.infer<typeof RuntimeTypeSchema>;

export const DIVISIONS = [
  "Bronze",
  "Silver",
  "Gold",
  "Platinum",
  "Master",
  "Champion",
] as const;
export const DivisionSchema = z.enum(DIVISIONS);
export type Division = z.infer<typeof DivisionSchema>;

export const PLAN_TIERS = ["free", "pro", "b2b_starter", "b2b_growth"] as const;
export const PlanTierSchema = z.enum(PLAN_TIERS);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const MATCH_MODES = ["ranked-1v1", "daily-global", "practice"] as const;
export const MatchModeSchema = z.enum(MATCH_MODES);
export type MatchMode = z.infer<typeof MatchModeSchema>;

export const MATCH_STATUSES = [
  "queued",
  "active",
  "settling",
  "completed",
  "unrated",
  "abandoned",
] as const;
export const MatchStatusSchema = z.enum(MATCH_STATUSES);
export type MatchStatus = z.infer<typeof MatchStatusSchema>;

export const SIGNATURE_ALGS = ["Ed25519", "Ed25519+ML-DSA-65-preview"] as const;
export const SignatureAlgSchema = z.enum(SIGNATURE_ALGS);
export type SignatureAlg = z.infer<typeof SignatureAlgSchema>;

export const SCOUT_INTRO_STATUSES = ["pending", "accepted", "declined", "withdrawn"] as const;
export const ScoutIntroStatusSchema = z.enum(SCOUT_INTRO_STATUSES);
export type ScoutIntroStatus = z.infer<typeof ScoutIntroStatusSchema>;

export const GHOST_FALLBACK_MS = 8_000;
export const GHOST_ELO_BAND = 150;
export const INTEGRITY_THRESHOLD = 0.8;
export const DEFAULT_DISPLAY_ELO = 1000;
export const DEFAULT_MU = 25;
export const DEFAULT_SIGMA = 25 / 3;
export const DISCONNECT_GRACE_MS = 15_000;

export function computeDivision(displayElo: number): Division {
  if (displayElo >= 2000) return "Champion";
  if (displayElo >= 1750) return "Master";
  if (displayElo >= 1500) return "Platinum";
  if (displayElo >= 1250) return "Gold";
  if (displayElo >= 1050) return "Silver";
  return "Bronze";
}

export const ArenaSchema = z.object({
  slug: ArenaSlugSchema,
  title: z.string().min(1),
  runtime_type: RuntimeTypeSchema,
  duration_sec: z.number().int().min(90).max(180),
  active: z.boolean(),
});
export type Arena = z.infer<typeof ArenaSchema>;

export const StageSchema = z.object({
  stage_order: z.number().int().min(1).max(3),
  puzzle_id: z.string().uuid(),
  expected_hash: z.string().regex(/^[a-f0-9]{64}$/),
  solve_ms: z.number().int().nonnegative(),
  passed: z.boolean(),
});
export type Stage = z.infer<typeof StageSchema>;

export const BugHuntPayloadSchema = z.object({
  kind: z.literal("bug-hunt"),
  language: z.literal("javascript"),
  entry_fn: z.string().min(1),
  buggy_code: z.string().min(1),
  reference_solution: z.string().min(1),
  test_cases: z.array(
    z.object({
      name: z.string().min(1),
      args: z.array(z.unknown()),
      expected: z.unknown(),
    })
  ).min(1),
});

export const SqlSpeedrunPayloadSchema = z.object({
  kind: z.literal("sql-speedrun"),
  schema_sql: z.string().min(1),
  seed_sql: z.string().min(1),
  starter_sql: z.string().min(1),
  reference_sql: z.string().min(1),
  expected_columns: z.array(z.string().min(1)).min(1),
  expected_rows: z.array(z.record(z.unknown())),
});

export const ForensicsPayloadSchema = z.object({
  kind: z.literal("ai-vs-real"),
  media_url: z.string().min(1),
  media_type: z.enum(["image", "audio", "profile"]),
  label: z.enum(["real", "synthetic"]),
  artifact_hint: z.string().min(1),
  artifact_region: z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    radius: z.number().positive().max(0.5),
  }),
  round_time_ms: z.number().int().positive().default(12_000),
});

export const PuzzlePayloadSchema = z.discriminatedUnion("kind", [
  BugHuntPayloadSchema,
  SqlSpeedrunPayloadSchema,
  ForensicsPayloadSchema,
]);
export type PuzzlePayload = z.infer<typeof PuzzlePayloadSchema>;

export const PuzzleSchema = z.object({
  id: z.string().uuid(),
  arena_slug: ArenaSlugSchema,
  slug: z.string().min(1),
  title: z.string().min(1),
  difficulty_band: z.number().int().min(1).max(5),
  stage_order: z.number().int().min(1).max(5),
  prompt_markdown: z.string().min(1),
  payload_encrypted: PuzzlePayloadSchema,
  expected_hash: z.string().regex(/^[a-f0-9]{64}$/),
  retired: z.boolean(),
});
export type Puzzle = z.infer<typeof PuzzleSchema>;

export const GhostEventSchema = z.object({
  t_ms: z.number().int().nonnegative(),
  stage: z.number().int().min(1).max(5),
  type: z.enum(["stage_start", "checkpoint", "stage_pass", "duel_finish"]),
  progress_pct: z.number().min(0).max(100),
});
export type GhostEvent = z.infer<typeof GhostEventSchema>;

export const VerifiedGhostSchema = z.object({
  match_id: z.string().uuid(),
  user_id: z.string().uuid(),
  arena_slug: ArenaSlugSchema,
  display_elo: z.number().int().min(100).max(4000),
  division: DivisionSchema,
  is_ghost: z.literal(true),
  disclosure: z.string().min(1),
  integrity_score: z.number().min(INTEGRITY_THRESHOLD).max(1),
  solve_ms: z.number().int().positive(),
  stage_splits_ms: z.array(z.number().int().nonnegative()).min(1),
  events: z.array(GhostEventSchema).min(2),
});
export type VerifiedGhost = z.infer<typeof VerifiedGhostSchema>;

export const ArenaRatingSchema = z.object({
  user_id: z.string().uuid(),
  arena_slug: ArenaSlugSchema,
  mu: z.number().finite(),
  sigma: z.number().positive(),
  display_elo: z.number().int().min(100).max(4000),
  division: DivisionSchema,
  verified_matches: z.number().int().nonnegative(),
});
export type ArenaRating = z.infer<typeof ArenaRatingSchema>;

export const MatchParticipantSchema = z.object({
  match_id: z.string().uuid(),
  user_id: z.string().uuid(),
  is_ghost: z.boolean(),
  raw_score: z.number().int().nonnegative(),
  solve_ms: z.number().int().nonnegative(),
  stage_splits_ms: z.array(z.number().int().nonnegative()),
  integrity_score: z.number().min(0).max(1),
  elo_before: z.number().int().optional(),
  elo_after: z.number().int().optional(),
  elo_delta: z.number().int().optional(),
  replay_r2_key: z.string().nullable(),
});
export type MatchParticipant = z.infer<typeof MatchParticipantSchema>;

export const MatchProofReceiptSchema = z.object({
  match_id: z.string().uuid(),
  arena: ArenaSlugSchema,
  expected_hash: z.string().regex(/^[a-f0-9]{64}$/),
  solve_ms: z.number().int().nonnegative(),
  elo_delta: z.number().int(),
  integrity_score: z.number().min(0).max(1),
  stage_splits_ms: z.array(z.number().int().nonnegative()).optional(),
  rated: z.boolean(),
  signature_alg: SignatureAlgSchema,
  receipt_hash: z.string().regex(/^[a-f0-9]{64}$/),
  signature_b64: z.string().min(1),
  public_key_b64: z.string().min(1).optional(),
  pq_preview_disclosure: z.string().optional(),
  signed_at: z.string().datetime(),
});
export type MatchProofReceipt = z.infer<typeof MatchProofReceiptSchema>;

export const TalentProfileSchema = z.object({
  user_id: z.string().uuid(),
  open_to_intros: z.boolean(),
  min_comp_band: z.string().min(1),
  preferred_roles: z.string().min(1),
  proctored_verified: z.boolean(),
  pseudonym: z.string().min(1),
});
export type TalentProfile = z.infer<typeof TalentProfileSchema>;

export const OfferSummarySchema = z.object({
  role_title: z.string().min(1),
  comp_band: z.string().min(1),
  location: z.string().min(1),
  message: z.string().min(1),
});
export type OfferSummary = z.infer<typeof OfferSummarySchema>;

export const ScoutIntroSchema = z.object({
  id: z.string().uuid(),
  org_id: z.string().uuid(),
  candidate_user_id: z.string().uuid(),
  status: ScoutIntroStatusSchema,
  offer_summary: OfferSummarySchema,
});
export type ScoutIntro = z.infer<typeof ScoutIntroSchema>;

export function canonicalJson(value: unknown): string {
  const normalize = (input: unknown): unknown => {
    if (input === null || typeof input !== "object") {
      return input;
    }
    if (Array.isArray(input)) {
      return input.map(normalize);
    }
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(input as Record<string, unknown>).sort()) {
      const entry = (input as Record<string, unknown>)[key];
      if (entry !== undefined) {
        sorted[key] = normalize(entry);
      }
    }
    return sorted;
  };
  return JSON.stringify(normalize(value));
}
