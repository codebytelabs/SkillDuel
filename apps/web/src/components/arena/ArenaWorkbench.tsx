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
  const [submissions, setSubmissions] = useState<Array<{ puzzleId: string; content: string }>>([]);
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

  const { telemetry, stopAndCollect } = useArenaRrweb(phase === "active");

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
      finalSubmissions: Array<{ puzzleId: string; content: string }>,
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
      const guestId = getGuestId();

      try {
        const res = await fetch("/api/matches/settle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            arena_slug: arena.slug,
            mode: arena.isDaily ? "daily-global" : "ranked-1v1",
            guest_id: guestId,
            is_ghost_opponent: true,
            opponent_user_id: ghost.userId,
            opponent_elo: ghost.displayElo,
            solve_ms: totalSolveMs,
            stage_splits_ms: finalSplits,
            submissions: finalSubmissions,
            telemetry: {
              tab_switches: telemetry.tabSwitches,
              paste_bursts: telemetry.pasteBursts,
              keystrokes: telemetry.keystrokes,
              rrweb_events: rrwebEvents,
            },
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            match_id?: string;
            rated?: boolean;
            won?: boolean;
            elo_before?: number;
            elo_after?: number;
            elo_delta?: number;
            division?: string;
            integrity_score?: number;
            receipt_url?: string;
          };
          const eloAfter = data.elo_after ?? DEFAULT_PLAYER_ELO;
          const matchId = data.match_id ?? fallbackMatchId;
          setSettlement({
            matchId,
            arenaSlug: arena.slug,
            rated: data.rated ?? false,
            won: data.won ?? totalSolveMs <= ghost.solveMs,
            eloBefore: data.elo_before ?? DEFAULT_PLAYER_ELO,
            eloAfter,
            eloDelta: data.elo_delta ?? 0,
            division: computeDivision(eloAfter),
            integrityScore: data.integrity_score ?? telemetry.previewIntegrity,
            solveMs: totalSolveMs,
            stageSplitsMs: finalSplits.length > 0 ? finalSplits : [totalSolveMs],
            isGhostOpponent: true,
            opponentElo: ghost.displayElo,
            opponentDisclosure: ghost.disclosure,
            serverVerified: true,
            receiptPath: data.receipt_url ?? `/v/${matchId}`,
            note: forcedReason ?? null,
          });
          setPhase("settled");
          return;
        }
      } catch {
        // Server settlement endpoint not yet reachable in local preview.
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
      ghost.userId,
      matchStartMs,
      stopAndCollect,
      telemetry.keystrokes,
      telemetry.pasteBursts,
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
            puzzle_id: activeStage.id,
            sql: currentBuffer,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            columns?: string[];
            rows?: Array<Record<string, unknown>>;
            message?: string;
          };
          setSqlResult({
            columns: data.columns ?? activeStage.expectedColumns,
            rows: data.rows ?? [],
            durationMs: Math.max(1, Math.round(performance.now() - started)),
            source: "server",
            message: data.message,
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
      { puzzleId: activeStage.id, content: currentBuffer },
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
          content: JSON.stringify({ verdict: payload.verdict, pin: payload.pin }),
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

  return (
    <div
      id="skillduel-arena-root"
      data-surface="graphite"
      className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--sd-bg)] text-[var(--sd-ink)] md:h-[100dvh] md:overflow-hidden"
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
          className="flex shrink-0 items-center justify-center gap-2 border-b border-[var(--sd-danger)] bg-[#2A1215] px-4 py-2 text-[0.8125rem] font-medium text-[var(--sd-danger)]"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sd-tabular">
            Reconnecting... {Math.ceil(reconnectGraceMs / 1000)}s grace window. Local buffer saved in sessionStorage.
          </span>
        </div>
      ) : null}

      {/* Transparent Verified Ghost Disclosure Strip */}
      {phase === "active" && showGhostBanner ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-1.5 text-[0.75rem] text-[var(--sd-ink-muted)] sm:px-5">
          <span>{ghost.disclosure}</span>
          <button
            type="button"
            onClick={() => setShowGhostBanner(false)}
            className="shrink-0 font-medium text-[var(--sd-ink-subtle)] hover:text-[var(--sd-ink)]"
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
            className="w-full max-w-[460px] rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 sm:p-7"
          >
            <div className="sd-tabular flex items-center justify-between text-[0.75rem] text-[var(--sd-ink-muted)]">
              <span>{arena.title.toUpperCase()} // MATCHMAKING</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--sd-accent-text)]" aria-hidden="true" />
                {formatQueueSeconds(queueElapsedMs)} / 00:08.0
              </span>
            </div>

            <h1
              className="mt-3 text-[1.5rem] font-bold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Searching +/-150 Elo...
            </h1>

            <p className="mt-2 text-[0.875rem] leading-[1.5] text-[var(--sd-ink-muted)]">
              If no live player joins within 8 seconds, you match automatically
              with a disclosed Verified Ghost human run ({ghost.displayElo} Elo).
            </p>

            <div
              aria-hidden="true"
              className="mt-5 h-1.5 w-full overflow-hidden rounded-[var(--sd-radius-pill)] bg-[var(--sd-surface-sunk)]"
            >
              <div
                className="h-full origin-left bg-[var(--sd-accent)] transition-transform duration-100"
                style={{ transform: `scaleX(${queueRemainingPct / 100})` }}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={startMatchWithGhost}
                className="inline-flex h-10 items-center justify-center rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-4 text-[0.875rem] font-bold text-[var(--sd-accent-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[#E84600]"
              >
                Start with Verified Ghost Now
              </button>
              <span className="sd-tabular text-[0.75rem] text-[var(--sd-ink-subtle)]">
                Guest session ready
              </span>
            </div>
          </div>
        </main>
      ) : arena.slug === "ai-vs-real" ? (
        <main className="flex flex-1 flex-col overflow-y-auto">
          <ForensicsRunner
            stages={forensicsStages}
            activeStageIndex={activeStageIndex}
            disabled={phase !== "active"}
            onRoundComplete={handleForensicsRoundComplete}
          />
        </main>
      ) : (
        /* SQL Speedrun & Bug Hunt 40/60 Split Workbench */
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Mobile Tab Bar */}
          <div
            role="tablist"
            aria-label="Workbench view"
            className="grid shrink-0 grid-cols-2 border-b border-[var(--sd-border)] bg-[var(--sd-surface)] md:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "mission"}
              onClick={() => setMobileTab("mission")}
              className={`h-10 text-[0.8125rem] font-semibold ${
                mobileTab === "mission"
                  ? "border-b-2 border-[var(--sd-accent)] text-[var(--sd-ink)]"
                  : "text-[var(--sd-ink-muted)]"
              }`}
            >
              Mission &amp; Tests
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "editor"}
              onClick={() => setMobileTab("editor")}
              className={`h-10 text-[0.8125rem] font-semibold ${
                mobileTab === "editor"
                  ? "border-b-2 border-[var(--sd-accent)] text-[var(--sd-ink)]"
                  : "text-[var(--sd-ink-muted)]"
              }`}
            >
              Editor &amp; Output
            </button>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(300px,40%)_1fr]">
            {/* Left 40% Pane: Mission Brief + Schema + Test Assertions */}
            <aside
              className={`flex min-h-0 flex-col overflow-y-auto border-r border-[var(--sd-border)] bg-[var(--sd-bg)] ${
                mobileTab === "mission" ? "flex" : "hidden md:flex"
              }`}
            >
              {activeStage ? (
                <>
                  <section className="border-b border-[var(--sd-border)] p-4 sm:p-5">
                    <div className="sd-tabular text-[0.75rem] text-[var(--sd-ink-muted)]">
                      Stage {activeStageIndex + 1} of {stages.length}
                    </div>
                    <h1
                      className="mt-1.5 text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--sd-ink)]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      {activeStage.title}
                    </h1>
                    <p className="mt-2 text-[0.875rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                      {activeStage.promptMarkdown}
                    </p>

                    {activeStage.kind === "sql-speedrun" ? (
                      <div className="sd-tabular mt-3 rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] px-3 py-2 text-[0.75rem] text-[var(--sd-ink)]">
                        Result columns: {activeStage.expectedColumns.join(", ")}
                      </div>
                    ) : activeStage.kind === "bug-hunt" ? (
                      <div className="sd-tabular mt-3 rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] px-3 py-2 text-[0.75rem] text-[var(--sd-ink)]">
                        Entry function: {activeStage.entryFn}()
                      </div>
                    ) : null}
                  </section>

                  {activeStage.kind === "sql-speedrun" ? (
                    <section className="border-b border-[var(--sd-border)] p-4 sm:p-5">
                      <h2 className="sd-tabular text-[0.75rem] font-semibold text-[var(--sd-ink-muted)]">
                        Schema: PostgreSQL
                      </h2>
                      <div className="mt-3 space-y-3">
                        {activeStage.tableColumns.map((tbl) => (
                          <div key={tbl.table}>
                            <div className="sd-tabular text-[0.8125rem] font-bold text-[var(--sd-ink)]">
                              {tbl.table}
                            </div>
                            <ul className="mt-1 space-y-0.5 pl-3">
                              {tbl.columns.map((col) => (
                                <li
                                  key={col.name}
                                  className="sd-tabular flex items-baseline gap-2 text-[0.75rem]"
                                >
                                  <span className="text-[var(--sd-ink)]">{col.name}</span>
                                  <span className="text-[var(--sd-ink-subtle)]">{col.type}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  <section className="flex-1 p-4 sm:p-5">
                    <div className="sd-tabular flex items-center justify-between text-[0.75rem] font-semibold text-[var(--sd-ink-muted)]">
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
                                className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2.5"
                              >
                                <div className="flex items-center justify-between gap-2 text-[0.8125rem]">
                                  <span className="inline-flex items-center gap-2 text-[var(--sd-ink)]">
                                    {res ? (
                                      res.passed ? (
                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--sd-verified)]" aria-hidden="true" />
                                      ) : (
                                        <XCircle className="h-4 w-4 shrink-0 text-[var(--sd-danger)]" aria-hidden="true" />
                                      )
                                    ) : (
                                      <Circle className="h-4 w-4 shrink-0 text-[var(--sd-ink-subtle)]" aria-hidden="true" />
                                    )}
                                    <span>{tc.name}</span>
                                  </span>
                                  <span
                                    className={`sd-tabular text-[0.6875rem] font-semibold ${
                                      res
                                        ? res.passed
                                          ? "text-[var(--sd-verified)]"
                                          : "text-[var(--sd-danger)]"
                                        : "text-[var(--sd-ink-subtle)]"
                                    }`}
                                  >
                                    {res
                                      ? `${res.passed ? "PASS" : "FAIL"} ${res.durationMs}ms`
                                      : "PENDING"}
                                  </span>
                                </div>
                                {res && !res.passed ? (
                                  <p className="sd-tabular mt-1.5 text-[0.75rem] text-[var(--sd-danger)]">
                                    {res.detail}
                                  </p>
                                ) : null}
                              </li>
                            );
                          })
                        : activeStage.kind === "sql-speedrun" ? (
                          <>
                            <li className="flex items-center justify-between rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2.5 text-[0.8125rem]">
                              <span className="text-[var(--sd-ink)]">
                                Columns match ({activeStage.expectedColumns.join(", ")})
                              </span>
                              <span className="sd-tabular text-[0.6875rem] text-[var(--sd-ink-subtle)]">
                                SERVER CHECK
                              </span>
                            </li>
                            <li className="flex items-center justify-between rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2.5 text-[0.8125rem]">
                              <span className="text-[var(--sd-ink)]">
                                Canonical row hash verified
                              </span>
                              <span className="sd-tabular text-[0.6875rem] text-[var(--sd-ink-subtle)]">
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

            {/* Right 60% Pane: Code/SQL Editor (top 60%) + Result Grid (bottom 40%) */}
            <section
              className={`flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--sd-surface-sunk)] ${
                mobileTab === "editor" ? "flex" : "hidden md:flex"
              }`}
            >
              {/* Editor Tab Strip */}
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-[var(--sd-border)] bg-[var(--sd-surface)] px-4">
                <span className="sd-tabular text-[0.75rem] font-medium text-[var(--sd-ink)]">
                  {arena.slug === "sql-speedrun"
                    ? "query.sql · PostgreSQL 16"
                    : "solution.js · ES2022 Worker"}
                </span>

                <button
                  type="button"
                  disabled={running || phase !== "active"}
                  onClick={() => void handleRun()}
                  className="inline-flex h-7 items-center gap-1.5 rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 text-[0.75rem] font-semibold text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:border-[var(--sd-border-strong)] disabled:opacity-50"
                >
                  <Play className="h-3 w-3 text-[var(--sd-verified)]" aria-hidden="true" />
                  <span>{running ? "Running..." : arena.slug === "sql-speedrun" ? "Run Query" : "Run Tests"}</span>
                </button>
              </div>

              {/* Editor Surface with Line Numbers */}
              <div className="flex min-h-[220px] flex-[3] overflow-auto bg-[var(--sd-surface-sunk)]">
                <div
                  aria-hidden="true"
                  className="sd-tabular shrink-0 select-none border-r border-[var(--sd-border)] px-3 py-3 text-right text-[0.8125rem] leading-[1.6] text-[var(--sd-ink-subtle)]"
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
                  className="sd-tabular min-h-full w-full flex-1 resize-none bg-transparent p-3 text-[1rem] leading-[1.6] text-[var(--sd-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sd-accent-text)] md:text-[0.875rem]"
                />
              </div>

              {/* Bottom Output Grid / Console Pane */}
              <div className="flex min-h-[160px] flex-[2] flex-col overflow-hidden border-t border-[var(--sd-border)] bg-[var(--sd-bg)]">
                <div className="sd-tabular flex h-9 shrink-0 items-center justify-between border-b border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 text-[0.75rem] text-[var(--sd-ink-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--sd-ink)]">
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    {arena.slug === "sql-speedrun"
                      ? `QUERY RESULT (${sqlResult ? sqlResult.rows.length : 0} ROWS)`
                      : "CONSOLE & TEST OUTPUT"}
                  </span>
                  {sqlResult ? (
                    <span>{sqlResult.durationMs}ms</span>
                  ) : null}
                </div>

                <div className="flex-1 overflow-auto p-3 sm:p-4">
                  {stageStatusNote ? (
                    <p
                      role="status"
                      className="mb-3 rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2 text-[0.8125rem] text-[var(--sd-ink)]"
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
                              <tr className="border-b border-[var(--sd-border)] text-[var(--sd-ink-muted)]">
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
                                  className="border-b border-[var(--sd-border)] text-[var(--sd-ink)]"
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
                        <p className="text-[0.8125rem] text-[var(--sd-ink-muted)]">
                          {sqlResult.message ?? "Query returned 0 rows."}
                        </p>
                      )
                    ) : (
                      <p className="text-[0.8125rem] text-[var(--sd-ink-subtle)]">
                        Press Run Query to preview output, or Cmd+Enter to submit this stage.
                      </p>
                    )
                  ) : consoleLines.length > 0 || testResults.length > 0 ? (
                    <div className="sd-tabular space-y-1 text-[0.8125rem]">
                      {testResults.map((res) => (
                        <div
                          key={res.name}
                          className={
                            res.passed
                              ? "text-[var(--sd-verified)]"
                              : "text-[var(--sd-danger)]"
                          }
                        >
                          [{res.passed ? "PASS" : "FAIL"}] {res.name}: {res.detail} ({res.durationMs}ms)
                        </div>
                      ))}
                      {consoleLines.map((line, idx) => (
                        <div key={idx} className="text-[var(--sd-ink-muted)]">
                          &gt; {line}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[0.8125rem] text-[var(--sd-ink-subtle)]">
                      Press Run Tests to execute in an isolated JS Worker, or Cmd+Enter to submit this stage.
                    </p>
                  )}
                </div>
              </div>

              {/* 44px Telemetry Status Footer + SUBMIT STAGE [Cmd+Enter] */}
              <footer className="flex min-h-[44px] shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1.5 sm:px-4">
                <div className="sd-tabular flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-[var(--sd-ink-muted)]">
                  <span>
                    {arena.slug === "sql-speedrun"
                      ? "PGLITE WASM · LOCAL SANDBOX"
                      : "JS WORKER · ISOLATED"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--sd-ink)]">
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        telemetry.previewIntegrity >= 0.8
                          ? "text-[var(--sd-verified)]"
                          : "text-[var(--sd-danger)]"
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
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[var(--sd-radius-xs)] bg-[var(--sd-accent)] px-3.5 text-[0.75rem] font-bold tracking-[0.03em] text-[var(--sd-accent-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[#E84600] disabled:opacity-50"
                >
                  <Send className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {submitting ? "VERIFYING..." : "SUBMIT STAGE [Cmd+Enter]"}
                  </span>
                </button>
              </footer>
            </section>
          </div>
        </main>
      )}

      {/* Post-Match Swiss Calibration Slip Settlement Modal */}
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
