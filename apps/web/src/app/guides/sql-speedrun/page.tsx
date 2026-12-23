import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Cpu,
  Database,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const PAGE_URL = "https://skillduel.xyz/guides/sql-speedrun";
const OG_IMAGE = "/api/og/rank-card?demo=1";

export const metadata: Metadata = {
  title: "SQL Speedrun Guide: Timed PostgreSQL Practice in WASM",
  description:
    "Master 180-second PostgreSQL duels in browser PGlite WASM. Learn the 3 timed stage archetypes, canonical row hashing, and Ed25519 SQL receipt verification.",
  alternates: {
    canonical: "/guides/sql-speedrun",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: PAGE_URL,
    siteName: "SkillDuel",
    title: "SQL Speedrun Guide: Timed PostgreSQL Practice in Browser WASM",
    description:
      "Master 180-second PostgreSQL duels in browser PGlite WASM. Learn the 3 timed stage archetypes, canonical row hashing, and Ed25519 SQL receipt verification.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "SkillDuel SQL Speedrun guide and verified calibration slip",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SQL Speedrun Guide: Timed PostgreSQL Practice in Browser WASM",
    description:
      "Master 180-second PostgreSQL duels in browser PGlite WASM. Learn the 3 timed stage archetypes, canonical row hashing, and Ed25519 SQL receipt verification.",
    images: [OG_IMAGE],
  },
};

const jsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      headline: "SQL Speedrun Guide: Timed PostgreSQL Practice in Browser WASM",
      description:
        "How SkillDuel runs PostgreSQL 16 via PGlite WASM in under 50ms, the 3 timed SQL stage archetypes, canonical row hashing, and server-verified Ed25519 SQL Calibration Slips.",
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
          name: "SQL Speedrun Guide",
          item: PAGE_URL,
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: "SQL Speedrun Guide: Timed PostgreSQL Practice in Browser WASM",
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [".geo-answer-block"],
      },
    },
  ],
};

const STAGE_ARCHETYPES = [
  {
    stage: "Stage 1",
    archetype: "Aggregations & Tie-Breaking",
    example: "Top 3 Paid Customers",
    focus:
      "Filter status predicates before grouping, cast sums explicitly (SUM(...)::int), and apply deterministic ORDER BY tie-breakers.",
    pitfall: "Forgetting WHERE o.status = 'paid' before SUM or omitting secondary ASC sort keys.",
  },
  {
    stage: "Stage 2",
    archetype: "Window Functions & Latest-Row Selection",
    example: "Latest Quote Per Symbol & Consecutive Active Days",
    focus:
      "Select the most recent row per partition using DISTINCT ON, ROW_NUMBER(), or self-joins over DATE + INTERVAL '1 day'.",
    pitfall: "Returning duplicate timestamps or mixing GROUP BY with non-aggregated columns.",
  },
  {
    stage: "Stage 3",
    archetype: "Anti-Joins & Missing-Row Audits",
    example: "Accounts Missing Invoices & Department Top Salary",
    focus:
      "Spot absent child rows cleanly with LEFT JOIN ... WHERE child.id IS NULL or NOT EXISTS, and rank safely inside partitions.",
    pitfall: "Using NOT IN against nullable columns, which silently drops every result row.",
  },
] as const;

const EXAMPLE_SQL = `SELECT c.name, SUM(o.amount_cents)::int AS total_cents
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY total_cents DESC, c.name ASC
LIMIT 3;`;

