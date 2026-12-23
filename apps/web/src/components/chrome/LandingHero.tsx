"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Link2, Play } from "lucide-react";
import type { ArenaSlug } from "@skillduel/shared/domain";
import { LiveArenaPreview } from "./LiveArenaPreview";

const ARENA_OPTIONS: ReadonlyArray<{ slug: ArenaSlug; label: string }> = [
  { slug: "bug-hunt", label: "Bug Hunt" },
  { slug: "sql-speedrun", label: "SQL Speedrun" },
  { slug: "ai-vs-real", label: "AI vs Real" },
];

export function LandingHero() {
  const [selectedArena, setSelectedArena] = useState<ArenaSlug>("sql-speedrun");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  async function handleChallengeCopy() {
    const roomToken = Math.random().toString(36).slice(2, 8);
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const inviteUrl = `${origin}/arena/${selectedArena}?mode=challenge&room=${roomToken}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2400);
    } catch {
      setCopyState("error");
      window.setTimeout(() => setCopyState("idle"), 2400);
    }
  }

  return (
    <section
      aria-labelledby="hero-headline"
      className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 md:py-14 lg:px-8 lg:py-16"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
        {/* Left 5 Columns: Direct Headline + Controls */}
        <div className="lg:col-span-5">
          <h1
            id="hero-headline"
            className="text-[clamp(2.35rem,4.4vw,3.65rem)] font-extrabold leading-[1.03] tracking-[-0.035em] text-[var(--sd-ink)]"
            style={{ fontFamily: "var(--sd-font-display)" }}
          >
            3-Minute Skill Duels.
            <br />
            Verified Elo.
          </h1>

          <p className="mt-5 max-w-[44ch] text-[1.0625rem] leading-[1.55] text-[var(--sd-ink-muted)]">
            Live 1v1 battles in Bug Hunt, SQL Speedrun, and AI vs Real. Play in under
            10 seconds with zero signup wall.
          </p>

          {/* Segmented Arena Selector */}
          <div
            role="radiogroup"
            aria-label="Choose duel arena"
            className="mt-7 inline-flex w-full max-w-[420px] overflow-hidden rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] p-0.5"
          >
            {ARENA_OPTIONS.map((option) => {
              const isSelected = selectedArena === option.slug;
              return (
                <button
                  key={option.slug}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedArena(option.slug)}
                  className={`flex flex-1 items-center justify-center rounded-[var(--sd-radius-xs)] px-2.5 py-2 text-[0.8125rem] font-semibold leading-none transition-colors duration-[var(--sd-dur-fast)] sm:px-3 sm:text-[0.875rem] ${
                    isSelected
                      ? "border-b-2 border-[var(--sd-accent)] bg-[var(--sd-surface)] text-[var(--sd-ink)] outline outline-1 outline-[var(--sd-border-strong)]"
                      : "text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
                  }`}
                >
                  <span className="whitespace-nowrap">{option.label}</span>
                </button>
              );
            })}
          </div>

          {/* Primary + Secondary CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/arena/${selectedArena}?mode=daily`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-5 text-[0.9375rem] font-bold tracking-[-0.01em] text-[var(--sd-accent-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[#E84600]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Play Today&apos;s Duel</span>
            </Link>

            <button
              type="button"
              onClick={handleChallengeCopy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 text-[0.9375rem] font-medium text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)]"
            >
              {copyState === "copied" ? (
                <>
                  <Check className="h-4 w-4 text-[var(--sd-verified)]" aria-hidden="true" />
                  <span>Invite Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4 text-[var(--sd-ink-muted)]" aria-hidden="true" />
                  <span>
                    {copyState === "error" ? "Copy Unavailable" : "Challenge a Friend"}
                  </span>
                </>
              )}
            </button>
          </div>

          <p className="mt-4 text-[0.8125rem] leading-[1.45] text-[var(--sd-ink-subtle)]">
            Zero signup required for Daily Duel. Guest session starts immediately.
          </p>
        </div>

        {/* Right 7 Columns: Live Graphite Arena Preview Bezel */}
        <div className="lg:col-span-7">
          <LiveArenaPreview activeArena={selectedArena} />
        </div>
      </div>
    </section>
  );
}
