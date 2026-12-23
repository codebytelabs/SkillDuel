"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Play } from "lucide-react";
import type { ArenaSlug } from "@skillduel/shared/domain";

interface LiveArenaPreviewProps {
  activeArena: ArenaSlug;
}

interface PreviewConfig {
  label: string;
  fileName: string;
  runtimeLabel: string;
  runtimeShort: string;
  clock: string;
  stageLabel: string;
  leftNote: string;
  rightNote: string;
  runLabel: string;
  runResult: string;
  ctaLabel: string;
  ctaClass: string;
  stageStatuses: readonly [
    "pass" | "active" | "pending",
    "pass" | "active" | "pending",
    "pass" | "active" | "pending",
  ];
  badgeClass: string;
  clockClass: string;
}

const PREVIEW_CONFIG: Record<ArenaSlug, PreviewConfig> = {
  "sql-speedrun": {
    label: "SQL Speedrun",
    fileName: "query.sql",
    runtimeLabel: "PGlite 1.2ms",
    runtimeShort: "Local Postgres WASM",
    clock: "01:42.6",
    stageLabel: "Stage 2 of 3",
    leftNote: "Stage 1 cleared in 24.1s",
    rightNote: "Stage 1 cleared in 28.4s",
    runLabel: "Run Query",
    runResult: "3 rows matched expected hash (1.2ms)",
    ctaLabel: "Enter SQL Arena",
    ctaClass:
      "border-[#1D4ED8] bg-[#2563EB] text-white hover:bg-[#1D4ED8]",
    badgeClass:
      "border-[#60A5FA]/35 bg-[#2563EB]/20 text-[#93C5FD]",
    clockClass: "text-[#93C5FD]",
    stageStatuses: ["pass", "active", "pending"],
  },
  "bug-hunt": {
    label: "Bug Hunt",
    fileName: "window-boundary.test.js",
    runtimeLabel: "JS Worker 4ms",
    runtimeShort: "Isolated test runner",
    clock: "01:54.2",
    stageLabel: "Stage 2 of 3",
    leftNote: "3/3 assertions passed",
    rightNote: "Stage 1 cleared in 31.8s",
    runLabel: "Run Tests",
    runResult: "3/3 assertions passed (4ms)",
    ctaLabel: "Enter Bug Hunt",
    ctaClass:
      "border-[#059669] bg-[#10B981] text-[#1C1917] hover:bg-[#34D399]",
    badgeClass:
      "border-[#34D399]/35 bg-[#10B981]/20 text-[#6EE7B7]",
    clockClass: "text-[#6EE7B7]",
    stageStatuses: ["pass", "active", "pending"],
  },
  "ai-vs-real": {
    label: "AI vs Real",
    fileName: "photo-cafe-ai.jpg",
    runtimeLabel: "Forensics 12s",
    runtimeShort: "Optical artifact check",
    clock: "00:12.0",
    stageLabel: "Round 3 of 10",
    leftNote: "Reticle locked (0.64, 0.42)",
    rightNote: "Verified Ghost timeline",
    runLabel: "Pin Artifact",
    runResult: "Artifact pinned at X:0.64 Y:0.42",
    ctaLabel: "Enter Forensics",
    ctaClass:
      "border-[#D94116] bg-[#FF5A2C] text-[#1C1917] hover:bg-[#FF734A]",
    badgeClass:
      "border-[#FF825C]/40 bg-[#FF5A2C]/20 text-[#FFB49A]",
    clockClass: "text-[#FFB49A]",
    stageStatuses: ["pass", "pass", "active"],
  },
};

