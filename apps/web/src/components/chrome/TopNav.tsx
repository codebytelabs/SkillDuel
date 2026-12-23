"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/arena/daily", label: "Daily Duel" },
  { href: "/arena", label: "Arenas" },
  { href: "/b2b/radar", label: "B2B Radar" },
  { href: "/settings", label: "Settings" },
] as const;

interface TopNavProps {
  variant?: "light" | "dark";
}

export function TopNav({ variant = "light" }: TopNavProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = variant === "dark";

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

  return (
    <header
      data-surface={isDark ? "graphite" : "concrete"}
      className={
        isDark
          ? "sticky top-0 z-40 border-b border-white/[0.08] bg-[#0D0E12]/90 backdrop-blur-md"
          : "sticky top-0 z-40 border-b border-[var(--sd-border)] bg-[var(--sd-bg)]"
      }
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 text-[var(--sd-ink)] no-underline"
        >
          <img
            src={isDark ? "/brand/logo-mark-dark.svg" : "/brand/logo-mark.svg"}
            alt=""
            width={24}
            height={24}
            className="h-6 w-6 shrink-0"
          />
          <span
            className="text-[1.125rem] font-bold leading-none tracking-[-0.025em]"
            style={{ fontFamily: "var(--sd-font-display)" }}
          >
            SkillDuel
          </span>
          <span
            className={
              isDark
                ? "sd-tabular hidden rounded-[var(--sd-radius-xs)] border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[0.6875rem] leading-none text-[#A0A5B1] sm:inline-block"
                : "sd-tabular hidden rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-1.5 py-0.5 text-[0.6875rem] leading-none text-[var(--sd-ink-muted)] sm:inline-block"
            }
          >
            .xyz
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/arena" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-[0.875rem] font-medium leading-none transition-colors duration-[var(--sd-dur-fast)] ${
                  isActive
                    ? "text-[var(--sd-ink)] underline decoration-[var(--sd-accent)] decoration-2 underline-offset-8"
                    : "text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            className={
              isDark
                ? "inline-flex h-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] px-4 text-[0.8125rem] font-semibold text-[#F3F3EF] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/30 hover:bg-white/[0.12] active:scale-[0.98]"
                : "inline-flex h-9 items-center justify-center rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3.5 text-[0.875rem] font-medium text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)]"
            }
          >
            Sign in
          </Link>

          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={
              isDark
                ? "inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#F3F3EF] transition-colors duration-[var(--sd-dur-fast)] hover:border-white/30 md:hidden"
                : "inline-flex h-9 w-9 items-center justify-center rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)] md:hidden"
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
              ? "border-t border-white/[0.08] bg-[#111215] px-4 py-3 md:hidden"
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
                    onClick={() => setMenuOpen(false)}
                    className={`block rounded-[var(--sd-radius-sm)] px-3 py-2.5 text-[0.9375rem] font-medium transition-colors duration-[var(--sd-dur-fast)] ${
                      isActive
                        ? isDark
                          ? "bg-white/[0.08] text-[#F3F3EF]"
                          : "bg-[var(--sd-surface-sunk)] text-[var(--sd-ink)]"
                        : isDark
                          ? "text-[#A0A5B1] hover:bg-white/[0.06] hover:text-[#F3F3EF]"
                          : "text-[var(--sd-ink-muted)] hover:bg-[var(--sd-surface-sunk)] hover:text-[var(--sd-ink)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
