import Link from "next/link";
import { TopNav } from "@/components/chrome/TopNav";

const ARENAS = [
  {
    slug: "sql-speedrun",
    title: "SQL Speedrun",
    duration: "180s",
    runtime: "pglite-wasm",
    stages: "3 Stages",
    description:
      "Write exact PostgreSQL queries over normalized schemas. Every submission is re-verified against canonical result hashes on the server.",
  },
  {
    slug: "bug-hunt",
    title: "Bug Hunt",
    duration: "180s",
    runtime: "js-worker",
    stages: "3 Stages",
    description:
      "Spot boundary errors, state overwrites, and sorting bugs inside deterministic JavaScript functions with isolated Worker test execution.",
  },
  {
    slug: "ai-vs-real",
    title: "AI vs Real",
    duration: "120s",
    runtime: "forensics-media",
    stages: "5 Rounds",
    description:
      "Audit lighting, reflections, and synthetic artifacts across 12-second forensics rounds. Tap directly on the image to pin evidence.",
  },
] as const;

export default function ArenaPickerPage() {
  return (
    <div
      data-surface="concrete"
      className="min-h-screen overflow-x-hidden bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      <TopNav />

      <main className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--sd-border)] pb-6">
          <div>
            <h1
              className="text-[2.25rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Choose an Arena
            </h1>
            <p className="mt-2 max-w-[54ch] text-[1rem] leading-[1.5] text-[var(--sd-ink-muted)]">
              Each Arena keeps its own independent OpenSkill ladder. Guest sessions
              start immediately with zero signup modal.
            </p>
          </div>

          <Link
            href="/arena/daily"
            className="inline-flex h-11 items-center rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-5 text-[0.9375rem] font-bold text-[var(--sd-accent-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[#E84600]"
          >
            Play Daily Duel
          </Link>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[var(--sd-border)] border-b border-[var(--sd-border)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {ARENAS.map((arena) => (
            <article
              key={arena.slug}
              className="flex flex-col justify-between py-8 md:px-7 md:first:pl-0 md:last:pr-0"
            >
              <div>
                <div className="sd-tabular flex items-center justify-between text-[0.75rem] text-[var(--sd-ink-subtle)]">
                  <span>{arena.runtime}</span>
                  <span>
                    {arena.duration} / {arena.stages}
                  </span>
                </div>
                <h2
                  className="mt-3 text-[1.5rem] font-bold tracking-[-0.02em] text-[var(--sd-ink)]"
                  style={{ fontFamily: "var(--sd-font-display)" }}
                >
                  {arena.title}
                </h2>
                <p className="mt-2.5 text-[0.9375rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                  {arena.description}
                </p>
              </div>

              <div className="mt-7 flex items-center gap-3">
                <Link
                  href={`/arena/${arena.slug}`}
                  className="inline-flex h-10 items-center rounded-[var(--sd-radius-sm)] border border-[var(--sd-border-strong)] bg-[var(--sd-surface)] px-4 text-[0.875rem] font-semibold text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-ink)] hover:text-[var(--sd-bg)]"
                >
                  Enter Arena
                </Link>
                <Link
                  href={`/arena/${arena.slug}?mode=ghost`}
                  className="text-[0.8125rem] font-medium text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
                >
                  Instant Ghost
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