function SqlCodeBlock({ ranFlash }: { ranFlash: boolean }) {
  return (
    <div
      className="flex h-full flex-col justify-between bg-[var(--sd-ide-bg)]"
      aria-label="Sample SQL query preview"
    >
      <div className="sd-tabular overflow-x-auto px-4 py-4 text-[0.8125rem] leading-[1.68] sm:px-5">
        <div className="min-w-[300px] whitespace-pre font-mono">
          <Line num={1}>
            <Kw>SELECT</Kw> c.name, <Fn>SUM</Fn>(o.amount_cents)::<Kw>int</Kw> <Kw>AS</Kw> total_cents
          </Line>
          <Line num={2}>
            <Kw>FROM</Kw> customers c
          </Line>
          <Line num={3}>
            <Kw>JOIN</Kw> orders o <Kw>ON</Kw> o.customer_id = c.id
          </Line>
          <Line num={4}>
            <Kw>WHERE</Kw> o.status = <Str>&apos;paid&apos;</Str>
          </Line>
          <Line num={5}>
            <Kw>GROUP BY</Kw> c.id, c.name
          </Line>
          <Line num={6}>
            <Kw>ORDER BY</Kw> total_cents <Kw>DESC</Kw>, c.name <Kw>ASC</Kw>
          </Line>
          <Line num={7}>
            <Kw>LIMIT</Kw> <Num>3</Num>;
          </Line>
        </div>
      </div>

      <div className="border-t border-[var(--sd-ide-border)] bg-[#1A1D24] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${ranFlash ? "text-[#6EE7B7]" : "text-[#34D399]"}`}>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {ranFlash ? "Query verified in 1.2ms" : "3 rows matched expected hash"}
          </span>
          <div className="flex items-center gap-2.5 text-[0.7rem] font-semibold">
            <span className="rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[#6EE7B7]">S1 PASS</span>
            <span className="rounded-full bg-[#2563EB]/25 px-2 py-0.5 text-[#93C5FD]">S2 LIVE</span>
            <span className="text-[#9CA3AF]">S3</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BugHuntCodeBlock({ ranFlash }: { ranFlash: boolean }) {
  return (
    <div
      className="flex h-full flex-col justify-between bg-[var(--sd-ide-bg)]"
      aria-label="Sample Bug Hunt JavaScript preview"
    >
      <div className="sd-tabular overflow-x-auto px-4 py-4 text-[0.8125rem] leading-[1.68] sm:px-5">
        <div className="min-w-[300px] whitespace-pre font-mono">
          <Line num={1}>
            <Kw>function</Kw> <Fn>countRecent</Fn>(timestamps, now, windowMs) {"{"}
          </Line>
          <Line num={2}>
            {"  "}
            <Kw>const</Kw> cutoff = now - windowMs;
          </Line>
          <Line num={3}>
            {"  "}
            <Kw>return</Kw> timestamps.<Fn>filter</Fn>(
          </Line>
          <Line num={4}>
            {"    "}(ts) =&gt; ts <DiffDel>&gt;</DiffDel> <DiffAdd>&gt;=</DiffAdd> cutoff &amp;&amp; ts <DiffDel>&lt;</DiffDel> <DiffAdd>&lt;=</DiffAdd> now
          </Line>
          <Line num={5}>
            {"  "}).length;
          </Line>
          <Line num={6}>{"}"}</Line>
        </div>
      </div>

      <div className="border-t border-[var(--sd-ide-border)] bg-[#1A1D24] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${ranFlash ? "text-[#6EE7B7]" : "text-[#34D399]"}`}>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {ranFlash ? "All assertions green in 4ms" : "PASS 3/3 assertions passed"}
          </span>
          <span className="text-[#9CA3AF]">Boundary check (4ms)</span>
        </div>
      </div>
    </div>
  );
}

function ForensicsPreviewBlock({ ranFlash }: { ranFlash: boolean }) {
  return (
    <div className="relative flex h-full flex-col justify-between bg-[var(--sd-ide-bg)] p-3.5 sm:p-4">
      <div className="relative overflow-hidden rounded-[12px] border border-[var(--sd-ide-border)] bg-[#111318]">
        <img
          src="/assets/forensics/photo-cafe-ai.jpg"
          alt="Sample cafe interior photograph for AI vs Real visual forensics preview"
          width={800}
          height={450}
          className="block h-[182px] w-full object-cover sm:h-[205px]"
        />
        {/* Crisp Coral Inspection Reticle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[28%] top-[28%] h-14 w-14 rounded-[8px] border-2 border-[#FF5A2C] shadow-[0_0_0_2px_rgba(22,24,29,0.75)]"
        >
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#FF5A2C]/80" />
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#FF5A2C]/80" />
          <span className="sd-tabular absolute -bottom-6 right-0 whitespace-nowrap rounded-full bg-[#16181D]/95 px-2 py-0.5 text-[10px] font-semibold text-[#FFB49A]">
            X:0.64 Y:0.42
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-ide-border)] bg-[#1E2128] px-3 py-2 text-[0.75rem]">
          <span className="sd-tabular text-[#9CA3AF]">
            {ranFlash ? "Pinned AI artifact" : "Optical audit (12.0s round)"}
          </span>
          <div className="flex items-center gap-1.5 font-mono text-[0.6875rem] font-semibold">
            <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[#F3F4F6]">
              1 Real
            </span>
            <span className="rounded-full border border-[#FF5A2C] bg-[#FF5A2C]/20 px-2.5 py-0.5 text-[#FFB49A]">
              2 AI
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Line({ num, children }: { num: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="w-4 shrink-0 select-none text-right text-[#6B7280]">
        {num}
      </span>
      <span className="text-[#F3F4F6]">{children}</span>
    </div>
  );
}

function Kw({ children }: { children: React.ReactNode }) {
  return <span className="text-[#FF9E80]">{children}</span>;
}

function Fn({ children }: { children: React.ReactNode }) {
  return <span className="text-[#93C5FD]">{children}</span>;
}

function Str({ children }: { children: React.ReactNode }) {
  return <span className="text-[#6EE7B7]">{children}</span>;
}

function Num({ children }: { children: React.ReactNode }) {
  return <span className="text-[#FCD34D]">{children}</span>;
}

function DiffDel({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[4px] bg-[#3B1919] px-1 text-[#FCA5A5] line-through">
      {children}
    </span>
  );
}

function DiffAdd({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[4px] bg-[#0F3528] px-1 text-[#6EE7B7]">
      {children}
    </span>
  );
}

export function LiveArenaPreview({ activeArena }: LiveArenaPreviewProps) {
  const cfg = PREVIEW_CONFIG[activeArena];
  const [ranArena, setRanArena] = useState<ArenaSlug | null>(null);
  const ranFlash = ranArena === activeArena;

  function handleRunPreview() {
    setRanArena(activeArena);
    window.setTimeout(() => {
      setRanArena((curr) => (curr === activeArena ? null : curr));
    }, 1800);
  }

  return (
    <div
      data-surface="graphite"
      aria-label={`${cfg.label} interactive arena preview`}
      className="flex h-full flex-col justify-between overflow-hidden rounded-[16px] border border-[var(--sd-ide-border)] bg-[var(--sd-ide-bg)] text-[var(--sd-ide-ink)]"
    >
      {/* Clean IDE Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-ide-border)] bg-[var(--sd-ide-header)] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex items-center gap-2 text-[0.75rem]">
          <span className="font-semibold text-[var(--sd-ide-ink)]">
            {cfg.fileName}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold leading-none ${cfg.badgeClass}`}
          >
            {cfg.runtimeLabel}
          </span>
          <span className="rounded-full border border-[#FBBF24]/40 bg-[#FBBF24]/15 px-2 py-0.5 text-[0.6875rem] font-semibold leading-none text-[#FDE68A]">
            Interactive Sample
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            {cfg.stageStatuses.map((status, idx) => (
              <span
                key={idx}
                className={
                  status === "pass"
                    ? "h-2 w-5 rounded-full bg-[#34D399]"
                    : status === "active"
                      ? "h-2 w-5 rounded-full bg-[#FF6B42]"
                      : "h-2 w-5 rounded-full bg-white/15"
                }
              />
            ))}
          </div>
          <span
            className={`sd-tabular rounded-full border border-white/10 bg-[#111318] px-2.5 py-0.5 text-[0.75rem] font-bold ${cfg.clockClass}`}
          >
            {cfg.clock}
          </span>
        </div>
      </div>

      {/* Head-to-Head Compact Strip */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-[var(--sd-ide-border)] bg-[#14161B] px-4 py-2 sm:px-5">
        <div className="min-w-0">
          <div className="sd-tabular truncate text-[0.75rem] font-semibold text-[#F3F4F6]">
            You (1420 Elo)
          </div>
          <div className="truncate text-[0.6875rem] text-[#9CA3AF]">
            {cfg.leftNote}
          </div>
        </div>

        <span className="sd-tabular rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-[0.6875rem] font-semibold text-[#F3F4F6]">
          {cfg.stageLabel}
        </span>

        <div className="min-w-0 text-right">
          <div className="sd-tabular truncate text-[0.75rem] font-semibold text-[#F3F4F6]">
            Ghost (1435 Elo)
          </div>
          <div className="truncate text-[0.6875rem] text-[#9CA3AF]">
            {cfg.rightNote}
          </div>
        </div>
      </div>

      {/* Active Arena Workbench */}
      <div className="flex-1">
        {activeArena === "sql-speedrun" ? <SqlCodeBlock ranFlash={ranFlash} /> : null}
        {activeArena === "bug-hunt" ? <BugHuntCodeBlock ranFlash={ranFlash} /> : null}
        {activeArena === "ai-vs-real" ? <ForensicsPreviewBlock ranFlash={ranFlash} /> : null}
      </div>

      {/* Interactive Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-ide-border)] bg-[var(--sd-ide-header)] px-4 py-2.5 sm:px-5">
        <span className="text-[0.75rem] text-[#9CA3AF]">
          {ranFlash ? (
            <span className="sd-tabular font-medium text-[#6EE7B7]">
              {cfg.runResult}
            </span>
          ) : (
            cfg.runtimeShort
          )}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRunPreview}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 text-[0.75rem] font-semibold text-[#F3F4F6] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/30 hover:bg-white/[0.12] active:translate-y-[1px]"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{cfg.runLabel}</span>
          </button>

          <Link
            href={`/arena/${activeArena}?mode=daily`}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border-b-[2px] px-3.5 text-[0.75rem] font-bold transition-[background-color,transform] duration-[var(--sd-dur-fast)] active:translate-y-[1px] ${cfg.ctaClass}`}
          >
            <span>{cfg.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
