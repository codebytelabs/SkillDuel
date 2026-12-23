"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Play,
  Send,
  ShieldCheck,
  Terminal,
  WifiOff,
  XCircle,
} from "lucide-react";
import {
  computeDivision,
  DEFAULT_DISPLAY_ELO,
  DISCONNECT_GRACE_MS,
  GHOST_FALLBACK_MS,
  type Division,
} from "@skillduel/shared/domain";
import { SplitSectorHud } from "./SplitSectorHud";
import { ForensicsRunner } from "./ForensicsRunner";
import { SettlementPanel } from "./SettlementPanel";
import { runBugHuntInWorker } from "./js-worker-runner";
import { useArenaRrweb } from "./useArenaRrweb";
import {
  formatQueueSeconds,
  type ClientArenaMeta,
  type ClientForensicsStage,
  type ClientStagePuzzle,
  type GhostOpponentMeta,
  type MatchPhase,
  type SettlementSummary,
  type SqlResultTable,
  type TestAssertionResult,
} from "./types";

interface ArenaWorkbenchProps {
  arena: ClientArenaMeta;
  stages: ClientStagePuzzle[];
  ghost: GhostOpponentMeta;
  initialMode?: string;
}

const DEFAULT_PLAYER_ELO = DEFAULT_DISPLAY_ELO + 240;

function getGuestId(): string {
  if (typeof window === "undefined") return "guest-ssr";
  const key = "skillduel_guest_id";
  const existing = window.sessionStorage.getItem(key);
  if (existing) return existing;
  const generated = `guest-${crypto.randomUUID().slice(0, 8)}`;
  window.sessionStorage.setItem(key, generated);
  return generated;
}

interface ArenaTheme {
  pillClass: string;
  barFillClass: string;
  ctaClass: string;
  iconTextClass: string;
  caretClass: string;
}

function getArenaTheme(slug: string): ArenaTheme {
  if (slug === "bug-hunt") {
    return {
      pillClass: "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]",
      barFillClass: "bg-[#10B981]",
      ctaClass:
        "border-b-[3px] border-[#059669] bg-[#10B981] text-[#06130E] hover:bg-[#059669] hover:text-white",
      iconTextClass: "text-[#059669]",
      caretClass: "caret-[#34D399]",
    };
  }
  if (slug === "sql-speedrun") {
    return {
      pillClass: "border-[#BFDBFE] bg-[#EEF4FF] text-[#1E40AF]",
      barFillClass: "bg-[#2563EB]",
      ctaClass:
        "border-b-[3px] border-[#1D4ED8] bg-[#2563EB] text-white hover:bg-[#1D4ED8]",
      iconTextClass: "text-[#1D4ED8]",
      caretClass: "caret-[#60A5FA]",
    };
  }
  return {
    pillClass: "border-[#FED7AA] bg-[#FFF1EB] text-[#9A3412]",
    barFillClass: "bg-[#FF5A2C]",
    ctaClass:
      "border-b-[3px] border-[#C23B15] bg-[#FF5A2C] text-[#111214] hover:bg-[#E84D20]",
    iconTextClass: "text-[#C2410C]",
    caretClass: "caret-[#FF7A52]",
  };
}

