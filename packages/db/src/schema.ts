import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { OfferSummary, PuzzlePayload } from "@skillduel/shared/domain";

/* ==========================================================================
   10 Core Domain Tables (docs/SKILLDUEL_MASTER_PAPER.md Section 8.4)
   + Better Auth compatible session/account/verification tables
   ========================================================================== */

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  handle: text("handle").notNull().unique(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default("Player"),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  planTier: text("plan_tier").notNull().default("free"),
  role: text("role").notNull().default("player"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const arenas = pgTable("arenas", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  runtimeType: text("runtime_type").notNull(),
  durationSec: integer("duration_sec").notNull(),
  active: boolean("active").notNull().default(true),
});

export const puzzles = pgTable("puzzles", {
  id: uuid("id").defaultRandom().primaryKey(),
  arenaSlug: text("arena_slug")
    .notNull()
    .references(() => arenas.slug, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  difficultyBand: integer("difficulty_band").notNull(),
  stageOrder: integer("stage_order").notNull().default(1),
  promptMarkdown: text("prompt_markdown").notNull(),
  payloadEncrypted: jsonb("payload_encrypted").$type<PuzzlePayload>().notNull(),
  expectedHash: text("expected_hash").notNull(),
  retired: boolean("retired").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const arenaRatings = pgTable(
  "arena_ratings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    arenaSlug: text("arena_slug")
      .notNull()
      .references(() => arenas.slug, { onDelete: "cascade" }),
    mu: doublePrecision("mu").notNull().default(25),
    sigma: doublePrecision("sigma").notNull().default(25 / 3),
    displayElo: integer("display_elo").notNull().default(1000),
    division: text("division").notNull().default("Bronze"),
    verifiedMatches: integer("verified_matches").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.arenaSlug] })]
);

export const matches = pgTable("matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  arenaSlug: text("arena_slug")
    .notNull()
    .references(() => arenas.slug, { onDelete: "restrict" }),
  mode: text("mode").notNull().default("ranked-1v1"),
  puzzleIds: jsonb("puzzle_ids").$type<string[]>().notNull().default([]),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  status: text("status").notNull().default("queued"),
});

export const matchParticipants = pgTable(
  "match_participants",
  {
    matchId: uuid("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    isGhost: boolean("is_ghost").notNull().default(false),
    rawScore: integer("raw_score").notNull().default(0),
    solveMs: integer("solve_ms").notNull().default(0),
    stageSplitsMs: jsonb("stage_splits_ms").$type<number[]>().notNull().default([]),
    integrityScore: doublePrecision("integrity_score").notNull().default(1.0),
    eloBefore: integer("elo_before"),
    eloAfter: integer("elo_after"),
    eloDelta: integer("elo_delta"),
    replayR2Key: text("replay_r2_key"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.matchId, table.userId] })]
);

export const matchReceipts = pgTable("match_receipts", {
  matchId: uuid("match_id")
    .primaryKey()
    .references(() => matches.id, { onDelete: "cascade" }),
  receiptHash: text("receipt_hash").notNull(),
  receiptJson: jsonb("receipt_json").$type<Record<string, unknown>>().notNull(),
  signatureAlg: text("signature_alg").notNull(),
  signatureB64: text("signature_b64").notNull(),
  publicKeyB64: text("public_key_b64"),
  signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const talentProfiles = pgTable("talent_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  openToIntros: boolean("open_to_intros").notNull().default(false),
  minCompBand: text("min_comp_band").notNull().default("$150k-$180k"),
  preferredRoles: text("preferred_roles").notNull().default("Software Engineer"),
  proctoredVerified: boolean("proctored_verified").notNull().default(false),
  pseudonym: text("pseudonym").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const b2bOrgs = pgTable("b2b_orgs", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  planTier: text("plan_tier").notNull().default("b2b_starter"),
  introCredits: integer("intro_credits").notNull().default(25),
  ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scoutIntros = pgTable("scout_intros", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => b2bOrgs.id, { onDelete: "cascade" }),
  candidateUserId: uuid("candidate_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  offerSummary: jsonb("offer_summary").$type<OfferSummary>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ==========================================================================
   Better Auth Tables (minimal clean subset)
   ========================================================================== */

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
