"use client";

import Link from "next/link";
import { ArrowLeft, Volume2, VolumeX, Wifi, WifiOff } from "lucide-react";
import { formatChrono } from "./types";

interface SplitSectorHudProps {
  arenaTitle: string;
  playerElo: number;
  opponentLabel: string;
  opponentElo: number;
  isGhost: boolean;
  stageCount: number;
  activeStageIndex: number;
  playerStagesPassed: number;
  opponentStagesPassed: number;
  remainingMs: number;
  totalDurationMs: number;
  syncLatencyMs: number | null;
  isOnline: boolean;
  muted: boolean;
  onToggleMute: () => void;
}

const TICK_INDICES = Array.from({ length: 24 }, (_, idx) => idx);

export function SplitSectorHud({
  arenaTitle,
  playerElo,
  opponentLabel,
  opponentElo,
  isGhost,
  stageCount,
  activeStageIndex,
  playerStagesPassed,
  opponentStagesPassed,
  remainingMs,
  totalDurationMs,
  syncLatencyMs,
  isOnline,
  muted,
  onToggleMute,
}: SplitSectorHudProps) {
  const isCritical = remainingMs <= 15_000;
  const elapsedFraction =
    totalDurationMs > 0 ? Math.min(1, Math.max(0, (totalDurationMs - remainingMs) / totalDurationMs)) : 0;
  const stages = Array.from({ length: stageCount }, (_, idx) => idx);
  const visibleStageCount = Math.min(stageCount, 5);
  const stageDisplayNum = Math.min(activeStageIndex + 1, stageCount);

  return (
    <header className="shrink-0 border-b border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-ink)]">
      <div className="mx-auto grid min-h-[64px] w-full max-w-[1920px] grid-cols-1 items-center gap-2 px-3 py-2 sm:px-5 md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-0">
        {/* Left Sector: Brand exit + YOU Elo + S1/S2/S3 stage pills */}
        <div className="flex min-w-0 items-center justify-between gap-3 md:justify-start md:gap-5">
          <Link
            href="/"
            aria-label="Exit arena and return home"
            className="sd-tabular inline-flex shrink-0 items-center gap-1.5 rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2 py-1 text-[0.6875rem] font-semibold tracking-[0.04em] text-[var(--sd-ink-muted)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)] hover:text-[var(--sd-ink)]"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            <span className="hidden xl:inline">SKILLDUEL // ARENA</span>
            <span className="xl:hidden">EXIT</span>
          </Link>

          <div className="min-w-0 flex-1 md:max-w-[260px]">
            <div className="sd-tabular flex items-baseline gap-1.5 truncate text-[0.75rem]">
              <span className="font-bold text-[var(--sd-ink)]">YOU</span>
              <span className="text-[var(--sd-ink-muted)]">({playerElo} ELO)</span>
            </div>
            <div
              className="mt-1 flex items-center gap-1.5"
              aria-label={`Your progress: ${playerStagesPassed} of ${stageCount} stages cleared`}
            >
              {stages.slice(0, visibleStageCount).map((idx) => {
                const passed = idx < playerStagesPassed;
                const active = idx === activeStageIndex && !passed;
                const label = stageCount > 3 ? `R${idx + 1}` : `S${idx + 1}`;
                return (
                  <span
                    key={idx}
                    className={`sd-tabular inline-flex h-5 flex-1 items-center justify-center rounded-[var(--sd-radius-xs)] text-[0.6875rem] font-bold leading-none transition-colors duration-[140ms] ${
                      passed
                        ? "bg-[var(--sd-verified)] text-[#06130E]"
                        : active
                          ? "bg-[var(--sd-accent)] text-[var(--sd-accent-ink)]"
                          : "border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-subtle)]"
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center Sector: Calibrated Tabular Chronograph + Micro-Tick Ruler */}
        <div className="flex flex-col items-center justify-center border-y border-[var(--sd-border)] py-1.5 md:border-y-0 md:px-4 md:py-0">
          <div
            aria-live="off"
            className={`sd-tabular text-[1.75rem] font-bold leading-none tracking-[0.02em] sm:text-[2rem] ${
              isCritical ? "text-[var(--sd-danger)]" : "text-[var(--sd-ink)]"
            }`}
          >
            {formatChrono(remainingMs)}
          </div>

          <div
            aria-hidden="true"
            className="mt-1 flex h-2 w-[164px] items-end justify-between gap-px"
          >
            {TICK_INDICES.map((tick) => {
              const threshold = tick / (TICK_INDICES.length - 1);
              const passed = threshold <= elapsedFraction;
              const isMajor = tick % 6 === 0;
              return (
                <span
                  key={tick}
                  className={`w-[1px] ${isMajor ? "h-2" : "h-1"} ${
                    passed
                      ? isCritical
                        ? "bg-[var(--sd-danger)]"
                        : "bg-[var(--sd-accent)]"
                      : "bg-[var(--sd-border)]"
                  }`}
                />
              );
            })}
          </div>

          <div className="sd-tabular mt-0.5 text-[0.6875rem] text-[var(--sd-ink-muted)]">
            {stageCount > 3 ? `Round ${stageDisplayNum} / ${stageCount}` : `Stage ${stageDisplayNum} / ${stageCount}`} · {arenaTitle}
          </div>
        </div>

        {/* Right Sector: Opponent / Verified Ghost + LIVE SYNC readout */}
        <div className="flex min-w-0 items-center justify-between gap-3 md:justify-end md:gap-4">
          <div className="min-w-0 flex-1 md:max-w-[240px] md:text-right">
            <div className="sd-tabular flex items-baseline gap-1.5 truncate text-[0.75rem] md:justify-end">
              <span className="font-bold text-[var(--sd-ink)]">
                {isGhost ? "VERIFIED GHOST" : opponentLabel}
              </span>
              <span className="text-[var(--sd-ink-muted)]">· {opponentElo} ELO</span>
            </div>
            <div
              className="mt-1 flex items-center gap-1.5"
              aria-label={`Opponent progress: ${opponentStagesPassed} of ${stageCount} stages cleared`}
            >
              {stages.slice(0, visibleStageCount).map((idx) => {
                const passed = idx < opponentStagesPassed;
                const label = stageCount > 3 ? `R${idx + 1}` : `S${idx + 1}`;
                return (
                  <span
                    key={idx}
                    className={`sd-tabular inline-flex h-5 flex-1 items-center justify-center rounded-[var(--sd-radius-xs)] text-[0.6875rem] font-bold leading-none transition-colors duration-[140ms] ${
                      passed
                        ? "bg-[var(--sd-verified)] text-[#06130E]"
                        : "border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-subtle)]"
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`sd-tabular inline-flex items-center gap-1.5 rounded-[var(--sd-radius-xs)] border px-2 py-1 text-[0.6875rem] font-medium leading-none ${
                isOnline
                  ? "border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-muted)]"
                  : "border-[var(--sd-danger)] bg-[#2A1215] text-[var(--sd-danger)]"
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3 w-3 text-[var(--sd-verified)]" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3 w-3 text-[var(--sd-danger)]" aria-hidden="true" />
              )}
              <span>
                {!isOnline
                  ? "OFFLINE"
                  : syncLatencyMs !== null
                    ? `LIVE SYNC ${syncLatencyMs}ms`
                    : "LOCAL RUN"}
              </span>
            </span>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute arena cues" : "Mute arena cues"}
              aria-pressed={!muted}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-muted)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)] hover:text-[var(--sd-ink)]"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
