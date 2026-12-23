import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SUPABASE_AUTH_COOKIE_RE = /^sb-[^.]+-auth-token(?:\.\d+)?$/;

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    return NextResponse.next();
  }

  // Skip network round-trip for guest requests with no Supabase session cookie.
  const hasSupabaseCookie = request.cookies
    .getAll()
    .some((cookie) => SUPABASE_AUTH_COOKIE_RE.test(cookie.name));
  if (!hasSupabaseCookie) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
        if (headers) {
          for (const [key, value] of Object.entries(headers)) {
            supabaseResponse.headers.set(key, value);
          }
        }
      },
    },
  });

  try {
    // Passive cookie refresh only; never block or redirect any route.
    await supabase.auth.getUser();
  } catch {
    // Swallow transient auth refresh failures so guest routes stay accessible.
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|apple-icon\\.png|media/|assets/|brand/).*)",
  ],
};
