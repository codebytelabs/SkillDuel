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
    totalDurationMs > 0
      ? Math.min(1, Math.max(0, (totalDurationMs - remainingMs) / totalDurationMs))
      : 0;
  const stages = Array.from({ length: stageCount }, (_, idx) => idx);
  const visibleStageCount = Math.min(stageCount, 5);
  const stageDisplayNum = Math.min(activeStageIndex + 1, stageCount);

  return (
    <header
      className="shrink-0 border-b border-[#E5E2DC] bg-[#FAF8F5] text-[#1A1D24]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <div className="mx-auto grid min-h-[68px] w-full max-w-[1920px] grid-cols-1 items-center gap-2.5 px-3 py-2.5 sm:px-5 md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-0">
        {/* Left Sector: Brand exit + YOU Elo + rounded S1/S2/S3 stage pills */}
        <div className="flex min-w-0 items-center justify-between gap-3 md:justify-start md:gap-5">
          <Link
            href="/arena"
            aria-label="Exit arena and return to arena picker"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-3 py-1.5 text-[0.75rem] font-bold text-[#1A1D24] transition-[background-color,transform] duration-150 hover:bg-[#F3F0EA] active:translate-y-[1px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit</span>
          </Link>

          <div className="min-w-0 flex-1 md:max-w-[260px]">
            <div className="sd-tabular flex items-baseline gap-1.5 truncate text-[0.75rem]">
              <span className="font-bold text-[#1A1D24]">YOU</span>
              <span className="text-[#525866]">({playerElo} ELO)</span>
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
                    className={`sd-tabular inline-flex h-6 flex-1 items-center justify-center rounded-lg text-[0.6875rem] font-bold leading-none transition-colors duration-150 ${
                      passed
                        ? "border-b-[2px] border-[#059669] bg-[#10B981] text-[#06130E]"
                        : active
                          ? "border-b-[2px] border-[#C23B15] bg-[#FF5A2C] text-[#111214]"
                          : "border border-[#DDD8CF] bg-white text-[#525866]"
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
        <div className="flex flex-col items-center justify-center border-y border-[#E5E2DC] py-1.5 md:border-y-0 md:px-5 md:py-0">
          <div
            aria-live="off"
            className={`sd-tabular text-[1.75rem] font-bold leading-none tracking-[0.015em] sm:text-[2rem] ${
              isCritical ? "text-[#C62828]" : "text-[#1A1D24]"
            }`}
          >
            {formatChrono(remainingMs)}
          </div>

          <div
            aria-hidden="true"
            className="mt-1.5 flex h-2 w-[172px] items-end justify-between gap-px"
          >
            {TICK_INDICES.map((tick) => {
              const threshold = tick / (TICK_INDICES.length - 1);
              const passed = threshold <= elapsedFraction;
              const isMajor = tick % 6 === 0;
              return (
                <span
                  key={tick}
                  className={`w-[2px] rounded-full ${isMajor ? "h-2" : "h-1"} ${
                    passed
                      ? isCritical
                        ? "bg-[#C62828]"
                        : "bg-[#FF5A2C]"
                      : "bg-[#DCD7CE]"
                  }`}
                />
              );
            })}
          </div>

          <div className="sd-tabular mt-1 text-[0.6875rem] font-medium text-[#525866]">
            {stageCount > 3
              ? `Round ${stageDisplayNum} / ${stageCount}`
              : `Stage ${stageDisplayNum} / ${stageCount}`}{" "}
            · {arenaTitle}
          </div>
        </div>

        {/* Right Sector: Opponent / Verified Ghost + LIVE SYNC readout */}
        <div className="flex min-w-0 items-center justify-between gap-3 md:justify-end md:gap-4">
          <div className="min-w-0 flex-1 md:max-w-[240px] md:text-right">
            <div className="sd-tabular flex items-baseline gap-1.5 truncate text-[0.75rem] md:justify-end">
              <span className="font-bold text-[#1A1D24]">
                {isGhost ? "VERIFIED GHOST" : opponentLabel}
              </span>
              <span className="text-[#525866]">· {opponentElo} ELO</span>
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
                    className={`sd-tabular inline-flex h-6 flex-1 items-center justify-center rounded-lg text-[0.6875rem] font-bold leading-none transition-colors duration-150 ${
                      passed
                        ? "border-b-[2px] border-[#059669] bg-[#10B981] text-[#06130E]"
                        : "border border-[#DDD8CF] bg-white text-[#525866]"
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
              className={`sd-tabular inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[0.6875rem] font-semibold leading-none ${
                isOnline
                  ? "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]"
                  : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3 w-3 text-[#059669]" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3 w-3 text-[#C62828]" aria-hidden="true" />
              )}
              <span>
                {!isOnline
                  ? "OFFLINE"
                  : syncLatencyMs !== null
                    ? `LIVE ${syncLatencyMs}ms`
                    : "LOCAL RUN"}
              </span>
            </span>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute arena cues" : "Mute arena cues"}
              aria-pressed={!muted}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white text-[#525866] transition-[color,background-color,transform] duration-150 hover:bg-[#F3F0EA] hover:text-[#1A1D24] active:translate-y-[1px]"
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
