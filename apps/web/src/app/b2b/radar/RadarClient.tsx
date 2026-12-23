"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  Pause,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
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
  hasArchivedReplay?: boolean;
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

const ARENA_HEADER_LABELS: Record<string, string> = {
  "sql-speedrun": "SQL SPEEDRUN",
  "bug-hunt": "BUG HUNT",
  "ai-vs-real": "AI VS REAL FORENSICS",
};

function formatArenaHeader(slug: string, fallbackTitle?: string): string {
  return ARENA_HEADER_LABELS[slug] ?? (fallbackTitle || slug).toUpperCase();
}

function shortMonogram(pseudonym: string): string {
  const match = pseudonym.match(/#([A-Za-z0-9]{2,4})/);
  return match ? match[1].toUpperCase() : pseudonym.slice(0, 4).toUpperCase();
}

function isSampleCandidate(
  candidate: RadarCandidateRow,
  reel?: ReelResponse | null,
  selectedUserId?: string | null
): boolean {
  if (candidate.pseudonym === "Candidate #9F4A") return true;
  if (!candidate.receiptSigned) return true;
  if (
    selectedUserId &&
    candidate.userId === selectedUserId &&
    reel?.receipt.status === "unsigned_seed_ghost"
  ) {
    return true;
  }
  return false;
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
  const [compBand, setCompBand] = useState("$180k-$220k");
  const [location, setLocation] = useState("Remote / SF");
  const [message, setMessage] = useState(
    "Reviewed your verified duel splits and integrity record. Sharing our upfront role scope and comp band."
  );
  const [introSubmitting, setIntroSubmitting] = useState(false);
  const [introFeedback, setIntroFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  // Early access modal state
  const reserveDialogRef = useRef<HTMLDialogElement | null>(null);
  const [selectedPlanTier, setSelectedPlanTier] = useState<"b2b_starter" | "b2b_growth">(
    "b2b_starter"
  );
  const [teamCompany, setTeamCompany] = useState(initialOrg?.name ?? "");
  const [teamEmail, setTeamEmail] = useState("");
  const [teamRoles, setTeamRoles] = useState("Senior Systems, Backend & Data");
  const [reserveSubmitting, setReserveSubmitting] = useState(false);
  const [reserveResult, setReserveResult] = useState<{
    planTier: "b2b_starter" | "b2b_growth";
    companyName: string;
  } | null>(null);
  const [reserveError, setReserveError] = useState<string | null>(null);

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
      const basePath =
        typeof window !== "undefined" ? window.location.pathname : "/scout";
      const targetUrl = qs ? `${basePath}?${qs}` : basePath;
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
          throw new Error("Could not load SkillDuel Scout data.");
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

  // Refresh viewer and org credits when auth state changes in TopNav.
  useEffect(() => {
    const onAuthChanged = () => {
      void syncUrlAndFetch({ arena, minElo, minClean, proctoredOnly });
    };
    window.addEventListener("skillduel:auth-changed", onAuthChanged);
    return () => window.removeEventListener("skillduel:auth-changed", onAuthChanged);
  }, [arena, minElo, minClean, proctoredOnly, syncUrlAndFetch]);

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

  const { liveCount, sampleCount } = useMemo(() => {
    let live = 0;
    let sample = 0;
    for (const candidate of candidates) {
      if (isSampleCandidate(candidate, reel, selectedCandidate?.userId)) {
        sample += 1;
      } else {
        live += 1;
      }
    }
    return { liveCount: live, sampleCount: sample };
  }, [candidates, reel, selectedCandidate?.userId]);

  const countPillLabel = loadingList
    ? "Refreshing..."
    : liveCount === 0 && sampleCount > 0
      ? `${sampleCount} sample profile${sampleCount === 1 ? "" : "s"} (0 live opted-in)`
      : liveCount > 0
        ? sampleCount > 0
          ? `${liveCount} live opted-in · ${sampleCount} sample`
          : `${liveCount} live opted-in`
        : "0 live opted-in";

  const handleSelectCandidate = (candidate: RadarCandidateRow) => {
    if (selectedCandidate?.userId !== candidate.userId) {
      setReel(null);
      setReelError(null);
    }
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
      window.dispatchEvent(new Event("skillduel:auth-changed"));
      await syncUrlAndFetch({ arena, minElo, minClean, proctoredOnly });
    } else {
      setIntroFeedback({ kind: "error", text: "Could not start recruiter session." });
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

  const openReserveModal = () => {
    setReserveResult(null);
    setReserveError(null);
    if (org && !teamCompany) setTeamCompany(org.name);
    reserveDialogRef.current?.showModal();
  };

  const handleSubmitReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setReserveSubmitting(true);
    setReserveError(null);
    try {
      const res = await fetch("/api/b2b/loi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: teamCompany,
          contactEmail: teamEmail,
          planTier: selectedPlanTier,
          targetRoles: teamRoles,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        loi?: { setupIntentId: string; disclosure: string };
      };
      if (!res.ok || !data.loi) {
        const sanitizedError =
          data.error && !/\b(loi|b2b|setupintent|delaware|c-corp|mock|ep)\b/i.test(data.error)
            ? data.error
            : "Could not reserve early access. Please check your details and try again.";
        setReserveError(sanitizedError);
        return;
      }
      setReserveResult({
        planTier: selectedPlanTier,
        companyName: teamCompany.trim() || "your team",
      });
    } catch {
      setReserveError("Network error while reserving early access.");
    } finally {
      setReserveSubmitting(false);
    }
  };

  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1A1D24]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      {/* Shared Top Header */}
      <TopNav
        variant="light"
        rightSlot={
          <div className="flex items-center gap-2">
            {org ? (
              <span className="sd-tabular hidden rounded-full border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--sd-lavender-ink)] xl:inline-flex">
                {org.name} · {org.introCredits} credits
              </span>
            ) : null}
            <button
              type="button"
              onClick={openReserveModal}
              className="hidden h-9 items-center justify-center rounded-full border border-[#000000] border-b-[3px] bg-[#1C1917] px-3.5 text-[0.8125rem] font-bold text-white transition-[transform,background-color] duration-[var(--sd-dur-fast)] hover:bg-[#2A2E39] active:translate-y-[1px] active:border-b-[2px] sm:inline-flex"
            >
              Reserve Team Access
            </button>
          </div>
        }
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Heading Row */}
        <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[#E5E2DC] pb-6 md:flex-row md:items-end">
          <div>
            <h1
              className="text-3xl font-extrabold tracking-[-0.03em] text-[#1A1D24] sm:text-4xl"
              style={{ fontFamily: "var(--sd-font-display)", lineHeight: 1.05 }}
            >
              SkillDuel Scout
            </h1>
            <p className="mt-2 max-w-[68ch] text-sm text-[#525866]">
              Skip 5,000 AI Resumes. Scout Verified Champions. Watch 30-second verified Skill Reels from opt-in players. Identities remain pseudonymous until a candidate accepts your upfront compensation band.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#EBF9F2] px-3 py-1 font-bold text-[#065F46]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              Open to Intros Only
            </span>
            <Link
              href={viewer ? "/settings" : "/sign-in?next=/scout"}
              className="rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-3 py-1.5 font-semibold text-[#1A1D24] transition-colors hover:bg-[#FAF8F5]"
            >
              {viewer ? `Signed in: ${viewer.handle}` : "Sign In / Switch Account"}
            </Link>
            <button
              type="button"
              onClick={openReserveModal}
              className="inline-flex rounded-xl border-b-[2px] border-[#000000] bg-[#1C1917] px-3 py-1.5 text-xs font-bold text-white sm:hidden"
            >
              Reserve Team Access
            </button>
          </div>
        </div>

        {/* Live Preview Disclosure Banner */}
        <div
          role="note"
          aria-label="Live preview directory disclosure"
          className="mb-6 flex flex-col gap-2 rounded-2xl border border-[#FDE68A] bg-[#FEF9EB] px-4 py-3 text-[0.8125rem] leading-[1.5] text-[#78350F] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            <p>
              <strong className="font-bold text-[#78350F]">Live Preview Directory:</strong>{" "}
              Candidate #9F4A is a seeded sample profile demonstrating double-opt-in Skill Reels and receipt inspection. Cryptographic Ed25519 verification badges appear exclusively on live signed matches.
            </p>
          </div>
          <Link
            href="/verification"
            className="shrink-0 whitespace-nowrap font-bold text-[#5B21B6] underline underline-offset-2 hover:text-[#4C1D95] sm:pl-4"
          >
            How verification works
          </Link>
        </div>

        {/* URL-Synced Filter Bar */}
        <section
          aria-label="Filter opted-in candidates"
          className="mb-6 flex flex-wrap items-end gap-3 rounded-[20px] border border-[#E5E2DC] bg-white p-4"
        >
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#525866]">
            Arena
            <select
              value={arena}
              onChange={(e) => handleFilterChange({ arena: e.target.value })}
              className="h-9 min-w-[160px] rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm font-medium text-[#1A1D24]"
            >
              <option value="">All Arenas</option>
              <option value="sql-speedrun">SQL Speedrun</option>
              <option value="bug-hunt">Bug Hunt</option>
              <option value="ai-vs-real">AI vs Real Forensics</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-[#525866]">
            Min Elo
            <select
              value={minElo}
              onChange={(e) => handleFilterChange({ minElo: e.target.value })}
              className="sd-tabular h-9 min-w-[130px] rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm font-medium text-[#1A1D24]"
            >
              <option value="">Any Elo</option>
              <option value="1500">Elo &gt;= 1500</option>
              <option value="1750">Elo &gt;= 1750</option>
              <option value="1800">Elo &gt;= 1800</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-[#525866]">
            Clean Matches
            <select
              value={minClean}
              onChange={(e) => handleFilterChange({ minClean: e.target.value })}
              className="sd-tabular h-9 min-w-[150px] rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm font-medium text-[#1A1D24]"
            >
              <option value="">Any Verified</option>
              <option value="5">Matches &gt;= 5</option>
              <option value="15">Matches &gt;= 15</option>
              <option value="30">Matches &gt;= 30</option>
            </select>
          </label>

          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#1A1D24]">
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
              className="h-9 rounded-xl px-3 text-xs font-semibold text-[#525866] underline hover:text-[#1A1D24]"
            >
              Reset Filters
            </button>
          ) : null}

          <span className="sd-tabular ml-auto self-center rounded-full border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#525866]">
            {countPillLabel}
          </span>
        </section>

        {listError ? (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {listError}
          </div>
        ) : null}

        {/* Split Workbench: Rounded Data Table + Right 390px Inspection Drawer */}
        <div
          className={`grid grid-cols-1 items-start gap-5 ${
            drawerOpen && selectedCandidate ? "xl:grid-cols-[minmax(0,1fr)_390px]" : ""
          }`}
        >
          <div className="min-w-0 overflow-x-auto rounded-[20px] border border-[#E5E2DC] bg-white">
            {candidates.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-base font-bold text-[#1A1D24]">
                  No opted-in candidates match the active filters.
                </p>
                <p className="mt-1 text-sm text-[#525866]">
                  Candidates who keep Open to Intros turned off never appear on SkillDuel Scout.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] px-4 py-2 text-sm font-bold text-[#111214]"
                >
                  Clear Active Filters
                </button>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5E2DC] bg-[#FAF8F5] text-xs font-bold text-[#525866]">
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
                    const isSample = isSampleCandidate(
                      candidate,
                      reel,
                      selectedCandidate?.userId
                    );
                    return (
                      <tr
                        key={candidate.userId}
                        className="border-b border-[#ECE9E2] transition-colors last:border-b-0"
                        style={{
                          borderLeft: isSelected
                            ? "3px solid #FF5A2C"
                            : "3px solid transparent",
                          background: isSelected ? "#FFF8F5" : "#FFFFFF",
                        }}
                      >
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="sd-tabular inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] text-xs font-bold text-[#5B21B6]"
                              aria-hidden="true"
                            >
                              {shortMonogram(candidate.pseudonym)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSelectCandidate(candidate)}
                                  className="text-left text-sm font-bold text-[#1A1D24] hover:underline"
                                >
                                  {candidate.pseudonym}
                                </button>
                                {isSample ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF9EB] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
                                    <Info className="h-3 w-3 text-[#B45309]" aria-hidden="true" />
                                    Sample Preview Profile
                                  </span>
                                ) : candidate.proctoredVerified && candidate.receiptSigned ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#EBF9F2] px-2 py-0.5 text-[11px] font-bold text-[#065F46]">
                                    <CheckCircle2 className="h-3 w-3 text-[#059669]" aria-hidden="true" />
                                    Ed25519 Verified
                                  </span>
                                ) : null}
                              </div>
                              <p
                                className={`mt-0.5 truncate text-xs text-[#525866] ${drawerOpen ? "max-w-[170px]" : "max-w-[280px]"}`}
                              >
                                {candidate.preferredRoles}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-sm text-[#1A1D24]">
                          <div className="font-semibold leading-tight">{candidate.arenaTitle}</div>
                          <div className="sd-tabular mt-0.5 text-[11px] text-[#525866]">
                            {candidate.arenaSlug}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="sd-tabular rounded-lg border border-[#E5E2DC] bg-[#FAF8F5] px-2 py-0.5 text-sm font-bold text-[#1A1D24]">
                              {candidate.displayElo}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                candidate.division === "Master" ||
                                candidate.division === "Champion"
                                  ? "text-[#8F6812]"
                                  : "text-[#525866]"
                              }`}
                            >
                              {candidate.division}
                            </span>
                          </div>
                        </td>
                        <td className="sd-tabular whitespace-nowrap px-3 py-3.5 text-sm font-semibold text-[#1A1D24]">
                          {isSample ? (
                            <span
                              title="Seeded sample match count used to preview the directory, not live production volume."
                              className="text-xs font-semibold text-[#92400E]"
                            >
                              Sample ({candidate.verifiedMatches})
                            </span>
                          ) : (
                            candidate.verifiedMatches
                          )}
                        </td>
                        <td className="sd-tabular whitespace-nowrap px-3 py-3.5 text-xs font-semibold text-[#525866]">
                          {candidate.minCompBand}
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectCandidate(candidate)}
                            className="inline-flex items-center justify-center whitespace-nowrap rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] px-2.5 py-2 text-xs font-bold text-[#111214] transition-[transform,background-color] duration-150 hover:bg-[#E84D20] active:translate-y-[1px]"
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
              className="w-full shrink-0 rounded-[20px] border border-[#E5E2DC] bg-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#ECE9E2] px-5 py-4">
                <div>
                  <h2
                    className="text-lg font-extrabold tracking-[-0.02em] text-[#1A1D24]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Skill Reel · {shortMonogram(selectedCandidate.pseudonym)}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {reel?.receipt.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#EBF9F2] px-2.5 py-0.5 text-xs font-bold text-[#065F46]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                        {reel.receipt.signatureAlg === "Ed25519"
                          ? "Ed25519 Verified"
                          : `Ed25519 Verified · ${reel.receipt.signatureAlg}`}
                      </span>
                    ) : reel?.receipt.status === "unsigned_seed_ghost" ||
                      (reel &&
                        isSampleCandidate(
                          selectedCandidate,
                          reel,
                          selectedCandidate.userId
                        )) ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF9EB] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">
                        <Info className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                        Sample Seed Preview (Unsigned)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E2DC] bg-[#FAF8F5] px-2.5 py-0.5 text-xs font-semibold text-[#525866]">
                        {reel ? "Unverified Run" : "Loading status..."}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close inspection drawer"
                  className="rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-1.5 text-[#525866] hover:text-[#1A1D24]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* 30-second Accelerated Skill Reel Player (embedded dark #16181D theater) */}
              <div className="border-b border-[#ECE9E2] px-5 py-4">
                {reelLoading ? (
                  <div className="flex h-44 items-center justify-center rounded-xl bg-[#FAF8F5] text-xs font-medium text-[#525866]">
                    Loading replay...
                  </div>
                ) : reelError ? (
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-4 text-xs font-medium text-[#B91C1C]">
                    {reelError}
                  </div>
                ) : reel ? (
                  <>
                    <div className="rounded-xl border border-[#262A34] bg-[#16181D] p-4 text-[#F3F4F6]">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#A0A6B2]">
                        <span className="sd-tabular font-semibold">
                          {formatArenaHeader(
                            reel?.arenaSlug ?? selectedCandidate.arenaSlug,
                            reel?.arenaTitle ?? selectedCandidate.arenaTitle
                          )}{" "}
                          · {reel.elo ?? selectedCandidate.displayElo} ELO
                        </span>
                        {reel.receipt.status === "unsigned_seed_ghost" ? (
                          <span className="sd-tabular shrink-0 font-semibold text-[#FBBF24]">
                            INTEGRITY {reel.integrityScore.toFixed(2)} · SAMPLE (UNSIGNED)
                          </span>
                        ) : reel.receipt.verified ? (
                          <span className="sd-tabular shrink-0 font-semibold text-[#34D399]">
                            INTEGRITY {reel.integrityScore.toFixed(2)} · VERIFIED
                          </span>
                        ) : (
                          <span className="sd-tabular shrink-0 font-semibold text-[#A0A6B2]">
                            INTEGRITY {reel.integrityScore.toFixed(2)}
                          </span>
                        )}
                      </div>

                      {reel.arenaSlug && reel.arenaSlug !== selectedCandidate.arenaSlug ? (
                        <p className="mt-1.5 text-[11px] text-[#A0A6B2]">
                          {Boolean(reel.hasArchivedReplay ?? reel.storageKey)
                            ? `Archived rrweb reel: ${reel.arenaTitle}`
                            : `Sample split timeline (no archived rrweb file): ${reel.arenaTitle}`}
                        </p>
                      ) : null}

                      <div className="mt-3.5">
                        <div className="sd-tabular text-xs text-[#A0A6B2]">
                          {reel.reel.format === "rrweb"
                            ? `rrweb DOM Telemetry (${reel.reel.rawEventCount} events)`
                            : reel.receipt.status === "unsigned_seed_ghost"
                              ? "Sample Ghost Split Timeline (Unsigned)"
                              : "Verified Ghost Split Timeline"}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#F3F4F6]">
                          {activeEvent ? activeEvent.label : "Ready to play"}
                        </p>
                      </div>

                      {/* Stage progress bar */}
                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#262A34]">
                        <div
                          className="h-full w-full origin-left rounded-full bg-[#10B981] transition-transform duration-100 ease-linear"
                          style={{
                            transform: `scaleX(${Math.min(1, playheadMs / reel.targetDurationMs)})`,
                          }}
                        />
                      </div>

                      {/* Stage split telemetry */}
                      {reel.stageSplitsMs.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {reel.stageSplitsMs.map((splitMs, idx) => (
                            <span
                              key={idx}
                              className="sd-tabular rounded-lg border border-[#2C313E] bg-[#1C1F26] px-2 py-0.5 text-[11px] text-[#D1D5DB]"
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
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-[2px] border-[#000000] bg-[#1A1D24] text-white"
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
                          className="w-full accent-[#FF5A2C]"
                        />
                        <div className="sd-tabular flex justify-between text-[11px] text-[#525866]">
                          <span>{formatClock(playheadMs)}</span>
                          <span>{reel.reel.speedMultiplier}x speed</span>
                          <span>00:30.0</span>
                        </div>
                      </div>
                    </div>

                    {/* Unsigned Seed Preview Disclosure */}
                    {reel.receipt.status === "unsigned_seed_ghost" ? (
                      <div className="mt-3 rounded-xl border border-[#FDE68A] bg-[#FEF9EB] px-3 py-2.5 text-xs leading-[1.45] text-[#78350F]">
                        <p className="font-bold text-[#78350F]">
                          Sample Seed Preview (Unsigned)
                        </p>
                        <p className="mt-1">
                          Seeded sample split timeline used to preview the Skill Reel player (no archived rrweb file on this sample). Opted-in live duels archive scoped rrweb replays and generate verifiable Ed25519 Match Proof Receipts.
                        </p>
                        <Link
                          href="/arena/bug-hunt"
                          className="mt-1.5 inline-block font-bold text-[#5B21B6] underline underline-offset-2 hover:text-[#4C1D95]"
                        >
                          Play a live duel to mint a real signed receipt
                        </Link>
                      </div>
                    ) : null}

                    {/* Expandable Receipt JSON Inspector */}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setReceiptOpen((open) => !open)}
                        className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold text-[#525866] hover:bg-[#FAF8F5] hover:text-[#1A1D24]"
                      >
                        {receiptOpen ? (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Inspect Match Proof Receipt
                      </button>
                      {receiptOpen ? (
                        <pre className="sd-tabular mt-2 max-h-40 overflow-auto rounded-xl border border-[#262A34] bg-[#16181D] p-3 text-[11px] text-[#E5E7EB]">
                          {JSON.stringify(reel.receipt, null, 2)}
                        </pre>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#525866]">
                    No archived Skill Reel available for this candidate yet.
                  </p>
                )}
              </div>

              {/* Upfront Comp Band Scout Intro Composer */}
              <div className="px-5 py-4">
                <div className="mb-3 rounded-xl border border-[#FED7AA] bg-[#FFF1EB] px-3 py-2 text-xs text-[#9A3412]">
                  <span className="font-bold">Upfront minimum comp band:</span>{" "}
                  <span className="sd-tabular font-semibold">{selectedCandidate.minCompBand}</span>
                </div>

                {!org ? (
                  <div className="space-y-2.5 text-xs text-[#525866]">
                    <p>Sign in with a verified hiring team account to send a double-opt-in Scout Intro.</p>
                    <div className="flex flex-wrap gap-2">
                      {isLocalDev ? (
                        <button
                          type="button"
                          onClick={handleDemoRecruiterSignIn}
                          className="rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] px-3 py-2 text-xs font-bold text-[#111214]"
                        >
                          Quick Sign In: Acme Hiring Team
                        </button>
                      ) : null}
                      <Link
                        href="/sign-in?next=/scout"
                        className="inline-flex items-center rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-3 py-2 text-xs font-semibold text-[#1A1D24]"
                      >
                        Sign In
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSendIntro} className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1A1D24]">
                        Scout Intro Composer
                      </span>
                      <span className="sd-tabular font-medium text-[#525866]">
                        {org.introCredits} credits left
                      </span>
                    </div>

                    <label className="block text-xs font-semibold text-[#525866]">
                      Role Title
                      <input
                        type="text"
                        required
                        value={roleTitle}
                        onChange={(e) => setRoleTitle(e.target.value)}
                        className="mt-1 h-9 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm font-medium text-[#1A1D24]"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-xs font-semibold text-[#525866]">
                        Comp Band
                        <input
                          type="text"
                          required
                          value={compBand}
                          onChange={(e) => setCompBand(e.target.value)}
                          className="sd-tabular mt-1 h-9 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm font-medium text-[#1A1D24]"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[#525866]">
                        Location
                        <input
                          type="text"
                          required
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="mt-1 h-9 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm font-medium text-[#1A1D24]"
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold text-[#525866]">
                      Message
                      <textarea
                        rows={3}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] p-2.5 text-sm text-[#1A1D24]"
                      />
                    </label>

                    {introFeedback ? (
                      <p
                        role={introFeedback.kind === "error" ? "alert" : "status"}
                        className={`text-xs font-semibold ${
                          introFeedback.kind === "error"
                            ? "text-[#B91C1C]"
                            : "text-[#065F46]"
                        }`}
                      >
                        {introFeedback.text}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={introSubmitting || org.introCredits <= 0}
                      className="h-10 w-full rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] text-sm font-bold text-[#111214] transition-[transform,background-color] duration-150 hover:bg-[#E84D20] active:translate-y-[1px] disabled:opacity-50"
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

      <SiteFooter />

      {/* Zero-Charge Team Early Access Dialog */}
      <dialog
        ref={reserveDialogRef}
        aria-labelledby="reserve-dialog-title"
        className="m-auto w-full max-w-md rounded-[20px] border border-[#E5E2DC] bg-white p-0 text-[#1A1D24] backdrop:bg-[#1A1D24]/50"
      >
        <div className="flex items-start justify-between border-b border-[#ECE9E2] px-5 py-4">
          <div>
            <h2
              id="reserve-dialog-title"
              className="text-lg font-extrabold tracking-[-0.02em]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Reserve Team Access
            </h2>
            <p className="mt-1 text-xs leading-[1.45] text-[#525866]">
              $0 today during Live Preview waitlist and early access. Planned post-launch tiers are $499/mo Starter and $1,299/mo Growth. Players play free, with an optional $9/mo Pro tier planned.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close reservation dialog"
            onClick={() => reserveDialogRef.current?.close()}
            className="rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-1 text-[#525866] hover:text-[#1A1D24]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4">
          {reserveResult ? (
            <div className="space-y-3 text-sm">
              <p className="font-bold text-[#065F46]">
                Early access reserved.
              </p>
              <p className="text-xs text-[#525866]">
                Early access reserved for {reserveResult.companyName}. $0 today during Live Preview; we will reach out before planned launch pricing begins.
              </p>
              <div className="sd-tabular rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-3 text-xs font-medium text-[#1A1D24]">
                {reserveResult.planTier === "b2b_growth" ? "Growth" : "Starter"} · Planned{" "}
                {reserveResult.planTier === "b2b_growth" ? "$1,299/mo" : "$499/mo"} post-launch · $0 today
              </div>
              <button
                type="button"
                onClick={() => reserveDialogRef.current?.close()}
                className="h-9 w-full rounded-xl border-b-[2px] border-[#000000] bg-[#1A1D24] text-sm font-bold text-white"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitReserve} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlanTier("b2b_starter")}
                  className={`rounded-xl px-3 py-2.5 text-left text-xs font-bold ${
                    selectedPlanTier === "b2b_starter"
                      ? "border-2 border-[#FF5A2C] bg-[#FFF1EB] text-[#9A3412]"
                      : "border border-[#DDD8CF] bg-[#FAF8F5] text-[#1A1D24]"
                  }`}
                >
                  <div>Starter</div>
                  <div className="sd-tabular mt-0.5 text-sm">$499/mo planned</div>
                  <div className="mt-0.5 text-[11px] font-medium opacity-80">$0 today</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlanTier("b2b_growth")}
                  className={`rounded-xl px-3 py-2.5 text-left text-xs font-bold ${
                    selectedPlanTier === "b2b_growth"
                      ? "border-2 border-[#FF5A2C] bg-[#FFF1EB] text-[#9A3412]"
                      : "border border-[#DDD8CF] bg-[#FAF8F5] text-[#1A1D24]"
                  }`}
                >
                  <div>Growth</div>
                  <div className="sd-tabular mt-0.5 text-sm">$1,299/mo planned</div>
                  <div className="mt-0.5 text-[11px] font-medium opacity-80">$0 today</div>
                </button>
              </div>

              <label className="block text-xs font-semibold text-[#525866]">
                Company Name
                <input
                  type="text"
                  required
                  value={teamCompany}
                  onChange={(e) => setTeamCompany(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm text-[#1A1D24]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#525866]">
                Work Email
                <input
                  type="email"
                  required
                  value={teamEmail}
                  onChange={(e) => setTeamEmail(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm text-[#1A1D24]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#525866]">
                Target Roles
                <input
                  type="text"
                  required
                  value={teamRoles}
                  onChange={(e) => setTeamRoles(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-2.5 text-sm text-[#1A1D24]"
                />
              </label>

              {reserveError ? (
                <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                  {reserveError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={reserveSubmitting}
                className="h-10 w-full rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] text-sm font-bold text-[#111214] disabled:opacity-50"
              >
                {reserveSubmitting ? "Reserving..." : "Reserve Early Access ($0 today)"}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
