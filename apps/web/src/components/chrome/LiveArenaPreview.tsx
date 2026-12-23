"use client";

import type { ArenaSlug } from "@skillduel/shared/domain";

interface LiveArenaPreviewProps {
  activeArena: ArenaSlug;
}

interface PreviewConfig {
  label: string;
  clock: string;
  runtimeLabel: string;
  runtimeHint: string;
  stageLabel: string;
  leftNote: string;
  rightNote: string;
  secondaryBtn: string;
  stageStatuses: readonly ["pass" | "active" | "pending", "pass" | "active" | "pending", "pass" | "active" | "pending"];
}

const PREVIEW_CONFIG: Record<ArenaSlug, PreviewConfig> = {
  "sql-speedrun": {
    label: "SQL SPEEDRUN",
    clock: "01:42.6",
    runtimeLabel: "1.2ms PGLITE WASM",
    runtimeHint: "Local PostgreSQL sandbox",
    stageLabel: "S2 / 3",
    leftNote: "S1 cleared · 0:24.1",
    rightNote: "S1 cleared · 0:28.4",
    secondaryBtn: "RUN QUERY",
    stageStatuses: ["pass", "active", "pending"],
  },
  "bug-hunt": {
    label: "BUG HUNT",
    clock: "01:54.2",
    runtimeLabel: "4ms JS WORKER",
    runtimeHint: "Isolated test runner",
    stageLabel: "S2 / 3",
    leftNote: "3/3 assertions passed",
    rightNote: "S1 cleared · 0:31.8",
    secondaryBtn: "RUN TESTS",
    stageStatuses: ["pass", "active", "pending"],
  },
  "ai-vs-real": {
    label: "AI VS REAL",
    clock: "00:12.0",
    runtimeLabel: "FORENSICS MEDIA",
    runtimeHint: "12s per-round visual audit",
    stageLabel: "R3 / 5",
    leftNote: "Reticle locked · 0.64, 0.42",
    rightNote: "Verified Ghost timeline",
    secondaryBtn: "PIN ARTIFACT",
    stageStatuses: ["pass", "pass", "active"],
  },
};