export function ArenaWorkbench({
  arena,
  stages,
  ghost,
  initialMode,
}: ArenaWorkbenchProps) {
  const totalDurationMs = arena.durationSec * 1000;
  const isInstantGhost = initialMode === "ghost";

  const [phase, setPhase] = useState<MatchPhase>(isInstantGhost ? "active" : "queue");
  const [queueElapsedMs, setQueueElapsedMs] = useState(0);
  const [matchStartMs, setMatchStartMs] = useState<number | null>(
    isInstantGhost ? Date.now() : null
  );
  const [remainingMs, setRemainingMs] = useState(totalDurationMs);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [stageStartMs, setStageStartMs] = useState<number>(Date.now());
  const [stageSplitsMs, setStageSplitsMs] = useState<number[]>([]);
  const [submissions, setSubmissions] = useState<
    Array<{ puzzleId: string; query?: string; code?: string; label?: string; solveMs: number }>
  >([]);
  const [playerStagesPassed, setPlayerStagesPassed] = useState(0);
  const [opponentStagesPassed, setOpponentStagesPassed] = useState(0);
  const [mobileTab, setMobileTab] = useState<"mission" | "editor">("editor");
  const [muted, setMuted] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [reconnectGraceMs, setReconnectGraceMs] = useState<number | null>(null);
  const [syncLatencyMs, setSyncLatencyMs] = useState<number | null>(null);
  const [settlement, setSettlement] = useState<SettlementSummary | null>(null);

  // Per-stage editor buffers persisted in sessionStorage
  const [buffers, setBuffers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const stage of stages) {
      if (stage.kind === "sql-speedrun") {
        initial[stage.id] = stage.starterSql;
      } else if (stage.kind === "bug-hunt") {
        initial[stage.id] = stage.buggyCode;
      }
    }
    return initial;
  });

  // Execution state
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<TestAssertionResult[]>([]);
  const [consoleLines, setConsoleLines] = useState<string[]>([]);
  const [sqlResult, setSqlResult] = useState<SqlResultTable | null>(null);
  const [stageStatusNote, setStageStatusNote] = useState<string | null>(null);
  const [showGhostBanner, setShowGhostBanner] = useState(true);
  const settlingGuardRef = useRef(false);
  const blurStartedAtRef = useRef<number | null>(null);
  const lastBlurEndedAtRef = useRef<number | null>(null);
  const tabBlurTotalMsRef = useRef(0);
  const pasteBurstsRef = useRef<
    Array<{ chars: number; elapsedFromBlurMs?: number; stageIndex: number }>
  >([]);
  const keystrokeIntervalsRef = useRef<number[]>([]);
  const lastKeystrokeAtRef = useRef<number | null>(null);
  const activeStageIndexRef = useRef(0);
  activeStageIndexRef.current = activeStageIndex;

  const { telemetry, stopAndCollect } = useArenaRrweb(phase === "active");

  // Capture detailed anti-cheat telemetry arrays scoped to #skillduel-arena-root
  useEffect(() => {
    if (phase !== "active") return;
    blurStartedAtRef.current = null;
    lastBlurEndedAtRef.current = null;
    tabBlurTotalMsRef.current = 0;
    pasteBurstsRef.current = [];
    keystrokeIntervalsRef.current = [];
    lastKeystrokeAtRef.current = null;

    const onVisibility = () => {
      const now = Date.now();
      if (document.hidden) {
        blurStartedAtRef.current = now;
      } else if (blurStartedAtRef.current !== null) {
        tabBlurTotalMsRef.current += Math.max(0, now - blurStartedAtRef.current);
        blurStartedAtRef.current = null;
        lastBlurEndedAtRef.current = now;
      }
    };

    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest("#skillduel-arena-root")) return;
      const text = event.clipboardData?.getData("text") ?? "";
      if (text.length >= 30) {
        const elapsedFromBlurMs =
          lastBlurEndedAtRef.current !== null
            ? Math.max(0, Date.now() - lastBlurEndedAtRef.current)
            : undefined;
        pasteBurstsRef.current.push({
          chars: text.length,
          ...(elapsedFromBlurMs !== undefined ? { elapsedFromBlurMs } : {}),
          stageIndex: activeStageIndexRef.current,
        });
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest("#skillduel-arena-root")) return;
      if (event.key.length === 1) {
        const now = performance.now();
        if (lastKeystrokeAtRef.current !== null && keystrokeIntervalsRef.current.length < 400) {
          keystrokeIntervalsRef.current.push(Math.round(now - lastKeystrokeAtRef.current));
        }
        lastKeystrokeAtRef.current = now;
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("paste", onPaste);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [phase]);

  const activeStage = stages[activeStageIndex];
  const currentBuffer = activeStage ? buffers[activeStage.id] ?? "" : "";

  const editorLineCount = useMemo(
    () => Math.max(12, currentBuffer.split("\n").length),
    [currentBuffer]
  );

  // Restore saved editor buffers from sessionStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    getGuestId();
    setIsOnline(navigator.onLine);
    setBuffers((prev) => {
      const next = { ...prev };
      for (const stage of stages) {
        if (stage.kind === "ai-vs-real") continue;
        const stored = window.sessionStorage.getItem(`sd_buf_${arena.slug}_${stage.id}`);
        if (stored !== null && stored.length > 0) {
          next[stage.id] = stored;
        }
      }
      return next;
    });
  }, [arena.slug, stages]);

  // Persist editor changes in sessionStorage so refresh never wipes work
  const handleBufferChange = (stageId: string, value: string) => {
    setBuffers((prev) => ({ ...prev, [stageId]: value }));
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(`sd_buf_${arena.slug}_${stageId}`, value);
      } catch {
        // Ignore storage quota errors
      }
    }
  };

  // Online / offline reconnect grace window (15s)
  useEffect(() => {
    const onOffline = () => {
      setIsOnline(false);
      setReconnectGraceMs(DISCONNECT_GRACE_MS);
    };
    const onOnline = () => {
      setIsOnline(true);
      setReconnectGraceMs(null);
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    if (reconnectGraceMs === null || reconnectGraceMs <= 0) return;
    const id = window.setInterval(() => {
      setReconnectGraceMs((prev) => (prev === null ? null : Math.max(0, prev - 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [reconnectGraceMs]);

  // Escape closes optional ghost disclosure banner
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowGhostBanner(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Measure real lightweight latency against origin when online
  useEffect(() => {
    if (phase !== "active" || !isOnline) return;
    let cancelled = false;
    const ping = async () => {
      const start = performance.now();
      try {
        const res = await fetch("/api/health", { method: "GET", cache: "no-store" });
        if (!cancelled && res.ok) {
          setSyncLatencyMs(Math.max(1, Math.round(performance.now() - start)));
        }
      } catch {
        if (!cancelled) setSyncLatencyMs(null);
      }
    };
    void ping();
    const id = window.setInterval(() => void ping(), 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [phase, isOnline]);

  // Start match immediately (Ghost lock-in)
  const startMatchWithGhost = useCallback(() => {
    const now = Date.now();
    setPhase("active");
    setMatchStartMs(now);
    setStageStartMs(now);
    setRemainingMs(totalDurationMs);
    setActiveStageIndex(0);
    setStageSplitsMs([]);
    setSubmissions([]);
    setPlayerStagesPassed(0);
    setOpponentStagesPassed(0);
    setTestResults([]);
    setConsoleLines([]);
    setSqlResult(null);
    setStageStatusNote(null);
    setSettlement(null);
    settlingGuardRef.current = false;
  }, [totalDurationMs]);

  // 8-second matchmaking queue overlay -> auto-locks Verified Ghost at 8.0s
  useEffect(() => {
    if (phase !== "queue") return;
    const started = performance.now();
    const id = window.setInterval(() => {
      const elapsed = Math.floor(performance.now() - started);
      if (elapsed >= GHOST_FALLBACK_MS) {
        setQueueElapsedMs(GHOST_FALLBACK_MS);
        window.clearInterval(id);
        startMatchWithGhost();
      } else {
        setQueueElapsedMs(elapsed);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, startMatchWithGhost]);

  // Match settlement call (always server-authoritative, never fabricates verified Elo)
  const settleMatch = useCallback(
    async (
      finalSplits: number[],
      finalSubmissions: Array<{
        puzzleId: string;
        query?: string;
        code?: string;
        label?: string;
        solveMs: number;
      }>,
      forcedReason?: string
    ) => {
      if (settlingGuardRef.current) return;
      settlingGuardRef.current = true;
      setPhase("settling");

      const rrwebEvents = stopAndCollect();
      const totalSolveMs =
        finalSplits.reduce((sum, s) => sum + s, 0) ||
        (matchStartMs ? Math.max(0, Date.now() - matchStartMs) : totalDurationMs);

      const fallbackMatchId = crypto.randomUUID();
      const openBlurMs =
        blurStartedAtRef.current !== null
          ? Math.max(0, Date.now() - blurStartedAtRef.current)
          : 0;
      const tabBlurTotalMs = tabBlurTotalMsRef.current + openBlurMs;

      if (finalSubmissions.length > 0) {
        try {
          const res = await fetch("/api/matches/settle", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              arenaSlug: arena.slug,
              mode: arena.isDaily ? "daily-global" : "ranked-1v1",
              opponentUserId: ghost.userId,
              isGhost: true,
              opponentSolveMs: ghost.solveMs,
              opponentStageSplitsMs: ghost.stageSplitsMs,
              submissions: finalSubmissions,
              telemetry: {
                arenaRootSelector: "#skillduel-arena-root",
                tabBlurCount: telemetry.tabSwitches,
                tabBlurTotalMs,
                pasteBursts: pasteBurstsRef.current,
                keystrokeIntervalsMs: keystrokeIntervalsRef.current,
                solveMs: totalSolveMs,
                rrwebEventCount: rrwebEvents.length,
              },
              rrwebEvents,
            }),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              matchId?: string;
              status?: "verified" | "unrated";
              rated?: boolean;
              displayEloBefore?: number;
              displayEloAfter?: number;
              eloDelta?: number;
              division?: Division;
              integrityScore?: number;
              solveMs?: number;
              verified?: boolean;
              receiptSigned?: boolean;
              receiptUrl?: string;
              rankCardUrl?: string;
              explanation?: string;
            };
            const eloAfter = data.displayEloAfter ?? DEFAULT_PLAYER_ELO;
            const matchId = data.matchId ?? fallbackMatchId;
            const isVerified = Boolean(data.verified);
            const isRated = Boolean(data.rated) && data.status !== "unrated";
            const settledSolveMs = data.solveMs ?? totalSolveMs;
            const eloDelta = data.eloDelta ?? 0;
            const receiptPath =
              data.receiptSigned && data.receiptUrl ? data.receiptUrl : null;
            const rankCardNote =
              data.receiptSigned && data.rankCardUrl
                ? `Rank card PNG: ${data.rankCardUrl}`
                : !isVerified
                  ? data.explanation ??
                    "Submission failed server verification. Rating was not modified."
                  : null;

            setSettlement({
              matchId,
              arenaSlug: arena.slug,
              rated: isRated,
              won: isRated && isVerified && (eloDelta > 0 || (eloDelta === 0 && settledSolveMs <= ghost.solveMs)),
              eloBefore: data.displayEloBefore ?? DEFAULT_PLAYER_ELO,
              eloAfter,
              eloDelta,
              division: data.division ?? computeDivision(eloAfter),
              integrityScore: data.integrityScore ?? telemetry.previewIntegrity,
              solveMs: settledSolveMs,
              stageSplitsMs: finalSplits.length > 0 ? finalSplits : [settledSolveMs],
              isGhostOpponent: true,
              opponentElo: ghost.displayElo,
              opponentDisclosure: ghost.disclosure,
              serverVerified: isVerified,
              receiptPath,
              note: forcedReason ?? rankCardNote,
            });
            setPhase("settled");
            return;
          }
        } catch {
          // Server settlement endpoint not yet reachable in local preview.
        }
      }

      setSettlement({
        matchId: fallbackMatchId,
        arenaSlug: arena.slug,
        rated: false,
        won: false,
        eloBefore: DEFAULT_PLAYER_ELO,
        eloAfter: DEFAULT_PLAYER_ELO,
        eloDelta: 0,
        division: computeDivision(DEFAULT_PLAYER_ELO),
        integrityScore: telemetry.previewIntegrity,
        solveMs: totalSolveMs,
        stageSplitsMs: finalSplits.length > 0 ? finalSplits : [totalSolveMs],
        isGhostOpponent: true,
        opponentElo: ghost.displayElo,
        opponentDisclosure: ghost.disclosure,
        serverVerified: false,
        receiptPath: null,
        note:
          forcedReason ??
          "Server settlement endpoint unavailable. Rating was not modified (zero client score trust).",
      });
      setPhase("settled");
    },
    [
      arena.isDaily,
      arena.slug,
      ghost.displayElo,
      ghost.disclosure,
      ghost.solveMs,
      ghost.stageSplitsMs,
      ghost.userId,
      matchStartMs,
      stopAndCollect,
      telemetry.previewIntegrity,
      telemetry.tabSwitches,
      totalDurationMs,
    ]
  );

  // Main countdown clock + Verified Ghost stage replay timeline
  useEffect(() => {
    if (phase !== "active" || matchStartMs === null) return;
    const id = window.setInterval(() => {
      const elapsed = Date.now() - matchStartMs;
      const nextRemaining = Math.max(0, totalDurationMs - elapsed);
      setRemainingMs(nextRemaining);

      // Compute Ghost stage completions from real recorded stage splits
      let cumulative = 0;
      let ghostPassed = 0;
      for (const split of ghost.stageSplitsMs) {
        cumulative += split;
        if (elapsed >= cumulative) {
          ghostPassed += 1;
        }
      }
      setOpponentStagesPassed(Math.min(stages.length, ghostPassed));

      if (nextRemaining <= 0) {
        window.clearInterval(id);
        void settleMatch(
          stageSplitsMs,
          submissions,
          "Match clock reached 00:00.0."
        );
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [
    ghost.stageSplitsMs,
    matchStartMs,
    phase,
    settleMatch,
    stageSplitsMs,
    stages.length,
    submissions,
    totalDurationMs,
  ]);

  // Run SQL query preview or Bug Hunt unit tests locally
  const handleRun = useCallback(async () => {
    if (!activeStage || running || phase !== "active") return;
    setRunning(true);
    setStageStatusNote(null);

    if (activeStage.kind === "bug-hunt") {
      const { results, consoleLog } = await runBugHuntInWorker(
        currentBuffer,
        activeStage.entryFn,
        activeStage.testCases
      );
      setTestResults(results);
      setConsoleLines(consoleLog);
      const passedCount = results.filter((r) => r.passed).length;
      setStageStatusNote(
        `${passedCount} / ${results.length} local assertions passed. Submit stage for server verification.`
      );
      setRunning(false);
      return;
    }

    if (activeStage.kind === "sql-speedrun") {
      const started = performance.now();
      try {
        const res = await fetch("/api/sandbox/sql", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            puzzleId: activeStage.id,
            sql: currentBuffer,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            columns?: string[];
            rows?: Array<Record<string, unknown>>;
            execMs?: number;
            error?: string;
            message?: string;
          };
          setSqlResult({
            columns: data.columns ?? activeStage.expectedColumns,
            rows: data.rows ?? [],
            durationMs:
              typeof data.execMs === "number"
                ? Number(data.execMs.toFixed(1))
                : Math.max(1, Math.round(performance.now() - started)),
            source: "server",
            message:
              data.ok === false
                ? data.error ?? "SQL execution failed."
                : data.message,
          });
          setRunning(false);
          return;
        }
      } catch {
        // Fallback when local SQL sandbox API route is not yet wired.
      }

      setSqlResult({
        columns: activeStage.expectedColumns,
        rows: [],
        durationMs: Math.max(1, Math.round(performance.now() - started)),
        source: "preview",
        message:
          "Local SQL execution endpoint not connected yet. Query buffer saved; click Submit Stage when backend API is running.",
      });
      setRunning(false);
    }
  }, [activeStage, currentBuffer, phase, running]);

  // Submit current stage (Cmd+Enter / Ctrl+Enter)
  const handleSubmitStage = useCallback(async () => {
    if (!activeStage || submitting || phase !== "active") return;
    if (activeStage.kind === "ai-vs-real") return;

    setSubmitting(true);
    setStageStatusNote(null);

    if (activeStage.kind === "bug-hunt") {
      const { results, consoleLog } = await runBugHuntInWorker(
        currentBuffer,
        activeStage.entryFn,
        activeStage.testCases
      );
      setTestResults(results);
      setConsoleLines(consoleLog);
      const allPassed = results.length > 0 && results.every((r) => r.passed);
      if (!allPassed) {
        const passedCount = results.filter((r) => r.passed).length;
        setStageStatusNote(
          `${passedCount} / ${results.length} assertions passed. Fix failing checks before advancing.`
        );
        setSubmitting(false);
        return;
      }
    }

    const splitMs = Math.max(100, Date.now() - stageStartMs);
    const nextSplits = [...stageSplitsMs, splitMs];
    const nextSubs = [
      ...submissions,
      activeStage.kind === "sql-speedrun"
        ? { puzzleId: activeStage.id, query: currentBuffer, solveMs: splitMs }
        : { puzzleId: activeStage.id, code: currentBuffer, solveMs: splitMs },
    ];

    setStageSplitsMs(nextSplits);
    setSubmissions(nextSubs);
    setPlayerStagesPassed((prev) => Math.min(stages.length, prev + 1));
    setSubmitting(false);

    if (activeStageIndex + 1 >= stages.length) {
      await settleMatch(nextSplits, nextSubs);
      return;
    }

    setActiveStageIndex((prev) => prev + 1);
    setStageStartMs(Date.now());
    setTestResults([]);
    setConsoleLines([]);
    setSqlResult(null);
    setStageStatusNote(`Stage ${activeStageIndex + 1} locked in. Advance to Stage ${activeStageIndex + 2}.`);
  }, [
    activeStage,
    activeStageIndex,
    currentBuffer,
    phase,
    settleMatch,
    stageSplitsMs,
    stageStartMs,
    stages.length,
    submissions,
    submitting,
  ]);

  // Global Cmd+Enter / Ctrl+Enter stage submission hotkey
  useEffect(() => {
    if (phase !== "active") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        void handleSubmitStage();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSubmitStage, phase]);

  // Callback from ForensicsRunner on each AI vs Real round
  const handleForensicsRoundComplete = useCallback(
    (payload: {
      puzzleId: string;
      verdict: "real" | "synthetic" | "timeout";
      pin: { x: number; y: number } | null;
      roundMs: number;
      serverCorrect: boolean | null;
      feedback: string;
    }) => {
      const nextSplits = [...stageSplitsMs, payload.roundMs];
      const nextSubs = [
        ...submissions,
        {
          puzzleId: payload.puzzleId,
          label: payload.verdict === "synthetic" ? "ai" : payload.verdict,
          solveMs: payload.roundMs,
        },
      ];
      setStageSplitsMs(nextSplits);
      setSubmissions(nextSubs);
      setPlayerStagesPassed((prev) => Math.min(stages.length, prev + 1));

      if (activeStageIndex + 1 >= stages.length) {
        void settleMatch(nextSplits, nextSubs);
      } else {
        setActiveStageIndex((prev) => prev + 1);
        setStageStartMs(Date.now());
      }
    },
    [activeStageIndex, settleMatch, stageSplitsMs, stages.length, submissions]
  );

  const forensicsStages = useMemo(
    () =>
      stages.filter(
        (stage): stage is ClientForensicsStage => stage.kind === "ai-vs-real"
      ),
    [stages]
  );

  const queueRemainingPct = Math.min(100, (queueElapsedMs / GHOST_FALLBACK_MS) * 100);
  const theme = getArenaTheme(arena.slug);

  return (
    <div
      id="skillduel-arena-root"
      data-surface="concrete"
      className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#FAF8F5] text-[#1A1D24] md:h-[100dvh] md:overflow-hidden"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <SplitSectorHud
        arenaTitle={arena.title}
        playerElo={DEFAULT_PLAYER_ELO}
        opponentLabel="OPPONENT"
        opponentElo={ghost.displayElo}
        isGhost={true}
        stageCount={stages.length}
        activeStageIndex={activeStageIndex}
        playerStagesPassed={playerStagesPassed}
        opponentStagesPassed={opponentStagesPassed}
        remainingMs={remainingMs}
        totalDurationMs={totalDurationMs}
        syncLatencyMs={syncLatencyMs}
        isOnline={isOnline}
        muted={muted}
        onToggleMute={() => setMuted((prev) => !prev)}
      />

      {/* 15s Reconnect Grace Banner */}
      {!isOnline && reconnectGraceMs !== null ? (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-center gap-2 border-b border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-[0.8125rem] font-semibold text-[#B91C1C]"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sd-tabular">
            Reconnecting... {Math.ceil(reconnectGraceMs / 1000)}s grace window. Local buffer saved in sessionStorage.
          </span>
        </div>
      ) : null}

      {/* Transparent Verified Ghost Disclosure Strip */}
      {phase === "active" && showGhostBanner ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DDD6FE] bg-[#F3F0FF] px-4 py-1.5 text-[0.75rem] font-medium text-[#4C1D95] sm:px-5">
          <span>{ghost.disclosure}</span>
          <button
            type="button"
            onClick={() => setShowGhostBanner(false)}
            className="shrink-0 rounded-lg px-2 py-0.5 font-bold text-[#5B21B6] hover:bg-white/70"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* 8-Second Inline Matchmaking Queue Overlay */}
      {phase === "queue" ? (
        <main className="flex flex-1 items-center justify-center p-4">
          <div
            role="status"
            aria-live="polite"
            className="w-full max-w-[470px] rounded-[24px] border border-[#E5E2DC] border-b-[4px] border-b-[#D5D0C6] bg-white p-6 sm:p-7"
          >
            <div className="sd-tabular flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-bold ${theme.pillClass}`}
              >
                {arena.title}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#525866]">
                <Clock className={`h-3.5 w-3.5 ${theme.iconTextClass}`} aria-hidden="true" />
                {formatQueueSeconds(queueElapsedMs)} / 00:08.0
              </span>
            </div>

            <h1
              className="mt-4 text-[1.625rem] font-extrabold tracking-[-0.025em] text-[#1A1D24]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Searching +/-150 Elo...
            </h1>

            <p className="mt-2 text-[0.9375rem] leading-[1.55] text-[#525866]">
              If no live player joins within 8 seconds, you match automatically
              with a disclosed Verified Ghost human run ({ghost.displayElo} Elo).
            </p>

            <div
              aria-hidden="true"
              className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-[#ECE9E2]"
            >
              <div
                className={`h-full origin-left rounded-full transition-transform duration-100 ${theme.barFillClass}`}
                style={{ transform: `scaleX(${queueRemainingPct / 100})` }}
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={startMatchWithGhost}
                className={`inline-flex h-11 items-center justify-center rounded-xl px-5 text-[0.875rem] font-bold transition-[transform,background-color,color] duration-150 active:translate-y-[1px] active:border-b-[2px] ${theme.ctaClass}`}
              >
                Start with Verified Ghost Now
              </button>
              <span className="sd-tabular text-[0.75rem] font-medium text-[#606776]">
                Guest session ready
              </span>
            </div>
          </div>
        </main>
      ) : arena.slug === "ai-vs-real" ? (
        <main className="flex flex-1 flex-col overflow-y-auto bg-[#FAF8F5]">
          <ForensicsRunner
            stages={forensicsStages}
            activeStageIndex={activeStageIndex}
            disabled={phase !== "active"}
            onRoundComplete={handleForensicsRoundComplete}
          />
        </main>
      ) : (
        /* SQL Speedrun & Bug Hunt 40/60 Split Workbench (Daylight Cloud shell + Embedded Dark #16181D IDE) */
        <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3 sm:p-4">
          {/* Mobile Tab Bar */}
          <div
            role="tablist"
            aria-label="Workbench view"
            className="grid shrink-0 grid-cols-2 gap-1 rounded-2xl border border-[#E5E2DC] bg-[#F1EEE8] p-1 md:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "mission"}
              onClick={() => setMobileTab("mission")}
              className={`h-9 rounded-xl text-[0.8125rem] font-bold transition-colors ${
                mobileTab === "mission"
                  ? "bg-white text-[#1A1D24] border border-[#DDD8CF]"
                  : "text-[#525866]"
              }`}
            >
              Mission &amp; Tests
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "editor"}
              onClick={() => setMobileTab("editor")}
              className={`h-9 rounded-xl text-[0.8125rem] font-bold transition-colors ${
                mobileTab === "editor"
                  ? "bg-white text-[#1A1D24] border border-[#DDD8CF]"
                  : "text-[#525866]"
              }`}
            >
              Editor &amp; Output
            </button>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[minmax(300px,38%)_1fr]">
            {/* Left Pane: Soft Rounded Mission Card + Schema + Assertions */}
            <aside
              className={`flex min-h-0 flex-col overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white ${
                mobileTab === "mission" ? "flex" : "hidden md:flex"
              }`}
            >
              {activeStage ? (
                <>
                  <section className="border-b border-[#ECE9E2] p-4 sm:p-5">
                    <span
                      className={`sd-tabular inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-bold ${theme.pillClass}`}
                    >
                      Stage {activeStageIndex + 1} of {stages.length}
                    </span>
                    <h1
                      className="mt-2.5 text-[1.3125rem] font-extrabold tracking-[-0.02em] text-[#1A1D24]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      {activeStage.title}
                    </h1>
                    <p className="mt-2 text-[0.875rem] leading-[1.58] text-[#525866]">
                      {activeStage.promptMarkdown}
                    </p>

                    {activeStage.kind === "sql-speedrun" ? (
                      <div className="sd-tabular mt-3 rounded-xl border border-[#BFDBFE] bg-[#EEF4FF] px-3 py-2 text-[0.75rem] font-semibold text-[#1E40AF]">
                        Result columns: {activeStage.expectedColumns.join(", ")}
                      </div>
                    ) : activeStage.kind === "bug-hunt" ? (
                      <div className="sd-tabular mt-3 rounded-xl border border-[#A7F3D0] bg-[#EBF9F2] px-3 py-2 text-[0.75rem] font-semibold text-[#065F46]">
                        Entry function: {activeStage.entryFn}()
                      </div>
                    ) : null}
                  </section>

                  {activeStage.kind === "sql-speedrun" ? (
                    <section className="border-b border-[#ECE9E2] p-4 sm:p-5">
                      <h2 className="sd-tabular text-[0.75rem] font-bold text-[#525866]">
                        Schema: PostgreSQL
                      </h2>
                      <div className="mt-3 space-y-2.5">
                        {activeStage.tableColumns.map((tbl) => (
                          <div
                            key={tbl.table}
                            className="rounded-xl border border-[#ECE9E2] bg-[#FAF8F5] px-3 py-2.5"
                          >
                            <div className="sd-tabular text-[0.8125rem] font-bold text-[#1A1D24]">
                              {tbl.table}
                            </div>
                            <ul className="mt-1 space-y-0.5 pl-2">
                              {tbl.columns.map((col) => (
                                <li
                                  key={col.name}
                                  className="sd-tabular flex items-baseline gap-2 text-[0.75rem]"
                                >
                                  <span className="font-medium text-[#1A1D24]">
                                    {col.name}
                                  </span>
                                  <span className="text-[#606776]">{col.type}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  <section className="flex-1 p-4 sm:p-5">
                    <div className="sd-tabular flex items-center justify-between text-[0.75rem] font-bold text-[#525866]">
                      <span>Test Assertions</span>
                      <span>
                        {testResults.length > 0
                          ? `${testResults.filter((r) => r.passed).length} / ${testResults.length} PASSED`
                          : "READY"}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2">
                      {activeStage.kind === "bug-hunt"
                        ? activeStage.testCases.map((tc) => {
                            const res = testResults.find((r) => r.name === tc.name);
                            return (
                              <li
                                key={tc.name}
                                className={`rounded-xl border px-3 py-2.5 ${
                                  res
                                    ? res.passed
                                      ? "border-[#A7F3D0] bg-[#EBF9F2]"
                                      : "border-[#FECACA] bg-[#FEF2F2]"
                                    : "border-[#ECE9E2] bg-[#FAF8F5]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[0.8125rem]">
                                  <span className="inline-flex items-center gap-2 font-medium text-[#1A1D24]">
                                    {res ? (
                                      res.passed ? (
                                        <CheckCircle2
                                          className="h-4 w-4 shrink-0 text-[#059669]"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <XCircle
                                          className="h-4 w-4 shrink-0 text-[#C62828]"
                                          aria-hidden="true"
                                        />
                                      )
                                    ) : (
                                      <Circle
                                        className="h-4 w-4 shrink-0 text-[#9CA3AF]"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>{tc.name}</span>
                                  </span>
                                  <span
                                    className={`sd-tabular text-[0.6875rem] font-bold ${
                                      res
                                        ? res.passed
                                          ? "text-[#065F46]"
                                          : "text-[#B91C1C]"
                                        : "text-[#606776]"
                                    }`}
                                  >
                                    {res
                                      ? `${res.passed ? "PASS" : "FAIL"} ${res.durationMs}ms`
                                      : "PENDING"}
                                  </span>
                                </div>
                                {res && !res.passed ? (
                                  <p className="sd-tabular mt-1.5 text-[0.75rem] text-[#B91C1C]">
                                    {res.detail}
                                  </p>
                                ) : null}
                              </li>
                            );
                          })
                        : activeStage.kind === "sql-speedrun" ? (
                          <>
                            <li className="flex items-center justify-between rounded-xl border border-[#ECE9E2] bg-[#FAF8F5] px-3 py-2.5 text-[0.8125rem]">
                              <span className="font-medium text-[#1A1D24]">
                                Columns match ({activeStage.expectedColumns.join(", ")})
                              </span>
                              <span className="sd-tabular text-[0.6875rem] font-semibold text-[#606776]">
                                SERVER CHECK
                              </span>
                            </li>
                            <li className="flex items-center justify-between rounded-xl border border-[#ECE9E2] bg-[#FAF8F5] px-3 py-2.5 text-[0.8125rem]">
                              <span className="font-medium text-[#1A1D24]">
                                Canonical row hash verified
                              </span>
                              <span className="sd-tabular text-[0.6875rem] font-semibold text-[#606776]">
                                SERVER CHECK
                              </span>
                            </li>
                          </>
                        ) : null}
                    </ul>
                  </section>
                </>
              ) : null}
            </aside>

            {/* Right Pane: Embedded Traditional Dark #16181D Programming IDE + Tactile Action Bar */}
            <section
              className={`flex min-h-0 flex-1 flex-col gap-3 overflow-hidden ${
                mobileTab === "editor" ? "flex" : "hidden md:flex"
              }`}
            >
              {/* Traditional Dark #16181D Code/SQL Editor & Deterministic Result Grid */}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#262A34] bg-[#16181D] text-[#F3F4F6]">
                {/* Editor Tab Strip */}
                <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#262A34] bg-[#1C1F26] px-4">
                  <span className="sd-tabular inline-flex items-center gap-2 rounded-lg border border-[#2C313E] bg-[#16181D] px-2.5 py-1 text-[0.75rem] font-medium text-[#F3F4F6]">
                    {arena.slug === "sql-speedrun"
                      ? "query.sql · PostgreSQL 16"
                      : "solution.js · ES2022 Worker"}
                  </span>

                  <button
                    type="button"
                    disabled={running || phase !== "active"}
                    onClick={() => void handleRun()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#343A4A] border-b-[2px] border-b-[#0B0D11] bg-[#252A36] px-3 text-[0.75rem] font-bold text-[#F3F4F6] transition-[background-color,transform] duration-150 hover:bg-[#2F3545] active:translate-y-[1px] disabled:opacity-50"
                  >
                    <Play className="h-3 w-3 text-[#34D399]" aria-hidden="true" />
                    <span>
                      {running
                        ? "Running..."
                        : arena.slug === "sql-speedrun"
                          ? "Run Query"
                          : "Run Tests"}
                    </span>
                  </button>
                </div>

                {/* Editor Surface with Line Numbers */}
                <div className="flex min-h-[220px] flex-[3] overflow-auto bg-[#16181D]">
                  <div
                    aria-hidden="true"
                    className="sd-tabular shrink-0 select-none border-r border-[#262A34] bg-[#16181D] px-3 py-3 text-right text-[0.8125rem] leading-[1.6] text-[#7D8596]"
                  >
                    {Array.from({ length: editorLineCount }, (_, idx) => (
                      <div key={idx}>{idx + 1}</div>
                    ))}
                  </div>

                  <label htmlFor="arena-code-editor" className="sr-only">
                    {arena.slug === "sql-speedrun" ? "SQL query editor" : "JavaScript code editor"}
                  </label>
                  <textarea
                    id="arena-code-editor"
                    value={currentBuffer}
                    onChange={(event) => {
                      if (activeStage) {
                        handleBufferChange(activeStage.id, event.target.value);
                      }
                    }}
                    spellCheck={false}
                    autoCapitalize="none"
                    autoCorrect="off"
                    className={`sd-tabular min-h-full w-full flex-1 resize-none bg-transparent p-3 text-[1rem] leading-[1.6] text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#60A5FA] md:text-[0.875rem] ${theme.caretClass}`}
                  />
                </div>

                {/* Bottom Output Grid / Console Pane */}
                <div className="flex min-h-[150px] flex-[2] flex-col overflow-hidden border-t border-[#262A34] bg-[#111318]">
                  <div className="sd-tabular flex h-9 shrink-0 items-center justify-between border-b border-[#262A34] bg-[#1C1F26] px-4 text-[0.75rem] text-[#A0A6B2]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F3F4F6]">
                      <Terminal className="h-3.5 w-3.5 text-[#A0A6B2]" aria-hidden="true" />
                      {arena.slug === "sql-speedrun"
                        ? `QUERY RESULT (${sqlResult ? sqlResult.rows.length : 0} ROWS)`
                        : "CONSOLE & TEST OUTPUT"}
                    </span>
                    {sqlResult ? (
                      <span>
                        {sqlResult.durationMs}ms{" "}
                        {sqlResult.source === "server" ? "PGLITE WASM" : "PREVIEW"}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex-1 overflow-auto p-3 sm:p-4">
                    {stageStatusNote ? (
                      <p
                        role="status"
                        className="mb-3 rounded-xl border border-[#2C313E] bg-[#1C1F26] px-3 py-2 text-[0.8125rem] text-[#F3F4F6]"
                      >
                        {stageStatusNote}
                      </p>
                    ) : null}

                    {arena.slug === "sql-speedrun" ? (
                      sqlResult ? (
                        sqlResult.rows.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="sd-tabular w-full border-collapse text-left text-[0.8125rem]">
                              <thead>
                                <tr className="border-b border-[#262A34] text-[#A0A6B2]">
                                  {sqlResult.columns.map((col) => (
                                    <th key={col} className="px-3 py-1.5 font-semibold">
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {sqlResult.rows.map((row, idx) => (
                                  <tr
                                    key={idx}
                                    className="border-b border-[#1E222B] text-[#F3F4F6]"
                                  >
                                    {sqlResult.columns.map((col) => (
                                      <td key={col} className="px-3 py-1.5">
                                        {String(row[col] ?? "")}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-[0.8125rem] text-[#A0A6B2]">
                            {sqlResult.message ?? "Query returned 0 rows."}
                          </p>
                        )
                      ) : (
                        <p className="text-[0.8125rem] text-[#7D8596]">
                          Press Run Query to preview output, or Cmd+Enter to submit this stage.
                        </p>
                      )
                    ) : consoleLines.length > 0 || testResults.length > 0 ? (
                      <div className="sd-tabular space-y-1 text-[0.8125rem]">
                        {testResults.map((res) => (
                          <div
                            key={res.name}
                            className={
                              res.passed ? "text-[#34D399]" : "text-[#F87171]"
                            }
                          >
                            [{res.passed ? "PASS" : "FAIL"}] {res.name}: {res.detail} ({res.durationMs}ms)
                          </div>
                        ))}
                        {consoleLines.map((line, idx) => (
                          <div key={idx} className="text-[#A0A6B2]">
                            &gt; {line}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[0.8125rem] text-[#7D8596]">
                        Press Run Tests to execute in an isolated JS Worker, or Cmd+Enter to submit this stage.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Studio Telemetry Status Footer + Tactile SUBMIT STAGE [Cmd+Enter] */}
              <footer className="flex min-h-[54px] shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white px-4 py-2">
                <div className="sd-tabular flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] font-medium text-[#525866]">
                  <span className="rounded-lg border border-[#ECE9E2] bg-[#FAF8F5] px-2 py-0.5 text-[#1A1D24]">
                    {arena.slug === "sql-speedrun"
                      ? "PGLITE WASM · LOCAL"
                      : "JS WORKER · ISOLATED"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1A1D24]">
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        telemetry.previewIntegrity >= 0.8
                          ? "text-[#059669]"
                          : "text-[#C62828]"
                      }`}
                      aria-hidden="true"
                    />
                    INTEGRITY {telemetry.previewIntegrity.toFixed(2)}
                  </span>
                  <span className="hidden sm:inline">
                    {telemetry.rrwebActive ? "RRWEB ACTIVE" : "TELEMETRY READY"}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={submitting || phase !== "active"}
                  onClick={() => void handleSubmitStage()}
                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-[0.8125rem] font-bold tracking-[0.015em] transition-[transform,background-color,color] duration-150 active:translate-y-[1px] active:border-b-[2px] disabled:opacity-50 ${theme.ctaClass}`}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {submitting ? "VERIFYING..." : "SUBMIT STAGE [Cmd+Enter]"}
                  </span>
                </button>
              </footer>
            </section>
          </div>
        </main>
      )}

      {/* Post-Match Calibration Slip Settlement Modal */}
      {phase === "settled" && settlement ? (
        <SettlementPanel
          summary={settlement}
          arenaTitle={arena.title}
          onRematch={startMatchWithGhost}
        />
      ) : null}
    </div>
  );
}
