import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  Eye,
  KeyRound,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const PAGE_URL = "https://skillduel.xyz/compare";
const OG_IMAGE = "/api/og/rank-card?demo=1";

export const metadata: Metadata = {
  title: "SkillDuel vs LeetCode & HackerRank: 3-Min Verified Duels",
  description:
    "Compare SkillDuel against algorithm practice sites and long take-home tests across duration, browser WASM execution, paste-pause anti-cheat, and Ed25519 proof.",
  alternates: {
    canonical: "/compare",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: PAGE_URL,
    siteName: "SkillDuel",
    title: "SkillDuel vs LeetCode and HackerRank: 3-Minute Verified Duels",
    description:
      "Compare SkillDuel against algorithm practice sites and long take-home tests across duration, browser WASM execution, paste-pause anti-cheat, and Ed25519 proof.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "SkillDuel vs LeetCode and HackerRank comparison card",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SkillDuel vs LeetCode and HackerRank: 3-Minute Verified Duels",
    description:
      "Compare SkillDuel against algorithm practice sites and long take-home tests across duration, browser WASM execution, paste-pause anti-cheat, and Ed25519 proof.",
    images: [OG_IMAGE],
  },
};

const jsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      headline: "SkillDuel vs LeetCode and HackerRank: 3-Minute Verified Duels",
      description:
        "A side-by-side comparison of SkillDuel, algorithm practice platforms, and long take-home coding assessments across duration, runtime isolation, cheat resistance, cryptographic proof receipts, candidate privacy, and current cost.",
      datePublished: "2026-12-23",
      dateModified: "2026-12-23",
      inLanguage: "en-US",
      image: `https://skillduel.xyz${OG_IMAGE}`,
      author: {
        "@type": "Organization",
        name: "Codebyte Labs",
        url: "https://codebytelabs.com",
      },
      publisher: {
        "@type": "Organization",
        name: "Codebyte Labs",
        url: "https://codebytelabs.com",
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": PAGE_URL,
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://skillduel.xyz",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Compare",
          item: PAGE_URL,
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: "SkillDuel vs LeetCode and HackerRank: 3-Minute Verified Duels",
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [".geo-answer-block"],
      },
    },
  ],
};

const COMPARISON_ROWS = [
  {
    dimension: "Session Duration",
    skillduel:
      "3 minutes (180s for Bug Hunt and SQL Speedrun across 3 stages; 120s for AI vs Real across 10 rounds).",
    algorithmPractice:
      "Open-ended solo sessions. Individual drills often span 20 to 60 minutes without head-to-head pacing.",
    takeHome:
      "45 to 180 minutes per test invitation, often scheduled as a multi-hour take-home or proctored block.",
  },
  {
    dimension: "Runtime & Execution",
    skillduel:
      "Browser PGlite WASM for SQL, isolated JS Worker with 2-second watchdog for Bug Hunt, plus authoritative server re-verification.",
    algorithmPractice:
      "Remote code runner containers that evaluate submitted functions against fixed input/output test suites.",
    takeHome:
      "Browser IDE or local repo clone submitted to remote CI runners after completing the assessment window.",
  },
  {
    dimension: "Cheat Resistance",
    skillduel:
      "Pre-deduction paste pause before scoring penalties, scoped rrweb Integrity Score (>= 0.80 rated floor), and zero client score trust.",
    algorithmPractice:
      "Self-reported solo practice with no standard behavioral integrity ledger attached to solved counts.",
    takeHome:
      "Relies heavily on full-screen locking, webcam proctoring, or post-hoc plagiarism checks that add friction.",
  },
  {
    dimension: "Proof Artifact",
    skillduel:
      "Publicly verifiable Ed25519 (RFC 8032) Match Proof Receipt at /v/<id> with canonical SHA-256 payload digest.",
    algorithmPractice:
      "Mutable profile badge counts and submission streak graphs that do not carry cryptographic signatures.",
    takeHome:
      "Private PDF or vendor dashboard score locked behind a single recruiter portal and not portable.",
  },
  {
    dimension: "Candidate Privacy",
    skillduel:
      "Default-off double-opt-in Scout profile. Companies share upfront compensation bands before requesting an introduction.",
    algorithmPractice:
      "Public handles and solved histories; separate job boards require manual resume uploads and applications.",
    takeHome:
      "One-way candidate screening with automated rejection emails and limited visibility into rubric feedback.",
  },
  {
    dimension: "Cost Today",
    skillduel:
      "$0 during Free Live Preview across all 3 arenas. Planned B2C Pro is subscription-only with zero player cash wagers.",
    algorithmPractice:
      "Freemium access with paid annual or monthly subscriptions for locked question banks and editorial hints.",
    takeHome:
      "Employer-paid licensing contracts; candidates pay $0 directly yet invest significant unpaid screening time.",
  },
] as const;

