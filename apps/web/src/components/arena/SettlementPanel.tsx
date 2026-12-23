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

export function SettlementPanel({
  summary,
  arenaTitle,
  onRematch,
}: SettlementPanelProps) {
  const [copied, setCopied] = useState(false);

  const maxSplit = Math.max(1, ...summary.stageSplitsMs);
  const deltaPrefix = summary.eloDelta > 0 ? "+" : "";
  const isUnrated = !summary.rated;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0C0EE6] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settlement-heading"
        className="w-full max-w-[560px] overflow-hidden rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink)]"
      >
        {/* Left Signal Orange Calibration Notch Bar */}
        <div className="border-l-4 border-[var(--sd-accent)] px-6 py-6 sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="sd-tabular text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
                {arenaTitle} / {isUnrated ? "Unrated" : summary.serverVerified ? "Verified Settlement" : "Pending Verification"}
              </div>
              <h2
                id="settlement-heading"
                className="mt-1 text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]"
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

            <div className="text-right">
              <div className="sd-tabular text-[2.25rem] font-bold leading-none text-[var(--sd-ink)]">
                {summary.eloAfter}
              </div>
              <div
                className={`sd-tabular mt-1 text-[0.875rem] font-bold ${
                  !summary.serverVerified || isUnrated
                    ? "text-[var(--sd-ink-muted)]"
                    : summary.eloDelta >= 0
                      ? "text-[var(--sd-verified)]"
                      : "text-[var(--sd-danger)]"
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
            <p className="mt-4 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-bg)] px-3 py-2 text-[0.8125rem] text-[var(--sd-ink-muted)]">
              {summary.opponentDisclosure}
            </p>
          ) : null}

          {/* Integrity / Unrated Notice */}
          <div
            className={`mt-3 flex items-start gap-2 rounded-[var(--sd-radius-sm)] border px-3 py-2 text-[0.8125rem] ${
              summary.integrityScore < 0.8
                ? "border-[var(--sd-danger)] bg-[#2A1215] text-[var(--sd-danger)]"
                : "border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-ink-muted)]"
            }`}
          >
            {summary.integrityScore < 0.8 ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-verified)]"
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
            <p className="mt-2 text-[0.8125rem] text-[var(--sd-ink-muted)]">
              {summary.note}
            </p>
          ) : null}

          {/* Stage Split Telemetry Bars */}
          <div className="mt-5 space-y-2 border-t border-[var(--sd-border)] pt-4">
            <div className="sd-tabular flex items-center justify-between text-[0.75rem] text-[var(--sd-ink-subtle)]">
              <span>STAGE SPLITS</span>
              <span>TOTAL {formatChrono(summary.solveMs)}</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {summary.stageSplitsMs.map((splitMs, idx) => (
                <div key={idx} className="grid grid-cols-[40px_1fr_64px] items-center gap-2.5">
                  <span className="sd-tabular text-[0.75rem] font-semibold text-[var(--sd-ink-muted)]">
                    S{idx + 1}
                  </span>
                  <div className="h-2 overflow-hidden rounded-[var(--sd-radius-xs)] bg-[var(--sd-surface-sunk)]">
                    <div
                      className="h-full bg-[var(--sd-verified)]"
                      style={{ width: `${Math.max(8, (splitMs / maxSplit) * 100)}%` }}
                    />
                  </div>
                  <span className="sd-tabular text-right text-[0.75rem] text-[var(--sd-ink)]">
                    {formatChrono(splitMs)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions: Rematch primary, Copy Rank Card, Verify Receipt */}
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRematch}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-4 text-[0.9375rem] font-bold text-[var(--sd-accent-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[#E84600]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Rematch</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyCard()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-bg)] px-4 text-[0.875rem] font-medium text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[var(--sd-verified)]" aria-hidden="true" />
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
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-bg)] px-4 text-[0.875rem] font-medium text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)]"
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
