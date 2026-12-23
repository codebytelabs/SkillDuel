import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Eye,
  KeyRound,
  Lock,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const PAGE_URL = "https://skillduel.xyz/guides/ai-vs-real";
const OG_IMAGE = "/api/og/rank-card?demo=1";

export const metadata: Metadata = {
  title: "AI vs Real Forensics Guide: Spot Synthetic Media Fast",
  description:
    "Learn to spot AI-generated media in 12 seconds across 10 timed rounds. Check specular reflections, signage kerning, perspective, audio cutoffs, and commits.",
  alternates: {
    canonical: "/guides/ai-vs-real",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: PAGE_URL,
    siteName: "SkillDuel",
    title: "AI vs Real Forensics Guide: Spot Synthetic Media in 12 Seconds",
    description:
      "Learn to spot AI-generated media in 12 seconds across 10 timed rounds. Check specular reflections, signage kerning, perspective, audio cutoffs, and commits.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "SkillDuel AI vs Real Forensics guide and calibration slip",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI vs Real Forensics Guide: Spot Synthetic Media in 12 Seconds",
    description:
      "Learn to spot AI-generated media in 12 seconds across 10 timed rounds. Check specular reflections, signage kerning, perspective, audio cutoffs, and commits.",
    images: [OG_IMAGE],
  },
};

const jsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      headline: "AI vs Real Forensics Guide: Spot Synthetic Media in 12 Seconds",
      description:
        "How SkillDuel structures 10-round 120-second AI vs Real Forensics duels, 5 rapid inspection checks, server-authoritative scoring with zero answer keys on the client, and Ed25519 receipts.",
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
          name: "AI vs Real Forensics Guide",
          item: PAGE_URL,
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: "AI vs Real Forensics Guide: Spot Synthetic Media in 12 Seconds",
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [".geo-answer-block"],
      },
    },
  ],
};

const FORENSIC_CHECKS = [
  {
    step: "Check 1",
    signal: "Specular highlight consistency",
    where: "Glass panels, server racks, hardware dials, corneal reflections",
    tell: "Synthetic plates often paint duplicate key-light highlights that disagree with nearby shadows or reflective metal angles.",
  },
  {
    step: "Check 2",
    signal: "Micro-typography & signage kerning",
    where: "Rack labels, gauge ticks, street signs, distant UI cards",
    tell: "Generated labels wobble in stroke width, repeat nonsense glyphs, or drift off baseline curves between adjacent letters.",
  },
  {
    step: "Check 3",
    signal: "Perspective vanishing lines",
    where: "Concrete stairwells, tile grids, ceiling rafters, window mullions",
    tell: "Parallel architectural edges bend slightly or intersect at conflicting horizon heights that fail basic geometry.",
  },
  {
    step: "Check 4",
    signal: "Spectral audio cutoffs",
    where: "Transit and voice waveform spectrograms",
    tell: "Vocoded or synthetic audio clips frequently leave hard high-frequency shelves, blurred harmonics, or unnatural silence floors.",
  },
  {
    step: "Check 5",
    signal: "Commit cadence anomalies",
    where: "Developer activity timelines and claim screenshots",
    tell: "Implausible burst spacing, timezone inversions, or copy-pasted diff sizes reveal fabricated provenance claims.",
  },
] as const;

const ROUND_TIMELINE = [
  { window: "0.0s to 3.0s", action: "Scan global lighting direction and major vanishing lines." },
  { window: "3.0s to 7.0s", action: "Zoom straight to micro-typography, dial ticks, or spectrogram shelves." },
  { window: "7.0s to 10.5s", action: "Tap the image to pin your strongest piece of forensic evidence." },
  { window: "10.5s to 12.0s", action: "Lock your Real vs Synthetic verdict before the round clock closes." },
] as const;

