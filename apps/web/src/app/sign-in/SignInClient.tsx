"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trophy,
  Video,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import {
  AuthPanel,
  sanitizeNextPath,
  type SessionUserClient,
} from "@/components/auth/AuthPanel";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";

const UNLOCKS = [
  {
    title: "Persistent Verified Elo",
    description:
      "Separate rating ladders for SQL Speedrun, Bug Hunt, and AI vs Real Forensics.",
    icon: Trophy,
    chipClass: "border-[var(--sd-mint-border)] bg-white text-[var(--sd-mint-ink)]",
  },
  {
    title: "Signed Match Proof Receipts",
    description:
      "Ed25519 receipts and shareable Calibration Slips for every verified duel.",
    icon: ShieldCheck,
    chipClass: "border-[var(--sd-lavender-border)] bg-white text-[var(--sd-lavender-ink)]",
  },
  {
    title: "Optional 30s Skill Reels",
    description:
      "Double-opt-in Scout Intros stay off by default until you decide to share.",
    icon: Video,
    chipClass: "border-[var(--sd-butter-border)] bg-white text-[var(--sd-butter-ink)]",
  },
] as const;

function formatRoleLabel(role: string): string {
  switch (role) {
    case "recruiter":
      return "Hiring Team";
    case "admin":
      return "Admin";
    case "user":
    case "player":
      return "Player";
    default:
      return role.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

function formatPlanLabel(planTier: string): string {
  switch (planTier) {
    case "b2b_starter":
      return "Scout Starter";
    case "b2b_growth":
      return "Scout Growth";
    case "pro":
      return "Pro";
    case "free":
      return "Free";
    default:
      return planTier
        .replace(/^b2b_/i, "scout_")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

export function SignInClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/arena");

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SessionUserClient | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as { user?: SessionUserClient | null };
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
    const onAuthChanged = () => {
      void loadSession();
    };
    window.addEventListener("skillduel:auth-changed", onAuthChanged);
    return () => window.removeEventListener("skillduel:auth-changed", onAuthChanged);
  }, [loadSession]);

  const handleAuthSuccess = () => {
    router.push(nextPath);
    router.refresh();
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign-out" }),
      });
      if (isSupabaseAuthConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
      }
      setUser(null);
      window.dispatchEvent(new Event("skillduel:auth-changed"));
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const avatarInitial = (user?.handle?.[0] ?? user?.name?.[0] ?? "S").toUpperCase();

  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Soft Arcade Showcase Card */}
          <section
            aria-labelledby="signin-showcase-heading"
            className="rounded-[28px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-7 sm:p-9 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-mint-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Free account. Zero spam.
            </span>

            <h1
              id="signin-showcase-heading"
              className="mt-5 text-[clamp(1.85rem,3.2vw,2.6rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Keep every verified split, Elo rating, and receipt.
            </h1>

            <p className="mt-3 max-w-[50ch] text-[0.95rem] leading-[1.58] text-[var(--sd-ink-muted)]">
              Sign in to save rated runs across all three arenas and build verifiable proof of skill. You can always jump into a guest duel first.
            </p>

            <ul className="mt-7 space-y-3">
              {UNLOCKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-[18px] border border-[var(--sd-border)] bg-white/90 p-4"
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${item.chipClass}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <div
                        className="text-[0.95rem] font-extrabold tracking-[-0.015em] text-[var(--sd-ink)]"
                        style={{ fontFamily: "var(--sd-font-display)" }}
                      >
                        {item.title}
                      </div>
                      <p className="mt-0.5 text-[0.8375rem] leading-[1.45] text-[var(--sd-ink-muted)]">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/bug-hunt"
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--sd-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Play Daily Duel as Guest</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/arena"
                className="text-[0.875rem] font-semibold text-[var(--sd-ink-muted)] underline decoration-[var(--sd-border-strong)]/25 underline-offset-4 hover:text-[var(--sd-ink)]"
              >
                Browse all arenas
              </Link>
            </div>
          </section>

          {/* Right Column: Balanced Auth Card */}
          <section
            aria-label="Account sign in"
            className="rounded-[28px] border border-[var(--sd-border)] border-b-[4px] bg-[var(--sd-surface)] p-6 sm:p-8 lg:col-span-6"
          >
            {loading ? (
              <div className="flex min-h-[340px] items-center justify-center text-sm font-medium text-[var(--sd-ink-muted)]">
                Checking session...
              </div>
            ) : user ? (
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-xl font-extrabold text-[var(--sd-lavender-ink)]">
                    {avatarInitial}
                  </span>
                  <div className="min-w-0">
                    <h2
                      className="truncate text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      You are signed in as @{user.handle}
                    </h2>
                    <p className="sd-tabular truncate text-[0.85rem] text-[var(--sd-ink-muted)]">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] px-3 py-1 text-xs font-bold text-[var(--sd-lavender-ink)]">
                    Role: {formatRoleLabel(user.role)}
                  </span>
                  <span className="rounded-full border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] px-3 py-1 text-xs font-bold text-[var(--sd-sky-ink)]">
                    Plan: {formatPlanLabel(user.planTier)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    href="/arena"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] px-4 text-[0.9rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    <span>Open Arenas</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/settings"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface-sunk)] px-4 text-[0.9rem] font-bold text-[var(--sd-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#EAE5DC] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    Account &amp; Privacy
                  </Link>
                </div>

                <div className="border-t border-[var(--sd-border)] pt-4">
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--sd-border)] border-b-[2px] bg-white px-4 text-xs font-bold text-[var(--sd-ink)] transition-colors hover:bg-[var(--sd-surface-sunk)] disabled:opacity-60"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <AuthPanel nextPath={nextPath} onSuccess={handleAuthSuccess} />
            )}
          </section>
        </div>
      </main>

      <footer
        data-surface="concrete"
        className="border-t border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-ink-muted)]"
      >
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-8 text-[0.8125rem] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span
              className="font-extrabold text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SkillDuel
            </span>
            <span className="sd-tabular">skillduel.xyz</span>
            <span>Subscription-only competition. Zero player cash wagers.</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-semibold">
            <Link href="/arena" className="transition-colors hover:text-[var(--sd-ink)]">
              Arenas
            </Link>
            <Link href="/scout" className="transition-colors hover:text-[var(--sd-ink)]">
              Hire Talent
            </Link>
            <Link href="/settings" className="transition-colors hover:text-[var(--sd-ink)]">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
