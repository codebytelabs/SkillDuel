"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bug,
  Check,
  Database,
  Link2,
  ScanEye,
} from "lucide-react";
import type { ArenaSlug } from "@skillduel/shared/domain";
import { HeroDemoStage, type StageMode } from "./HeroDemoStage";

interface ArenaOption {
  slug: ArenaSlug;
  label: string;
  ctaLabel: string;
  icon: typeof Database;
  idleClass: string;
  activeClass: string;
  iconClass: string;
}

// Strict order: SQL Speedrun (left) | Bug Hunt (CENTER, default selected) | AI vs Real (right)
const ARENA_OPTIONS: ReadonlyArray<ArenaOption> = [
  {
    slug: "sql-speedrun",
    label: "SQL Speedrun",
    ctaLabel: "Play SQL Speedrun",
    icon: Database,
    idleClass:
      "border-[var(--sd-sky-border)] border-b-[3px] bg-[var(--sd-sky-bg)] text-[var(--sd-sky-ink)] hover:border-[#93C5FD]",
    activeClass:
      "border-[#1D4ED8] border-b-[3px] bg-[#2563EB] text-white shadow-[0_6px_14px_-8px_rgba(28,25,23,0.35)]",
    iconClass: "text-[#1D4ED8]",
  },
  {
    slug: "bug-hunt",
    label: "Bug Hunt",
    ctaLabel: "Play Bug Hunt Now",
    icon: Bug,
    idleClass:
      "border-[var(--sd-mint-border)] border-b-[3px] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)] hover:border-[#6EE7B7]",
    activeClass:
      "border-[#059669] border-b-[3px] bg-[#10B981] text-[#1C1917] shadow-[0_6px_14px_-8px_rgba(28,25,23,0.30)]",
    iconClass: "text-[#047857]",
  },
  {
    slug: "ai-vs-real",
    label: "AI vs Real",
    ctaLabel: "Play AI vs Real",
    icon: ScanEye,
    idleClass:
      "border-[var(--sd-peach-border)] border-b-[3px] bg-[var(--sd-peach-bg)] text-[var(--sd-peach-ink)] hover:border-[#FDBA74]",
    activeClass:
      "border-[#D94116] border-b-[3px] bg-[#FF5A2C] text-[#1C1917] shadow-[0_6px_14px_-8px_rgba(28,25,23,0.30)]",
    iconClass: "text-[#C2410C]",
  },
];

export function LandingHero() {
  const [selectedArena, setSelectedArena] = useState<ArenaSlug>("bug-hunt");
  const [stageMode, setStageMode] = useState<StageMode>("video");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  const activeOption =
    ARENA_OPTIONS.find((item) => item.slug === selectedArena) ?? ARENA_OPTIONS[1];

  function handleSelectArena(slug: ArenaSlug) {
    setSelectedArena(slug);
    // Immediately flip right-side stage to Interactive Preview so clicks give instant visual feedback.
    setStageMode("preview");
  }

  async function handleChallengeCopy() {
    const roomToken = Math.random().toString(36).slice(2, 8);
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://skillduel.xyz";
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
      data-surface="concrete"
      aria-labelledby="hero-headline"
      className="relative overflow-hidden bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      {/* Gentle Soft Arcade pastel radial washes on warm cloud ground (zero purple) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 46% 52% at 18% 22%, rgba(235, 249, 242, 0.9), transparent 72%), radial-gradient(ellipse 44% 50% at 88% 18%, rgba(255, 241, 235, 0.85), transparent 72%), radial-gradient(ellipse 42% 48% at 72% 88%, rgba(238, 244, 255, 0.75), transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-[1280px] px-4 pb-12 pt-8 sm:px-6 md:pb-16 md:pt-12 lg:px-8 lg:pb-20 lg:pt-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left 5 Columns: Friendly Rounded Headline + Tactile Pastel Arena Controls */}
          <div className="lg:col-span-5">
            <h1
              id="hero-headline"
              className="text-[clamp(2.65rem,4.9vw,4.1rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              3-Minute Skill Duels.
              <br />
              Earn Your Elo.
            </h1>

            <p className="mt-4 max-w-[42ch] text-[1.0625rem] leading-[1.58] text-[var(--sd-ink-muted)]">
              Timed 3-minute skill duels in SQL Speedrun, Bug Hunt, and AI vs Real. Play
              immediately against calibrated ghosts in Live Preview.
            </p>

            {/* Tactile Pastel Arena Selector: SQL Speedrun | Bug Hunt (default) | AI vs Real */}
            <div
              role="radiogroup"
              aria-label="Choose duel arena"
              className="mt-7 grid w-full max-w-[440px] grid-cols-3 gap-2.5"
            >
              {ARENA_OPTIONS.map((option) => {
                const isSelected = selectedArena === option.slug;
                const Icon = option.icon;
                return (
                  <button
                    key={option.slug}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectArena(option.slug)}
                    className={`flex h-14 flex-col items-center justify-center gap-1 rounded-[16px] border px-2 text-center transition-[background-color,border-color,color,transform,box-shadow] duration-[var(--sd-dur-fast)] active:translate-y-[1px] active:border-b-[2px] sm:flex-row sm:gap-1.5 sm:px-3 ${
                      isSelected ? option.activeClass : option.idleClass
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? "text-current" : option.iconClass
                      }`}
                      aria-hidden="true"
                    />
                    <span className="whitespace-nowrap text-[0.75rem] font-extrabold leading-none sm:text-[0.8125rem]">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-[0.75rem] font-medium text-[var(--sd-ink-subtle)]">
              Click any arena above to preview it live on the right.
            </p>

            {/* Tactile 3D-Lipped Primary CTA + Friend Challenge */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`/arena/${selectedArena}?mode=daily`}
                title={`Start today's ${activeOption.label} Daily Duel on SkillDuel`}
                className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-[var(--sd-accent-press)] border-b-[4px] bg-[var(--sd-accent)] pl-6 pr-3 text-[0.9375rem] font-extrabold tracking-[-0.01em] text-[var(--sd-accent-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>{activeOption.ctaLabel}</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1C1917]/12 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>

              <button
                type="button"
                onClick={handleChallengeCopy}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[var(--sd-border)] border-b-[4px] bg-[var(--sd-surface)] px-5 text-[0.875rem] font-bold text-[var(--sd-ink)] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px]"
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

            {/* Honest Rounded Spec Chips */}
            <div className="sd-tabular mt-5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--sd-ink-muted)] sm:flex-nowrap">
              <span className="whitespace-nowrap rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2.5 py-1">
                PGlite WASM &lt;50ms
              </span>
              <span className="whitespace-nowrap rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2.5 py-1">
                Calibrated Ghost Match
              </span>
              <span className="whitespace-nowrap rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2.5 py-1">
                Ed25519 Signed
              </span>
            </div>
          </div>

          {/* Right 7 Columns: Soft Rounded Stage (Video + Embedded Dark IDE Preview) */}
          <div className="lg:col-span-7">
            <HeroDemoStage
              activeArena={selectedArena}
              stageMode={stageMode}
              onStageModeChange={setStageMode}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
