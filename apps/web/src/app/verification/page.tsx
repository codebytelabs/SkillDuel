import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Cpu,
  KeyRound,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const VERIFICATION_DESCRIPTION =
  "Server-side deterministic verification, transparent integrity score deductions, Ed25519 Match Proof Receipts, and calibrated Ghost fallback.";

export const metadata: Metadata = {
  title: "How Verification & Integrity Work",
  description: VERIFICATION_DESCRIPTION,
  alternates: {
    canonical: "/verification",
  },
  openGraph: {
    title: "How Verification & Integrity Work | SkillDuel",
    description: VERIFICATION_DESCRIPTION,
    url: "https://skillduel.xyz/verification",
    type: "article",
    images: [
      {
        url: "/api/og/rank-card?demo=1",
        width: 1200,
        height: 630,
        alt: "SkillDuel Verification & Integrity Architecture",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "How Verification & Integrity Work | SkillDuel",
    description: VERIFICATION_DESCRIPTION,
    images: ["/api/og/rank-card?demo=1"],
  },
};

const VERIFICATION_BREADCRUMB_JSON_LD = {
  "@context": "https://schema.org",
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
      name: "Verification & Integrity",
      item: "https://skillduel.xyz/verification",
    },
  ],
};

const VERIFICATION_ARTICLE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "How Verification & Integrity Work",
  description: VERIFICATION_DESCRIPTION,
  url: "https://skillduel.xyz/verification",
  mainEntityOfPage: "https://skillduel.xyz/verification",
  datePublished: "2026-12-23",
  dateModified: "2026-12-23",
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
};

const INTEGRITY_DEDUCTIONS = [
  {
    signal: "Tab switches",
    deduction: "-0.04 each (capped -0.28)",
    notes: "Plus up to -0.16 if away from the arena tab for more than 5s.",
  },
  {
    signal: "Large pastes (>=80 chars)",
    deduction: "-0.22 base",
    notes: "Additional -0.08 if >=180 chars, and -0.16 if pasted within 5s of a tab switch.",
  },
  {
    signal: "Uniform bot cadence / superhuman typing (<18ms/key)",
    deduction: "-0.25 to -0.32",
    notes: "Detects synthetic keystroke bursts or unusually flat timing variance.",
  },
  {
    signal: "Solve below 2.5s floor",
    deduction: "-0.30",
    notes: "Flags instant submissions that finish faster than human reading and entry.",
  },
  {
    signal: "Missing arena telemetry",
    deduction: "-0.25",
    notes: "Applied when expected #skillduel-arena-root replay events are absent.",
  },
] as const;

