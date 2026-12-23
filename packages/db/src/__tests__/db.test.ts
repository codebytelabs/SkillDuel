import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { LocalStorageProvider, VerifiedGhostSchema } from "@skillduel/shared";
import { closeDb, db, getSqlClient } from "../client.js";
import {
  arenaRatings,
  arenas,
  b2bOrgs,
  matchParticipants,
  puzzles,
  talentProfiles,
  users,
} from "../schema.js";
import { runSeed } from "../seed.js";

const REQUIRED_DOMAIN_TABLES = [
  "users",
  "arenas",
  "puzzles",
  "arena_ratings",
  "matches",
  "match_participants",
  "match_receipts",
  "talent_profiles",
  "b2b_orgs",
  "scout_intros",
];

afterAll(async () => {
  await closeDb();
});

describe("@skillduel/db bootstrap & seed integrity", () => {
  it("contains all 10 Master Paper tables in public schema", async () => {
    const client = getSqlClient();
    const rows = await client<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;
    const names = new Set(rows.map((r) => r.table_name));
    for (const table of REQUIRED_DOMAIN_TABLES) {
      expect(names.has(table), `Missing table ${table}`).toBe(true);
    }
    expect(names.has("sessions")).toBe(true);
    expect(names.has("accounts")).toBe(true);
    expect(names.has("verifications")).toBe(true);
  });

  it("seeds 3 Arenas, 15 Puzzles (5 per arena), 4 demo users, 1 B2B org, and 6 Verified Ghosts idempotently", async () => {
    // Re-run seed to confirm idempotency creates zero duplicates.
    await runSeed();

    const arenaRows = await db.select().from(arenas);
    expect(arenaRows.map((a) => a.slug).sort()).toEqual([
      "ai-vs-real",
      "bug-hunt",
      "sql-speedrun",
    ]);

    const puzzleRows = await db.select().from(puzzles);
    expect(puzzleRows).toHaveLength(15);
    const byArena = puzzleRows.reduce<Record<string, number>>((acc, p) => {
      acc[p.arenaSlug] = (acc[p.arenaSlug] ?? 0) + 1;
      return acc;
    }, {});
    expect(byArena).toEqual({
      "bug-hunt": 5,
      "sql-speedrun": 5,
      "ai-vs-real": 5,
    });
    for (const p of puzzleRows) {
      expect(p.expectedHash).toMatch(/^[a-f0-9]{64}$/);
    }

    const userRows = await db.select().from(users);
    expect(userRows.map((u) => u.email).sort()).toEqual([
      "champion@local.dev",
      "player@local.dev",
      "private@local.dev",
      "recruiter@local.dev",
    ]);

    const [champion] = await db.select().from(users).where(eq(users.email, "champion@local.dev"));
    const [champRating] = await db
      .select()
      .from(arenaRatings)
      .where(sql`${arenaRatings.userId} = ${champion.id} AND ${arenaRatings.arenaSlug} = 'sql-speedrun'`);
    expect(champRating.displayElo).toBe(1842);
    const [champProfile] = await db
      .select()
      .from(talentProfiles)
      .where(eq(talentProfiles.userId, champion.id));
    expect(champProfile.openToIntros).toBe(true);
    expect(champProfile.proctoredVerified).toBe(true);

    const [privateUser] = await db.select().from(users).where(eq(users.email, "private@local.dev"));
    const [privateRating] = await db
      .select()
      .from(arenaRatings)
      .where(sql`${arenaRatings.userId} = ${privateUser.id} AND ${arenaRatings.arenaSlug} = 'sql-speedrun'`);
    expect(privateRating.displayElo).toBe(1815);
    const [privateProfile] = await db
      .select()
      .from(talentProfiles)
      .where(eq(talentProfiles.userId, privateUser.id));
    expect(privateProfile.openToIntros).toBe(false);

    const [org] = await db.select().from(b2bOrgs).where(eq(b2bOrgs.name, "Acme Systems"));
    expect(org.introCredits).toBe(25);

    const ghostRows = await db
      .select()
      .from(matchParticipants)
      .where(eq(matchParticipants.isGhost, true));
    expect(ghostRows).toHaveLength(6);

    const repoRoot = path.resolve(process.cwd(), "../..");
    const storage = new LocalStorageProvider(path.join(repoRoot, process.env.LOCAL_R2_DIR ?? ".local-r2"));
    for (const g of ghostRows) {
      expect(g.integrityScore).toBeGreaterThanOrEqual(0.8);
      expect(g.eloBefore).toBeGreaterThanOrEqual(1000);
      expect(g.eloBefore).toBeLessThanOrEqual(1900);
      expect(g.replayR2Key).toBeTruthy();
      const timeline = await storage.getJson(g.replayR2Key!);
      const parsed = VerifiedGhostSchema.parse(timeline);
      expect(parsed.is_ghost).toBe(true);
    }

    console.log("DB_BOOTSTRAP_OK");
  });
});
