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
          ? "sticky top-0 z-40 border-b border-[var(--sd-border)] bg-[#13151A]/95 backdrop-blur-md"
          : "sticky top-0 z-40 border-b border-[var(--sd-border)] bg-[var(--sd-bg)]/95 backdrop-blur-md"
      }
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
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
              alt=""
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

        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            className={
              isDark
                ? "inline-flex h-9 items-center justify-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] px-4 text-[0.8125rem] font-semibold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#232732] active:translate-y-[1px] active:border-b-[2px]"
                : "inline-flex h-9 items-center justify-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] px-4 text-[0.8125rem] font-bold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-[#D3CCC0] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px]"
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
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