const ARENA_CARDS = [
  {
    href: "/arena/bug-hunt",
    guideHref: "/guides/bug-hunt",
    title: "Bug Hunt",
    meta: "180s · 3 Stages · js-worker",
    summary:
      "Diagnose boundary checks, state overwrites, and interval sorting bugs in production-shaped JavaScript.",
    cta: "Launch Bug Hunt",
    cardClass: "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)]",
    pillClass: "border-[var(--sd-mint-border)] bg-white text-[var(--sd-mint-ink)]",
    btnClass:
      "border-[#059669] bg-[#10B981] text-[#06130E] hover:bg-[#059669] hover:text-white",
    icon: "bug" as const,
  },
  {
    href: "/arena/sql-speedrun",
    guideHref: "/guides/sql-speedrun",
    title: "SQL Speedrun",
    meta: "180s · 3 Stages · pglite-wasm",
    summary:
      "Run real PostgreSQL queries in browser WASM with deterministic canonical row hashing on the server.",
    cta: "Launch SQL Speedrun",
    cardClass: "border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)]",
    pillClass: "border-[var(--sd-sky-border)] bg-white text-[var(--sd-sky-ink)]",
    btnClass: "border-[#1D4ED8] bg-[#2563EB] text-white hover:bg-[#1D4ED8]",
    icon: "sql" as const,
  },
  {
    href: "/arena/ai-vs-real",
    guideHref: "/guides/ai-vs-real",
    title: "AI vs Real Forensics",
    meta: "120s · 10 Rounds · 12s/round",
    summary:
      "Inspect lighting, reflections, signage, spectrograms, and commit claims with server-authoritative verdicts.",
    cta: "Launch AI vs Real",
    cardClass: "border-[var(--sd-peach-border)] bg-[var(--sd-peach-bg)]",
    pillClass: "border-[var(--sd-peach-border)] bg-white text-[var(--sd-peach-ink)]",
    btnClass: "border-[#C23B15] bg-[#FF5A2C] text-[#1C1917] hover:bg-[#FF7047]",
    icon: "eye" as const,
  },
] as const;

function ArenaIcon({ kind }: { kind: "bug" | "sql" | "eye" }) {
  if (kind === "sql") return <Database className="h-5 w-5" aria-hidden="true" />;
  if (kind === "bug") return <Code2 className="h-5 w-5" aria-hidden="true" />;
  return <Eye className="h-5 w-5" aria-hidden="true" />;
}

