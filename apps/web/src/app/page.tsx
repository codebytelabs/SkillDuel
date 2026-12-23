import Link from "next/link";
import { TopNav } from "@/components/chrome/TopNav";
import { LandingHero } from "@/components/chrome/LandingHero";

const ARENA_CATALOG = [
  {
    slug: "bug-hunt",
    title: "Bug Hunt",
    duration: "180s",
    runtime: "js-worker",
    stages: "3 Stages",
    description:
      "Diagnose boundary errors, stale state, and interval merges in deterministic JavaScript functions against the clock.",
  },
  {
    slug: "sql-speedrun",
    title: "SQL Speedrun",
    duration: "180s",
    runtime: "pglite-wasm",
    stages: "3 Stages",
    description:
      "Write exact PostgreSQL queries across normalized relational schemas with tabular output checked on the server.",
  },
  {
    slug: "ai-vs-real",
    title: "AI vs Real",
    duration: "120s",
    runtime: "forensics-media",
    stages: "5 Rounds",
    description:
      "Separate authentic photography, audio spectrograms, and commit logs from synthetic generations with 12-second rounds.",
  },
] as const;

const PROTOCOL_STEPS = [
  {
    step: "01",
    title: "Zero-Friction Start",
    body: "Launch any Daily Duel in under 10 seconds as a guest. If live 1v1 matchmaking exceeds 8 seconds, you match against a disclosed Verified Ghost human run within +/-150 Elo.",
  },
  {
    step: "02",
    title: "Server-Verified Scores",
    body: "Browser sandboxes deliver responsive editing and feedback, but the server verifier re-checks every deterministic stage hash before updating OpenSkill Display Elo.",
  },
  {
    step: "03",
    title: "Signed Calibration Slip",
    body: "Finished duels produce an immutable Match Proof Receipt signed with Ed25519 alongside an integrity score computed from scoped arena telemetry.",
  },
] as const;

export default function HomePage() {
  return (
    <div
      data-surface="concrete"
      className="min-h-screen overflow-x-hidden bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      <TopNav />

      <main>
        <LandingHero />

        {/* Hairline-Ruled Arena Catalog Strip */}
        <section
          aria-labelledby="arenas-heading"
          className="border-t border-[var(--sd-border)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--sd-border)] pb-5">
              <h2
                id="arenas-heading"
                className="text-[1.75rem] font-bold tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Three Arenas. Separate Ladders.
              </h2>
              <Link
                href="/arena"
                className="text-[0.875rem] font-medium text-[var(--sd-accent-text)] hover:underline"
              >
                Open Arena picker
              </Link>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[var(--sd-border)] md:grid-cols-3 md:divide-x md:divide-y-0">
              {ARENA_CATALOG.map((arena) => (
                <article
                  key={arena.slug}
                  className="flex flex-col justify-between py-7 md:px-7 md:first:pl-0 md:last:pr-0"
                >
                  <div>
                    <div className="sd-tabular flex items-center justify-between gap-2 text-[0.75rem] text-[var(--sd-ink-subtle)]">
                      <span>{arena.runtime}</span>
                      <span>
                        {arena.duration} / {arena.stages}
                      </span>
                    </div>
                    <h3
                      className="mt-3 text-[1.375rem] font-bold tracking-[-0.02em] text-[var(--sd-ink)]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      {arena.title}
                    </h3>
                    <p className="mt-2.5 max-w-[38ch] text-[0.9375rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                      {arena.description}
                    </p>
                  </div>

                  <div className="mt-6">
                    <Link
                      href={`/arena/${arena.slug}`}
                      className="text-[0.875rem] font-semibold text-[var(--sd-ink)] underline decoration-[var(--sd-border-strong)] underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[var(--sd-accent-text)] hover:decoration-[var(--sd-accent)]"
                    >
                      Enter {arena.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Verification Protocol Strip */}
        <section
          aria-labelledby="protocol-heading"
          className="border-t border-[var(--sd-border)] bg-[var(--sd-surface)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2
              id="protocol-heading"
              className="text-[1.5rem] font-bold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Built for Fair Competitive Signal
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[var(--sd-border)] pt-8 md:grid-cols-3">
              {PROTOCOL_STEPS.map((item) => (
                <div key={item.step}>
                  <span className="sd-tabular text-[0.8125rem] font-bold text-[var(--sd-accent-text)]">
                    {item.step}
                  </span>
                  <h3
                    className="mt-2 text-[1.125rem] font-bold tracking-[-0.015em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-[40ch] text-[0.9375rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* B2B Scout Bridge */}
        <section
          aria-labelledby="b2b-bridge-heading"
          className="border-t border-[var(--sd-border)]"
        >
          <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8 lg:py-14">
            <div className="max-w-[58ch]">
              <h2
                id="b2b-bridge-heading"
                className="text-[1.5rem] font-bold tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                B2B Talent Radar
              </h2>
              <p className="mt-2 text-[1rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                Skip 5,000 AI resumes. Watch 30-second verified Skill Reels from opt-in
                Champions and send transparent double-opt-in Scout Intros.
              </p>
            </div>

            <Link
              href="/b2b/radar"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-[var(--sd-radius-sm)] border border-[var(--sd-border-strong)] bg-[var(--sd-surface)] px-5 text-[0.9375rem] font-semibold text-[var(--sd-ink)] transition-colors duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-ink)] hover:text-[var(--sd-bg)]"
            >
              Open Talent Radar
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--sd-border)] bg-[var(--sd-surface)]">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-6 text-[0.8125rem] text-[var(--sd-ink-subtle)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-[var(--sd-ink)]">SkillDuel</span>
            <span className="sd-tabular">skillduel.gg</span>
            <span>Subscription-only competition. Zero player cash wagers.</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/arena" className="hover:text-[var(--sd-ink)]">
              Arenas
            </Link>
            <Link href="/b2b/radar" className="hover:text-[var(--sd-ink)]">
              B2B Radar
            </Link>
            <Link href="/settings" className="hover:text-[var(--sd-ink)]">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