export default function AiVsRealGuidePage() {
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
              <li className="font-bold text-[var(--sd-ink)]">AI vs Real Forensics Guide</li>
            </ol>
          </nav>

          <header className="border-b border-[var(--sd-border)] pb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-peach-border)] bg-[var(--sd-peach-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-peach-ink)]">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              120s · 10 Rounds · 12.0s / round
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.8vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              AI vs Real Forensics Guide: Spot Synthetic Media in 12 Seconds
            </h1>
            <p className="geo-answer-block mt-4 max-w-[74ch] text-[1rem] leading-[1.68] text-[var(--sd-ink-muted)]">
              SkillDuel AI vs Real Forensics is a 120-second, 10-round synthetic media detection
              duel where every round gives you exactly 12.0 seconds to inspect an exhibit, pin your
              evidence directly on the frame, and lock a verdict. Exhibits span visual photography,
              server rack specular grids, hardware macro plates, architectural shadows, transit
              audio spectrograms, and developer commit timeline claims. To prevent cheating or answer
              leakage, zero ground-truth answer keys are ever shipped to the browser; your verdict
              and pinned evidence coordinates are scored exclusively by the SkillDuel server after
              submission. Clean runs pass the scoped Integrity Score threshold (0.80 or higher),
              update your independent OpenSkill Forensics Elo, and produce a cryptographically
              signed Ed25519 Forensics Calibration Slip at{" "}
              <code className="sd-tabular rounded bg-[var(--sd-surface-sunk)] px-1.5 py-0.5 text-[0.875rem] font-semibold text-[var(--sd-ink)]">
                /v/&lt;id&gt;
              </code>
              . During Live Preview, all 10-round sessions are $0 today and pair immediately with a
              Calibrated Ghost within +/-150 Elo so you never wait in an empty room.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/ai-vs-real"
                title="Start a 120-second AI vs Real Forensics duel"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] px-5 text-[0.875rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Play AI vs Real</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/verification"
                title="Read how SkillDuel prevents client tampering and signs receipts"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--sd-peach-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-peach-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[var(--sd-peach-bg)] active:translate-y-[1px] active:border-b-[2px]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>How Verification Works</span>
              </Link>
            </div>
          </header>

          {/* 5 Forensic Inspection Checks */}
          <section aria-labelledby="forensic-checks-heading" className="mt-10">
            <h2
              id="forensic-checks-heading"
              className="text-[1.55rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Which 5 forensic checks expose synthetic media in 12 seconds?
            </h2>
            <p className="mt-2 max-w-[70ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Relying on gut feeling fails against modern generators. Top players sweep every exhibit
              in a repeatable sequence modeled on real media verification work: specular light,
              micro-text, geometry, audio spectrum, and provenance timing.
            </p>

            <div className="mt-5 overflow-x-auto rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-[0.875rem]">
                <thead>
                  <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] text-[0.75rem] uppercase tracking-[0.04em] text-[var(--sd-ink-muted)]">
                    <th className="px-5 py-3.5 font-extrabold">Step</th>
                    <th className="px-5 py-3.5 font-extrabold">Inspection Check</th>
                    <th className="px-5 py-3.5 font-extrabold">Where to Look</th>
                    <th className="px-5 py-3.5 font-extrabold">Synthetic Tell</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sd-border)]">
                  {FORENSIC_CHECKS.map((item) => (
                    <tr key={item.step} className="align-top">
                      <td className="sd-tabular whitespace-nowrap px-5 py-4 font-extrabold text-[var(--sd-peach-ink)]">
                        {item.step}
                      </td>
                      <td className="px-5 py-4 font-bold text-[var(--sd-ink)]">{item.signal}</td>
                      <td className="px-5 py-4 text-[var(--sd-ink-muted)]">{item.where}</td>
                      <td className="px-5 py-4 leading-[1.55] text-[var(--sd-ink-muted)]">
                        {item.tell}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 12-second round pacing */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-peach-border)] border-b-[4px] bg-[var(--sd-peach-bg)] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-peach-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-peach-ink)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                12.0s Round Pacing
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-peach-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-peach-ink)]">
                <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
                10 Exhibits Total
              </span>
            </div>
            <h2
              className="mt-4 text-[1.4rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              How should you pace each 12-second forensics round?
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ROUND_TIMELINE.map((slot) => (
                <div
                  key={slot.window}
                  className="rounded-[18px] border border-[var(--sd-peach-border)] bg-white p-4"
                >
                  <p className="sd-tabular text-[0.8125rem] font-extrabold text-[var(--sd-peach-ink)]">
                    {slot.window}
                  </p>
                  <p className="mt-1.5 text-[0.84375rem] leading-[1.52] text-[var(--sd-ink-muted)]">
                    {slot.action}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Example exhibits strip */}
          <section className="mt-6 rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
            <h2
              className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              What exhibit types appear in the AI vs Real challenge bank?
            </h2>
            <p className="mt-2 max-w-[72ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Rather than repeating only synthetic portraits, SkillDuel mixes optical, acoustic, and
              software provenance exhibits so players build cross-modal verification habits used by
              security, trust, and engineering review teams. Representative cases include Server
              Rack Specular Grid lighting checks, Concrete Stair Shadow Study perspective checks,
              Transit Waveform Spectrogram cutoff checks, Hardware Dial Macro Plate typography
              checks, and Engineer Commit Timeline Claim cadence checks.
            </p>
          </section>

          {/* Zero client answer keys + Ed25519 */}
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-[24px] border border-[var(--sd-butter-border)] border-b-[4px] bg-[var(--sd-butter-bg)] p-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--sd-butter-border)] bg-white text-[var(--sd-butter-ink)]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                className="mt-4 text-[1.28rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Why are zero answer keys shipped to the browser?
              </h2>
              <p className="mt-2 text-[0.9rem] leading-[1.62] text-[var(--sd-ink-muted)]">
                Opening DevTools during an AI vs Real match reveals only exhibit media and prompt
                metadata. Ground-truth labels, defect polygons, and scoring rules remain strictly on
                the server. The API checks your locked verdicts and pinned evidence coordinates
                after submission so ratings cannot be spoofed by inspecting network payloads.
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
                How do Ed25519 Forensics Calibration Slips work?
              </h2>
              <p className="mt-2 text-[0.9rem] leading-[1.62] text-[var(--sd-ink-muted)]">
                Every completed 10-round session settles with an Integrity Score check (with a calm
                Unrated threshold below{" "}
                <span className="sd-tabular font-bold text-[var(--sd-ink)]">0.80</span> and a
                pre-deduction paste pause on text fields) and mints an Ed25519-signed receipt at{" "}
                <code className="sd-tabular text-[0.8125rem]">/v/&lt;id&gt;</code>. Optional{" "}
                <code className="sd-tabular text-[0.8125rem]">@zekko/pq-sdk</code> ML-DSA-65
                co-signing stays Developer Preview (independent audit pending).
              </p>
            </section>
          </div>

          {/* CTA + cross-links */}
          <section className="mt-10 rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7">
            <h2
              className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Put your forensic eye on the clock
            </h2>
            <p className="mt-2 max-w-[66ch] text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              Launch a 120-second, 10-round AI vs Real duel for $0 today during Live Preview, or
              explore the SQL Speedrun and Bug Hunt guides.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/arena/ai-vs-real"
                title="Enter the SkillDuel AI vs Real Forensics arena"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] px-5 text-[0.875rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
              >
                <span>Enter AI vs Real</span>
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
                href="/guides/sql-speedrun"
                title="Read the SQL Speedrun PostgreSQL WASM guide"
                className="inline-flex h-11 items-center rounded-full border border-[var(--sd-sky-border)] border-b-[3px] bg-[var(--sd-sky-bg)] px-4 text-[0.875rem] font-bold text-[var(--sd-sky-ink)] transition-colors hover:bg-white"
              >
                SQL Speedrun Guide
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
