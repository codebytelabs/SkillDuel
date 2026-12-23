import crypto from "node:crypto";
import type { SessionUser } from "@skillduel/auth";
import { getSqlClient } from "@skillduel/db";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SupabaseAuthUserInput {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown>;
}

interface DomainUserRow {
  id: string;
  email: string;
  name: string;
  handle: string;
  role: string;
  plan_tier: string;
}

function toSessionUser(row: DomainUserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    handle: row.handle,
    role: row.role,
    planTier: row.plan_tier,
    sessionId: "supabase",
  };
}

function deriveHandlePrefix(email: string): string {
  const localPart = email.split("@")[0] ?? "player";
  const cleaned = localPart
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 18);
  return cleaned || "player";
}

function deriveDisplayName(
  userMetadata: Record<string, unknown> | undefined,
  emailPrefix: string
): string {
  const fullName = userMetadata?.full_name;
  if (typeof fullName === "string" && fullName.trim().length > 0) {
    return fullName.trim().slice(0, 120);
  }
  const name = userMetadata?.name;
  if (typeof name === "string" && name.trim().length > 0) {
    return name.trim().slice(0, 120);
  }
  return emailPrefix;
}

/**
 * Looks up or creates a `public.users` domain record for an authenticated Supabase Auth user.
 * Privacy invariant: never creates or updates a `talent_profiles` row with `open_to_intros = true`.
 */
export async function ensureDomainUserForSupabaseAuth(
  sbUser: SupabaseAuthUserInput
): Promise<SessionUser | null> {
  if (!sbUser.id || !UUID_REGEX.test(sbUser.id)) {
    return null;
  }
  const normalizedEmail = sbUser.email?.trim().toLowerCase();
  if (!normalizedEmail) {
    return null;
  }

  const sql = getSqlClient();

  const existing = await sql<DomainUserRow[]>`
    SELECT id, email, name, handle, role, plan_tier
    FROM users
    WHERE id = ${sbUser.id} OR lower(email) = lower(${normalizedEmail})
    ORDER BY CASE WHEN id = ${sbUser.id} THEN 0 ELSE 1 END
    LIMIT 1
  `;
  if (existing.length > 0) {
    return toSessionUser(existing[0]);
  }

  const prefix = deriveHandlePrefix(normalizedEmail);
  const displayName = deriveDisplayName(sbUser.user_metadata, prefix);
  const emailVerified = Boolean(sbUser.email_confirmed_at);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const hex4 = crypto.randomBytes(2).toString("hex");
    const handle = `${prefix}_${hex4}`;

    try {
      const inserted = await sql<DomainUserRow[]>`
        INSERT INTO users (
          id,
          email,
          name,
          handle,
          email_verified,
          plan_tier,
          role,
          created_at,
          updated_at
        )
        VALUES (
          ${sbUser.id},
          ${normalizedEmail},
          ${displayName},
          ${handle},
          ${emailVerified},
          'free',
          'player',
          NOW(),
          NOW()
        )
        ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
        RETURNING id, email, name, handle, role, plan_tier
      `;
      if (inserted.length > 0) {
        return toSessionUser(inserted[0]);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "23505" && attempt < 2) {
        // Retry if random handle collided; otherwise re-read existing user below.
        continue;
      }
      const fallback = await sql<DomainUserRow[]>`
        SELECT id, email, name, handle, role, plan_tier
        FROM users
        WHERE id = ${sbUser.id} OR lower(email) = lower(${normalizedEmail})
        ORDER BY CASE WHEN id = ${sbUser.id} THEN 0 ELSE 1 END
        LIMIT 1
      `;
      if (fallback.length > 0) {
        return toSessionUser(fallback[0]);
      }
      throw err;
    }
  }

  const finalLookup = await sql<DomainUserRow[]>`
    SELECT id, email, name, handle, role, plan_tier
    FROM users
    WHERE id = ${sbUser.id} OR lower(email) = lower(${normalizedEmail})
    ORDER BY CASE WHEN id = ${sbUser.id} THEN 0 ELSE 1 END
    LIMIT 1
  `;
  return finalLookup.length > 0 ? toSessionUser(finalLookup[0]) : null;
}
