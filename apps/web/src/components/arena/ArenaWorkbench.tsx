"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import type { IntegrityBreakdownItem } from "@skillduel/anticheat";
import {
  computeDivision,
  DISCONNECT_GRACE_MS,
  GHOST_FALLBACK_MS,
  type Division,
} from "@skillduel/shared/domain";
import { SplitSectorHud } from "./SplitSectorHud";
import { ForensicsRunner } from "./ForensicsRunner";
import { runBugHuntInWorker } from "./js-worker-runner";
import { useArenaRrweb } from "./useArenaRrweb";
import {
  formatChrono,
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

interface ArenaMilestoneEvent {
  type: 5;
  timestamp: number;
  data: {
    tag: "arena_milestone";
    stage: number;
    action: string;
  };
}

interface SettlementIntegrityDetails {
  flags: string[];
  breakdown: IntegrityBreakdownItem[];
  explanation: string | null;
  receiptSigned: boolean;
  receiptUrl: string | null;
}

const MAX_ARENA_MILESTONES = 100;

function roundScore(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function computeAlignedIntegrityPreview(
  tabBlurCount: number,
  tabBlurTotalMs: number,
  pasteBursts: Array<{ chars: number; elapsedFromBlurMs?: number; stageIndex: number }>
): number {
  let score = 1.0;

  if (tabBlurCount > 0) {
    score -= roundScore(Math.min(0.28, tabBlurCount * 0.04));
  }
  if (tabBlurTotalMs > 5_000) {
    const excessRatio = (tabBlurTotalMs - 5_000) / 30_000;
    score -= roundScore(Math.min(0.16, excessRatio * 0.16));
  }

  let pastePenalty = 0;
  for (const burst of pasteBursts) {
    if (burst.chars >= 80) {
      pastePenalty += 0.22;
      if (burst.chars >= 180) {
        pastePenalty += 0.08;
      }
      if (burst.elapsedFromBlurMs !== undefined && burst.elapsedFromBlurMs <= 5_000) {
        pastePenalty += 0.16;
      }
    } else if (burst.chars >= 30) {
      pastePenalty += 0.05;
    }
  }
  if (pastePenalty > 0) {
    score -= roundScore(Math.min(0.65, pastePenalty));
  }

  return roundScore(Math.max(0, Math.min(1, score)));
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

interface PendingPasteState {
  text: string;
  chars: number;
  stageId: string;
  selectionStart: number;
  selectionEnd: number;
  penalty: number;
  projectedScore: number;
  elapsedFromBlurMs?: number;
}

interface ArenaWorkbenchProps {
  arena: ClientArenaMeta;
  stages: ClientStagePuzzle[];
  ghost: GhostOpponentMeta;
  playerElo?: number;
  initialMode?: string;
}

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
  playerElo,
  initialMode,
}: ArenaWorkbenchProps) {
  const totalDurationMs = arena.durationSec * 1000;
  const isInstantGhost = initialMode === "ghost";
  const resolvedPlayerElo =
    typeof playerElo === "number" && Number.isFinite(playerElo)
      ? playerElo
      : Math.max(0, ghost.displayElo - 35);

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
  const [settlementDetails, setSettlementDetails] =
    useState<SettlementIntegrityDetails | null>(null);
  const [copiedCard, setCopiedCard] = useState(false);
  const [livePreviewIntegrity, setLivePreviewIntegrity] = useState(1.0);
  const [integrityNotice, setIntegrityNotice] = useState<{
    message: string;
    severity: "warn" | "danger";
  } | null>(null);
  const [pendingPaste, setPendingPaste] = useState<PendingPasteState | null>(null);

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
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const blurStartedAtRef = useRef<number | null>(null);
  const lastBlurEndedAtRef = useRef<number | null>(null);
  const tabBlurCountRef = useRef(0);
  const tabBlurTotalMsRef = useRef(0);
  const pasteBurstsRef = useRef<
    Array<{ chars: number; elapsedFromBlurMs?: number; stageIndex: number }>
  >([]);
  const keystrokeIntervalsRef = useRef<number[]>([]);
  const lastKeystrokeAtRef = useRef<number | null>(null);
  const arenaMilestonesRef = useRef<ArenaMilestoneEvent[]>([]);
  const lastEditMilestoneAtRef = useRef(0);
  const activeStageIndexRef = useRef(0);
  activeStageIndexRef.current = activeStageIndex;

  const recordMilestone = useCallback((action: string, stageOverride?: number) => {
    if (arenaMilestonesRef.current.length >= MAX_ARENA_MILESTONES) return;
    arenaMilestonesRef.current.push({
      type: 5,
      timestamp: Date.now(),
      data: {
        tag: "arena_milestone",
        stage: stageOverride ?? activeStageIndexRef.current,
        action,
      },
    });
  }, []);

  const refreshLivePreviewIntegrity = useCallback(() => {
    const openBlurMs =
      blurStartedAtRef.current !== null
        ? Math.max(0, Date.now() - blurStartedAtRef.current)
        : 0;
    const nextScore = computeAlignedIntegrityPreview(
      tabBlurCountRef.current,
      tabBlurTotalMsRef.current + openBlurMs,
      pasteBurstsRef.current
    );
    setLivePreviewIntegrity(nextScore);
    return nextScore;
  }, []);

  const { telemetry, stopAndCollect } = useArenaRrweb(phase === "active");

  // Capture detailed anti-cheat telemetry arrays scoped to #skillduel-arena-root
  useEffect(() => {
    if (phase !== "active") return;
    blurStartedAtRef.current = null;
    lastBlurEndedAtRef.current = null;
    tabBlurCountRef.current = 0;
    tabBlurTotalMsRef.current = 0;
    pasteBurstsRef.current = [];
    keystrokeIntervalsRef.current = [];
    lastKeystrokeAtRef.current = null;
    arenaMilestonesRef.current = [];
    lastEditMilestoneAtRef.current = 0;
    setLivePreviewIntegrity(1.0);
    setIntegrityNotice(null);
    setPendingPaste(null);
    recordMilestone("start", 0);

    const recordTabLeave = () => {
      if (blurStartedAtRef.current !== null) return;
      const now = Date.now();
      const prevScore = computeAlignedIntegrityPreview(
        tabBlurCountRef.current,
        tabBlurTotalMsRef.current,
        pasteBurstsRef.current
      );
      tabBlurCountRef.current += 1;
      blurStartedAtRef.current = now;
      const nextScore = refreshLivePreviewIntegrity();
      const delta = Math.max(0, roundScore(prevScore - nextScore));
      setIntegrityNotice({
        severity: nextScore < 0.8 ? "danger" : "warn",
        message: `Tab switch detected (-${delta.toFixed(2)} Integrity). Live integrity is now ${nextScore.toFixed(2)}. Duels below 0.80 settle as Unrated.`,
      });
    };

    const recordTabReturn = () => {
      if (blurStartedAtRef.current === null || document.hidden) return;
      const now = Date.now();
      const prevScore = computeAlignedIntegrityPreview(
        tabBlurCountRef.current,
        tabBlurTotalMsRef.current,
        pasteBurstsRef.current
      );
      tabBlurTotalMsRef.current += Math.max(0, now - blurStartedAtRef.current);
      blurStartedAtRef.current = null;
      lastBlurEndedAtRef.current = now;
      const nextScore = refreshLivePreviewIntegrity();
      if (nextScore < prevScore) {
        const delta = Math.max(0, roundScore(prevScore - nextScore));
        setIntegrityNotice({
          severity: nextScore < 0.8 ? "danger" : "warn",
          message: `Extended time away detected (-${delta.toFixed(2)} Integrity). Live integrity is now ${nextScore.toFixed(2)}. Duels below 0.80 settle as Unrated.`,
        });
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        recordTabLeave();
      } else {
        recordTabReturn();
      }
    };

    const onBlur = () => {
      recordTabLeave();
    };

    const onFocus = () => {
      recordTabReturn();
    };

    const onPaste = (event: ClipboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest("#skillduel-arena-root")) return;
      if (target.id === "arena-code-editor") return;
      const text = event.clipboardData?.getData("text") ?? "";
      if (text.length >= 30) {
        const openBlurMs =
          blurStartedAtRef.current !== null
            ? Math.max(0, Date.now() - blurStartedAtRef.current)
            : 0;
        const prevScore = computeAlignedIntegrityPreview(
          tabBlurCountRef.current,
          tabBlurTotalMsRef.current + openBlurMs,
          pasteBurstsRef.current
        );
        const elapsedFromBlurMs =
          lastBlurEndedAtRef.current !== null
            ? Math.max(0, Date.now() - lastBlurEndedAtRef.current)
            : undefined;
        pasteBurstsRef.current.push({
          chars: text.length,
          ...(elapsedFromBlurMs !== undefined ? { elapsedFromBlurMs } : {}),
          stageIndex: activeStageIndexRef.current,
        });
        const nextScore = refreshLivePreviewIntegrity();
        const delta = Math.max(0, roundScore(prevScore - nextScore));
        const label = text.length >= 80 ? "Large paste" : "Paste burst";
        setIntegrityNotice({
          severity: nextScore < 0.8 ? "danger" : "warn",
          message: `${label} detected (-${delta.toFixed(2)} Integrity). Live integrity is now ${nextScore.toFixed(2)}; duels below 0.80 settle as Unrated with 0 Elo change.`,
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
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("paste", onPaste);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, recordMilestone, refreshLivePreviewIntegrity]);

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
    const now = Date.now();
    if (now - lastEditMilestoneAtRef.current >= 500) {
      lastEditMilestoneAtRef.current = now;
      recordMilestone("edit");
    }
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
    setSettlementDetails(null);
    setCopiedCard(false);
    setLivePreviewIntegrity(1.0);
    setIntegrityNotice(null);
    setPendingPaste(null);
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

      const capturedRrweb = stopAndCollect();
      recordMilestone("settle");
      const rrwebEvents =
        capturedRrweb.length >= 3
          ? capturedRrweb
          : [...capturedRrweb, ...arenaMilestonesRef.current];
      const totalSolveMs =
        finalSplits.reduce((sum, s) => sum + s, 0) ||
        (matchStartMs ? Math.max(0, Date.now() - matchStartMs) : totalDurationMs);

      const fallbackMatchId = crypto.randomUUID();
      const openBlurMs =
        blurStartedAtRef.current !== null
          ? Math.max(0, Date.now() - blurStartedAtRef.current)
          : 0;
      const tabBlurTotalMs = tabBlurTotalMsRef.current + openBlurMs;
      const alignedTabBlurCount = Math.max(
        telemetry.tabSwitches,
        tabBlurCountRef.current
      );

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
                tabBlurCount: alignedTabBlurCount,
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
              integrityBreakdown?: IntegrityBreakdownItem[];
              flags?: string[];
              solveMs?: number;
              verified?: boolean;
              receiptSigned?: boolean;
              receiptUrl?: string;
              rankCardUrl?: string;
              explanation?: string;
            };
            const eloAfter = data.displayEloAfter ?? resolvedPlayerElo;
            const matchId = data.matchId ?? fallbackMatchId;
            const isVerified = Boolean(data.verified);
            const isRated = Boolean(data.rated) && data.status !== "unrated";
            const settledSolveMs = data.solveMs ?? totalSolveMs;
            const eloDelta = data.eloDelta ?? 0;
            const receiptUrl = data.receiptUrl ?? null;
            const receiptSigned = Boolean(data.receiptSigned);
            const rankCardNote =
              receiptSigned && data.rankCardUrl
                ? `Rank card PNG: ${data.rankCardUrl}`
                : !isVerified
                  ? data.explanation ??
                    "Submission failed server verification. Rating was not modified."
                  : null;

            setSettlementDetails({
              flags: Array.isArray(data.flags) ? data.flags : [],
              breakdown: Array.isArray(data.integrityBreakdown)
                ? data.integrityBreakdown
                : [],
              explanation: data.explanation ?? null,
              receiptSigned,
              receiptUrl,
            });
            setSettlement({
              matchId,
              arenaSlug: arena.slug,
              rated: isRated,
              won: isRated && isVerified && (eloDelta > 0 || (eloDelta === 0 && settledSolveMs <= ghost.solveMs)),
              eloBefore: data.displayEloBefore ?? resolvedPlayerElo,
              eloAfter,
              eloDelta,
              division: data.division ?? computeDivision(eloAfter),
              integrityScore: data.integrityScore ?? livePreviewIntegrity,
              solveMs: settledSolveMs,
              stageSplitsMs: finalSplits.length > 0 ? finalSplits : [settledSolveMs],
              isGhostOpponent: true,
              opponentElo: ghost.displayElo,
              opponentDisclosure: ghost.disclosure,
              serverVerified: isVerified,
              receiptPath: receiptUrl,
              note: forcedReason ?? rankCardNote,
            });
            setPhase("settled");
            return;
          }
        } catch {
          // Server settlement endpoint not yet reachable in local preview.
        }
      }

      setSettlementDetails({
        flags: [],
        breakdown: [],
        explanation:
          "Server settlement endpoint unavailable. Rating was not modified.",
        receiptSigned: false,
        receiptUrl: null,
      });
      setSettlement({
        matchId: fallbackMatchId,
        arenaSlug: arena.slug,
        rated: false,
        won: false,
        eloBefore: resolvedPlayerElo,
        eloAfter: resolvedPlayerElo,
        eloDelta: 0,
        division: computeDivision(resolvedPlayerElo),
        integrityScore: livePreviewIntegrity,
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
      livePreviewIntegrity,
      matchStartMs,
      recordMilestone,
      resolvedPlayerElo,
      stopAndCollect,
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

  const handleEditorPaste = useCallback(
    (event: ReactClipboardEvent<HTMLTextAreaElement>) => {
      if (phase !== "active" || !activeStage || activeStage.kind === "ai-vs-real") {
        return;
      }
      const text = event.clipboardData?.getData("text") ?? "";
      if (text.length < 30) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const textarea = event.currentTarget;
      const selectionStart = textarea.selectionStart ?? currentBuffer.length;
      const selectionEnd = textarea.selectionEnd ?? currentBuffer.length;
      const openBlurMs =
        blurStartedAtRef.current !== null
          ? Math.max(0, Date.now() - blurStartedAtRef.current)
          : 0;
      const currentScore = computeAlignedIntegrityPreview(
        tabBlurCountRef.current,
        tabBlurTotalMsRef.current + openBlurMs,
        pasteBurstsRef.current
      );
      const elapsedFromBlurMs =
        lastBlurEndedAtRef.current !== null
          ? Math.max(0, Date.now() - lastBlurEndedAtRef.current)
          : undefined;
      const candidateBurst = {
        chars: text.length,
        ...(elapsedFromBlurMs !== undefined ? { elapsedFromBlurMs } : {}),
        stageIndex: activeStageIndexRef.current,
      };
      const projectedScore = computeAlignedIntegrityPreview(
        tabBlurCountRef.current,
        tabBlurTotalMsRef.current + openBlurMs,
        [...pasteBurstsRef.current, candidateBurst]
      );
      const penalty = Math.max(0, roundScore(currentScore - projectedScore));

      setPendingPaste({
        text,
        chars: text.length,
        stageId: activeStage.id,
        selectionStart,
        selectionEnd,
        penalty,
        projectedScore,
        ...(elapsedFromBlurMs !== undefined ? { elapsedFromBlurMs } : {}),
      });
    },
    [activeStage, currentBuffer.length, phase]
  );

  const handleKeepTyping = useCallback(() => {
    setPendingPaste(null);
    editorRef.current?.focus();
  }, []);

  const handleConfirmPaste = useCallback(() => {
    if (!pendingPaste) return;
    const existing = buffers[pendingPaste.stageId] ?? "";
    const start = Math.max(0, Math.min(pendingPaste.selectionStart, existing.length));
    const end = Math.max(start, Math.min(pendingPaste.selectionEnd, existing.length));
    const nextValue = existing.slice(0, start) + pendingPaste.text + existing.slice(end);
    handleBufferChange(pendingPaste.stageId, nextValue);

    const openBlurMs =
      blurStartedAtRef.current !== null
        ? Math.max(0, Date.now() - blurStartedAtRef.current)
        : 0;
    const prevScore = computeAlignedIntegrityPreview(
      tabBlurCountRef.current,
      tabBlurTotalMsRef.current + openBlurMs,
      pasteBurstsRef.current
    );
    pasteBurstsRef.current.push({
      chars: pendingPaste.chars,
      ...(pendingPaste.elapsedFromBlurMs !== undefined
        ? { elapsedFromBlurMs: pendingPaste.elapsedFromBlurMs }
        : {}),
      stageIndex: activeStageIndexRef.current,
    });
    const nextScore = refreshLivePreviewIntegrity();
    const delta = Math.max(0, roundScore(prevScore - nextScore));
    const label = pendingPaste.chars >= 80 ? "Large paste" : "Paste burst";
    setIntegrityNotice({
      severity: nextScore < 0.8 ? "danger" : "warn",
      message: `${label} inserted (-${delta.toFixed(2)} Integrity). Live integrity is now ${nextScore.toFixed(2)}; duels below 0.80 settle as Unrated with 0 Elo change.`,
    });

    const caretPos = start + pendingPaste.text.length;
    const targetStageId = pendingPaste.stageId;
    setPendingPaste(null);
    window.requestAnimationFrame(() => {
      if (activeStage?.id === targetStageId && editorRef.current) {
        editorRef.current.focus();
        editorRef.current.setSelectionRange(caretPos, caretPos);
      }
    });
  }, [activeStage?.id, buffers, handleBufferChange, pendingPaste, refreshLivePreviewIntegrity]);

  // Run SQL query preview or Bug Hunt unit tests locally
  const handleRun = useCallback(async () => {
    if (!activeStage || running || phase !== "active") return;
    setRunning(true);
    setStageStatusNote(null);
    recordMilestone("run");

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
          "SQL preview service unavailable. Query buffer saved; click Submit Stage to verify.",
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
    recordMilestone("submit");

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
    setPendingPaste(null);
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
    recordMilestone,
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
      recordMilestone("submit");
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
    [activeStageIndex, recordMilestone, settleMatch, stageSplitsMs, stages.length, submissions]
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
        playerElo={resolvedPlayerElo}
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
            Reconnecting... {Math.ceil(reconnectGraceMs / 1000)}s grace window. Local buffer saved.
          </span>
        </div>
      ) : null}

      {/* In-Arena Integrity Warning & Transparent Ghost Disclosure Top Strip */}
      {phase === "active" && integrityNotice ? (
        <div
          role="alert"
          aria-live={integrityNotice.severity === "danger" ? "assertive" : "polite"}
          className={`flex min-h-[34px] shrink-0 items-center justify-between gap-3 border-b px-4 py-1.5 text-[0.75rem] font-semibold sm:px-5 ${
            integrityNotice.severity === "danger"
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
              : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {integrityNotice.severity === "danger" ? (
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="sd-tabular">{integrityNotice.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setIntegrityNotice(null)}
            aria-label="Dismiss integrity warning"
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
              integrityNotice.severity === "danger"
                ? "text-[#B91C1C] hover:bg-[#FEE2E2]"
                : "text-[#92400E] hover:bg-[#FEF3C7]"
            }`}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : phase === "active" && showGhostBanner ? (
        <div className="flex min-h-[34px] shrink-0 items-center justify-between gap-3 border-b border-[#DDD6FE] bg-[#F3F0FF] px-4 py-1.5 text-[0.75rem] font-medium text-[#4C1D95] sm:px-5">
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
              with a disclosed Calibrated Ghost Benchmark ({ghost.displayElo} Elo, within +/-150 Elo).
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
                Start with Calibrated Ghost Now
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

                {/* Always-Visible Fair Play Policy Cue */}
                <div className="flex shrink-0 items-center gap-2 border-b border-[#262A34] bg-[#14171D] px-4 py-1.5 text-[0.75rem] text-[#A0A6B2]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <span>
                    Fair Play Active: Type natively. Large pastes (&gt;=30 chars) are paused before any Integrity deduction.
                  </span>
                </div>

                {/* Pre-Deduction Paste Warning Banner */}
                {pendingPaste ? (
                  <div
                    role="alert"
                    className="flex shrink-0 flex-col gap-2.5 border-b-2 border-[#F59E0B] bg-[#FFFBEB] px-4 py-3 text-[0.8125rem] text-[#78350F]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                      <p className="sd-tabular font-semibold leading-[1.45]">
                        Paste paused before deduction ({pendingPaste.chars} chars would deduct -{pendingPaste.penalty.toFixed(2)}, dropping Integrity to {pendingPaste.projectedScore.toFixed(2)}
                        {pendingPaste.projectedScore < 0.8 ? " -> Unrated, 0 Elo" : ""}). Type your solution natively to keep {livePreviewIntegrity.toFixed(2)} Integrity.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleKeepTyping}
                        className="inline-flex h-8 items-center rounded-lg border border-[#059669] bg-[#10B981] px-3 text-[0.75rem] font-bold text-[#06130E] transition-colors hover:bg-[#059669] hover:text-white"
                      >
                        Keep Typing ({livePreviewIntegrity.toFixed(2)} Integrity)
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmPaste}
                        className="inline-flex h-8 items-center rounded-lg border border-[#D97706] bg-white px-3 text-[0.75rem] font-bold text-[#92400E] transition-colors hover:bg-[#FEF3C7]"
                      >
                        Insert Paste Anyway (-{pendingPaste.penalty.toFixed(2)})
                      </button>
                    </div>
                  </div>
                ) : null}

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
                    ref={editorRef}
                    id="arena-code-editor"
                    value={currentBuffer}
                    onPaste={handleEditorPaste}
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
                        livePreviewIntegrity >= 0.8
                          ? "text-[#059669]"
                          : "text-[#C62828]"
                      }`}
                      aria-hidden="true"
                    />
                    INTEGRITY {livePreviewIntegrity.toFixed(2)}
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
      {phase === "settled" && settlement ? (() => {
        const isUnrated = !settlement.rated;
        const deltaPrefix = settlement.eloDelta > 0 ? "+" : "";
        const maxSplit = Math.max(1, ...settlement.stageSplitsMs);
        const accent = getSettlementAccent(settlement.arenaSlug);
        const breakdown = settlementDetails?.breakdown ?? [];
        const receiptHref = settlementDetails?.receiptUrl ?? settlement.receiptPath;
        const isSigned = Boolean(settlementDetails?.receiptSigned);
        const explanationText =
          settlementDetails?.explanation && settlementDetails.explanation !== settlement.note
            ? settlementDetails.explanation
            : null;

        const handleCopyRankCard = async () => {
          const shareUrl =
            typeof window !== "undefined"
              ? `${window.location.origin}${receiptHref ?? `/v/${settlement.matchId}`}`
              : `https://skillduel.xyz/v/${settlement.matchId}`;
          const text = `Finished ${arena.title} in ${formatChrono(settlement.solveMs)} (Integrity ${settlement.integrityScore.toFixed(2)}). Receipt: ${shareUrl}`;
          try {
            await navigator.clipboard.writeText(text);
            setCopiedCard(true);
            window.setTimeout(() => setCopiedCard(false), 2200);
          } catch {
            setCopiedCard(false);
          }
        };

        return (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1A1D24]/60 p-4 backdrop-blur-[2px] sm:items-center">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="settlement-heading"
              className="my-auto w-full max-w-[560px] overflow-hidden rounded-[24px] border border-[#E5E2DC] border-b-[4px] border-b-[#D5D0C6] bg-white text-[#1A1D24]"
              style={{ fontFamily: "var(--sd-font-body)" }}
            >
              <div className={`h-2 w-full ${accent.notch}`} aria-hidden="true" />

              <div className="px-5 py-5 sm:px-7 sm:py-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span
                      className={`sd-tabular inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-bold ${accent.stripBg} ${accent.badgeText}`}
                    >
                      {arena.title} /{" "}
                      {isUnrated
                        ? "Unrated"
                        : settlement.serverVerified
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
                        : !settlement.serverVerified
                          ? "Match Complete (Unverified)"
                          : settlement.won
                            ? "Duel Won"
                            : "Duel Finished"}
                    </h2>
                  </div>

                  <div className="rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] px-4 py-2.5 text-right">
                    <div className="sd-tabular text-[2rem] font-bold leading-none text-[#1A1D24]">
                      {settlement.eloAfter}
                    </div>
                    <div
                      className={`sd-tabular mt-1 text-[0.75rem] font-bold ${
                        !settlement.serverVerified || isUnrated
                          ? "text-[#525866]"
                          : settlement.eloDelta >= 0
                            ? "text-[#047857]"
                            : "text-[#B91C1C]"
                      }`}
                    >
                      {settlement.serverVerified && !isUnrated
                        ? `${deltaPrefix}${settlement.eloDelta} ELO`
                        : "0 ELO CHANGE"}
                    </div>
                  </div>
                </div>

                {settlement.isGhostOpponent ? (
                  <p className="mt-4 rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] px-3.5 py-2.5 text-[0.8125rem] font-medium text-[#4C1D95]">
                    {settlement.opponentDisclosure}
                  </p>
                ) : null}

                <div
                  className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[0.8125rem] font-medium ${
                    settlement.integrityScore < 0.8
                      ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                      : "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]"
                  }`}
                >
                  {settlement.integrityScore < 0.8 ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {settlement.integrityScore < 0.8
                      ? `Integrity score ${settlement.integrityScore.toFixed(2)} (<0.80 threshold). Match recorded as Unrated; opponent Elo unchanged.`
                      : `Integrity ${settlement.integrityScore.toFixed(2)} | Total time ${formatChrono(settlement.solveMs)} | Division ${settlement.division}`}
                  </span>
                </div>

                {settlement.note ? (
                  <p className="mt-2.5 text-[0.8125rem] text-[#525866]">
                    {settlement.note}
                  </p>
                ) : null}

                {explanationText ? (
                  <p className="mt-1.5 text-[0.8125rem] text-[#525866]">
                    {explanationText}
                  </p>
                ) : null}

                {/* Integrity Breakdown */}
                <div className="mt-4 rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="sd-tabular text-[0.6875rem] font-bold tracking-[0.04em] text-[#525866]">
                      INTEGRITY BREAKDOWN
                    </span>
                    <Link
                      href="/verification"
                      className="text-[0.75rem] font-semibold text-[#1A1D24] underline underline-offset-2 hover:text-[#2563EB]"
                    >
                      How verification works
                    </Link>
                  </div>

                  {breakdown.length > 0 ? (
                    <ul className="mt-2.5 space-y-1.5">
                      {breakdown.map((item, idx) => {
                        const isPenalty = item.delta < 0;
                        return (
                          <li
                            key={`${item.code}-${idx}`}
                            className={`flex items-start justify-between gap-3 rounded-xl border px-2.5 py-2 text-[0.75rem] ${
                              isPenalty
                                ? "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]"
                                : "border-[#E5E2DC] bg-white text-[#1A1D24]"
                            }`}
                          >
                            <div className="flex min-w-0 items-start gap-2">
                              {isPenalty ? (
                                <AlertTriangle
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C2410C]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <CheckCircle2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0">
                                <span className="font-semibold">{item.label}:</span>{" "}
                                <span className={isPenalty ? "text-[#9A3412]" : "text-[#525866]"}>
                                  {item.detail}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`sd-tabular shrink-0 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-bold ${
                                isPenalty
                                  ? "bg-[#FEE2E2] text-[#B91C1C]"
                                  : "bg-[#EBF9F2] text-[#065F46]"
                              }`}
                            >
                              {isPenalty ? item.delta.toFixed(2) : "0.00"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[0.75rem] text-[#525866]">
                      No server breakdown available for this session.
                    </p>
                  )}
                </div>

                {/* Stage Split Telemetry Bars */}
                <div className="mt-4 space-y-2 rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-3.5 sm:p-4">
                  <div className="sd-tabular flex items-center justify-between text-[0.6875rem] font-semibold text-[#525866]">
                    <span>STAGE SPLITS</span>
                    <span>TOTAL {formatChrono(settlement.solveMs)}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {settlement.stageSplitsMs.map((splitMs, idx) => (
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

                <div className="sd-tabular mt-3.5 flex items-center justify-between gap-2 text-[0.75rem] text-[#525866]">
                  <span className="truncate">
                    Share URL: skillduel.xyz{receiptHref ?? `/v/${settlement.matchId}`}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={startMatchWithGhost}
                    className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[0.9375rem] font-bold transition-[transform,background-color,color] duration-150 active:translate-y-[1px] active:border-b-[2px] ${accent.primaryBtn}`}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Rematch</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyRankCard()}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#DDD8CF] border-b-[3px] border-b-[#CFC9BE] bg-[#FAF8F5] px-4 text-[0.875rem] font-bold text-[#1A1D24] transition-[transform,background-color] duration-150 hover:bg-[#F1EDE6] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    {copiedCard ? (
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

                  {receiptHref ? (
                    <Link
                      href={receiptHref}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#DDD8CF] border-b-[3px] border-b-[#CFC9BE] bg-white px-4 text-[0.875rem] font-bold text-[#1A1D24] transition-[transform,background-color] duration-150 hover:bg-[#FAF8F5] active:translate-y-[1px] active:border-b-[2px]"
                    >
                      <span>
                        {isSigned ? "Inspect Signed Receipt" : "Inspect Receipt"}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })() : null}
    </div>
  );
}
