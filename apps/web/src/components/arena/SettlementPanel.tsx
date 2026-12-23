"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";
import { formatChrono, type SettlementSummary } from "./types";

interface SettlementPanelProps {
  summary: SettlementSummary;
  arenaTitle: string;
  onRematch: () => void;
}

function getSettlementAccent(arenaSlug: string) {
  if (arenaSlug === "bug-hunt") {
    return {
      stripBg: "bg-[#EBF9F2] border-[#A7F3D0]",
      badgeText: "text-[#065F46]",
      notch: "bg-[#10B981]",
      primaryBtn:
        "border-b-[3px] border-[#059669] bg-[#10B981] text-[#06130E] hover:bg-[#059669] hover:text-white",
    };
  }
  if (arenaSlug === "sql-speedrun") {
    return {
      stripBg: "bg-[#EEF4FF] border-[#BFDBFE]",
      badgeText: "text-[#1E40AF]",
      notch: "bg-[#2563EB]",
      primaryBtn:
        "border-b-[3px] border-[#1D4ED8] bg-[#2563EB] text-white hover:bg-[#1D4ED8]",
    };
  }
  return {
    stripBg: "bg-[#FFF1EB] border-[#FED7AA]",
    badgeText: "text-[#9A3412]",
    notch: "bg-[#FF5A2C]",
    primaryBtn:
      "border-b-[3px] border-[#C23B15] bg-[#FF5A2C] text-[#111214] hover:bg-[#E84D20]",
  };
}

export function SettlementPanel({
  summary,
  arenaTitle,
  onRematch,
}: SettlementPanelProps) {
  const [copied, setCopied] = useState(false);

  const maxSplit = Math.max(1, ...summary.stageSplitsMs);
  const deltaPrefix = summary.eloDelta > 0 ? "+" : "";
  const isUnrated = !summary.rated;
  const accent = getSettlementAccent(summary.arenaSlug);

  async function handleCopyCard() {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${summary.receiptPath ?? `/v/${summary.matchId}`}`
        : `https://skillduel.xyz/v/${summary.matchId}`;
    const text = `Finished ${arenaTitle} in ${formatChrono(summary.solveMs)} (Integrity ${summary.integrityScore.toFixed(2)}). Receipt: ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1D24]/60 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settlement-heading"
        className="w-full max-w-[560px] overflow-hidden rounded-[24px] border border-[#E5E2DC] border-b-[4px] border-b-[#D5D0C6] bg-white text-[#1A1D24]"
        style={{ fontFamily: "var(--sd-font-body)" }}
      >
        {/* Soft Calibration Slip Top Notch Bar */}
        <div className={`h-2 w-full ${accent.notch}`} aria-hidden="true" />

        <div className="px-6 py-6 sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span
                className={`sd-tabular inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-bold ${accent.stripBg} ${accent.badgeText}`}
              >
                {arenaTitle} /{" "}
                {isUnrated
                  ? "Unrated"
                  : summary.serverVerified
                    ? "Verified Settlement"
                    : "Pending Verification"}
              </span>
              <h2
                id="settlement-heading"
                className="mt-2.5 text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] text-[#1A1D24]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                {isUnrated
                  ? "Recorded as Unrated"
                  : !summary.serverVerified
                    ? "Match Complete (Unverified)"
                    : summary.won
                      ? "Duel Won"
                      : "Duel Finished"}
              </h2>
            </div>

            <div className="rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] px-4 py-2.5 text-right">
              <div className="sd-tabular text-[2rem] font-bold leading-none text-[#1A1D24]">
                {summary.eloAfter}
              </div>
              <div
                className={`sd-tabular mt-1 text-[0.75rem] font-bold ${
                  !summary.serverVerified || isUnrated
                    ? "text-[#525866]"
                    : summary.eloDelta >= 0
                      ? "text-[#047857]"
                      : "text-[#B91C1C]"
                }`}
              >
                {summary.serverVerified && !isUnrated
                  ? `${deltaPrefix}${summary.eloDelta} ELO`
                  : "0 ELO CHANGE"}
              </div>
            </div>
          </div>

          {/* Transparent Ghost Disclosure */}
          {summary.isGhostOpponent ? (
            <p className="mt-4 rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] px-3.5 py-2.5 text-[0.8125rem] font-medium text-[#4C1D95]">
              {summary.opponentDisclosure}
            </p>
          ) : null}

          {/* Integrity / Unrated Notice */}
          <div
            className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[0.8125rem] font-medium ${
              summary.integrityScore < 0.8
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                : "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]"
            }`}
          >
            {summary.integrityScore < 0.8 ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                aria-hidden="true"
              />
            )}
            <span>
              {summary.integrityScore < 0.8
                ? `Integrity score ${summary.integrityScore.toFixed(2)} (<0.80 threshold). Match recorded as Unrated; opponent Elo unchanged.`
                : `Integrity ${summary.integrityScore.toFixed(2)} | Total time ${formatChrono(summary.solveMs)} | Division ${summary.division}`}
            </span>
          </div>

          {summary.note ? (
            <p className="mt-2.5 text-[0.8125rem] text-[#525866]">{summary.note}</p>
          ) : null}

          {/* Stage Split Telemetry Bars */}
          <div className="mt-5 space-y-2.5 rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-4">
            <div className="sd-tabular flex items-center justify-between text-[0.6875rem] font-semibold text-[#525866]">
              <span>STAGE SPLITS</span>
              <span>TOTAL {formatChrono(summary.solveMs)}</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {summary.stageSplitsMs.map((splitMs, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[40px_1fr_64px] items-center gap-2.5"
                >
                  <span className="sd-tabular text-[0.75rem] font-bold text-[#1A1D24]">
                    S{idx + 1}
                  </span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#E5E2DC]">
                    <div
                      className="h-full rounded-full bg-[#10B981]"
                      style={{
                        width: `${Math.max(8, (splitMs / maxSplit) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="sd-tabular text-right text-[0.75rem] font-semibold text-[#1A1D24]">
                    {formatChrono(splitMs)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Share Link Hint */}
          <div className="sd-tabular mt-4 flex items-center justify-between gap-2 text-[0.75rem] text-[#525866]">
            <span className="truncate">
              Share URL: skillduel.xyz{summary.receiptPath ?? `/v/${summary.matchId}`}
            </span>
          </div>

          {/* Actions: Tactile Rematch primary, Copy Rank Card, Verify Receipt */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRematch}
              className={`inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[0.9375rem] font-bold transition-[transform,background-color,color] duration-150 active:translate-y-[1px] active:border-b-[2px] ${accent.primaryBtn}`}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Rematch</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyCard()}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#DDD8CF] border-b-[3px] border-b-[#CFC9BE] bg-[#FAF8F5] px-4 text-[0.875rem] font-bold text-[#1A1D24] transition-[transform,background-color] duration-150 hover:bg-[#F1EDE6] active:translate-y-[1px] active:border-b-[2px]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Rank Card</span>
                </>
              )}
            </button>

            {summary.receiptPath ? (
              <Link
                href={summary.receiptPath}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#DDD8CF] border-b-[3px] border-b-[#CFC9BE] bg-white px-4 text-[0.875rem] font-bold text-[#1A1D24] transition-[transform,background-color] duration-150 hover:bg-[#FAF8F5] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Verify Receipt</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
