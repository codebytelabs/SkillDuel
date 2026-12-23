import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildClearSessionCookieHeader,
  getSessionFromHeaders,
  revokeSessionByHeaders,
} from "@skillduel/auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureDomainUserForSupabaseAuth } from "@/lib/supabase/sync-user";

export const dynamic = "force-dynamic";

const SUPABASE_AUTH_COOKIE_RE = /^sb-[^.]+-auth-token(?:\.\d+)?$/;

const SessionPostSchema = z.object({
  action: z.enum(["sign-out", "sync"]),
});

function getSupabaseCookieNames(cookieHeader: string | null): string[] {
  if (!cookieHeader) return [];
  const names: string[] = [];
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    if (SUPABASE_AUTH_COOKIE_RE.test(name)) {
      names.push(name);
    }
  }
  return names;
}

export async function GET(request: Request): Promise<NextResponse> {
  const user = await getSessionFromHeaders(request.headers);
  return NextResponse.json({
    user,
    authProvider: isSupabaseAuthConfigured() ? "supabase" : "local",
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SessionPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid auth session payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.action === "sign-out") {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch {
      // Proceed to clear cookies and revoke any local session regardless.
    }

    await revokeSessionByHeaders(request.headers);

    const res = NextResponse.json({ ok: true, user: null });
    res.headers.append("Set-Cookie", buildClearSessionCookieHeader());
    for (const cookieName of getSupabaseCookieNames(request.headers.get("cookie"))) {
      res.cookies.set(cookieName, "", {
        path: "/",
        maxAge: 0,
        sameSite: "lax",
      });
    }
    return res;
  }

  // action === "sync"
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const user = await getSessionFromHeaders(request.headers);
    return NextResponse.json({ ok: true, user });
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return NextResponse.json({ ok: true, user: null });
  }

  const user = await ensureDomainUserForSupabaseAuth({
    id: data.user.id,
    email: data.user.email,
    email_confirmed_at: data.user.email_confirmed_at,
    user_metadata: data.user.user_metadata,
  });
  return NextResponse.json({ ok: true, user });
}
