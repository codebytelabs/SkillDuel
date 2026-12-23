"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Flame, RotateCcw, Share2, ShieldCheck, X, ZoomIn, ZoomOut } from "lucide-react";

type ForensicsMode = "daily" | "ranked";
type ForensicsVerdict = "real" | "ai";
type ArenaPhase = "loading" | "error" | "active" | "feedback" | "complete";

export interface ForensicsRound {
  roundId: string;
  roundIndex: number;
  puzzleId: string;
  roundToken: string;
  slug: string;
  title: string;
  kind: "image" | "audio" | "profile";
  mediaUrl: string;
  prompt: string;
  difficultyBand: number;
  durationMs: number;
}

interface ForensicsSession {
  sessionId: string;
  mode: ForensicsMode;
  utcDate: string;
  roundCount: number;
  totalDurationMs: number;
  rounds: ForensicsRound[];
}

interface ArtifactRegion {
  x: number;
  y: number;
  radius: number;
}

interface VerifyResponse {
  roundId: string;
  puzzleId: string;
  correct: boolean;
  trueLabel: ForensicsVerdict;
  explanation: string;
  roundScore: number;
  expectedHash: string;
  artifactRegion: ArtifactRegion;
  responseMs: number;
  timedOut: boolean;
  utcDate: string;
}

interface StreakRecord {
  streak: number;
  lastDate: string;
}

interface RoundOutcome {
  roundId: string;
  puzzleId: string;
  submittedVerdict: ForensicsVerdict | "timeout";
  title: string;
  correct: boolean;
  timedOut: boolean;
  trueLabel: ForensicsVerdict;
  roundScore: number;
  responseMs: number;
  expectedHash: string;
  explanation: string;
}

interface ArenaMilestoneEvent {
  type: 5;
  timestamp: number;
  data: {
    tag: "arena_milestone";
    round: number;
    action: string;
  };
}

interface SettleApiResponse {
  matchId: string;
  rated: boolean;
  integrityScore: number;
  displayEloAfter: number;
  eloDelta: number;
  division: string;
  explanation: string;
  receiptSigned: boolean;
  receiptUrl: string;
  verificationResults?: Array<{ verified: boolean }>;
}

interface SettlementState {
  settling: boolean;
  matchId: string | null;
  shortCode: string | null;
  receiptSigned: boolean;
  receiptUrl: string | null;
  shortReceiptUrl: string | null;
  eloDelta: number | null;
  displayEloAfter: number | null;
  division: string | null;
  integrityScore: number | null;
  rated: boolean | null;
  explanation: string | null;
  verifiedCount: number;
  error: string | null;
}

const INITIAL_SETTLEMENT: SettlementState = {
  settling: false,
  matchId: null,
  shortCode: null,
  receiptSigned: false,
  receiptUrl: null,
  shortReceiptUrl: null,
  eloDelta: null,
  displayEloAfter: null,
  division: null,
  integrityScore: null,
  rated: null,
  explanation: null,
  verifiedCount: 0,
  error: null,
};

export interface ForensicsArenaProps {
  initialMode?: ForensicsMode;
  onComplete?: (summary: {
    mode: ForensicsMode;
    utcDate: string;
    totalScore: number;
    correctCount: number;
    roundCount: number;
    streak: number;
    outcomes: RoundOutcome[];
  }) => void;
}

const STREAK_STORAGE_KEY = "sd_forensics_streak";
const AUTO_ADVANCE_MS = 1900;
const CRITICAL_REMAINING_MS = 3000;

function readStreak(): StreakRecord {
  if (typeof window === "undefined") {
    return { streak: 0, lastDate: "" };
  }
  try {
    const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) {
      return { streak: 0, lastDate: "" };
    }
    const parsed = JSON.parse(raw) as Partial<StreakRecord>;
    const streak =
      typeof parsed.streak === "number" && Number.isFinite(parsed.streak) && parsed.streak >= 0
        ? Math.floor(parsed.streak)
        : 0;
    const lastDate = typeof parsed.lastDate === "string" ? parsed.lastDate : "";
    return { streak, lastDate };
  } catch {
    return { streak: 0, lastDate: "" };
  }
}