export default function VerificationPage() {
  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <JsonLd data={VERIFICATION_BREADCRUMB_JSON_LD} />
      <JsonLd data={VERIFICATION_ARTICLE_JSON_LD} />
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[980px]">
          <header className="border-b border-[var(--sd-border)] pb-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Public Verification Architecture
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.6vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              How Verification &amp; Integrity Work
            </h1>
            <p className="mt-3 max-w-[68ch] text-[0.96875rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              SkillDuel ratings are designed to withstand scrutiny from both competitive players and engineering hiring teams. Every match moves through four transparent steps with zero hidden heuristics.
            </p>
          </header>

          <div className="mt-8 space-y-6">
            {/* Step 1: Zero Client Score Trust */}
            <section className="rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--sd-mint-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  Step 1
                </span>
                <span className="sd-tabular rounded-full border border-[var(--sd-mint-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
                  &lt;50ms local UX + authoritative server check
                </span>
              </div>
              <h2
                className="mt-4 text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Zero Client Score Trust
              </h2>
              <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                Browser WASM sandboxes (
                <code className="sd-tabular rounded bg-white/80 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  PGlite
                </code>{" "}
                for SQL and an isolated JS Worker for Bug Hunt) deliver instant{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">&lt;50ms</span> feedback
                while you iterate. Those local results are never trusted for rankings. Before any
                rating or receipt is written, our server re-executes and re-hashes every submission
                deterministically against canonical test cases.
              </p>
            </section>

            {/* Step 2: Transparent Integrity Score */}
            <section className="rounded-[24px] border border-[var(--sd-sky-border)] border-b-[4px] bg-[var(--sd-sky-bg)] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--sd-sky-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  Step 2
                </span>
                <span className="sd-tabular rounded-full border border-[var(--sd-sky-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
                  Range 0.00 to 1.00 · Rated Floor &gt;= 0.80
                </span>
              </div>
              <h2
                className="mt-4 text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Transparent Integrity Score
              </h2>
              <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                Each duel begins at{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">1.00</span>. Only
                clearly documented behavioral signals deduct points, measured strictly inside the
                active arena container.
              </p>

              <div className="mt-5 overflow-x-auto rounded-[18px] border border-[var(--sd-sky-border)] bg-white">
                <table className="w-full min-w-[560px] border-collapse text-left text-[0.875rem]">
                  <thead>
                    <tr className="border-b border-[var(--sd-sky-border)] bg-[#F5F9FF] text-[0.75rem] uppercase tracking-[0.04em] text-[var(--sd-sky-ink)]">
                      <th className="px-4 py-3 font-extrabold">Signal</th>
                      <th className="px-4 py-3 font-extrabold">Deduction</th>
                      <th className="px-4 py-3 font-extrabold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sd-border)]">
                    {INTEGRITY_DEDUCTIONS.map((row) => (
                      <tr key={row.signal}>
                        <td className="px-4 py-3.5 font-bold text-[var(--sd-ink)]">
                          {row.signal}
                        </td>
                        <td className="sd-tabular whitespace-nowrap px-4 py-3.5 font-bold text-[var(--sd-peach-ink)]">
                          {row.deduction}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--sd-ink-muted)]">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-[16px] border border-[var(--sd-butter-border)] bg-[var(--sd-butter-bg)] px-4 py-3.5 text-[0.875rem] leading-[1.55] text-[var(--sd-butter-ink)]">
                <strong>Calm first-flag policy:</strong> Any match scoring below{" "}
                <span className="sd-tabular font-bold">0.80</span> settles calmly as{" "}
                <strong>Unrated (0 Elo change)</strong> with the full deduction breakdown shown to
                the player. First flags never trigger automatic bans.
              </div>
            </section>

            {/* Step 3: Cryptographic Ed25519 Match Proof Receipts */}
            <section className="rounded-[24px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--sd-lavender-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-lavender-ink)]">
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Step 3
                </span>
                <span className="sd-tabular rounded-full border border-[var(--sd-lavender-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-lavender-ink)]">
                  Ed25519 (RFC 8032)
                </span>
              </div>
              <h2
                className="mt-4 text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Cryptographic Ed25519 Match Proof Receipts
              </h2>
              <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                When a duel settles, our server signs the canonical SHA-256 JSON payload using{" "}
                <code className="sd-tabular rounded bg-white/80 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  Ed25519
                </code>{" "}
                (RFC 8032). Anyone can independently verify a receipt at{" "}
                <code className="sd-tabular rounded bg-white/80 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                  /v/&lt;matchId&gt;
                </code>{" "}
                against our published SPKI public key without needing a SkillDuel account.
              </p>

              <div className="mt-4 rounded-[16px] border border-[var(--sd-lavender-border)] bg-white/90 px-4 py-3.5 text-[0.875rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                <strong className="text-[var(--sd-lavender-ink)]">Honest preview disclosure:</strong>{" "}
                Optional{" "}
                <code className="sd-tabular font-semibold text-[var(--sd-ink)]">@zekko/pq-sdk</code>{" "}
                hybrid{" "}
                <code className="sd-tabular font-semibold text-[var(--sd-ink)]">ML-DSA-65</code>{" "}
                co-signing is Developer Preview only. An independent cryptographic audit is pending,
                so <strong className="text-[var(--sd-ink)]">Ed25519</strong> remains the
                authoritative verification signature.
              </div>
            </section>

            {/* Step 4: Calibrated Ghost Fallback */}
            <section className="rounded-[24px] border border-[var(--sd-peach-border)] border-b-[4px] bg-[var(--sd-peach-bg)] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--sd-peach-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-peach-ink)]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Step 4
                </span>
                <span className="sd-tabular rounded-full border border-[var(--sd-peach-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-peach-ink)]">
                  +/-150 Elo · 8s Queue Cap
                </span>
              </div>
              <h2
                className="mt-4 text-[1.45rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Calibrated Ghost Fallback
              </h2>
              <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                Players should never stall in an empty lobby. Ghost opponents are always calibrated
                within{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">+/-150 Elo</span> of
                your ladder rating and are never disguised as live human players.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[16px] border border-[var(--sd-peach-border)] bg-white/90 px-4 py-3.5 text-[0.875rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                  <strong className="text-[var(--sd-peach-ink)]">Live Preview:</strong> Duels match
                  immediately against <strong className="text-[var(--sd-ink)]">Calibrated Ghost Benchmarks</strong>{" "}
                  calibrated within <span className="sd-tabular font-semibold">+/-150 Elo</span> so
                  every session starts right away with zero empty rooms.
                </div>
                <div className="rounded-[16px] border border-[var(--sd-peach-border)] bg-white/90 px-4 py-3.5 text-[0.875rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                  <strong className="text-[var(--sd-peach-ink)]">Live Multiplayer Rollout:</strong>{" "}
                  Real-time 1v1 WebSocket matchmaking on Colyseus searches within{" "}
                  <span className="sd-tabular font-semibold">+/-150 Elo</span> and falls back to
                  calibrated ghosts after{" "}
                  <span className="sd-tabular font-semibold">8 seconds</span>.
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/arena/bug-hunt"
                  className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] px-5 text-[0.875rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
                >
                  <span>Play a Verified Duel</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/privacy"
                  className="inline-flex h-11 items-center rounded-full border border-[var(--sd-peach-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-peach-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FFF8F5] active:translate-y-[1px] active:border-b-[2px]"
                >
                  Read Privacy Policy
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
