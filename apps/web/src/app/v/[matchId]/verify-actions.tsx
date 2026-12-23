"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

interface VerifyActionsProps {
  matchId: string;
  arenaSlug: string;
  arenaTitle: string;
  displayElo: number;
  solveFormatted: string;
  ogCardPath: string;
  squareCardPath: string;
}

export function VerifyActions({
  matchId,
  arenaSlug,
  arenaTitle,
  displayElo,
  solveFormatted,
  ogCardPath,
  squareCardPath,
}: VerifyActionsProps) {
  const [copiedKey, setCopiedKey] = useState<"card" | "challenge" | null>(null);
  const [format, setFormat] = useState<"og" | "square">("og");

  const activeCardPath = format === "square" ? squareCardPath : ogCardPath;

  async function copyText(kind: "card" | "challenge") {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://skillduel.xyz";
    const text =
      kind === "card"
        ? `${origin}${activeCardPath}`
        : `Solved ${arenaTitle} in ${solveFormatted} (Elo ${displayElo}). Beat my splits: ${origin}/v/${matchId}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === kind ? null : current));
      }, 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "true");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedKey(kind);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === kind ? null : current));
      }, 2000);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={`/arena/${arenaSlug}`}
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--sd-accent-ink)] transition-opacity duration-150 hover:opacity-90"
        >
          Beat This Score
        </a>

        <button
          type="button"
          onClick={() => void copyText("card")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border-strong)] bg-[var(--sd-surface)] px-4 py-2.5 text-sm font-medium text-[var(--sd-ink)] transition-colors duration-150 hover:bg-[var(--sd-surface-sunk)]"
        >
          {copiedKey === "card" ? (
            <Check className="h-4 w-4 text-[var(--sd-verified)]" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{copiedKey === "card" ? "Rank Card URL Copied" : "Copy Rank Card URL"}</span>
        </button>

        <button
          type="button"
          onClick={() => void copyText("challenge")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-2.5 text-sm font-medium text-[var(--sd-ink)] transition-colors duration-150 hover:bg-[var(--sd-surface-sunk)]"
        >
          {copiedKey === "challenge" ? (
            <Check className="h-4 w-4 text-[var(--sd-verified)]" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{copiedKey === "challenge" ? "Challenge Link Copied" : "Copy Challenge Link"}</span>
        </button>

        <a
          href={activeCardPath}
          download={`skillduel-rank-card-${matchId.slice(-6)}-${format}.png`}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-2.5 text-sm font-medium text-[var(--sd-ink-muted)] transition-colors duration-150 hover:text-[var(--sd-ink)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Download PNG</span>
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sd-ink-muted)]">
        <span className="font-medium">Card format:</span>
        <button
          type="button"
          onClick={() => setFormat("og")}
          aria-pressed={format === "og"}
          className={`rounded-[var(--sd-radius-sm)] border px-2.5 py-1 sd-tabular transition-colors duration-150 ${
            format === "og"
              ? "border-[var(--sd-border-strong)] bg-[var(--sd-ink)] text-[var(--sd-bg)]"
              : "border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
          }`}
        >
          1200x630 OG
        </button>
        <button
          type="button"
          onClick={() => setFormat("square")}
          aria-pressed={format === "square"}
          className={`rounded-[var(--sd-radius-sm)] border px-2.5 py-1 sd-tabular transition-colors duration-150 ${
            format === "square"
              ? "border-[var(--sd-border-strong)] bg-[var(--sd-ink)] text-[var(--sd-bg)]"
              : "border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
          }`}
        >
          1080x1080 Square
        </button>
      </div>
    </div>
  );
}
