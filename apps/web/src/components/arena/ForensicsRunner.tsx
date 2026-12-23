"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Crosshair, X } from "lucide-react";
import type { ClientForensicsStage } from "./types";

interface ForensicsRunnerProps {
  stages: ClientForensicsStage[];
  activeStageIndex: number;
  disabled: boolean;
  onRoundComplete: (payload: {
    puzzleId: string;
    verdict: "real" | "synthetic" | "timeout";
    pin: { x: number; y: number } | null;
    roundMs: number;
    serverCorrect: boolean | null;
    feedback: string;
  }) => void;
}

interface SessionRound {
  id: string;
  media_url: string;
  title?: string;
  prompt?: string;
  round_time_ms?: number;
}

export function ForensicsRunner({
  stages,
  activeStageIndex,
  disabled,
  onRoundComplete,
}: ForensicsRunnerProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionRounds, setSessionRounds] = useState<SessionRound[] | null>(null);
  const [pin, setPin] = useState<{ x: number; y: number } | null>(null);
  const [roundElapsedMs, setRoundElapsedMs] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    correct: boolean | null;
    text: string;
  } | null>(null);

  const stage = stages[activeStageIndex];
  const round = sessionRounds?.[activeStageIndex];
  const roundLimitMs = round?.round_time_ms ?? stage?.roundTimeMs ?? 12_000;
  const mediaUrl = round?.media_url ?? stage?.mediaUrl ?? "/assets/forensics/photo-tokyo-real.png";
  const roundTitle = round?.title ?? stage?.title ?? "Forensics Case";
  const roundPrompt =
    round?.prompt ??
    stage?.promptMarkdown ??
    "Inspect light reflections and edge artifacts. Classify Real or Synthetic AI.";
  const puzzleId = round?.id ?? stage?.id ?? "";

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/forensics/session", { method: "POST" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          session_id?: string;
          sessionId?: string;
          rounds?: SessionRound[];
          cases?: SessionRound[];
        };
        if (cancelled) return;
        setSessionId(data.session_id ?? data.sessionId ?? null);
        const list = data.rounds ?? data.cases;
        if (Array.isArray(list) && list.length > 0) {
          setSessionRounds(list);
        }
      } catch {
        // Forensics API may not be mounted yet; continue with stripped stage media.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setPin(null);
    setRoundElapsedMs(0);
  }, [activeStageIndex]);

  const submitVerdict = useCallback(
    async (verdict: "real" | "synthetic" | "timeout") => {
      if (disabled || submitting || !puzzleId) return;
      setSubmitting(true);

      let serverCorrect: boolean | null = null;
      let feedback =
        verdict === "timeout"
          ? "Round clock expired. Recorded as timeout."
          : `Verdict logged: ${verdict === "real" ? "REAL" : "SYNTHETIC AI"}. Awaiting server settlement.`;

      try {
        const res = await fetch("/api/forensics/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: sessionId,
            puzzle_id: puzzleId,
            verdict,
            pin,
            elapsed_ms: roundElapsedMs,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            correct?: boolean;
            artifact_hint?: string;
            message?: string;
          };
          if (typeof data.correct === "boolean") {
            serverCorrect = data.correct;
            feedback = data.correct
              ? data.artifact_hint ?? "Correct verdict verified by server."
              : data.artifact_hint ?? "Incorrect verdict verified by server.";
          } else if (data.message) {
            feedback = data.message;
          }
        }
      } catch {
        // Server endpoint not reachable; verdict recorded for settlement without client scoring.
      }

      setLastFeedback({ correct: serverCorrect, text: feedback });
      setSubmitting(false);
      onRoundComplete({
        puzzleId,
        verdict,
        pin,
        roundMs: roundElapsedMs,
        serverCorrect,
        feedback,
      });
    },
    [disabled, submitting, puzzleId, sessionId, pin, roundElapsedMs, onRoundComplete]
  );

  // Per-round 12s tick timer
  useEffect(() => {
    if (disabled || submitting || !stage) return;
    const started = performance.now();
    const id = window.setInterval(() => {
      const elapsed = Math.floor(performance.now() - started);
      if (elapsed >= roundLimitMs) {
        setRoundElapsedMs(roundLimitMs);
        window.clearInterval(id);
        void submitVerdict("timeout");
      } else {
        setRoundElapsedMs(elapsed);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [activeStageIndex, disabled, submitting, roundLimitMs, stage, submitVerdict]);

  // Keyboard hotkeys: 1 = REAL, 2 = SYNTHETIC AI
  useEffect(() => {
    if (disabled || submitting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (event.key === "1") {
        event.preventDefault();
        void submitVerdict("real");
      } else if (event.key === "2") {
        event.preventDefault();
        void submitVerdict("synthetic");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, submitting, submitVerdict]);

  const handleStageClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Number(((event.clientX - rect.left) / rect.width).toFixed(3));
    const y = Number(((event.clientY - rect.top) / rect.height).toFixed(3));
    setPin({
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    });
  };

  if (!stage) return null;

  const roundRemainingMs = Math.max(0, roundLimitMs - roundElapsedMs);
  const progressPct = Math.min(100, (roundRemainingMs / roundLimitMs) * 100);
  const urgent = roundRemainingMs <= 3_500;

  return (
    <div
      className="mx-auto flex w-full max-w-[920px] flex-1 flex-col justify-between gap-4 px-3 py-4 sm:px-6"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      {/* Top round metadata + 12s tick bar */}
      <div className="rounded-2xl border border-[#FED7AA] bg-[#FFF1EB] p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1
              className="text-[1.1875rem] font-extrabold tracking-[-0.02em] text-[#111214]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Round {activeStageIndex + 1}: {roundTitle}
            </h1>
            <p className="mt-1 text-[0.875rem] leading-[1.45] text-[#525866]">
              {roundPrompt}
            </p>
          </div>
          <span
            className={`sd-tabular rounded-full border bg-white px-3 py-1 text-[0.9375rem] font-bold ${
              urgent
                ? "border-[#FECACA] text-[#B91C1C]"
                : "border-[#FED7AA] text-[#9A3412]"
            }`}
          >
            {(roundRemainingMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div
          aria-hidden="true"
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white"
        >
          <div
            className={`h-full origin-left rounded-full transition-transform duration-100 ${
              urgent ? "bg-[#C62828]" : "bg-[#FF5A2C]"
            }`}
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      {/* Tap-to-pin artifact media stage (embedded dark #16181D frame) */}
      <div className="flex flex-1 flex-col items-center justify-center">
        <button
          type="button"
          onClick={handleStageClick}
          aria-label="Inspect forensics image and tap to pin suspicious artifact coordinate"
          className="relative w-full max-w-[760px] overflow-hidden rounded-[24px] border border-[#262A34] bg-[#16181D] p-0 text-left focus-visible:outline-offset-4"
        >
          <img
            src={mediaUrl}
            alt={roundTitle}
            width={1024}
            height={576}
            className="block max-h-[50dvh] w-full object-contain"
          />

          {pin ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 border-[#FF5A2C] bg-[#FF5A2C]/15"
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
            >
              <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#FF5A2C]" />
              <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#FF5A2C]" />
            </span>
          ) : null}
        </button>

        <div className="sd-tabular mt-2.5 flex w-full max-w-[760px] flex-wrap items-center justify-between gap-3 text-[0.75rem] text-[#525866]">
          <span className="inline-flex items-center gap-1.5">
            <Crosshair className="h-3.5 w-3.5 text-[#C2410C]" aria-hidden="true" />
            {pin
              ? `Pinned coordinate (${pin.x.toFixed(2)}, ${pin.y.toFixed(2)})`
              : "Optional: tap image to pin an artifact coordinate"}
          </span>
          <span>Hotkeys: [1] Real, [2] Synthetic AI</span>
        </div>

        {lastFeedback ? (
          <div
            role="status"
            className={`mt-3 flex w-full max-w-[760px] items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[0.8125rem] font-medium ${
              lastFeedback.correct === true
                ? "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]"
                : lastFeedback.correct === false
                  ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                  : "border-[#E5E2DC] bg-white text-[#525866]"
            }`}
          >
            {lastFeedback.correct === true ? (
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : lastFeedback.correct === false ? (
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : null}
            <span>{lastFeedback.text}</span>
          </div>
        ) : null}
      </div>

      {/* Tactile mobile-first dual verdict action bar */}
      <div className="mx-auto grid w-full max-w-[760px] grid-cols-2 gap-3 pb-1">
        <button
          type="button"
          disabled={disabled || submitting}
          onClick={() => void submitVerdict("real")}
          className="flex h-14 items-center justify-center gap-2 rounded-xl border-b-[3px] border-[#059669] bg-[#10B981] text-[0.9375rem] font-bold tracking-[0.02em] text-[#06130E] transition-[transform,background-color,color] duration-150 hover:bg-[#059669] hover:text-white active:translate-y-[1px] active:border-b-[2px] disabled:opacity-50"
        >
          <span>REAL</span>
          <span className="sd-tabular rounded-md border border-current px-1.5 py-0.5 text-[0.6875rem]">
            1
          </span>
        </button>

        <button
          type="button"
          disabled={disabled || submitting}
          onClick={() => void submitVerdict("synthetic")}
          className="flex h-14 items-center justify-center gap-2 rounded-xl border-b-[3px] border-[#C23B15] bg-[#FF5A2C] text-[0.9375rem] font-bold tracking-[0.02em] text-[#111214] transition-[transform,background-color] duration-150 hover:bg-[#E84D20] active:translate-y-[1px] active:border-b-[2px] disabled:opacity-50"
        >
          <span>SYNTHETIC AI</span>
          <span className="sd-tabular rounded-md border border-current px-1.5 py-0.5 text-[0.6875rem]">
            2
          </span>
        </button>
      </div>
    </div>
  );
}