export default function ComparePage() {
  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <JsonLd data={jsonLd} />
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[1040px]">
          <nav aria-label="Breadcrumb" className="mb-5 text-[0.8125rem] text-[var(--sd-ink-muted)]">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link
                  href="/"
                  title="Return to SkillDuel home page"
                  className="font-semibold transition-colors hover:text-[var(--sd-ink)]"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-bold text-[var(--sd-ink)]">Compare</li>
            </ol>
          </nav>

          <header className="border-b border-[var(--sd-border)] pb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              Platform Comparison · Live Preview
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.8vw,3rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SkillDuel vs LeetCode and HackerRank: 3-Minute Verified Duels
            </h1>
            <p className="geo-answer-block mt-4 max-w-[74ch] text-[1rem] leading-[1.68] text-[var(--sd-ink-muted)]">
              SkillDuel is a competitive skill arena built as a fast, portable alternative to
              memorization-heavy algorithm practice platforms and multi-hour take-home coding
              assessments. Instead of asking developers to grind isolated puzzles or spend an entire
              evening on a private screening portal, SkillDuel runs structured 3-minute duels (180
              seconds for Bug Hunt and SQL Speedrun across 3 stages, and 120 seconds for AI vs Real
              Forensics across 10 rounds). Local browser sandboxes give instant feedback under 50
              milliseconds, then the server deterministically re-verifies every output before
              updating independent OpenSkill ratings or minting a public Ed25519 Match Proof Receipt
              at{" "}
              <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1.5 py-0.5 text-[0.875rem] font-semibold text-[var(--sd-ink)]">
                /v/&lt;id&gt;
              </code>
              . Integrity checks stay scoped strictly to the arena container with a pre-deduction
              paste pause and a calm Unrated threshold below 0.80. Every arena is $0 today during
              Live Preview, with calibrated Ghost matching within +/-150 Elo so sessions start right
              away with zero empty queues.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/bug-hunt"
                title="Play a 3-minute Bug Hunt duel on SkillDuel"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] px-5 text-[0.875rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Play a 3-Min Duel</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/verification"
                title="Read how SkillDuel server verification and integrity scoring work"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--sd-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-surface-sunk)] active:translate-y-[1px] active:border-b-[2px]"
              >
                <ShieldCheck className="h-4 w-4 text-[var(--sd-verified)]" aria-hidden="true" />
                <span>Inspect Verification</span>
              </Link>
            </div>
          </header>

          {/* Comparison Table */}
          <section aria-labelledby="comparison-table-heading" className="mt-10">
            <h2
              id="comparison-table-heading"
              className="text-[1.55rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              How does SkillDuel compare to LeetCode and HackerRank?
            </h2>
            <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Each platform optimizes for a different workflow. Algorithm sites reward solo pattern
              repetition, and take-home platforms gate one employer interview. SkillDuel produces
              short, replay-verified, portable skill receipts built for repeated calibration.
            </p>

            <div className="mt-5 overflow-x-auto rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white">
              <table className="w-full min-w-[760px] border-collapse text-left text-[0.875rem]">
                <thead>
                  <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] text-[0.75rem] uppercase tracking-[0.04em] text-[var(--sd-ink-muted)]">
                    <th className="w-[18%] px-5 py-4 font-extrabold text-[var(--sd-ink)]">
                      Dimension
                    </th>
                    <th className="w-[30%] bg-[var(--sd-mint-bg)] px-5 py-4 font-extrabold text-[var(--sd-mint-ink)]">
                      SkillDuel (Live Preview)
                    </th>
                    <th className="w-[26%] px-5 py-4 font-extrabold">
                      Algorithm Practice Platforms (LeetCode)
                    </th>
                    <th className="w-[26%] px-5 py-4 font-extrabold">
                      Long Take-Home Assessments (HackerRank / Codility)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sd-border)]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.dimension} className="align-top">
                      <th
                        scope="row"
                        className="px-5 py-4 font-extrabold text-[var(--sd-ink)]"
                      >
                        {row.dimension}
                      </th>
                      <td className="bg-[#F6FCF9] px-5 py-4 font-medium leading-[1.55] text-[var(--sd-ink)]">
                        {row.skillduel}
                      </td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {row.algorithmPractice}
                      </td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {row.takeHome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Question-based editorial sections */}
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-peach-border)] bg-[var(--sd-peach-bg)] text-[var(--sd-peach-ink)]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Why choose a 3-minute coding duel over a 90-minute test?
              </h2>
              <p className="mt-2.5 text-[0.9375rem] leading-[1.64] text-[var(--sd-ink-muted)]">
                Short duels remove scheduling overhead and test decision speed on realistic failure
                modes rather than endurance. In{" "}
                <Link
                  href="/guides/bug-hunt"
                  title="Read the JavaScript Bug Hunt guide"
                  className="font-semibold text-[var(--sd-accent-text)] underline decoration-[var(--sd-peach-border)] underline-offset-2 hover:text-[var(--sd-ink)]"
                >
                  Bug Hunt
                </Link>
                , you patch broken rate limiters, interval merges, and cache eviction paths inside
                an isolated worker. In{" "}
                <Link
                  href="/guides/sql-speedrun"
                  title="Read the SQL Speedrun PostgreSQL WASM guide"
                  className="font-semibold text-[var(--sd-accent-text)] underline decoration-[var(--sd-peach-border)] underline-offset-2 hover:text-[var(--sd-ink)]"
                >
                  SQL Speedrun
                </Link>
                , you write PostgreSQL queries against live in-browser tables. Because matches take
                120 to 180 seconds, players can finish multiple calibrated runs in one sitting
                instead of repeating a single high-anxiety take-home.
              </p>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-[var(--sd-lavender-ink)]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                How does anti-cheat verification work without intrusive proctoring?
              </h2>
              <p className="mt-2.5 text-[0.9375rem] leading-[1.64] text-[var(--sd-ink-muted)]">
                SkillDuel never asks for webcam access or full-screen OS locks. Integrity checks run
                strictly inside the{" "}
                <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  #skillduel-arena-root
                </code>{" "}
                container using scoped{" "}
                <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  rrweb
                </code>{" "}
                telemetry, tab-focus tracking, typing cadence checks, and a pre-deduction paste
                pause before any large paste triggers an Integrity Score penalty. Matches below{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">0.80</span> settle
                calmly as Unrated with zero Elo impact. Optional{" "}
                <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  @zekko/pq-sdk
                </code>{" "}
                ML-DSA-65 co-signing is available as a Developer Preview (independent audit pending),
                so Ed25519 remains the authoritative signature.
              </p>
            </section>
          </div>

          <section className="mt-6 rounded-[24px] border border-[var(--sd-butter-border)] border-b-[4px] bg-[var(--sd-butter-bg)] p-6 sm:p-7">
            <h2
              className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              When should you still use LeetCode, HackerRank, or SkillDuel?
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <li className="rounded-[18px] border border-[var(--sd-butter-border)] bg-white p-4 text-[0.875rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                <p className="flex items-center gap-1.5 font-extrabold text-[var(--sd-ink)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--sd-verified)]" aria-hidden="true" />
                  Use SkillDuel when:
                </p>
                <p className="mt-1.5">
                  You want fast 3-minute debugging, SQL, or AI forensics calibration with a signed
                  receipt you own and default-off Scout privacy.
                </p>
              </li>
              <li className="rounded-[18px] border border-[var(--sd-butter-border)] bg-white p-4 text-[0.875rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                <p className="font-extrabold text-[var(--sd-ink)]">Use algorithm practice when:</p>
                <p className="mt-1.5">
                  You are studying graph theory, dynamic programming templates, or whiteboard data
                  structures in untimed solo sessions.
                </p>
              </li>
              <li className="rounded-[18px] border border-[var(--sd-butter-border)] bg-white p-4 text-[0.875rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                <p className="font-extrabold text-[var(--sd-ink)]">Use take-home projects when:</p>
                <p className="mt-1.5">
                  A late-stage hiring loop specifically wants to evaluate multi-file repository design
                  or long-form architecture documentation.
                </p>
              </li>
            </ul>
          </section>

          {/* 3 Arena CTAs */}
          <section aria-labelledby="try-arenas-heading" className="mt-10">
            <h2
              id="try-arenas-heading"
              className="text-[1.55rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Test all 3 SkillDuel arenas for $0 today
            </h2>
            <p className="mt-2 max-w-[68ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Every arena runs in Live Preview against Calibrated Ghost Benchmarks within +/-150
              Elo and issues an Ed25519 Match Proof Receipt when verified. In live multiplayer
              rollout, WebSocket matchmaking falls back to a calibrated ghost after 8 seconds so no
              queue sits empty.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {ARENA_CARDS.map((arena) => (
                <article
                  key={arena.href}
                  className={`flex flex-col justify-between rounded-[24px] border border-b-[4px] p-6 ${arena.cardClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border ${arena.pillClass}`}
                      >
                        <ArenaIcon kind={arena.icon} />
                      </span>
                      <span
                        className={`sd-tabular rounded-full border px-2.5 py-1 text-[0.6875rem] font-bold ${arena.pillClass}`}
                      >
                        {arena.meta}
                      </span>
                    </div>
                    <h3
                      className="mt-4 text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      {arena.title}
                    </h3>
                    <p className="mt-2 text-[0.875rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                      {arena.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-2">
                    <Link
                      href={arena.href}
                      title={`${arena.cta} on SkillDuel`}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-b-[3px] px-4 text-[0.875rem] font-extrabold transition-[background-color,color,transform] duration-[var(--sd-dur-fast)] active:translate-y-[1px] active:border-b-[2px] ${arena.btnClass}`}
                    >
                      <span>{arena.cta}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      href={arena.guideHref}
                      title={`Read the ${arena.title} strategy guide`}
                      className="inline-flex h-9 items-center justify-center rounded-full text-[0.8125rem] font-bold text-[var(--sd-ink-muted)] underline decoration-[var(--sd-border)] underline-offset-2 transition-colors hover:text-[var(--sd-ink)]"
                    >
                      Read {arena.title} Guide
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
