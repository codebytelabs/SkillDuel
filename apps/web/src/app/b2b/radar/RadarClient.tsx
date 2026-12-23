"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Pause,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  RadarCandidateRow,
  RecruiterOrgSummary,
} from "../../api/b2b/_lib";

interface ReelEvent {
  index: number;
  origMs: number;
  reelMs: number;
  type: string;
  stage: number | null;
  progressPct: number | null;
  label: string;
}

interface ReelResponse {
  matchId: string;
  pseudonym: string;
  arenaSlug: string;
  arenaTitle: string;
  proctoredVerified: boolean;
  isGhost: boolean;
  integrityScore: number;
  solveMs: number;
  stageSplitsMs: number[];
  elo: number | null;
  targetDurationMs: number;
  storageKey: string | null;
  storageCompressed: boolean;
  reel: {
    format: "rrweb" | "verified_ghost_timeline";
    rawEventCount: number;
    events: ReelEvent[];
    totalDurationMs: number;
    speedMultiplier: number;
  };
  receipt: {
    verified: boolean;
    status: "signed" | "unsigned_seed_ghost";
    signatureAlg: string | null;
    receiptHash: string | null;
    signaturePreview: string | null;
    publicKeyPreview: string | null;
    signedAt: string | null;
    payload: Record<string, unknown> | null;
    disclosure: string;
  };
}

interface ViewerInfo {
  id: string;
  role: string;
  handle: string;
}

export interface InitialRadarProps {
  initialCandidates: RadarCandidateRow[];
  initialOrg: RecruiterOrgSummary | null;
  initialViewer: ViewerInfo | null;
  initialFilters: {
    arena: string;
    minElo: string;
    minClean: string;
    proctoredOnly: boolean;
  };
}

