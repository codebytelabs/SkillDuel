import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureDomainUserForSupabaseAuth } from "@/lib/supabase/sync-user";

export const dynamic = "force-dynamic";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/settings";
  }
  return raw;
}

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = sanitizeNextPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(`${origin}/settings?auth_error=callback_failed`);
  }

  const { data } = await supabase.auth.getUser();
  if (data.user) {
    await ensureDomainUserForSupabaseAuth({
      id: data.user.id,
      email: data.user.email,
      email_confirmed_at: data.user.email_confirmed_at,
      user_metadata: data.user.user_metadata,
    });
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
