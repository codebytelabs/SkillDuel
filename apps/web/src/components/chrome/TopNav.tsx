"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";

const NAV_LINKS = [
  { href: "/arena/daily", label: "Daily Duel", title: "Play today's Daily Duel challenge" },
  { href: "/arena", label: "Arenas", title: "Browse all SkillDuel competitive arenas" },
  { href: "/scout", label: "Hire Talent", title: "Explore SkillDuel Scout for verified talent" },
  { href: "/settings", label: "Settings", title: "Manage your SkillDuel profile and preferences" },
] as const;

interface TopNavSessionUser {
  id: string;
  email: string;
  name: string;
  handle: string;
  role: string;
  planTier: string;
}

interface TopNavProps {
  variant?: "light" | "dark";
  rightSlot?: ReactNode;
}

export function TopNav({ variant = "light", rightSlot }: TopNavProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<TopNavSessionUser | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const isDark = variant === "dark";

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as { user?: TopNavSessionUser | null };
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void fetchSession();
    const onAuthChanged = () => {
      void fetchSession();
    };
    window.addEventListener("skillduel:auth-changed", onAuthChanged);
    return () => window.removeEventListener("skillduel:auth-changed", onAuthChanged);
  }, [fetchSession]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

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
      setMenuOpen(false);
      window.dispatchEvent(new Event("skillduel:auth-changed"));
    } finally {
      setSigningOut(false);
    }
  };

  const signInHref =
    pathname && pathname !== "/" && pathname !== "/sign-in"
      ? `/sign-in?next=${encodeURIComponent(pathname)}`
      : "/sign-in";

  const avatarInitial = (user?.handle?.[0] ?? user?.name?.[0] ?? "S").toUpperCase();

  return (
    <header
      data-surface={isDark ? "graphite" : "concrete"}
      className={
        isDark
          ? "sticky top-0 z-40 border-b border-[var(--sd-border)] bg-[#13151A]/95 backdrop-blur-md"
          : "sticky top-0 z-40 border-b border-[var(--sd-border)] bg-[var(--sd-bg)]/95 backdrop-blur-md"
      }
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          title="SkillDuel home"
          className="inline-flex shrink-0 items-center gap-2.5 text-[var(--sd-ink)] no-underline"
        >
          <span
            className={
              isDark
                ? "inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--sd-border)] bg-[var(--sd-surface)]"
                : "inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-[0_2px_0_0_var(--sd-border)]"
            }
          >
            <img
              src={isDark ? "/brand/logo-mark-dark.svg" : "/brand/logo-mark.svg"}
              alt="SkillDuel logo"
              width={20}
              height={20}
              className="h-5 w-5 shrink-0"
            />
          </span>
          <span
            className="text-[1.2rem] font-extrabold leading-none tracking-[-0.025em]"
            style={{ fontFamily: "var(--sd-font-display)" }}
          >
            SkillDuel
          </span>
          <span
            className={
              isDark
                ? "sd-tabular hidden rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2 py-0.5 text-[0.6875rem] font-medium leading-none text-[var(--sd-ink-muted)] sm:inline-block"
                : "sd-tabular hidden rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2 py-0.5 text-[0.6875rem] font-medium leading-none text-[var(--sd-ink-muted)] sm:inline-block"
            }
          >
            .xyz
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1.5 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/arena" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                title={link.title}
                className={`rounded-full px-3.5 py-2 text-[0.875rem] font-semibold leading-none transition-[background-color,color] duration-[var(--sd-dur-fast)] ${
                  isActive
                    ? isDark
                      ? "bg-[var(--sd-surface)] text-[var(--sd-ink)]"
                      : "bg-[var(--sd-surface-sunk)] text-[var(--sd-ink)]"
                    : isDark
                      ? "text-[var(--sd-ink-muted)] hover:bg-white/[0.06] hover:text-[var(--sd-ink)]"
                      : "text-[var(--sd-ink-muted)] hover:bg-[var(--sd-surface-sunk)] hover:text-[var(--sd-ink)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {rightSlot}

          {user ? (
            <>
              <Link
                href="/settings"
                title={`View settings for @${user.handle}`}
                className={
                  isDark
                    ? "inline-flex h-9 items-center gap-2 rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] pl-1.5 pr-3.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#232732] active:translate-y-[1px] active:border-b-[2px]"
                    : "inline-flex h-9 items-center gap-2 rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] pl-1.5 pr-3.5 text-[0.8125rem] font-bold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-[#D3CCC0] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px]"
                }
              >
                <span
                  aria-hidden="true"
                  className={
                    isDark
                      ? "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#4C1D95] bg-[#2E1065] text-[0.6875rem] font-extrabold text-[#DDD6FE]"
                      : "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-[0.6875rem] font-extrabold text-[var(--sd-lavender-ink)]"
                  }
                >
                  {avatarInitial}
                </span>
                <span className="max-w-[110px] truncate">@{user.handle}</span>
              </Link>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className={
                  isDark
                    ? "hidden h-9 items-center gap-1.5 rounded-full border border-[var(--sd-border)] bg-transparent px-3 text-[0.75rem] font-semibold text-[var(--sd-ink-muted)] transition-colors hover:bg-white/[0.06] hover:text-[var(--sd-ink)] disabled:opacity-50 sm:inline-flex"
                    : "hidden h-9 items-center gap-1.5 rounded-full border border-transparent bg-transparent px-2.5 text-[0.75rem] font-bold text-[var(--sd-ink-muted)] transition-colors hover:bg-[var(--sd-surface-sunk)] hover:text-[var(--sd-ink)] disabled:opacity-50 sm:inline-flex"
                }
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <Link
              href={signInHref}
              title="Sign in to save your SkillDuel ratings and proof receipts"
              className={
                isDark
                  ? "inline-flex h-9 items-center justify-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] px-4 text-[0.8125rem] font-semibold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#232732] active:translate-y-[1px] active:border-b-[2px]"
                  : "inline-flex h-9 items-center justify-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] px-4 text-[0.8125rem] font-bold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-[#D3CCC0] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px]"
              }
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={
              isDark
                ? "inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] active:translate-y-[1px] active:border-b-[2px] md:hidden"
                : "inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px] md:hidden"
            }
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className={
            isDark
              ? "border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 md:hidden"
              : "border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 md:hidden"
          }
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/arena" && pathname.startsWith(link.href));
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    title={link.title}
                    onClick={() => setMenuOpen(false)}
                    className={`block rounded-[12px] px-3.5 py-2.5 text-[0.9375rem] font-semibold transition-colors duration-[var(--sd-dur-fast)] ${
                      isActive
                        ? isDark
                          ? "bg-white/[0.1] text-[var(--sd-ink)]"
                          : "bg-[var(--sd-surface-sunk)] text-[var(--sd-ink)]"
                        : isDark
                          ? "text-[var(--sd-ink-muted)] hover:bg-white/[0.06] hover:text-[var(--sd-ink)]"
                          : "text-[var(--sd-ink-muted)] hover:bg-[var(--sd-surface-sunk)] hover:text-[var(--sd-ink)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            {user ? (
              <li className="mt-1 border-t border-[var(--sd-border)] pt-2">
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className={`flex w-full items-center gap-2 rounded-[12px] px-3.5 py-2.5 text-left text-[0.9375rem] font-semibold ${
                    isDark
                      ? "text-[var(--sd-ink-muted)] hover:bg-white/[0.06] hover:text-[var(--sd-ink)]"
                      : "text-[var(--sd-ink-muted)] hover:bg-[var(--sd-surface-sunk)] hover:text-[var(--sd-ink)]"
                  }`}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out (@{user.handle})</span>
                </button>
              </li>
            ) : null}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