function formatClock(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((clamped % 1000) / 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

function formatShortSec(ms: number): string {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function shortMonogram(pseudonym: string): string {
  const match = pseudonym.match(/#([A-Za-z0-9]{2,4})/);
  return match ? match[1].toUpperCase() : pseudonym.slice(0, 4).toUpperCase();
}

export function RadarClient({
  initialCandidates,
  initialOrg,
  initialViewer,
  initialFilters,
}: InitialRadarProps) {
  const [candidates, setCandidates] = useState<RadarCandidateRow[]>(initialCandidates);
  const [org, setOrg] = useState<RecruiterOrgSummary | null>(initialOrg);
  const [viewer, setViewer] = useState<ViewerInfo | null>(initialViewer);

  const [arena, setArena] = useState(initialFilters.arena);
  const [minElo, setMinElo] = useState(initialFilters.minElo);
  const [minClean, setMinClean] = useState(initialFilters.minClean);
  const [proctoredOnly, setProctoredOnly] = useState(initialFilters.proctoredOnly);

  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedCandidate, setSelectedCandidate] = useState<RadarCandidateRow | null>(
    initialCandidates[0] ?? null
  );
  const [drawerOpen, setDrawerOpen] = useState<boolean>(Boolean(initialCandidates[0]));

  const [reel, setReel] = useState<ReelResponse | null>(null);
  const [reelLoading, setReelLoading] = useState(false);
  const [reelError, setReelError] = useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const [playheadMs, setPlayheadMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Scout Intro form
  const [roleTitle, setRoleTitle] = useState("Senior Systems Engineer");
  const [compBand, setCompBand] = useState("$185k-$220k");
  const [location, setLocation] = useState("Remote / SF");
  const [message, setMessage] = useState(
    "Reviewed your verified duel splits and integrity record. Sharing our upfront role scope and comp band."
  );
  const [introSubmitting, setIntroSubmitting] = useState(false);
  const [introFeedback, setIntroFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  // LOI modal state
  const loiDialogRef = useRef<HTMLDialogElement | null>(null);
  const [loiPlanTier, setLoiPlanTier] = useState<"b2b_starter" | "b2b_growth">("b2b_starter");
  const [loiCompany, setLoiCompany] = useState(initialOrg?.name ?? "");
  const [loiEmail, setLoiEmail] = useState("");
  const [loiRoles, setLoiRoles] = useState("Senior Systems, Backend & Data");
  const [loiSubmitting, setLoiSubmitting] = useState(false);
  const [loiResult, setLoiResult] = useState<{
    setupIntentId: string;
    disclosure: string;
    storagePath: string;
  } | null>(null);
  const [loiError, setLoiError] = useState<string | null>(null);

  const isLocalDev = process.env.NODE_ENV !== "production";

  const syncUrlAndFetch = useCallback(
    async (next: {
      arena: string;
      minElo: string;
      minClean: string;
      proctoredOnly: boolean;
    }) => {
      const params = new URLSearchParams();
      if (next.arena) params.set("arena", next.arena);
      if (next.minElo) params.set("minElo", next.minElo);
      if (next.minClean) params.set("minClean", next.minClean);
      if (next.proctoredOnly) params.set("proctoredOnly", "true");

      const qs = params.toString();
      const targetUrl = qs ? `/b2b/radar?${qs}` : "/b2b/radar";
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", targetUrl);
      }

      setLoadingList(true);
      setListError(null);
      try {
        const res = await fetch(qs ? `/api/b2b/radar?${qs}` : "/api/b2b/radar", {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Could not load Talent Radar data.");
        }
        const data = (await res.json()) as {
          candidates: RadarCandidateRow[];
          org: RecruiterOrgSummary | null;
          viewer: ViewerInfo | null;
        };
        setCandidates(data.candidates);
        setOrg(data.org);
        setViewer(data.viewer);
        setSelectedCandidate((prev) => {
          if (prev && data.candidates.some((c) => c.userId === prev.userId)) {
            return data.candidates.find((c) => c.userId === prev.userId) ?? null;
          }
          return data.candidates[0] ?? null;
        });
      } catch (err) {
        setListError(err instanceof Error ? err.message : "Failed to load candidates.");
      } finally {
        setLoadingList(false);
      }
    },
    []
  );

  // Load Skill Reel whenever selected candidate changes.
  useEffect(() => {
    setIsPlaying(false);
    setPlayheadMs(0);
    setReceiptOpen(false);
    setIntroFeedback(null);

    if (!selectedCandidate) {
      setReel(null);
      setReelError(null);
      return;
    }

    setCompBand(selectedCandidate.minCompBand);

    if (!selectedCandidate.latestMatchId) {
      setReel(null);
      setReelError(null);
      return;
    }

    let cancelled = false;
    setReelLoading(true);
    setReelError(null);

    fetch(`/api/b2b/reel/${selectedCandidate.latestMatchId}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error ?? "Skill Reel unavailable.");
        }
        return (await res.json()) as ReelResponse;
      })
      .then((data) => {
        if (!cancelled) {
          setReel(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setReel(null);
          setReelError(err instanceof Error ? err.message : "Could not load Skill Reel.");
        }
      })
      .finally(() => {
        if (!cancelled) setReelLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCandidate]);

  // 30-second accelerated Skill Reel playback timer.
  useEffect(() => {
    if (!isPlaying || !reel) return;
    const stepMs = 100;
    const id = window.setInterval(() => {
      setPlayheadMs((prev) => {
        const next = prev + stepMs;
        if (next >= reel.targetDurationMs) {
          setIsPlaying(false);
          return reel.targetDurationMs;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [isPlaying, reel]);

  // Close drawer on Escape key.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const activeEvent = useMemo(() => {
    if (!reel || reel.reel.events.length === 0) return null;
    let current = reel.reel.events[0];
    for (const ev of reel.reel.events) {
      if (ev.reelMs <= playheadMs) {
        current = ev;
      } else {
        break;
      }
    }
    return current;
  }, [reel, playheadMs]);

  const handleSelectCandidate = (candidate: RadarCandidateRow) => {
    setSelectedCandidate(candidate);
    setDrawerOpen(true);
  };

  const handleFilterChange = (
    patch: Partial<{
      arena: string;
      minElo: string;
      minClean: string;
      proctoredOnly: boolean;
    }>
  ) => {
    const next = {
      arena: patch.arena ?? arena,
      minElo: patch.minElo ?? minElo,
      minClean: patch.minClean ?? minClean,
      proctoredOnly: patch.proctoredOnly ?? proctoredOnly,
    };
    setArena(next.arena);
    setMinElo(next.minElo);
    setMinClean(next.minClean);
    setProctoredOnly(next.proctoredOnly);
    void syncUrlAndFetch(next);
  };

  const handleResetFilters = () => {
    const next = { arena: "", minElo: "", minClean: "", proctoredOnly: false };
    setArena("");
    setMinElo("");
    setMinClean("");
    setProctoredOnly(false);
    void syncUrlAndFetch(next);
  };

  const handleDemoRecruiterSignIn = async () => {
    setIntroFeedback(null);
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "recruiter@local.dev" }),
    });
    if (res.ok) {
      await syncUrlAndFetch({ arena, minElo, minClean, proctoredOnly });
    } else {
      setIntroFeedback({ kind: "error", text: "Could not start local recruiter session." });
    }
  };

  const handleSendIntro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) return;
    setIntroSubmitting(true);
    setIntroFeedback(null);

    try {
      const res = await fetch("/api/b2b/intros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateUserId: selectedCandidate.userId,
          roleTitle,
          compBand,
          location,
          message,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        introCreditsRemaining?: number;
        intro?: { id: string; status: string };
      };
      if (!res.ok) {
        setIntroFeedback({
          kind: "error",
          text: data.error ?? "Failed to dispatch Scout Intro.",
        });
        return;
      }
      if (typeof data.introCreditsRemaining === "number") {
        setOrg((prev) =>
          prev ? { ...prev, introCredits: data.introCreditsRemaining! } : prev
        );
      }
      setIntroFeedback({
        kind: "ok",
        text: `Scout Intro sent to ${selectedCandidate.pseudonym} (status: pending).`,
      });
    } catch {
      setIntroFeedback({
        kind: "error",
        text: "Network error while sending Scout Intro.",
      });
    } finally {
      setIntroSubmitting(false);
    }
  };

  const openLoiModal = () => {
    setLoiResult(null);
    setLoiError(null);
    if (org && !loiCompany) setLoiCompany(org.name);
    loiDialogRef.current?.showModal();
  };

  const handleSubmitLoi = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoiSubmitting(true);
    setLoiError(null);
    try {
      const res = await fetch("/api/b2b/loi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: loiCompany,
          contactEmail: loiEmail,
          planTier: loiPlanTier,
          targetRoles: loiRoles,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        storagePath?: string;
        loi?: { setupIntentId: string; disclosure: string };
      };
      if (!res.ok || !data.loi) {
        setLoiError(data.error ?? "Could not record LOI.");
        return;
      }
      setLoiResult({
        setupIntentId: data.loi.setupIntentId,
        disclosure: data.loi.disclosure,
        storagePath: data.storagePath ?? ".local-r2/loi/",
      });
    } catch {
      setLoiError("Network error while recording LOI.");
    } finally {
      setLoiSubmitting(false);
    }
  };

  return (
    <div
      data-surface="concrete"
      className="min-h-screen"
      style={{ background: "var(--sd-bg)", color: "var(--sd-ink)" }}
    >
      {/* Top Header */}
      <header
        className="border-b"
        style={{ borderColor: "var(--sd-border)", background: "var(--sd-surface)" }}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[18px] font-bold tracking-[-0.025em]"
              style={{ fontFamily: "var(--sd-font-display)", color: "var(--sd-ink)" }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 100 100"
                fill="none"
                width="24"
                height="24"
                aria-hidden="true"
              >
                <path d="M32 16H64L55 27H37L27 37V55L16 64V32L32 16Z" fill="#111214" />
                <path d="M68 84H36L45 73H63L73 63V45L84 36V68L68 84Z" fill="#111214" />
                <path d="M77 15L85 23L23 85L15 77L77 15Z" fill="#FF4D00" />
              </svg>
              <span>SkillDuel</span>
            </Link>
            <nav aria-label="Primary" className="hidden items-center gap-5 text-sm sm:flex">
              <Link
                href="/arena/sql-speedrun"
                style={{ color: "var(--sd-ink-muted)" }}
                className="hover:underline"
              >
                Arena
              </Link>
              <Link
                href="/b2b/radar"
                className="font-semibold"
                style={{ color: "var(--sd-ink)" }}
              >
                Talent Radar
              </Link>
              <Link
                href="/settings"
                style={{ color: "var(--sd-ink-muted)" }}
                className="hover:underline"
              >
                Settings
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {org ? (
              <span
                className="sd-tabular hidden rounded-full px-3 py-1 text-xs font-medium md:inline-flex"
                style={{
                  background: "var(--sd-surface-sunk)",
                  color: "var(--sd-ink)",
                  border: "1px solid var(--sd-border)",
                }}
              >
                {org.name} · {org.introCredits} credits
              </span>
            ) : null}
            <button
              type="button"
              onClick={openLoiModal}
              className="rounded px-3 py-2 text-xs font-semibold transition-colors sm:text-sm"
              style={{
                background: "var(--sd-ink)",
                color: "var(--sd-bg)",
                borderRadius: "var(--sd-radius-sm)",
              }}
            >
              $499/mo Starter LOI - $0 charged today
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
        {/* Heading Row */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end" style={{ borderColor: "var(--sd-border)" }}>
          <div>
            <h1
              className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl"
              style={{ fontFamily: "var(--sd-font-display)", lineHeight: 1.05 }}
            >
              Talent Radar · Opt-In Champions
            </h1>
            <p className="mt-2 max-w-[68ch] text-sm" style={{ color: "var(--sd-ink-muted)" }}>
              Skip 5,000 AI resumes. Watch 30-second verified Skill Reels from opt-in Champions. Identities remain pseudonymous until a candidate accepts your upfront compensation band.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium"
              style={{
                border: "1px solid var(--sd-border)",
                background: "var(--sd-surface)",
                color: "var(--sd-verified)",
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Open to Intros Only
            </span>
            <Link
              href="/settings"
              className="rounded px-3 py-1.5 font-medium"
              style={{
                border: "1px solid var(--sd-border)",
                background: "var(--sd-surface)",
                color: "var(--sd-ink)",
              }}
            >
              {viewer ? `Signed in: ${viewer.handle}` : "Sign In / Switch Account"}
            </Link>
          </div>
        </div>

        {/* URL-Synced Architectural Filter Bar */}
        <section
          aria-label="Filter opted-in candidates"
          className="mb-6 flex flex-wrap items-end gap-3"
        >
          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
            Arena
            <select
              value={arena}
              onChange={(e) => handleFilterChange({ arena: e.target.value })}
              className="h-9 min-w-[160px] px-2.5 text-sm"
              style={{
                background: "var(--sd-surface)",
                border: "1px solid var(--sd-border)",
                borderRadius: "var(--sd-radius-sm)",
                color: "var(--sd-ink)",
              }}
            >
              <option value="">All Arenas</option>
              <option value="sql-speedrun">SQL Speedrun</option>
              <option value="bug-hunt">Bug Hunt</option>
              <option value="ai-vs-real">AI vs Real Forensics</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
            Min Elo
            <select
              value={minElo}
              onChange={(e) => handleFilterChange({ minElo: e.target.value })}
              className="sd-tabular h-9 min-w-[130px] px-2.5 text-sm"
              style={{
                background: "var(--sd-surface)",
                border: "1px solid var(--sd-border)",
                borderRadius: "var(--sd-radius-sm)",
                color: "var(--sd-ink)",
              }}
            >
              <option value="">Any Elo</option>
              <option value="1500">Elo &gt;= 1500</option>
              <option value="1750">Elo &gt;= 1750</option>
              <option value="1800">Elo &gt;= 1800</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
            Clean Matches
            <select
              value={minClean}
              onChange={(e) => handleFilterChange({ minClean: e.target.value })}
              className="sd-tabular h-9 min-w-[150px] px-2.5 text-sm"
              style={{
                background: "var(--sd-surface)",
                border: "1px solid var(--sd-border)",
                borderRadius: "var(--sd-radius-sm)",
                color: "var(--sd-ink)",
              }}
            >
              <option value="">Any Verified</option>
              <option value="5">Matches &gt;= 5</option>
              <option value="15">Matches &gt;= 15</option>
              <option value="30">Matches &gt;= 30</option>
            </select>
          </label>

          <label
            className="flex h-9 cursor-pointer items-center gap-2 px-3 text-xs font-medium"
            style={{
              background: "var(--sd-surface)",
              border: "1px solid var(--sd-border)",
              borderRadius: "var(--sd-radius-sm)",
              color: "var(--sd-ink)",
            }}
          >
            <input
              type="checkbox"
              checked={proctoredOnly}
              onChange={(e) => handleFilterChange({ proctoredOnly: e.target.checked })}
            />
            Proctored Verified
          </label>

          {(arena || minElo || minClean || proctoredOnly) ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-9 px-3 text-xs font-medium underline"
              style={{ color: "var(--sd-ink-muted)" }}
            >
              Reset Filters
            </button>
          ) : null}

          <span
            className="sd-tabular ml-auto self-center text-xs"
            style={{ color: "var(--sd-ink-muted)" }}
          >
            {loadingList
              ? "Refreshing..."
              : `${candidates.length} opted-in ${candidates.length === 1 ? "candidate" : "candidates"}`}
          </span>
        </section>

        {listError ? (
          <div
            role="alert"
            className="mb-6 rounded border px-4 py-3 text-sm"
            style={{
              borderColor: "var(--sd-danger)",
              background: "var(--sd-surface)",
              color: "var(--sd-danger)",
            }}
          >
            {listError}
          </div>
        ) : null}

        {/* Split Workbench: Architectural Data Table + Right 390px Inspection Drawer */}
        <div
          className={`grid grid-cols-1 items-start gap-5 ${
            drawerOpen && selectedCandidate ? "xl:grid-cols-[minmax(0,1fr)_390px]" : ""
          }`}
        >
          <div
            className="min-w-0 overflow-x-auto"
            style={{
              background: "var(--sd-surface)",
              border: "1px solid var(--sd-border)",
              borderRadius: "var(--sd-radius-md)",
            }}
          >
            {candidates.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-base font-semibold" style={{ color: "var(--sd-ink)" }}>
                  No opted-in candidates match the active filters.
                </p>
                <p className="mt-1 text-sm" style={{ color: "var(--sd-ink-muted)" }}>
                  Candidates with open_to_intros disabled never appear on Talent Radar.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 px-4 py-2 text-sm font-semibold"
                  style={{
                    background: "var(--sd-accent)",
                    color: "var(--sd-accent-ink)",
                    borderRadius: "var(--sd-radius-sm)",
                  }}
                >
                  Clear Active Filters
                </button>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr
                    className="border-b text-xs font-semibold"
                    style={{
                      borderColor: "var(--sd-border)",
                      color: "var(--sd-ink-muted)",
                      background: "var(--sd-surface-sunk)",
                    }}
                  >
                    <th scope="col" className="px-3 py-3">Candidate</th>
                    <th scope="col" className="px-3 py-3">Arena</th>
                    <th scope="col" className="px-3 py-3">Elo Rating</th>
                    <th scope="col" className="px-3 py-3">Clean</th>
                    <th scope="col" className="px-3 py-3">Min Comp</th>
                    <th scope="col" className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((candidate) => {
                    const isSelected =
                      drawerOpen && selectedCandidate?.userId === candidate.userId;
                    return (
                      <tr
                        key={candidate.userId}
                        className="border-b transition-colors last:border-b-0"
                        style={{
                          borderColor: "var(--sd-border)",
                          borderLeft: isSelected
                            ? "3px solid var(--sd-accent)"
                            : "3px solid transparent",
                          background: isSelected ? "var(--sd-bg)" : "var(--sd-surface)",
                        }}
                      >
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="sd-tabular inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-xs font-bold"
                              style={{
                                border: "1px solid var(--sd-border)",
                                background: "var(--sd-surface-sunk)",
                                color: "var(--sd-ink)",
                              }}
                              aria-hidden="true"
                            >
                              {shortMonogram(candidate.pseudonym)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSelectCandidate(candidate)}
                                  className="text-left text-sm font-semibold hover:underline"
                                  style={{ color: "var(--sd-ink)" }}
                                >
                                  {candidate.pseudonym}
                                </button>
                                {candidate.proctoredVerified ? (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                    style={{
                                      color: "var(--sd-verified)",
                                      border: "1px solid var(--sd-verified)",
                                    }}
                                  >
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    Proctored Verified
                                  </span>
                                ) : null}
                              </div>
                              <p
                                className={`mt-0.5 truncate text-xs ${drawerOpen ? "max-w-[175px]" : "max-w-[280px]"}`}
                                style={{ color: "var(--sd-ink-muted)" }}
                              >
                                {candidate.preferredRoles}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-sm" style={{ color: "var(--sd-ink)" }}>
                          <div className="font-medium leading-tight">{candidate.arenaTitle}</div>
                          <div
                            className="sd-tabular mt-0.5 text-[11px]"
                            style={{ color: "var(--sd-ink-muted)" }}
                          >
                            {candidate.arenaSlug}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="sd-tabular rounded px-2 py-0.5 text-sm font-bold"
                              style={{
                                background: "var(--sd-surface-sunk)",
                                color: "var(--sd-ink)",
                                border: "1px solid var(--sd-border)",
                              }}
                            >
                              {candidate.displayElo}
                            </span>
                            <span
                              className="text-xs font-medium"
                              style={{
                                color:
                                  candidate.division === "Master" ||
                                  candidate.division === "Champion"
                                    ? "var(--sd-champion)"
                                    : "var(--sd-ink-muted)",
                              }}
                            >
                              {candidate.division}
                            </span>
                          </div>
                        </td>
                        <td
                          className="sd-tabular px-3 py-3.5 text-sm font-medium"
                          style={{ color: "var(--sd-ink)" }}
                        >
                          {candidate.verifiedMatches}
                        </td>
                        <td
                          className="sd-tabular px-3 py-3.5 text-xs font-medium whitespace-nowrap"
                          style={{ color: "var(--sd-ink-muted)" }}
                        >
                          {candidate.minCompBand}
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectCandidate(candidate)}
                            className="inline-flex items-center justify-center whitespace-nowrap px-2.5 py-2 text-xs font-semibold"
                            style={{
                              background: "var(--sd-accent)",
                              color: "var(--sd-accent-ink)",
                              borderRadius: "var(--sd-radius-sm)",
                            }}
                          >
                            {drawerOpen ? "Scout Intro" : "Request Scout Intro"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Right-Side 390px Inspection Drawer (Skill Reel + Receipt + Scout Intro Composer) */}
          {drawerOpen && selectedCandidate ? (
            <aside
              aria-label={`Skill Reel and Scout Intro for ${selectedCandidate.pseudonym}`}
              className="w-full shrink-0"
              style={{
                background: "var(--sd-surface)",
                border: "1px solid var(--sd-border)",
                borderRadius: "var(--sd-radius-md)",
              }}
            >
              <div
                className="flex items-start justify-between gap-3 border-b px-5 py-4"
                style={{ borderColor: "var(--sd-border)" }}
              >
                <div>
                  <h2
                    className="text-lg font-bold tracking-[-0.02em]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Skill Reel · {shortMonogram(selectedCandidate.pseudonym)}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {reel?.receipt.verified ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{
                          color: "var(--sd-verified)",
                          border: "1px solid var(--sd-verified)",
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Receipt Verified · {reel.receipt.signatureAlg}
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          color: "var(--sd-ink-muted)",
                          border: "1px solid var(--sd-border)",
                        }}
                      >
                        {reel ? "Seed Ghost Run (Unsigned)" : "Loading status..."}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close inspection drawer"
                  className="rounded p-1.5"
                  style={{ color: "var(--sd-ink-muted)" }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* 30-second Accelerated Skill Reel Player */}
              <div className="border-b px-5 py-4" style={{ borderColor: "var(--sd-border)" }}>
                {reelLoading ? (
                  <div
                    className="flex h-44 items-center justify-center rounded text-xs"
                    style={{
                      background: "var(--sd-surface-sunk)",
                      color: "var(--sd-ink-muted)",
                    }}
                  >
                    Loading replay from local archive...
                  </div>
                ) : reelError ? (
                  <div
                    className="rounded border px-3 py-4 text-xs"
                    style={{
                      borderColor: "var(--sd-danger)",
                      color: "var(--sd-danger)",
                    }}
                  >
                    {reelError}
                  </div>
                ) : reel ? (
                  <>
                    <div
                      data-surface="graphite"
                      className="rounded p-4"
                      style={{
                        background: "var(--sd-bg)",
                        color: "var(--sd-ink)",
                        borderRadius: "var(--sd-radius-sm)",
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--sd-ink-muted)" }}>
                        <span className="sd-tabular font-semibold">
                          {reel.arenaTitle.toUpperCase()} · {reel.elo ?? selectedCandidate.displayElo} ELO
                        </span>
                        <span className="sd-tabular" style={{ color: "var(--sd-verified)" }}>
                          INTEGRITY {reel.integrityScore.toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="sd-tabular text-xs" style={{ color: "var(--sd-ink-muted)" }}>
                          {reel.reel.format === "rrweb"
                            ? `rrweb DOM Telemetry (${reel.reel.rawEventCount} events)`
                            : "Verified Ghost Split Timeline"}
                        </div>
                        <p className="mt-1 text-sm font-semibold" style={{ color: "var(--sd-ink)" }}>
                          {activeEvent ? activeEvent.label : "Ready to play"}
                        </p>
                      </div>

                      {/* Stage progress bar */}
                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--sd-surface)" }}>
                        <div
                          className="h-full w-full origin-left transition-transform duration-100 ease-linear"
                          style={{
                            transform: `scaleX(${Math.min(1, playheadMs / reel.targetDurationMs)})`,
                            background: "var(--sd-verified)",
                          }}
                        />
                      </div>

                      {/* Stage split telemetry */}
                      {reel.stageSplitsMs.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {reel.stageSplitsMs.map((splitMs, idx) => (
                            <span
                              key={idx}
                              className="sd-tabular rounded px-2 py-0.5 text-[11px]"
                              style={{
                                background: "var(--sd-surface)",
                                color: "var(--sd-ink-muted)",
                              }}
                            >
                              S{idx + 1} {formatShortSec(splitMs)}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {/* Controls & 0:00 -> 0:30 Scrubber */}
                    <div className="mt-3 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (playheadMs >= reel.targetDurationMs) setPlayheadMs(0);
                          setIsPlaying((p) => !p);
                        }}
                        aria-label={isPlaying ? "Pause Skill Reel" : "Play Skill Reel"}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded"
                        style={{
                          background: "var(--sd-ink)",
                          color: "var(--sd-bg)",
                        }}
                      >
                        {isPlaying ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <div className="flex-1">
                        <label htmlFor="skill-reel-scrubber" className="sr-only">
                          Skill Reel timeline scrubber (0 to 30 seconds)
                        </label>
                        <input
                          id="skill-reel-scrubber"
                          type="range"
                          min={0}
                          max={reel.targetDurationMs}
                          step={100}
                          value={playheadMs}
                          onChange={(e) => {
                            setIsPlaying(false);
                            setPlayheadMs(Number(e.target.value));
                          }}
                          className="w-full accent-[#FF4D00]"
                        />
                        <div
                          className="sd-tabular flex justify-between text-[11px]"
                          style={{ color: "var(--sd-ink-muted)" }}
                        >
                          <span>{formatClock(playheadMs)}</span>
                          <span>{reel.reel.speedMultiplier}x speed</span>
                          <span>00:30.0</span>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Receipt JSON Inspector */}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setReceiptOpen((open) => !open)}
                        className="inline-flex items-center gap-1 text-xs font-medium"
                        style={{ color: "var(--sd-ink-muted)" }}
                      >
                        {receiptOpen ? (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Inspect Match Proof Receipt
                      </button>
                      {receiptOpen ? (
                        <pre
                          className="sd-tabular mt-2 max-h-40 overflow-auto rounded p-2.5 text-[11px]"
                          style={{
                            background: "var(--sd-surface-sunk)",
                            color: "var(--sd-ink)",
                            border: "1px solid var(--sd-border)",
                          }}
                        >
                          {JSON.stringify(reel.receipt, null, 2)}
                        </pre>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <p className="text-xs" style={{ color: "var(--sd-ink-muted)" }}>
                    No archived Skill Reel available for this candidate yet.
                  </p>
                )}
              </div>

              {/* Upfront Comp Band Scout Intro Composer */}
              <div className="px-5 py-4">
                <div
                  className="mb-3 rounded px-3 py-2 text-xs"
                  style={{
                    background: "var(--sd-surface-sunk)",
                    color: "var(--sd-ink)",
                  }}
                >
                  <span className="font-semibold">Upfront minimum comp band:</span>{" "}
                  <span className="sd-tabular">{selectedCandidate.minCompBand}</span>
                </div>

                {!org ? (
                  <div className="space-y-2.5 text-xs" style={{ color: "var(--sd-ink-muted)" }}>
                    <p>Sign in with a verified B2B Scout org account to send a double-opt-in Scout Intro.</p>
                    <div className="flex flex-wrap gap-2">
                      {isLocalDev ? (
                        <button
                          type="button"
                          onClick={handleDemoRecruiterSignIn}
                          className="px-3 py-2 text-xs font-semibold"
                          style={{
                            background: "var(--sd-accent)",
                            color: "var(--sd-accent-ink)",
                            borderRadius: "var(--sd-radius-sm)",
                          }}
                        >
                          Quick Sign In: Acme Recruiter (Local Dev)
                        </button>
                      ) : null}
                      <Link
                        href="/settings"
                        className="inline-flex items-center px-3 py-2 text-xs font-medium"
                        style={{
                          border: "1px solid var(--sd-border)",
                          color: "var(--sd-ink)",
                          borderRadius: "var(--sd-radius-sm)",
                        }}
                      >
                        Go to Settings
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSendIntro} className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold" style={{ color: "var(--sd-ink)" }}>
                        Scout Intro Composer
                      </span>
                      <span className="sd-tabular" style={{ color: "var(--sd-ink-muted)" }}>
                        {org.introCredits} credits left
                      </span>
                    </div>

                    <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                      Role Title
                      <input
                        type="text"
                        required
                        value={roleTitle}
                        onChange={(e) => setRoleTitle(e.target.value)}
                        className="mt-1 h-9 w-full px-2.5 text-sm"
                        style={{
                          background: "var(--sd-bg)",
                          border: "1px solid var(--sd-border)",
                          borderRadius: "var(--sd-radius-sm)",
                          color: "var(--sd-ink)",
                        }}
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                        Comp Band
                        <input
                          type="text"
                          required
                          value={compBand}
                          onChange={(e) => setCompBand(e.target.value)}
                          className="sd-tabular mt-1 h-9 w-full px-2.5 text-sm"
                          style={{
                            background: "var(--sd-bg)",
                            border: "1px solid var(--sd-border)",
                            borderRadius: "var(--sd-radius-sm)",
                            color: "var(--sd-ink)",
                          }}
                        />
                      </label>
                      <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                        Location
                        <input
                          type="text"
                          required
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="mt-1 h-9 w-full px-2.5 text-sm"
                          style={{
                            background: "var(--sd-bg)",
                            border: "1px solid var(--sd-border)",
                            borderRadius: "var(--sd-radius-sm)",
                            color: "var(--sd-ink)",
                          }}
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                      Message
                      <textarea
                        rows={3}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="mt-1 w-full p-2.5 text-sm"
                        style={{
                          background: "var(--sd-bg)",
                          border: "1px solid var(--sd-border)",
                          borderRadius: "var(--sd-radius-sm)",
                          color: "var(--sd-ink)",
                        }}
                      />
                    </label>

                    {introFeedback ? (
                      <p
                        role={introFeedback.kind === "error" ? "alert" : "status"}
                        className="text-xs font-medium"
                        style={{
                          color:
                            introFeedback.kind === "error"
                              ? "var(--sd-danger)"
                              : "var(--sd-verified)",
                        }}
                      >
                        {introFeedback.text}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={introSubmitting || org.introCredits <= 0}
                      className="h-10 w-full text-sm font-semibold disabled:opacity-50"
                      style={{
                        background: "var(--sd-accent)",
                        color: "var(--sd-accent-ink)",
                        borderRadius: "var(--sd-radius-sm)",
                      }}
                    >
                      {introSubmitting ? "Dispatching..." : "Send Double-Opt-In Scout Intro"}
                    </button>
                  </form>
                )}
              </div>
            </aside>
          ) : null}
        </div>
      </main>

      {/* Zero-Charge B2B LOI Dialog */}
      <dialog
        ref={loiDialogRef}
        aria-labelledby="loi-dialog-title"
        className="m-auto w-full max-w-md rounded-lg p-0 backdrop:bg-black/40"
        style={{
          background: "var(--sd-surface)",
          color: "var(--sd-ink)",
          border: "1px solid var(--sd-border)",
        }}
      >
        <div className="flex items-start justify-between border-b px-5 py-4" style={{ borderColor: "var(--sd-border)" }}>
          <div>
            <h2
              id="loi-dialog-title"
              className="text-lg font-bold tracking-[-0.02em]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Reserve B2B Scout Plan ($0 today)
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--sd-ink-muted)" }}>
              Local SetupIntent mock only. No card is charged today pending Delaware C-Corp and EP clearance.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close LOI dialog"
            onClick={() => loiDialogRef.current?.close()}
            className="rounded p-1"
            style={{ color: "var(--sd-ink-muted)" }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4">
          {loiResult ? (
            <div className="space-y-3 text-sm">
              <p className="font-semibold" style={{ color: "var(--sd-verified)" }}>
                LOI recorded. $0.00 charged today.
              </p>
              <p className="text-xs" style={{ color: "var(--sd-ink-muted)" }}>
                {loiResult.disclosure}
              </p>
              <div
                className="sd-tabular rounded p-3 text-xs"
                style={{
                  background: "var(--sd-surface-sunk)",
                  border: "1px solid var(--sd-border)",
                }}
              >
                <div>SetupIntent: {loiResult.setupIntentId}</div>
                <div className="mt-1">Audit path: {loiResult.storagePath}</div>
              </div>
              <button
                type="button"
                onClick={() => loiDialogRef.current?.close()}
                className="h-9 w-full text-sm font-semibold"
                style={{
                  background: "var(--sd-ink)",
                  color: "var(--sd-bg)",
                  borderRadius: "var(--sd-radius-sm)",
                }}
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitLoi} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLoiPlanTier("b2b_starter")}
                  className="rounded px-3 py-2 text-left text-xs font-semibold"
                  style={{
                    border:
                      loiPlanTier === "b2b_starter"
                        ? "2px solid var(--sd-accent-text)"
                        : "1px solid var(--sd-border)",
                    background: "var(--sd-bg)",
                    color: "var(--sd-ink)",
                  }}
                >
                  <div>Starter LOI</div>
                  <div className="sd-tabular mt-0.5 text-sm">$499/mo</div>
                </button>
                <button
                  type="button"
                  onClick={() => setLoiPlanTier("b2b_growth")}
                  className="rounded px-3 py-2 text-left text-xs font-semibold"
                  style={{
                    border:
                      loiPlanTier === "b2b_growth"
                        ? "2px solid var(--sd-accent-text)"
                        : "1px solid var(--sd-border)",
                    background: "var(--sd-bg)",
                    color: "var(--sd-ink)",
                  }}
                >
                  <div>Growth LOI</div>
                  <div className="sd-tabular mt-0.5 text-sm">$1,299/mo</div>
                </button>
              </div>

              <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                Company Name
                <input
                  type="text"
                  required
                  value={loiCompany}
                  onChange={(e) => setLoiCompany(e.target.value)}
                  className="mt-1 h-9 w-full px-2.5 text-sm"
                  style={{
                    background: "var(--sd-bg)",
                    border: "1px solid var(--sd-border)",
                    borderRadius: "var(--sd-radius-sm)",
                    color: "var(--sd-ink)",
                  }}
                />
              </label>

              <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                Work Email
                <input
                  type="email"
                  required
                  value={loiEmail}
                  onChange={(e) => setLoiEmail(e.target.value)}
                  className="mt-1 h-9 w-full px-2.5 text-sm"
                  style={{
                    background: "var(--sd-bg)",
                    border: "1px solid var(--sd-border)",
                    borderRadius: "var(--sd-radius-sm)",
                    color: "var(--sd-ink)",
                  }}
                />
              </label>

              <label className="block text-xs font-medium" style={{ color: "var(--sd-ink-muted)" }}>
                Target Roles
                <input
                  type="text"
                  required
                  value={loiRoles}
                  onChange={(e) => setLoiRoles(e.target.value)}
                  className="mt-1 h-9 w-full px-2.5 text-sm"
                  style={{
                    background: "var(--sd-bg)",
                    border: "1px solid var(--sd-border)",
                    borderRadius: "var(--sd-radius-sm)",
                    color: "var(--sd-ink)",
                  }}
                />
              </label>

              {loiError ? (
                <p role="alert" className="text-xs font-medium" style={{ color: "var(--sd-danger)" }}>
                  {loiError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loiSubmitting}
                className="h-10 w-full text-sm font-semibold disabled:opacity-50"
                style={{
                  background: "var(--sd-accent)",
                  color: "var(--sd-accent-ink)",
                  borderRadius: "var(--sd-radius-sm)",
                }}
              >
                {loiSubmitting ? "Recording LOI..." : "Record $0.00 LOI Intent"}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
