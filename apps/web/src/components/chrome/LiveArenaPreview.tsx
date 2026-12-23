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
}

const PREVIEW_CONFIG: Record<ArenaSlug, PreviewConfig> = {
  "sql-speedrun": {
    label: "SQL SPEEDRUN",
    clock: "01:42.6",
    runtimeLabel: "PGLITE WASM",
    runtimeHint: "Local PostgreSQL sandbox",
    stageLabel: "S2 / 3",
    leftNote: "Stage 1 cleared",
    rightNote: "Stage 1 cleared",
    secondaryBtn: "RUN QUERY",
  },
  "bug-hunt": {
    label: "BUG HUNT",
    clock: "01:54.2",
    runtimeLabel: "JS WORKER",
    runtimeHint: "Isolated test runner",
    stageLabel: "S1 / 3",
    leftNote: "Boundary check active",
    rightNote: "Stage 1 cleared",
    secondaryBtn: "RUN TESTS",
  },
  "ai-vs-real": {
    label: "AI VS REAL",
    clock: "00:12.0",
    runtimeLabel: "FORENSICS MEDIA",
    runtimeHint: "Per-round visual audit",
    stageLabel: "R1 / 5",
    leftNote: "Tap artifact region",
    rightNote: "Human Ghost timeline",
    secondaryBtn: "PIN ARTIFACT",
  },
};

function SqlCodeBlock() {
  return (
    <div
      className="sd-tabular overflow-x-auto bg-[var(--sd-surface-sunk)] px-4 py-5 text-[0.8125rem] leading-[1.65] sm:px-5"
      aria-label="Sample SQL query preview"
    >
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
  );
}

function BugHuntCodeBlock() {
  return (
    <div
      className="sd-tabular overflow-x-auto bg-[var(--sd-surface-sunk)] px-4 py-5 text-[0.8125rem] leading-[1.65] sm:px-5"
      aria-label="Sample Bug Hunt JavaScript preview"
    >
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
          {"    "}(ts) =&gt; ts <Highlight>&gt;</Highlight> cutoff &amp;&amp; ts <Highlight>&lt;</Highlight> now
        </Line>
        <Line num={5}>
          {"  "}).length;
        </Line>
        <Line num={6}>{"}"}</Line>
        <Line num={7}>
          <Muted>{"// Fix inclusive window boundaries"}</Muted>
        </Line>
      </div>
    </div>
  );
}

function ForensicsPreviewBlock() {
  return (
    <div className="relative bg-[var(--sd-surface-sunk)] p-4 sm:p-5">
      <div className="relative overflow-hidden rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-bg)]">
        <img
          src="/assets/forensics/photo-tokyo-real.jpg"
          alt="Sample urban street photograph for AI vs Real visual forensics preview"
          width={800}
          height={450}
          className="block h-[196px] w-full object-cover sm:h-[212px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-14 top-12 h-11 w-11 rounded-[var(--sd-radius-xs)] border border-[var(--sd-accent)]"
        >
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[var(--sd-accent)] opacity-70" />
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[var(--sd-accent)] opacity-70" />
        </div>
        <div className="flex items-center justify-between border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2 text-[0.75rem]">
          <span className="sd-tabular text-[var(--sd-ink-muted)]">
            SAMPLE CASE // OPTICAL INSPECTION
          </span>
          <div className="flex items-center gap-1.5 font-mono text-[0.6875rem] font-semibold">
            <span className="rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] px-2 py-0.5 text-[var(--sd-ink)]">
              [1] REAL
            </span>
            <span className="rounded-[var(--sd-radius-xs)] border border-[var(--sd-accent)] px-2 py-0.5 text-[var(--sd-accent-text)]">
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
      <span className="w-4 shrink-0 select-none text-right text-[var(--sd-ink-subtle)]">
        {num}
      </span>
      <span className="text-[var(--sd-ink)]">{children}</span>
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
  return <span className="text-[var(--sd-verified)]">{children}</span>;
}

function Num({ children }: { children: React.ReactNode }) {
  return <span className="text-[var(--sd-champion)]">{children}</span>;
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-[var(--sd-ink-subtle)]">{children}</span>;
}

function Highlight({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[2px] bg-[#3B1E16] px-1 text-[var(--sd-danger)]">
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
      className="overflow-hidden rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      {/* Top Bezel Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 sm:px-5">
        <div className="sd-tabular flex items-center gap-2 text-[0.75rem] tracking-[0.04em] text-[var(--sd-ink-muted)]">
          <span className="font-semibold text-[var(--sd-ink)]">{cfg.label}</span>
          <span aria-hidden="true">/</span>
          <span>PREVIEW</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2 w-6 rounded-[2px] bg-[var(--sd-verified)]" />
            <span className="h-2 w-6 rounded-[2px] bg-[var(--sd-accent)]" />
            <span className="h-2 w-6 rounded-[2px] border border-[var(--sd-border)]" />
          </div>
          <span className="sd-tabular rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] px-2 py-0.5 text-[0.9375rem] font-bold tracking-[0.02em] text-[var(--sd-accent-text)]">
            {cfg.clock}
          </span>
        </div>
      </div>

      {/* Head-to-Head Strip */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-[var(--sd-border)] bg-[var(--sd-bg)] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="sd-tabular truncate text-[0.75rem] font-semibold text-[var(--sd-ink)]">
            YOU · 1420 ELO
          </div>
          <div className="truncate text-[0.75rem] text-[var(--sd-ink-muted)]">
            {cfg.leftNote}
          </div>
        </div>

        <span className="sd-tabular rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] px-2 py-0.5 text-[0.6875rem] text-[var(--sd-ink-muted)]">
          {cfg.stageLabel}
        </span>

        <div className="min-w-0 text-right">
          <div className="sd-tabular truncate text-[0.75rem] font-semibold text-[var(--sd-ink)]">
            GHOST · 1435 ELO
          </div>
          <div className="truncate text-[0.75rem] text-[var(--sd-ink-muted)]">
            {cfg.rightNote}
          </div>
        </div>
      </div>

      {/* Active Arena Workbench Preview */}
      {activeArena === "sql-speedrun" ? <SqlCodeBlock /> : null}
      {activeArena === "bug-hunt" ? <BugHuntCodeBlock /> : null}
      {activeArena === "ai-vs-real" ? <ForensicsPreviewBlock /> : null}

      {/* Bottom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-2.5 sm:px-5">
        <div className="sd-tabular flex items-center gap-2 text-[0.75rem] text-[var(--sd-ink-muted)]">
          <span className="rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] px-1.5 py-0.5 font-medium text-[var(--sd-verified)]">
            {cfg.runtimeLabel}
          </span>
          <span className="hidden font-sans sm:inline">{cfg.runtimeHint}</span>
        </div>

        <div className="sd-tabular flex items-center gap-2 text-[0.6875rem] font-semibold tracking-[0.04em]">
          <span className="rounded-[var(--sd-radius-xs)] border border-[var(--sd-border)] px-2 py-1 text-[var(--sd-ink-muted)]">
            {cfg.secondaryBtn}
          </span>
          <span className="rounded-[var(--sd-radius-xs)] bg-[var(--sd-accent)] px-2.5 py-1 text-[var(--sd-accent-ink)]">
            SUBMIT
          </span>
        </div>
      </div>
    </div>
  );
}
