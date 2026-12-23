import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bug,
  Code2,
  Cpu,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const PAGE_URL = "https://skillduel.xyz/guides/bug-hunt";
const OG_IMAGE = "/api/og/rank-card?demo=1";

export const metadata: Metadata = {
  title: "JavaScript Bug Hunt Guide: Timed 3-Minute Debugging Duels",
  description:
    "Train production JavaScript debugging in 180-second 3-stage duels. Review boundary windows, state overwrites, interval merges, and isolated Worker verification.",
  alternates: {
    canonical: "/guides/bug-hunt",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: PAGE_URL,
    siteName: "SkillDuel",
    title: "JavaScript Bug Hunt Guide: Timed Debugging Duels",
    description:
      "Train production JavaScript debugging in 180-second 3-stage duels. Review boundary windows, state overwrites, interval merges, and isolated Worker verification.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "SkillDuel JavaScript Bug Hunt guide and verified receipt",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JavaScript Bug Hunt Guide: Timed Debugging Duels",
    description:
      "Train production JavaScript debugging in 180-second 3-stage duels. Review boundary windows, state overwrites, interval merges, and isolated Worker verification.",
    images: [OG_IMAGE],
  },
};

const jsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      headline: "JavaScript Bug Hunt Guide: Timed Debugging Duels",
      description:
        "Why debugging broken production JavaScript outperforms memorization drills, the core bug classes tested in 180-second 3-stage duels, isolated Worker watchdogs, and Ed25519 receipts.",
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
          name: "Bug Hunt Guide",
          item: PAGE_URL,
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: "JavaScript Bug Hunt Guide: Timed Debugging Duels",
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [".geo-answer-block"],
      },
    },
  ],
};

const BUG_CLASSES = [
  {
    category: "Off-by-one boundary windows",
    example: "Sliding Window Rate Limit",
    defect: "Using strict < instead of <= (or vice versa) when expiring timestamps at window edges.",
    fixPattern: "Test exact boundary values: t = now - windowMs, empty arrays, and limit = 0.",
  },
  {
    category: "Accumulator & state overwrites",
    example: "Cart Quantity Aggregation",
    defect: "Assigning map.set(id, item.qty) instead of adding to the existing running total.",
    fixPattern: "Accumulate with (map.get(id) ?? 0) + item.qty and verify repeated SKU entries.",
  },
  {
    category: "Unsorted interval merges",
    example: "Merge Overlapping Windows",
    defect: "Iterating over intervals in input order or failing to clone before calling sort().",
    fixPattern: "Sort by [start, end] ascending first, then merge when next[0] <= current[1].",
  },
  {
    category: "Recency & backoff edge guards",
    example: "LRU Cache Recency Refresh & Capped Exponential Backoff",
    defect: "Refreshing reads without moving keys to most-recent, or letting retry delays exceed maxDelay.",
    fixPattern: "Delete and re-insert on Map get(), and clamp with Math.min(maxDelay, base * 2 ** attempt).",
  },
] as const;

const BUG_EXAMPLE = `// Before: overwrites prior SKU count instead of aggregating
export function mergeCartQuantities(items) {
  const totals = new Map();
  for (const item of items) {
    totals.set(item.sku, item.qty);
  }
  return Object.fromEntries(totals);
}

// After: accumulates repeated SKUs deterministically
export function mergeCartQuantities(items) {
  const totals = new Map();
  for (const item of items) {
    totals.set(item.sku, (totals.get(item.sku) ?? 0) + item.qty);
  }
  return Object.fromEntries(totals);
}`;