function getPreviousUtcDate(utcDate: string): string {
  const dt = new Date(`${utcDate}T00:00:00.000Z`);
  if (Number.isNaN(dt.getTime())) {
    return "";
  }
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

function recordDailyCompletion(utcDate: string): number {
  if (typeof window === "undefined") {
    return 1;
  }
  const current = readStreak();
  if (current.lastDate === utcDate && current.streak > 0) {
    return current.streak;
  }
  const nextStreak =
    current.lastDate === getPreviousUtcDate(utcDate) ? current.streak + 1 : 1;
  try {
    window.localStorage.setItem(
      STREAK_STORAGE_KEY,
      JSON.stringify({ streak: nextStreak, lastDate: utcDate })
    );
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
  return nextStreak;
}

function formatSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

function kindLabel(kind: ForensicsRound["kind"]): string {
  if (kind === "audio") return "AUDIO SPECTROGRAM";
  if (kind === "profile") return "PROFILE LEDGER";
  return "VISUAL FRAME";
}

function verdictLabel(label: ForensicsVerdict): string {
  return label === "ai" ? "SYNTHETIC AI" : "REAL";
}

export function ForensicsArena({ initialMode = "daily", onComplete }: ForensicsArenaProps) {
  const [mode, setMode] = useState<ForensicsMode>(initialMode);
  const [phase, setPhase] = useState<ArenaPhase>("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [session, setSession] = useState<ForensicsSession | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState(12_000);
  const [submitting, setSubmitting] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [feedback, setFeedback] = useState<VerifyResponse | null>(null);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);
  const [streak, setStreak] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);
  const [settlement, setSettlement] = useState<SettlementState>(INITIAL_SETTLEMENT);

  const roundStartedAtRef = useRef<number>(0);
  const submittedRoundRef = useRef<string | null>(null);
  const settledSessionRef = useRef<string | null>(null);
  const milestonesRef = useRef<ArenaMilestoneEvent[]>([]);
  const tabBlurCountRef = useRef<number>(0);
  const tabBlurTotalMsRef = useRef<number>(0);
  const blurStartedAtRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const sessionAbortRef = useRef<AbortController | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const pushMilestone = useCallback((round: number, action: string) => {
    milestonesRef.current.push({
      type: 5,
      timestamp: Date.now(),
      data: {
        tag: "arena_milestone",
        round,
        action,
      },
    });
  }, []);

  const currentRound = session?.rounds[roundIdx] ?? null;
  const totalScore = outcomes.reduce((sum, item) => sum + item.roundScore, 0);
  const correctCount = outcomes.filter((item) => item.correct).length;

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const loadSession = useCallback(
    async (targetMode: ForensicsMode) => {
      clearAdvanceTimer();
      sessionAbortRef.current?.abort();
      const controller = new AbortController();
      sessionAbortRef.current = controller;

      setPhase("loading");
      setErrorMsg(null);
      setSession(null);
      setRoundIdx(0);
      setOutcomes([]);
      setFeedback(null);
      setZoomed(false);
      setZoomOrigin({ x: 50, y: 50 });
      setCopiedShare(false);
      setSettlement(INITIAL_SETTLEMENT);
      submittedRoundRef.current = null;
      settledSessionRef.current = null;
      milestonesRef.current = [];
      tabBlurCountRef.current = 0;
      tabBlurTotalMsRef.current = 0;
      blurStartedAtRef.current = null;

      try {
        const res = await fetch(`/api/forensics/session?mode=${encodeURIComponent(targetMode)}`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? `Session request failed (${res.status}).`);
        }
        const data = (await res.json()) as ForensicsSession;
        if (!data.rounds || data.rounds.length === 0) {
          throw new Error("No forensics rounds returned by server.");
        }
        setSession(data);
        setRemainingMs(data.rounds[0].durationMs);
        roundStartedAtRef.current = performance.now();
        pushMilestone(1, "round_start");
        setPhase("active");
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") {
          return;
        }
        setErrorMsg(err instanceof Error ? err.message : "Could not start forensics session.");
        setPhase("error");
      }
    },
    [clearAdvanceTimer, pushMilestone]
  );

  useEffect(() => {
    setStreak(readStreak().streak);
    void loadSession(mode);
    return () => {
      clearAdvanceTimer();
      sessionAbortRef.current?.abort();
    };
  }, [mode, loadSession, clearAdvanceTimer]);

  const settleSession = useCallback(
    async (targetSession: ForensicsSession, finalOutcomes: RoundOutcome[]) => {
      if (finalOutcomes.length === 0 || settledSessionRef.current === targetSession.sessionId) {
        return;
      }
      settledSessionRef.current = targetSession.sessionId;

      if (blurStartedAtRef.current !== null) {
        tabBlurTotalMsRef.current += Math.max(
          0,
          Math.round(performance.now() - blurStartedAtRef.current)
        );
        blurStartedAtRef.current = null;
      }

      const localVerifiedCount = finalOutcomes.filter((o) => o.correct).length;
      const totalSolveMs = finalOutcomes.reduce((sum, o) => sum + Math.max(500, o.responseMs), 0);
      const milestones = [...milestonesRef.current];

      setSettlement({
        ...INITIAL_SETTLEMENT,
        settling: true,
        verifiedCount: localVerifiedCount,
      });

      try {
        const res = await fetch("/api/matches/settle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            arenaSlug: "ai-vs-real",
            mode: targetSession.mode === "daily" ? "daily-global" : "ranked-1v1",
            isGhost: true,
            submissions: finalOutcomes.map((o) => ({
              puzzleId: o.puzzleId,
              label:
                o.submittedVerdict === "timeout"
                  ? "timeout"
                  : o.submittedVerdict === "ai"
                    ? "synthetic"
                    : "real",
              solveMs: Math.max(500, o.responseMs),
            })),
            opponentRawScore: 600,
            opponentSolveMs: 62000,
            telemetry: {
              tabBlurCount: tabBlurCountRef.current,
              tabBlurTotalMs: tabBlurTotalMsRef.current,
              pasteBursts: [],
              solveMs: totalSolveMs,
              rrwebEventCount: milestones.length,
            },
            rrwebEvents: milestones,
          }),
        });

        if (settledSessionRef.current !== targetSession.sessionId) {
          return;
        }

        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error ?? `Settlement failed (${res.status}).`);
        }

        const data = (await res.json()) as SettleApiResponse;
        const shortCode = data.matchId.replace(/-/g, "").slice(0, 6).toLowerCase();
        const serverVerifiedCount = data.verificationResults
          ? data.verificationResults.filter((r) => r.verified).length
          : localVerifiedCount;

        setSettlement({
          settling: false,
          matchId: data.matchId,
          shortCode,
          receiptSigned: Boolean(data.receiptSigned),
          receiptUrl: data.receiptUrl,
          shortReceiptUrl: `/v/${shortCode}`,
          eloDelta: data.eloDelta,
          displayEloAfter: data.displayEloAfter,
          division: data.division,
          integrityScore: data.integrityScore,
          rated: data.rated,
          explanation: data.explanation,
          verifiedCount: serverVerifiedCount,
          error: null,
        });
      } catch (err) {
        if (settledSessionRef.current !== targetSession.sessionId) {
          return;
        }
        setSettlement({
          ...INITIAL_SETTLEMENT,
          settling: false,
          verifiedCount: localVerifiedCount,
          error: err instanceof Error ? err.message : "Could not mint signed receipt.",
        });
      }
    },
    []
  );

  // Track real tab focus changes during active gameplay for integrity scoring
  useEffect(() => {
    if (phase !== "active" && phase !== "feedback") {
      return;
    }
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (blurStartedAtRef.current === null) {
          tabBlurCountRef.current += 1;
          blurStartedAtRef.current = performance.now();
        }
      } else if (blurStartedAtRef.current !== null) {
        tabBlurTotalMsRef.current += Math.max(
          0,
          Math.round(performance.now() - blurStartedAtRef.current)
        );
        blurStartedAtRef.current = null;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [phase]);

  const advanceRound = useCallback(() => {
    clearAdvanceTimer();
    if (!session) return;

    const nextIdx = roundIdx + 1;
    if (nextIdx >= session.rounds.length) {
      const updatedStreak =
        session.mode === "daily" ? recordDailyCompletion(session.utcDate) : readStreak().streak;
      setStreak(updatedStreak);
      setPhase("complete");
      void settleSession(session, outcomes);
      onCompleteRef.current?.({
        mode: session.mode,
        utcDate: session.utcDate,
        totalScore,
        correctCount,
        roundCount: session.rounds.length,
        streak: updatedStreak,
        outcomes,
      });
      return;
    }

    setFeedback(null);
    setZoomed(false);
    setZoomOrigin({ x: 50, y: 50 });
    setRoundIdx(nextIdx);
    setRemainingMs(session.rounds[nextIdx].durationMs);
    submittedRoundRef.current = null;
    roundStartedAtRef.current = performance.now();
    pushMilestone(nextIdx + 1, "round_start");
    setPhase("active");
  }, [clearAdvanceTimer, session, roundIdx, totalScore, correctCount, outcomes, settleSession, pushMilestone]);

  const submitVerdict = useCallback(
    async (verdict: ForensicsVerdict | "timeout") => {
      if (!session || !currentRound || phase !== "active" || submitting) {
        return;
      }
      if (submittedRoundRef.current === currentRound.roundId) {
        return;
      }
      submittedRoundRef.current = currentRound.roundId;
      setSubmitting(true);

      const elapsedRaw = Math.round(performance.now() - roundStartedAtRef.current);
      const responseMs =
        verdict === "timeout"
          ? currentRound.durationMs
          : Math.max(0, Math.min(currentRound.durationMs, elapsedRaw));

      try {
        const res = await fetch("/api/forensics/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            roundId: currentRound.roundId,
            puzzleId: currentRound.puzzleId,
            roundToken: currentRound.roundToken,
            verdict,
            responseMs,
            utcDate: session.utcDate,
          }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error ?? `Verification failed (${res.status}).`);
        }
        const verified = (await res.json()) as VerifyResponse;
        pushMilestone(roundIdx + 1, `verdict_${verdict}`);
        setFeedback(verified);
        setZoomed(false);
        setOutcomes((prev) => [
          ...prev,
          {
            roundId: verified.roundId,
            puzzleId: verified.puzzleId,
            submittedVerdict: verdict,
            title: currentRound.title,
            correct: verified.correct,
            timedOut: verified.timedOut,
            trueLabel: verified.trueLabel,
            roundScore: verified.roundScore,
            responseMs: verified.responseMs,
            expectedHash: verified.expectedHash,
            explanation: verified.explanation,
          },
        ]);
        setPhase("feedback");
      } catch (err) {
        submittedRoundRef.current = null;
        setErrorMsg(err instanceof Error ? err.message : "Verification request failed.");
        setPhase("error");
      } finally {
        setSubmitting(false);
      }
    },
    [session, currentRound, phase, submitting, roundIdx, pushMilestone]
  );

  // 12.0s active round tick timer
  useEffect(() => {
    if (phase !== "active" || !currentRound) {
      return;
    }
    const tick = () => {
      const elapsed = performance.now() - roundStartedAtRef.current;
      const next = Math.max(0, currentRound.durationMs - elapsed);
      setRemainingMs(next);
      if (next <= 0) {
        void submitVerdict("timeout");
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [phase, currentRound, submitVerdict]);

  // Auto-advance after brief feedback window
  useEffect(() => {
    if (phase !== "feedback") {
      return;
    }
    clearAdvanceTimer();
    advanceTimerRef.current = window.setTimeout(() => {
      advanceRound();
    }, AUTO_ADVANCE_MS);
    return () => clearAdvanceTimer();
  }, [phase, advanceRound, clearAdvanceTimer]);

  // Keyboard shortcuts: 1 = Real, 2 = Synthetic AI, Z = Zoom toggle, Enter/Space = Next during feedback
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (phase === "active") {
        if (event.key === "1") {
          event.preventDefault();
          void submitVerdict("real");
        } else if (event.key === "2") {
          event.preventDefault();
          void submitVerdict("ai");
        } else if (event.key === "z" || event.key === "Z") {
          event.preventDefault();
          setZoomed((prev) => !prev);
        }
      } else if (phase === "feedback" && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        advanceRound();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, submitVerdict, advanceRound]);

  const handleImageInspectClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (phase !== "active") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, ((event.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(90, ((event.clientY - rect.top) / rect.height) * 100));
    if (zoomed) {
      setZoomed(false);
    } else {
      setZoomOrigin({ x: xPct, y: yPct });
      setZoomed(true);
    }
  };

  const handleCopyShare = async () => {
    if (!session) return;
    const splits = outcomes.map((o) => (o.correct ? "T" : "F")).join("");
    const receiptLine =
      settlement.receiptSigned && settlement.shortCode
        ? ` Receipt: https://skillduel.xyz/v/${settlement.shortCode}`
        : "";
    const text = `SkillDuel AI vs Real (${session.mode === "daily" ? session.utcDate : "Ranked"}): ${correctCount}/${session.rounds.length} verified, ${totalScore} pts [${splits}]${receiptLine}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      setCopiedShare(false);
    }
  };

  const progressRatio = currentRound
    ? Math.max(0, Math.min(1, remainingMs / currentRound.durationMs))
    : 0;
  const isCritical = phase === "active" && remainingMs <= CRITICAL_REMAINING_MS;

  return (
    <section
      id="skillduel-arena-root"
      data-surface="graphite"
      aria-label="AI vs Real Forensics Arena"
      className="mx-auto flex min-h-[100dvh] w-full max-w-[680px] flex-col overflow-x-hidden px-3 py-3 sm:px-5 sm:py-5"
      style={{
        backgroundColor: "var(--sd-bg)",
        color: "var(--sd-ink)",
        fontFamily: "var(--sd-font-body)",
      }}
    >
      {/* Top Telemetry Header */}
      <header
        className="flex flex-wrap items-center justify-between gap-2 pb-3"
        style={{ borderBottom: "1px solid var(--sd-border)" }}
      >
        <div
          role="group"
          aria-label="Forensics Mode"
          className="inline-flex shrink-0 rounded-[4px] p-0.5"
          style={{
            backgroundColor: "var(--sd-surface-sunk)",
            border: "1px solid var(--sd-border)",
          }}
        >
          <button
            type="button"
            aria-pressed={mode === "daily"}
            onClick={() => {
              if (mode !== "daily") setMode("daily");
            }}
            className="min-h-[34px] rounded-[3px] px-2.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: mode === "daily" ? "var(--sd-accent)" : "transparent",
              color: mode === "daily" ? "var(--sd-accent-ink)" : "var(--sd-ink-muted)",
            }}
          >
            Daily Global
          </button>
          <button
            type="button"
            aria-pressed={mode === "ranked"}
            onClick={() => {
              if (mode !== "ranked") setMode("ranked");
            }}
            className="min-h-[34px] rounded-[3px] px-2.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: mode === "ranked" ? "var(--sd-accent)" : "transparent",
              color: mode === "ranked" ? "var(--sd-accent-ink)" : "var(--sd-ink-muted)",
            }}
          >
            Ranked
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5" style={{ color: "var(--sd-ink-muted)" }}>
            <span>RND</span>
            <span
              className="sd-tabular font-bold"
              style={{ color: "var(--sd-ink)", minWidth: "4.5ch" }}
            >
              {session
                ? `${String(Math.min(roundIdx + 1, session.roundCount)).padStart(2, "0")}/${String(session.roundCount).padStart(2, "0")}`
                : "--/--"}
            </span>
          </div>
          <div className="flex items-center gap-1.5" style={{ color: "var(--sd-ink-muted)" }}>
            <span>PTS</span>
            <span
              className="sd-tabular font-bold"
              style={{ color: "var(--sd-ink)", minWidth: "4ch" }}
            >
              {totalScore}
            </span>
          </div>
          <div
            className="flex items-center gap-1"
            title="Daily Global completion streak"
            style={{ color: streak > 0 ? "var(--sd-verified)" : "var(--sd-ink-muted)" }}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sd-tabular font-bold" style={{ minWidth: "1.5ch" }}>
              {streak}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col justify-between gap-3 pt-3">
        {phase === "loading" && (
          <div
            className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[8px] p-6"
            style={{
              backgroundColor: "var(--sd-surface)",
              border: "1px solid var(--sd-border)",
            }}
            role="status"
            aria-live="polite"
          >
            <div
              className="h-1.5 w-40 overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--sd-surface-sunk)" }}
            >
              <div
                className="h-full w-1/2"
                style={{ backgroundColor: "var(--sd-accent)" }}
              />
            </div>
            <p className="sd-tabular text-xs" style={{ color: "var(--sd-ink-muted)" }}>
              Calibrating {mode === "daily" ? "Daily Global" : "Ranked"} duel...
            </p>
          </div>
        )}

        {phase === "error" && (
          <div
            className="flex flex-1 flex-col items-center justify-center gap-4 rounded-[8px] p-6 text-center"
            style={{
              backgroundColor: "var(--sd-surface)",
              border: "1px solid var(--sd-danger)",
            }}
            role="alert"
          >
            <p className="text-sm font-medium" style={{ color: "var(--sd-ink)" }}>
              {errorMsg ?? "Unable to load forensics rounds."}
            </p>
            <button
              type="button"
              onClick={() => void loadSession(mode)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] px-4 text-sm font-semibold"
              style={{
                backgroundColor: "var(--sd-accent)",
                color: "var(--sd-accent-ink)",
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry Session
            </button>
          </div>
        )}

        {(phase === "active" || phase === "feedback") && currentRound && session && (
          <>
            {/* 12.0s Horizontal Tick Bar */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="sd-tabular shrink-0 rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: "var(--sd-surface)",
                      border: "1px solid var(--sd-border)",
                      color: "var(--sd-ink-muted)",
                    }}
                  >
                    {kindLabel(currentRound.kind)}
                  </span>
                  <h1
                    className="truncate text-sm font-bold sm:text-base"
                    style={{ fontFamily: "var(--sd-font-display)", color: "var(--sd-ink)" }}
                  >
                    {currentRound.title}
                  </h1>
                </div>
                <span
                  className="sd-tabular shrink-0 text-sm font-bold sm:text-base"
                  style={{
                    minWidth: "5.2ch",
                    textAlign: "right",
                    color: isCritical ? "var(--sd-danger)" : "var(--sd-ink)",
                  }}
                >
                  {formatSeconds(remainingMs)}
                </span>
              </div>

              <div
                className="relative h-2.5 w-full overflow-hidden rounded-[2px]"
                style={{
                  backgroundColor: "var(--sd-surface-sunk)",
                  border: "1px solid var(--sd-border)",
                }}
                aria-hidden="true"
              >
                <div
                  className="h-full w-full origin-left"
                  style={{
                    transform: `scaleX(${progressRatio})`,
                    backgroundColor: isCritical ? "var(--sd-danger)" : "var(--sd-accent)",
                    transition: "transform 60ms linear, background-color 120ms ease-out",
                  }}
                />
                {/* 3s / 6s / 9s calibration ticks */}
                <span
                  className="absolute inset-y-0 left-1/4 w-px"
                  style={{ backgroundColor: "var(--sd-bg)", opacity: 0.65 }}
                />
                <span
                  className="absolute inset-y-0 left-1/2 w-px"
                  style={{ backgroundColor: "var(--sd-bg)", opacity: 0.65 }}
                />
                <span
                  className="absolute inset-y-0 left-3/4 w-px"
                  style={{ backgroundColor: "var(--sd-bg)", opacity: 0.65 }}
                />
              </div>
            </div>

            {/* Evidence Frame */}
            <div
              className="flex flex-1 flex-col overflow-hidden rounded-[8px]"
              style={{
                backgroundColor: "var(--sd-surface)",
                border: "1px solid var(--sd-border)",
              }}
            >
              <div
                className="relative flex aspect-[16/10] max-h-[52vh] w-full items-center justify-center overflow-hidden"
                style={{ backgroundColor: "var(--sd-surface-sunk)" }}
              >
                {/* Plain img keeps SVG/JPG/PNG drop-in assets seamless without build-time coupling */}
                <button
                  type="button"
                  aria-label={zoomed ? "Reset evidence zoom" : "Zoom in to inspect evidence"}
                  aria-pressed={zoomed}
                  onClick={handleImageInspectClick}
                  className="block h-full w-full cursor-zoom-in border-0 bg-transparent p-0"
                >
                  <img
                    src={currentRound.mediaUrl}
                    alt={currentRound.title}
                    draggable={false}
                    className="h-full w-full select-none object-contain"
                    style={{
                      transform: zoomed ? "scale(1.85)" : "scale(1)",
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                      transition: "transform 160ms var(--sd-ease-out)",
                    }}
                  />
                </button>

                {/* Post-submission forensic artifact pin overlay */}
                {phase === "feedback" && feedback && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute rounded-full"
                    style={{
                      left: `${feedback.artifactRegion.x * 100}%`,
                      top: `${feedback.artifactRegion.y * 100}%`,
                      width: `${feedback.artifactRegion.radius * 100}%`,
                      aspectRatio: "1 / 1",
                      transform: "translate(-50%, -50%)",
                      border: `2px solid ${feedback.correct ? "var(--sd-verified)" : "var(--sd-danger)"}`,
                      boxShadow: "0 0 0 9999px rgba(11, 12, 14, 0.28)",
                    }}
                  />
                )}

                {/* Inspect Zoom Toggle Button */}
                {phase === "active" && (
                  <button
                    type="button"
                    aria-pressed={zoomed}
                    onClick={(event) => {
                      event.stopPropagation();
                      setZoomed((prev) => !prev);
                    }}
                    className="absolute right-2 top-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-[4px] px-2.5 text-xs font-semibold"
                    style={{
                      backgroundColor: "rgba(17, 18, 21, 0.88)",
                      color: "var(--sd-ink)",
                      border: "1px solid var(--sd-border)",
                    }}
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Reset [Z]
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect [Z]
                      </>
                    )}
                  </button>
                )}
              </div>

              <div
                className="flex flex-col gap-2 px-3 py-2.5 sm:px-4"
                style={{ borderTop: "1px solid var(--sd-border)" }}
              >
                <p className="text-xs leading-relaxed sm:text-sm" style={{ color: "var(--sd-ink-muted)" }}>
                  {currentRound.prompt}
                </p>

                {/* Instant Post-Round Feedback Chip */}
                <div role="status" aria-live="polite" className="min-h-[42px]">
                  {phase === "feedback" && feedback ? (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--sd-surface-sunk)",
                        border: `1px solid ${feedback.correct ? "var(--sd-verified)" : "var(--sd-danger)"}`,
                      }}
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-1.5 font-bold">
                          {feedback.correct ? (
                            <Check
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: "var(--sd-verified)" }}
                              aria-hidden="true"
                            />
                          ) : (
                            <X
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: "var(--sd-danger)" }}
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className="sd-tabular"
                            style={{
                              color: feedback.correct ? "var(--sd-verified)" : "var(--sd-danger)",
                            }}
                          >
                            {feedback.correct
                              ? `CORRECT +${feedback.roundScore}`
                              : feedback.timedOut
                                ? `TIMEOUT · ${verdictLabel(feedback.trueLabel)}`
                                : `MISSED · ${verdictLabel(feedback.trueLabel)}`}
                          </span>
                        </div>
                        <p className="text-xs leading-snug" style={{ color: "var(--sd-ink)" }}>
                          {feedback.explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={advanceRound}
                        className="min-h-[34px] shrink-0 rounded-[4px] px-2.5 text-xs font-semibold"
                        style={{
                          backgroundColor: "var(--sd-surface)",
                          color: "var(--sd-ink)",
                          border: "1px solid var(--sd-border)",
                        }}
                      >
                        {roundIdx + 1 >= session.roundCount ? "Summary" : "Next"}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-1 text-[11px]" style={{ color: "var(--sd-ink-subtle)" }}>
                      <span className="sd-tabular">
                        {session.mode === "daily" ? `DAILY ${session.utcDate}` : "RANKED SESSION"}
                      </span>
                      <span className="sd-tabular">
                        {outcomes.length > 0 ? `${correctCount}/${outcomes.length} ACCURACY` : "10 ROUNDS · 12.0S EACH"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tactile Dual Bottom Action Bar */}
            <div className="grid grid-cols-2 gap-2.5 pb-1">
              <button
                type="button"
                disabled={phase !== "active" || submitting}
                onClick={() => void submitVerdict("real")}
                className="flex min-h-[58px] items-center justify-center gap-2 rounded-[6px] px-3 text-sm font-bold tracking-wide transition-opacity disabled:opacity-50"
                style={{
                  backgroundColor: "var(--sd-surface)",
                  color: "var(--sd-ink)",
                  border: "1px solid var(--sd-border-strong)",
                  fontFamily: "var(--sd-font-display)",
                }}
              >
                <span>REAL</span>
                <kbd
                  className="sd-tabular rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--sd-surface-sunk)",
                    color: "var(--sd-ink-muted)",
                    border: "1px solid var(--sd-border)",
                  }}
                >
                  1
                </kbd>
              </button>

              <button
                type="button"
                disabled={phase !== "active" || submitting}
                onClick={() => void submitVerdict("ai")}
                className="flex min-h-[58px] items-center justify-center gap-2 rounded-[6px] px-3 text-sm font-bold tracking-wide transition-opacity disabled:opacity-50"
                style={{
                  backgroundColor: "var(--sd-accent)",
                  color: "var(--sd-accent-ink)",
                  border: "1px solid var(--sd-accent)",
                  fontFamily: "var(--sd-font-display)",
                }}
              >
                <span>SYNTHETIC AI</span>
                <kbd
                  className="sd-tabular rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "rgba(17, 18, 21, 0.16)",
                    color: "var(--sd-accent-ink)",
                  }}
                >
                  2
                </kbd>
              </button>
            </div>
          </>
        )}

        {phase === "complete" && session && (
          <div
            className="flex flex-1 flex-col justify-between gap-5 rounded-[12px] p-4 sm:p-6"
            style={{
              backgroundColor: "var(--sd-surface)",
              border: "1px solid var(--sd-border)",
              borderLeft: "4px solid var(--sd-accent)",
            }}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  className="text-xl font-extrabold tracking-tight sm:text-2xl"
                  style={{ fontFamily: "var(--sd-font-display)", color: "var(--sd-ink)" }}
                >
                  Forensics Calibration Slip
                </h2>
                <span
                  className="sd-tabular text-xs font-medium"
                  style={{ color: "var(--sd-ink-muted)" }}
                >
                  {session.mode === "daily" ? `DAILY ${session.utcDate}` : "RANKED RUN"}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-2 rounded-[8px] p-3"
                style={{
                  backgroundColor: "var(--sd-surface-sunk)",
                  border: "1px solid var(--sd-border)",
                }}
              >
                <div>
                  <p className="text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                    Score
                  </p>
                  <p className="sd-tabular text-xl font-bold" style={{ color: "var(--sd-ink)" }}>
                    {totalScore}
                  </p>
                </div>
                <div>
                  <p className="text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                    Verified
                  </p>
                  <p className="sd-tabular text-xl font-bold" style={{ color: "var(--sd-verified)" }}>
                    {correctCount}/{session.rounds.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                    Daily Streak
                  </p>
                  <p className="sd-tabular text-xl font-bold" style={{ color: "var(--sd-ink)" }}>
                    {streak}
                  </p>
                </div>
              </div>

              {/* Ed25519 Match Proof Receipt Settlement Block */}
              <div
                className="flex flex-col gap-2.5 rounded-[8px] p-3"
                style={{
                  backgroundColor: "var(--sd-surface-sunk)",
                  border: `1px solid ${settlement.receiptSigned ? "var(--sd-verified)" : "var(--sd-border)"}`,
                }}
                role="status"
                aria-live="polite"
              >
                {settlement.settling ? (
                  <p className="sd-tabular text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                    Signing Ed25519 Match Proof Receipt...
                  </p>
                ) : settlement.receiptSigned && settlement.shortReceiptUrl ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-[3px] px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: "rgba(34, 197, 94, 0.14)",
                          color: "var(--sd-verified)",
                          border: "1px solid var(--sd-verified)",
                        }}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Ed25519 Signed
                      </span>
                      <span className="sd-tabular text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                        {settlement.rated ? "Rated Duel" : "Unrated Duel"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                          Arena Rating
                        </p>
                        <p className="sd-tabular text-sm font-bold" style={{ color: "var(--sd-ink)" }}>
                          {settlement.displayEloAfter ?? 1000} Elo (
                          {(settlement.eloDelta ?? 0) >= 0 ? "+" : ""}
                          {settlement.eloDelta ?? 0})
                        </p>
                        {settlement.division && (
                          <p className="text-[11px]" style={{ color: "var(--sd-ink-subtle)" }}>
                            {settlement.division}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                          Integrity
                        </p>
                        <p className="sd-tabular text-sm font-bold" style={{ color: "var(--sd-ink)" }}>
                          {(settlement.integrityScore ?? 0).toFixed(2)}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--sd-ink-subtle)" }}>
                          {settlement.shortCode ? `Receipt #${settlement.shortCode}` : "Verified"}
                        </p>
                      </div>
                    </div>

                    <a
                      href={settlement.shortReceiptUrl}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[6px] px-3 text-xs font-bold transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: "var(--sd-surface)",
                        color: "var(--sd-verified)",
                        border: "1px solid var(--sd-verified)",
                        fontFamily: "var(--sd-font-display)",
                      }}
                    >
                      <span>Inspect Signed Receipt</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </>
                ) : settlement.verifiedCount === 0 ? (
                  <p className="text-xs leading-relaxed" style={{ color: "var(--sd-ink-muted)" }}>
                    0 verified rounds - score at least 1/10 to mint a signed Ed25519 Match Proof Receipt.
                  </p>
                ) : settlement.error ? (
                  <p className="text-xs leading-relaxed" style={{ color: "var(--sd-danger)" }}>
                    {settlement.error}
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed" style={{ color: "var(--sd-ink-muted)" }}>
                    {settlement.explanation ?? "Match settled without a signed Ed25519 receipt."}
                  </p>
                )}
              </div>

              {/* Per-round split matrix */}
              <div className="flex flex-col gap-1.5">
                <p className="text-xs font-semibold" style={{ color: "var(--sd-ink-muted)" }}>
                  Round Splits
                </p>
                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                  {outcomes.map((item, idx) => (
                    <div
                      key={item.roundId}
                      title={`${idx + 1}. ${item.title}: ${item.correct ? "Correct" : "Missed"} (${formatSeconds(item.responseMs)})`}
                      className="flex flex-col items-center justify-center rounded-[4px] py-1.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: "var(--sd-surface-sunk)",
                        border: `1px solid ${item.correct ? "var(--sd-verified)" : "var(--sd-danger)"}`,
                        color: item.correct ? "var(--sd-verified)" : "var(--sd-danger)",
                      }}
                    >
                      <span className="sd-tabular">{String(idx + 1).padStart(2, "0")}</span>
                      <span className="sd-tabular text-[10px] font-normal" style={{ color: "var(--sd-ink-muted)" }}>
                        {formatSeconds(item.responseMs)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  if (mode === "ranked") {
                    void loadSession("ranked");
                  } else {
                    setMode("ranked");
                  }
                }}
                className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-[6px] px-4 text-sm font-bold"
                style={{
                  backgroundColor: "var(--sd-accent)",
                  color: "var(--sd-accent-ink)",
                  fontFamily: "var(--sd-font-display)",
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {mode === "daily" ? "Play Ranked Duel" : "Run Another Ranked Duel"}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyShare()}
                className="flex min-h-[50px] items-center justify-center gap-2 rounded-[6px] px-4 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--sd-surface-sunk)",
                  color: "var(--sd-ink)",
                  border: "1px solid var(--sd-border)",
                }}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {copiedShare ? "Copied" : "Copy Score"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default ForensicsArena;
