import crypto from "node:crypto";
import { getSqlClient } from "@skillduel/db";
import { hashLocalPassword } from "./password.js";

export const LOCAL_DEV_PASSWORD =
  process.env.LOCAL_DEV_PASSWORD ?? "SkillDuelLocal2026!";

export interface DemoAccountInfo {
  id: string;
  email: string;
  handle: string;
  name: string;
  role: "player" | "recruiter";
  planTier: string;
  label: string;
  summary: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccountInfo[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    email: "player@local.dev",
    handle: "player_local",
    name: "Local Player",
    role: "player",
    planTier: "free",
    label: "Player (Free)",
    summary: "Standard player profile, 1240 Elo",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    email: "champion@local.dev",
    handle: "champion_9f4a",
    name: "Alex Rivera",
    role: "player",
    planTier: "pro",
    label: "Champion #9F4A",
    summary: "Opted in to Scout Intros, 1842 Elo, Proctored Verified",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    email: "private@local.dev",
    handle: "private_4b2c",
    name: "Sam Patel",
    role: "player",
    planTier: "pro",
    label: "Private #4B2C",
    summary: "Opted out of Scout Intros (hidden from Radar), 1815 Elo",
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    email: "recruiter@local.dev",
    handle: "recruiter_acme",
    name: "Jordan Lee",
    role: "recruiter",
    planTier: "b2b_starter",
    label: "Recruiter (Acme)",
    summary: "Owner of Acme Systems with B2B Radar access",
  },
] as const;

let demoAccountsSeededPromise: Promise<void> | null = null;

/**
 * Idempotently ensures the seeded local demo users have credential rows in
 * `accounts` so Better Auth email/password sign-in works immediately.
 * No-op in production.
 */
export async function ensureLocalDemoAccounts(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    return;
  }
  if (!demoAccountsSeededPromise) {
    demoAccountsSeededPromise = (async () => {
      const sql = getSqlClient();
      const hashed = await hashLocalPassword(LOCAL_DEV_PASSWORD);

      for (const account of DEMO_ACCOUNTS) {
        const existingUser = await sql<{ id: string }[]>`
          SELECT id FROM users WHERE email = ${account.email} LIMIT 1
        `;
        if (existingUser.length === 0) {
          continue;
        }
        const userId = existingUser[0].id;
        const existingCred = await sql<{ id: string }[]>`
          SELECT id FROM accounts
          WHERE user_id = ${userId} AND provider_id = 'credential'
          LIMIT 1
        `;
        if (existingCred.length === 0) {
          await sql`
            INSERT INTO accounts (id, account_id, provider_id, user_id, password, created_at, updated_at)
            VALUES (${crypto.randomUUID()}, ${userId}, 'credential', ${userId}, ${hashed}, NOW(), NOW())
          `;
        }
      }
    })().catch((err) => {
      demoAccountsSeededPromise = null;
      throw err;
    });
  }
  return demoAccountsSeededPromise;
}

export function resetDemoAccountsCacheForTests(): void {
  demoAccountsSeededPromise = null;
}
