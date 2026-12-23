import crypto from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  accounts,
  db,
  getSqlClient,
  sessions,
  users,
  verifications,
} from "@skillduel/db";
import { DEMO_ACCOUNTS } from "./accounts.js";
import { hashLocalPassword, verifyLocalPassword } from "./password.js";

export const SESSION_COOKIE_NAME = "skillduel.session_token";
const BETTER_AUTH_COOKIE_NAMES = [
  SESSION_COOKIE_NAME,
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
] as const;

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  handle: string;
  role: string;
  planTier: string;
  sessionId: string;
}

export class AuthError extends Error {
  public readonly status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const secret =
  process.env.BETTER_AUTH_SECRET ??
  "skillduel-local-dev-secret-change-in-production-32b";

const githubClientId = process.env.GITHUB_CLIENT_ID;
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

export const auth = betterAuth({
  appName: "SkillDuel",
  baseURL,
  secret,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    password: {
      hash: hashLocalPassword,
      verify: async ({ hash, password }) => verifyLocalPassword(password, hash),
    },
  },
  socialProviders: {
    ...(githubClientId && githubClientSecret
      ? { github: { clientId: githubClientId, clientSecret: githubClientSecret } }
      : {}),
    ...(googleClientId && googleClientSecret
      ? { google: { clientId: googleClientId, clientSecret: googleClientSecret } }
      : {}),
  },
  user: {
    additionalFields: {
      handle: {
        type: "string",
        required: false,
        defaultValue: "",
        input: false,
      },
      planTier: {
        type: "string",
        required: false,
        defaultValue: "free",
        input: false,
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "player",
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const emailPrefix = String(user.email ?? "player")
            .split("@")[0]
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "_")
            .slice(0, 18);
          const suffix = crypto.randomBytes(3).toString("hex");
          const rawHandle = (user as Record<string, unknown>).handle;
          const handle =
            typeof rawHandle === "string" && rawHandle.trim().length > 0
              ? rawHandle.trim()
              : `${emailPrefix || "player"}_${suffix}`;
          return {
            data: {
              ...user,
              handle,
              planTier:
                typeof (user as Record<string, unknown>).planTier === "string"
                  ? (user as Record<string, unknown>).planTier
                  : "free",
              role:
                typeof (user as Record<string, unknown>).role === "string"
                  ? (user as Record<string, unknown>).role
                  : "player",
            },
          };
        },
      },
    },
  },
  advanced: {
    cookiePrefix: "skillduel",
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
});

function parseCookieHeader(cookieHeader: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      map.set(key, decodeURIComponent(rawValue));
    } catch {
      map.set(key, rawValue);
    }
  }
  return map;
}

/**
 * Extracts raw session token from SkillDuel or Better Auth cookies.
 * Better Auth signs cookie values as `<token>.<sig>`; we accept both raw and signed forms
 * by querying the exact token stored in Postgres `sessions.token`.
 */
export function resolveSessionToken(headers: Headers): string | null {
  const cookies = parseCookieHeader(headers.get("cookie"));
  for (const name of BETTER_AUTH_COOKIE_NAMES) {
    const raw = cookies.get(name);
    if (!raw) continue;
    const token = raw.includes(".") ? raw.split(".")[0] : raw;
    if (token && token.length >= 16) {
      return token;
    }
  }
  return null;
}

async function lookupSessionByToken(token: string): Promise<SessionUser | null> {
  const sql = getSqlClient();
  const rows = await sql<
    Array<{
      session_id: string;
      id: string;
      email: string;
      name: string;
      handle: string;
      role: string;
      plan_tier: string;
    }>
  >`
    SELECT
      s.id AS session_id,
      u.id,
      u.email,
      u.name,
      u.handle,
      u.role,
      u.plan_tier
    FROM sessions s
    INNER JOIN users u ON u.id = s.user_id
    WHERE s.token = ${token}
      AND s.expires_at > NOW()
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    handle: row.handle,
    role: row.role,
    planTier: row.plan_tier,
    sessionId: row.session_id,
  };
}

export async function getSessionFromHeaders(
  headers: Headers
): Promise<SessionUser | null> {
  // 1. Check Better Auth session verifier first (handles signed Better Auth cookies).
  try {
    const baSession = await auth.api.getSession({ headers });
    if (baSession?.user?.id && baSession?.session?.id) {
      const sql = getSqlClient();
      const rows = await sql<
        Array<{
          id: string;
          email: string;
          name: string;
          handle: string;
          role: string;
          plan_tier: string;
        }>
      >`
        SELECT id, email, name, handle, role, plan_tier
        FROM users
        WHERE id = ${baSession.user.id}
        LIMIT 1
      `;
      if (rows.length > 0) {
        const u = rows[0];
        return {
          id: u.id,
          email: u.email,
          name: u.name,
          handle: u.handle,
          role: u.role,
          planTier: u.plan_tier,
          sessionId: baSession.session.id,
        };
      }
    }
  } catch {
    // Fall through to direct DB session lookup for local dev/test sessions.
  }

  // 2. Fallback direct lookup against `sessions` table for local dev quick-switch tokens.
  const token = resolveSessionToken(headers);
  if (!token) return null;
  return lookupSessionByToken(token);
}

export async function requireSession(headers: Headers): Promise<SessionUser> {
  const session = await getSessionFromHeaders(headers);
  if (!session) {
    throw new AuthError("Authentication required.", 401);
  }
  return session;
}

export function buildSessionCookieHeader(token: string, maxAgeSec = SESSION_TTL_SECONDS): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/**
 * Creates a real Postgres-backed session row for a seeded local account.
 * Strictly guarded against production use.
 */
export async function createLocalSessionForEmail(email: string): Promise<{
  token: string;
  cookie: string;
  user: SessionUser;
}> {
  if (process.env.NODE_ENV === "production") {
    throw new AuthError("Local demo session switch is disabled in production.", 403);
  }
  const normalized = email.trim().toLowerCase();
  const isAllowedDemo = DEMO_ACCOUNTS.some((acc) => acc.email === normalized);
  if (!isAllowedDemo) {
    throw new AuthError("Unknown local demo account.", 404);
  }

  const sql = getSqlClient();
  const userRows = await sql<
    Array<{
      id: string;
      email: string;
      name: string;
      handle: string;
      role: string;
      plan_tier: string;
    }>
  >`
    SELECT id, email, name, handle, role, plan_tier
    FROM users
    WHERE email = ${normalized}
    LIMIT 1
  `;
  if (userRows.length === 0) {
    throw new AuthError("Seeded local user not found in database.", 404);
  }
  const u = userRows[0];
  const sessionId = crypto.randomUUID();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await sql`
    INSERT INTO sessions (id, expires_at, token, created_at, updated_at, user_id)
    VALUES (${sessionId}, ${expiresAt.toISOString()}, ${token}, NOW(), NOW(), ${u.id})
  `;

  return {
    token,
    cookie: buildSessionCookieHeader(token),
    user: {
      id: u.id,
      email: u.email,
      name: u.name,
      handle: u.handle,
      role: u.role,
      planTier: u.plan_tier,
      sessionId,
    },
  };
}

export async function revokeSessionByHeaders(headers: Headers): Promise<void> {
  const token = resolveSessionToken(headers);
  if (!token) return;
  const sql = getSqlClient();
  await sql`DELETE FROM sessions WHERE token = ${token}`;
}
