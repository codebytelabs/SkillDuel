import { afterAll, describe, expect, it } from "vitest";
import { closeDb, getSqlClient } from "@skillduel/db";
import {
  DEMO_ACCOUNTS,
  LOCAL_DEV_PASSWORD,
  createLocalSessionForEmail,
  ensureLocalDemoAccounts,
  getSessionFromHeaders,
  hashLocalPassword,
  revokeSessionByHeaders,
  verifyLocalPassword,
} from "../index.js";

describe("@skillduel/auth", () => {
  const createdSessionIds: string[] = [];

  afterAll(async () => {
    if (createdSessionIds.length > 0) {
      const sql = getSqlClient();
      for (const id of createdSessionIds) {
        await sql`DELETE FROM sessions WHERE id = ${id}`;
      }
    }
    await closeDb();
  });

  it("hashes and verifies passwords with scrypt timing-safe equality", async () => {
    const hash = await hashLocalPassword(LOCAL_DEV_PASSWORD);
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyLocalPassword(LOCAL_DEV_PASSWORD, hash)).toBe(true);
    expect(await verifyLocalPassword("wrong-password", hash)).toBe(false);
    expect(await verifyLocalPassword(LOCAL_DEV_PASSWORD, "invalid-hash")).toBe(false);
  });

  it("ensures seeded local demo accounts have credential rows", async () => {
    await ensureLocalDemoAccounts();
    const sql = getSqlClient();
    const rows = await sql<Array<{ email: string }>>`
      SELECT DISTINCT u.email
      FROM users u
      INNER JOIN accounts a ON a.user_id = u.id
      WHERE a.provider_id = 'credential'
      ORDER BY u.email ASC
    `;
    const emails = rows.map((r) => r.email);
    for (const demo of DEMO_ACCOUNTS) {
      expect(emails).toContain(demo.email);
    }
  });

  it("creates, resolves, and revokes DB-backed local sessions", async () => {
    const created = await createLocalSessionForEmail("recruiter@local.dev");
    createdSessionIds.push(created.user.sessionId);

    const headers = new Headers({ cookie: created.cookie.split(";")[0] });
    const resolved = await getSessionFromHeaders(headers);
    expect(resolved?.email).toBe("recruiter@local.dev");
    expect(resolved?.role).toBe("recruiter");

    await revokeSessionByHeaders(headers);
    const afterRevoke = await getSessionFromHeaders(headers);
    expect(afterRevoke).toBeNull();
  });
});
