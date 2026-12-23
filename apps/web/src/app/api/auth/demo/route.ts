import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AuthError,
  DEMO_ACCOUNTS,
  LOCAL_DEV_PASSWORD,
  buildClearSessionCookieHeader,
  createLocalSessionForEmail,
  ensureLocalDemoAccounts,
  getSessionFromHeaders,
  revokeSessionByHeaders,
} from "@skillduel/auth";

export const dynamic = "force-dynamic";

const DemoPostSchema = z.union([
  z.object({
    action: z.literal("sign-out"),
  }),
  z.object({
    action: z.literal("switch").optional(),
    email: z.string().email(),
  }),
]);

function isLocalRequest(request: Request): boolean {
  const rawHost = request.headers.get("host");
  const hostname = rawHost
    ? rawHost.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1").split(":")[0]?.toLowerCase()
    : (() => {
        try {
          return new URL(request.url).hostname.toLowerCase();
        } catch {
          return "";
        }
      })();
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function isDemoAllowed(request: Request): boolean {
  return process.env.NODE_ENV !== "production" || isLocalRequest(request);
}

export async function GET(request: Request): Promise<NextResponse> {
  const user = await getSessionFromHeaders(request.headers);
  if (!isDemoAllowed(request)) {
    return NextResponse.json({ user, demoEnabled: false, accounts: [] });
  }
  await ensureLocalDemoAccounts();
  return NextResponse.json({
    user,
    demoEnabled: true,
    localDevPasswordHint: LOCAL_DEV_PASSWORD,
    accounts: DEMO_ACCOUNTS,
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = DemoPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid auth demo payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.action === "sign-out") {
    await revokeSessionByHeaders(request.headers);
    const res = NextResponse.json({ ok: true, user: null });
    res.headers.set("Set-Cookie", buildClearSessionCookieHeader());
    return res;
  }

  if (!isDemoAllowed(request)) {
    return NextResponse.json(
      { error: "Demo account switching is disabled in production." },
      { status: 403 }
    );
  }

  try {
    await ensureLocalDemoAccounts();
    const { cookie, user } = await createLocalSessionForEmail(parsed.data.email);
    const res = NextResponse.json({ ok: true, user });
    res.headers.set("Set-Cookie", cookie);
    return res;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
