"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Link2 } from "lucide-react";
import type { ArenaSlug } from "@skillduel/shared/domain";
import { BragHeroStage } from "./BragHeroStage";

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
      data-surface="graphite"
      aria-labelledby="hero-headline"
      className="relative overflow-hidden bg-[#0D0E12] text-[#F3F3EF]"
    >
      {/* Subtle 1px chronograph tick-ruler top accent */}
      <div
        aria-hidden="true"
        className="h-2.5 w-full border-b border-white/[0.08]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to right, rgba(255,255,255,0.22) 0, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 48px), repeating-linear-gradient(to right, rgba(255,255,255,0.09) 0, rgba(255,255,255,0.09) 1px, transparent 1px, transparent 12px)",
          backgroundSize: "100% 100%, 100% 55%",
          backgroundPosition: "left top, left top",
          backgroundRepeat: "no-repeat",
        }}
      />

      {/* Warm Signal Orange ambient stadium glow (strictly subtle, zero purple) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 58% 62% at 72% 48%, rgba(255, 77, 0, 0.10), transparent 72%)",
        }}
      />

      <div className="relative mx-auto max-w-[1280px] px-4 py-10 sm:px-6 md:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left 5 Columns: Direct Headline + Machined Hardware Controls */}
          <div className="lg:col-span-5">
            <h1
              id="hero-headline"
              className="text-[clamp(2.75rem,5vw,4.25rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-[#F3F3EF]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              3-Minute Skill Duels.
              <br />
              Earn Your Elo.
            </h1>
            <div
              aria-hidden="true"
              className="mt-4 h-1 w-20 bg-[#FF4D00]"
            />

            <p className="mt-5 max-w-[42ch] text-[1.0625rem] leading-[1.52] text-[#A0A5B1]">
              Live 1v1 battles in Bug Hunt, SQL Speedrun, and AI vs Real. Play in under
              10 seconds with zero signup wall.
            </p>

            {/* Machined Hardware Key Arena Selector */}
            <div
              role="radiogroup"
              aria-label="Choose duel arena"
              className="mt-7 grid w-full max-w-[420px] grid-cols-3 gap-2"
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
                    className={`flex h-10 items-center justify-center gap-2 rounded-[8px] border px-2.5 text-[0.8125rem] font-semibold leading-none transition-[background-color,border-color,color,transform] duration-[var(--sd-dur-fast)] active:scale-[0.98] sm:text-[0.84375rem] ${
                      isSelected
                        ? "border-white/25 bg-[#1C1F27] text-[#F3F3EF] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                        : "border-white/[0.09] bg-[#121419] text-[#A0A5B1] hover:border-white/20 hover:text-[#F3F3EF]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        isSelected ? "bg-[#FF4D00]" : "bg-white/20"
                      }`}
                    />
                    <span className="whitespace-nowrap">{option.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Primary Button-in-Button CTA + Secondary Challenge Button */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/arena/${selectedArena}?mode=daily`}
                className="group inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#FF4D00] pl-6 pr-2 text-[0.9375rem] font-bold tracking-[-0.01em] text-[#111214] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF5E1A] active:scale-[0.98]"
              >
                <span>Play Today&apos;s Duel</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#111214]/35 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>

              <button
                type="button"
                onClick={handleChallengeCopy}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 text-[0.875rem] font-semibold text-[#F3F3EF] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/30 hover:bg-white/[0.09] active:scale-[0.98]"
              >
                {copyState === "copied" ? (
                  <>
                    <Check className="h-4 w-4 text-[#14C58A]" aria-hidden="true" />
                    <span>Invite Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-[#A0A5B1]" aria-hidden="true" />
                    <span>
                      {copyState === "error" ? "Copy Unavailable" : "Challenge a Friend"}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* Honest 1-Line Live Spec Strip */}
            <div className="sd-tabular mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.75rem] leading-[1.5] text-[#A0A5B1]">
              <span>PGlite WASM &lt;50ms</span>
              <span aria-hidden="true" className="text-white/20">/</span>
              <span>8s Verified Ghost</span>
              <span aria-hidden="true" className="text-white/20">/</span>
              <span>Ed25519 Signed</span>
            </div>
          </div>

          {/* Right 7 Columns: Machined Double-Bezel Broadcast Stage */}
          <div className="lg:col-span-7">
            <BragHeroStage activeArena={selectedArena} />
          </div>
        </div>
      </div>
    </section>
  );
}