export default function BugHuntGuidePage() {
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
              <li className="font-bold text-[var(--sd-ink)]">Bug Hunt Guide</li>
            </ol>
          </nav>

          <header className="border-b border-[var(--sd-border)] pb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              180s · 3 Stages · js-worker
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.8vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              JavaScript Bug Hunt Guide: Timed Debugging Duels
            </h1>
            <p className="geo-answer-block mt-4 max-w-[74ch] text-[1rem] leading-[1.68] text-[var(--sd-ink-muted)]">
              SkillDuel Bug Hunt is a 180-second, 3-stage JavaScript debugging duel designed to
              measure real production engineering instincts rather than memorized algorithm tricks.
              Each stage drops you into a concise, working-looking function containing a subtle
              defect common in live web services: off-by-one sliding window boundaries, accumulator
              overwrites, unsorted interval merges, missing LRU recency updates, or uncapped retry
              backoff. Patches run immediately inside an isolated browser Web Worker protected by a
              2-second watchdog so infinite loops terminate safely without freezing your active tab.
              Once submitted, the server re-executes your function against hidden deterministic
              checks, evaluates the scoped Integrity Score with a pre-deduction paste pause and a
              calm Unrated floor below 0.80, updates your independent OpenSkill Elo, and signs an
              Ed25519 Match Proof Receipt at{" "}
              <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1.5 py-0.5 text-[0.875rem] font-semibold text-[var(--sd-ink)]">
                /v/&lt;id&gt;
              </code>
              . All duels are $0 today in Live Preview and match immediately against a Calibrated
              Ghost within +/-150 Elo.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/bug-hunt"
                title="Start a 180-second JavaScript Bug Hunt duel"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#059669] border-b-[3px] bg-[#10B981] px-5 text-[0.875rem] font-extrabold text-[#06130E] transition-[background-color,color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#059669] hover:text-white active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Play Bug Hunt</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/verification"
                title="Inspect SkillDuel server verification and integrity deductions"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--sd-mint-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-mint-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-mint-bg)] active:translate-y-[1px] active:border-b-[2px]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>How Verification Works</span>
              </Link>
            </div>
          </header>

          {/* Why debugging beats memorizing */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6 sm:p-7">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-mint-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
              <Bug className="h-3.5 w-3.5" aria-hidden="true" />
              Signal Over Trivia
            </div>
            <h2
              className="mt-4 text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Why do debugging duels measure production engineering better than inversion tricks?
            </h2>
            <p className="mt-2.5 max-w-[72ch] text-[0.9375rem] leading-[1.64] text-[var(--sd-ink-muted)]">
              Day-to-day software engineering is rarely about writing a textbook tree inversion from
              a blank screen. Most high-impact incidents start with code that already passes happy
              path reviews yet breaks on duplicates, unsorted timestamps, exact boundary limits, or
              cache eviction order. Timed Bug Hunt rewards calm reading, minimal surgical diffs,
              and rapid edge-case isolation under a realistic 3-minute clock.
            </p>
          </section>

          {/* Core bug classes table */}
          <section aria-labelledby="bug-classes-heading" className="mt-10">
            <h2
              id="bug-classes-heading"
              className="text-[1.55rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Which JavaScript bug classes appear in 180-second duels?
            </h2>
            <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Each duel chains 3 independent modules drawn from SkillDuel&apos;s deterministic
              JavaScript bank. Recognizing the defect family within the first 10 seconds lets you
              patch cleanly and bank time for later stages.
            </p>

            <div className="mt-5 overflow-x-auto rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-[0.875rem]">
                <thead>
                  <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] text-[0.75rem] uppercase tracking-[0.04em] text-[var(--sd-ink-muted)]">
                    <th className="px-5 py-3.5 font-extrabold">Bug Class</th>
                    <th className="px-5 py-3.5 font-extrabold">Typical Defect</th>
                    <th className="px-5 py-3.5 font-extrabold">Fast Fix Pattern</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sd-border)]">
                  {BUG_CLASSES.map((row) => (
                    <tr key={row.category} className="align-top">
                      <td className="px-5 py-4">
                        <p className="font-extrabold text-[var(--sd-ink)]">{row.category}</p>
                        <p className="mt-1 text-[0.8125rem] text-[var(--sd-mint-ink)]">
                          Arena: {row.example}
                        </p>
                      </td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {row.defect}
                      </td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {row.fixPattern}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Code example */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
            <h2
              className="text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Concrete example: catching an accumulator overwrite
            </h2>
            <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Single-item tests pass on the broken version below, yet repeated SKUs silently lose
              their earlier counts. Spotting that state overwrite early turns a 60-second debug into
              a 12-second fix.
            </p>
            <div className="mt-4 overflow-x-auto rounded-[18px] border border-[#2C303A] bg-[#16181D] p-5 text-[0.84375rem] leading-[1.6] text-[#F3F4F6]">
              <pre className="sd-tabular m-0">
                <code>{BUG_EXAMPLE}</code>
              </pre>
            </div>
          </section>

          {/* Worker isolation & Ed25519 */}
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-[24px] border border-[var(--sd-sky-border)] border-b-[4px] bg-[var(--sd-sky-bg)] p-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-sky-border)] bg-white text-[var(--sd-sky-ink)]">
                <Cpu className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.28rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                How do isolated Workers and 2-second watchdogs protect runs?
              </h2>
              <p className="mt-2 text-[0.9rem] leading-[1.62] text-[var(--sd-ink-muted)]">
                Your JavaScript edits execute inside a sandboxed Web Worker separated from the page
                DOM and session credentials. A strict{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">2-second</span> watchdog
                terminates accidental infinite loops or runaway allocations cleanly, letting you
                adjust your patch without losing your match timer or browser tab.
              </p>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-lavender-border)] bg-white text-[var(--sd-lavender-ink)]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.28rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                What proves a Bug Hunt result was not forged?
              </h2>
              <p className="mt-2 text-[0.9rem] leading-[1.62] text-[var(--sd-ink-muted)]">
                The client never submits a pass/fail score. On completion, the server re-runs your
                patch against canonical tests, scores integrity from scoped{" "}
                <code className="sd-tabular text-[0.8125rem]">rrweb</code> telemetry (with a calm
                Unrated floor at{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">0.80</span>), and signs
                an Ed25519 receipt at{" "}
                <code className="sd-tabular text-[0.8125rem]">/v/&lt;id&gt;</code>. Optional{" "}
                <code className="sd-tabular text-[0.8125rem]">@zekko/pq-sdk</code> ML-DSA-65
                signing remains Developer Preview (audit pending).
              </p>
            </section>
          </div>

          {/* CTA + cross-links */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
            <h2
              className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Start a calibrated Bug Hunt duel
            </h2>
            <p className="mt-2 max-w-[66ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Match instantly against a Calibrated Ghost within +/-150 Elo during Live Preview for
              $0 today, or read our SQL Speedrun and AI vs Real guides.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/bug-hunt"
                title="Enter the SkillDuel JavaScript Bug Hunt arena"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#059669] border-b-[3px] bg-[#10B981] px-5 text-[0.875rem] font-extrabold text-[#06130E] transition-[background-color,color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#059669] hover:text-white active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Enter Bug Hunt</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/guides/sql-speedrun"
                title="Read the SQL Speedrun PostgreSQL WASM guide"
                className="inline-flex h-11 items-center rounded-full border border-[var(--sd-sky-border)] border-b-[3px] bg-[var(--sd-sky-bg)] px-4 text-[0.875rem] font-bold text-[var(--sd-sky-ink)] transition-colors hover:bg-white"
              >
                SQL Speedrun Guide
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