export default function SqlSpeedrunGuidePage() {
  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <JsonLd data={jsonLd} />
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[980px]">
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
              <li>
                <Link
                  href="/compare"
                  title="Compare SkillDuel with LeetCode and HackerRank"
                  className="font-semibold transition-colors hover:text-[var(--sd-ink)]"
                >
                  Compare
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-bold text-[var(--sd-ink)]">SQL Speedrun Guide</li>
            </ol>
          </nav>

          <header className="border-b border-[var(--sd-border)] pb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              180s · 3 Stages · pglite-wasm
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.8vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SQL Speedrun Guide: Timed PostgreSQL Practice in Browser WASM
            </h1>
            <p className="geo-answer-block mt-4 max-w-[74ch] text-[1rem] leading-[1.68] text-[var(--sd-ink-muted)]">
              SkillDuel SQL Speedrun is a 180-second, 3-stage PostgreSQL challenge that executes
              directly inside your browser via PGlite WebAssembly. Because PostgreSQL 16 runs
              locally in memory, every test query returns rows and column mismatches in under 50
              milliseconds without remote container cold starts, database provisioning, or queue
              delays. Players face three practical production archetypes: aggregations with
              deterministic tie-breaking, window functions and latest-row selection, and anti-joins
              for missing-row audits. Local WASM results power rapid iteration only; before updating
              your independent OpenSkill SQL rating, the SkillDuel server re-executes your submitted
              query against clean fixtures, computes a canonical SHA-256 hash over column names and
              ordered rows, checks the scoped Integrity Score with a pre-deduction paste pause, and
              signs a public Ed25519 SQL Calibration Slip at{" "}
              <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1.5 py-0.5 text-[0.875rem] font-semibold text-[var(--sd-ink)]">
                /v/&lt;id&gt;
              </code>
              . Every duel is $0 today during Live Preview and pairs immediately against a
              Calibrated Ghost within +/-150 Elo.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/sql-speedrun"
                title="Start a 180-second SQL Speedrun duel in PGlite WASM"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#1D4ED8] border-b-[3px] bg-[#2563EB] px-5 text-[0.875rem] font-extrabold text-white transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#1D4ED8] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Play SQL Speedrun</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/verification"
                title="Read how SkillDuel verifies SQL results and signs receipts"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--sd-sky-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-sky-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-sky-bg)] active:translate-y-[1px] active:border-b-[2px]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>How Verification Works</span>
              </Link>
            </div>
          </header>

          {/* How PGlite WASM works */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-sky-border)] border-b-[4px] bg-[var(--sd-sky-bg)] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-sky-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                In-Browser PostgreSQL 16
              </span>
              <span className="sd-tabular rounded-full border border-[var(--sd-sky-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
                &lt;50ms feedback · zero server trust
              </span>
            </div>
            <h2
              className="mt-4 text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Why does SkillDuel run PostgreSQL 16 in PGlite WASM?
            </h2>
            <p className="mt-2.5 max-w-[72ch] text-[0.9375rem] leading-[1.64] text-[var(--sd-ink-muted)]">
              SQL interviews often fail candidates on dialect quirks rather than query logic.
              Because PGlite compiles PostgreSQL 16 directly to WebAssembly, operators like{" "}
              <code className="sd-tabular rounded bg-white/85 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                ::int
              </code>{" "}
              casts,{" "}
              <code className="sd-tabular rounded bg-white/85 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                INTERVAL &apos;1 day&apos;
              </code>{" "}
              date arithmetic,{" "}
              <code className="sd-tabular rounded bg-white/85 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                DISTINCT ON
              </code>
              , and CTE window clauses behave identically to a production Postgres instance. Every
              edit executes locally in{" "}
              <span className="sd-tabular font-bold text-[var(--sd-ink)]">&lt;50ms</span>, keeping
              a 180-second duel responsive down to the final second.
            </p>
          </section>

          {/* 3 Stage Archetypes */}
          <section aria-labelledby="stage-archetypes-heading" className="mt-10">
            <h2
              id="stage-archetypes-heading"
              className="text-[1.55rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              What are the 3 timed SQL Speedrun stage archetypes?
            </h2>
            <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Each match presents 3 progressive queries drawn from SkillDuel&apos;s normalized
              PostgreSQL challenge bank. Speed matters, yet exact column names, types, and row
              ordering are mandatory to pass deterministic verification.
            </p>

            <div className="mt-5 overflow-x-auto rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-[0.875rem]">
                <thead>
                  <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] text-[0.75rem] uppercase tracking-[0.04em] text-[var(--sd-ink-muted)]">
                    <th className="px-5 py-3.5 font-extrabold">Stage</th>
                    <th className="px-5 py-3.5 font-extrabold">Archetype &amp; Example</th>
                    <th className="px-5 py-3.5 font-extrabold">Core Skill Tested</th>
                    <th className="px-5 py-3.5 font-extrabold">Common Mistake</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sd-border)]">
                  {STAGE_ARCHETYPES.map((item) => (
                    <tr key={item.stage} className="align-top">
                      <td className="sd-tabular whitespace-nowrap px-5 py-4 font-extrabold text-[var(--sd-sky-ink)]">
                        {item.stage}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-[var(--sd-ink)]">{item.archetype}</p>
                        <p className="mt-1 text-[0.8125rem] text-[var(--sd-ink-subtle)]">
                          Example: {item.example}
                        </p>
                      </td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {item.focus}
                      </td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {item.pitfall}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Concrete SQL Example */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
            <h2
              className="text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Concrete example: Top 3 Paid Customers
            </h2>
            <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              In Stage 1 style puzzles, you receive normalized{" "}
              <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                customers
              </code>{" "}
              and{" "}
              <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                orders
              </code>{" "}
              tables containing both <code className="sd-tabular text-[0.8125rem]">paid</code> and{" "}
              <code className="sd-tabular text-[0.8125rem]">refunded</code> rows. Returning the
              expected canonical hash requires filtering before aggregation, casting to{" "}
              <code className="sd-tabular text-[0.8125rem]">int</code>, and breaking ties by{" "}
              <code className="sd-tabular text-[0.8125rem]">name ASC</code>.
            </p>
            <div className="mt-4 overflow-x-auto rounded-[18px] border border-[#2C303A] bg-[#16181D] p-5 text-[0.84375rem] leading-[1.6] text-[#F3F4F6]">
              <pre className="sd-tabular m-0">
                <code>{EXAMPLE_SQL}</code>
              </pre>
            </div>
            <p className="mt-3 text-[0.8125rem] text-[var(--sd-ink-subtle)]">
              Expected columns: <code className="sd-tabular font-semibold">name, total_cents</code>{" "}
              · Expected rows: Ada (20000), Alan (15000), Linus (5000).
            </p>
          </section>

          {/* Canonical hashing & Ed25519 */}
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-[24px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-lavender-border)] bg-white text-[var(--sd-lavender-ink)]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.28rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                How does canonical row hashing sign your receipt?
              </h2>
              <p className="mt-2 text-[0.9rem] leading-[1.62] text-[var(--sd-ink-muted)]">
                When you finish or the 180-second timer ends, the server re-runs your submitted SQL
                against clean seeded fixtures, normalizes column order and values into a canonical
                SHA-256 payload, and signs it with Ed25519 (RFC 8032). Anyone can audit the
                resulting SQL Calibration Slip at{" "}
                <code className="sd-tabular rounded bg-white/85 px-1 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  /v/&lt;id&gt;
                </code>
                . Optional <code className="sd-tabular text-[0.8125rem]">@zekko/pq-sdk</code>{" "}
                ML-DSA-65 co-signing stays labeled Developer Preview (independent audit pending).
              </p>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-mint-border)] bg-white text-[var(--sd-mint-ink)]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.28rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                How do integrity checks and Ghost matching behave?
              </h2>
              <p className="mt-2 text-[0.9rem] leading-[1.62] text-[var(--sd-ink-muted)]">
                Your duel starts at an Integrity Score of{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">1.00</span>. A
                pre-deduction paste pause warns you before large pastes deduct points, and matches
                below <span className="sd-tabular font-bold text-[var(--sd-ink)]">0.80</span> settle
                calmly as Unrated. During Live Preview, you race a Calibrated Ghost calibrated
                within +/-150 Elo immediately with zero empty lobbies.
              </p>
            </section>
          </div>

          {/* Cross links + CTA */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
            <h2
              className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Ready to benchmark your PostgreSQL speed?
            </h2>
            <p className="mt-2 max-w-[66ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Enter the SQL Speedrun arena for $0 today, or explore our other timed arena guides to
              sharpen debugging and AI forensics under pressure.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/sql-speedrun"
                title="Enter the SkillDuel SQL Speedrun arena now"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#1D4ED8] border-b-[3px] bg-[#2563EB] px-5 text-[0.875rem] font-extrabold text-white transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#1D4ED8] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Enter SQL Speedrun</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/guides/bug-hunt"
                title="Read the JavaScript Bug Hunt timed debugging guide"
                className="inline-flex h-11 items-center rounded-full border border-[var(--sd-mint-border)] border-b-[3px] bg-[var(--sd-mint-bg)] px-4 text-[0.875rem] font-bold text-[var(--sd-mint-ink)] transition-colors hover:bg-white"
              >
                Bug Hunt Guide
              </Link>
              <Link
                href="/guides/ai-vs-real"
                title="Read the AI vs Real Forensics guide"
                className="inline-flex h-11 items-center rounded-full border border-[var(--sd-peach-border)] border-b-[3px] bg-[var(--sd-peach-bg)] px-4 text-[0.875rem] font-bold text-[var(--sd-peach-ink)] transition-colors hover:bg-white"
              >
                AI vs Real Guide
              </Link>
              <Link
                href="/compare"
                title="Compare SkillDuel vs LeetCode and HackerRank"
                className="inline-flex h-11 items-center rounded-full border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface-sunk)] px-4 text-[0.875rem] font-bold text-[var(--sd-ink)] transition-colors hover:bg-white"
              >
                Compare Platforms
              </Link>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