function SqlCodeBlock() {
  return (
    <div
      className="flex h-full flex-col justify-between bg-[#0B0C0F]"
      aria-label="Sample SQL query preview"
    >
      <div className="sd-tabular overflow-x-auto px-4 py-4 text-[0.8125rem] leading-[1.65] sm:px-5">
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

      <div className="border-t border-white/[0.06] bg-[#0F1116] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
          <span className="font-medium text-[#14C58A]">
            3 rows matched expected hash
          </span>
          <div className="flex items-center gap-3 text-[0.75rem]">
            <span className="font-semibold text-[#14C58A]">S1 PASS</span>
            <span className="font-semibold text-[#FF5E1A]">S2 LIVE</span>
            <span className="text-[#A0A5B1]">S3</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BugHuntCodeBlock() {
  return (
    <div
      className="flex h-full flex-col justify-between bg-[#0B0C0F]"
      aria-label="Sample Bug Hunt JavaScript preview"
    >
      <div className="sd-tabular overflow-x-auto px-4 py-4 text-[0.8125rem] leading-[1.65] sm:px-5">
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

      <div className="border-t border-white/[0.06] bg-[#0F1116] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
          <span className="font-medium text-[#14C58A]">
            PASS 3/3 assertions passed
          </span>
          <span className="text-[#A0A5B1]">Boundary check · 4ms</span>
        </div>
      </div>
    </div>
  );
}

function ForensicsPreviewBlock() {
  return (
    <div className="relative flex h-full flex-col justify-between bg-[#0B0C0F] p-3.5 sm:p-4">
      <div className="relative overflow-hidden rounded-[8px] border border-white/10 bg-[#111215]">
        <img
          src="/assets/forensics/photo-cafe-ai.jpg"
          alt="Sample cafe interior photograph for AI vs Real visual forensics preview"
          width={800}
          height={450}
          className="block h-[180px] w-full object-cover sm:h-[205px]"
        />
        {/* Crisp Signal Orange Inspection Reticle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[28%] top-[28%] h-14 w-14 rounded-[4px] border-2 border-[#FF4D00] shadow-[0_0_0_1px_rgba(17,18,21,0.75)]"
        >
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#FF4D00]/80" />
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#FF4D00]/80" />
          <span className="sd-tabular absolute -bottom-5 right-0 whitespace-nowrap rounded-[2px] bg-[#111215]/90 px-1 py-0.5 text-[10px] font-semibold text-[#FF5E1A]">
            X:0.64 Y:0.42
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-[#14161C] px-3 py-2 text-[0.75rem]">
          <span className="sd-tabular text-[#A0A5B1]">
            OPTICAL AUDIT // 12.0s ROUND
          </span>
          <div className="flex items-center gap-1.5 font-mono text-[0.6875rem] font-semibold">
            <span className="rounded-[3px] border border-white/15 px-2 py-0.5 text-[#F3F3EF]">
              [1] REAL
            </span>
            <span className="rounded-[3px] border border-[#FF4D00] bg-[#FF4D00]/15 px-2 py-0.5 text-[#FF5E1A]">
              [2] AI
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
      <span className="w-4 shrink-0 select-none text-right text-[#6C7382]">
        {num}
      </span>
      <span className="text-[#F3F3EF]">{children}</span>
    </div>
  );
}

function Kw({ children }: { children: React.ReactNode }) {
  return <span className="text-[#FF8A5B]">{children}</span>;
}

function Fn({ children }: { children: React.ReactNode }) {
  return <span className="text-[#7CC4FA]">{children}</span>;
}

function Str({ children }: { children: React.ReactNode }) {
  return <span className="text-[#14C58A]">{children}</span>;
}

function Num({ children }: { children: React.ReactNode }) {
  return <span className="text-[#E0B145]">{children}</span>;
}

function DiffDel({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[2px] bg-[#3B1919] px-1 text-[#FF5C5C] line-through">
      {children}
    </span>
  );
}

function DiffAdd({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[2px] bg-[#113126] px-1 text-[#14C58A]">
      {children}
    </span>
  );
}

export function LiveArenaPreview({ activeArena }: LiveArenaPreviewProps) {
  const cfg = PREVIEW_CONFIG[activeArena];

  return (
    <div
      data-surface="graphite"
      aria-label={`${cfg.label} interactive arena preview`}
      className="flex h-full flex-col justify-between bg-[#111215] text-[#F3F3EF]"
    >
      {/* Top Split-Sector Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#16181F] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex items-center gap-2 text-[0.75rem] tracking-[0.04em] text-[#A0A5B1]">
          <span className="font-bold text-[#F3F3EF]">{cfg.label}</span>
          <span aria-hidden="true" className="text-white/25">
            /
          </span>
          <span>LIVE PREVIEW</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            {cfg.stageStatuses.map((status, idx) => (
              <span
                key={idx}
                className={
                  status === "pass"
                    ? "h-2 w-6 rounded-[2px] bg-[#14C58A]"
                    : status === "active"
                      ? "h-2 w-6 rounded-[2px] bg-[#FF4D00]"
                      : "h-2 w-6 rounded-[2px] border border-white/20"
                }
              />
            ))}
          </div>
          <span className="sd-tabular rounded-[4px] border border-white/10 bg-[#0B0C0F] px-2 py-0.5 text-[0.875rem] font-bold tracking-[0.02em] text-[#FF5E1A]">
            {cfg.clock}
          </span>
        </div>
      </div>

      {/* Head-to-Head Strip */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-white/[0.06] bg-[#111215] px-4 py-2.5 sm:px-5">
        <div className="min-w-0">
          <div className="sd-tabular truncate text-[0.75rem] font-semibold text-[#F3F3EF]">
            YOU · 1420 ELO
          </div>
          <div className="truncate text-[0.75rem] text-[#A0A5B1]">
            {cfg.leftNote}
          </div>
        </div>

        <span className="sd-tabular rounded-[3px] border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[0.6875rem] font-medium text-[#F3F3EF]">
          {cfg.stageLabel}
        </span>

        <div className="min-w-0 text-right">
          <div className="sd-tabular truncate text-[0.75rem] font-semibold text-[#F3F3EF]">
            GHOST · 1435 ELO
          </div>
          <div className="truncate text-[0.75rem] text-[#A0A5B1]">
            {cfg.rightNote}
          </div>
        </div>
      </div>

      {/* Active Arena Workbench */}
      <div className="flex-1">
        {activeArena === "sql-speedrun" ? <SqlCodeBlock /> : null}
        {activeArena === "bug-hunt" ? <BugHuntCodeBlock /> : null}
        {activeArena === "ai-vs-real" ? <ForensicsPreviewBlock /> : null}
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#16181F] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex items-center gap-2 text-[0.75rem] text-[#A0A5B1]">
          <span className="rounded-[3px] border border-[#14C58A]/35 bg-[#14C58A]/10 px-1.5 py-0.5 font-semibold text-[#14C58A]">
            {cfg.runtimeLabel}
          </span>
          <span className="hidden font-sans sm:inline">{cfg.runtimeHint}</span>
        </div>

        <div className="sd-tabular flex items-center gap-2 text-[0.6875rem] font-bold tracking-[0.04em]">
          <span className="rounded-[3px] border border-white/15 bg-white/[0.04] px-2 py-1 text-[#A0A5B1]">
            {cfg.secondaryBtn}
          </span>
          <span className="rounded-[3px] bg-[#FF4D00] px-2.5 py-1 text-[#111214]">
            SUBMIT
          </span>
        </div>
      </div>
    </div>
  );
}
