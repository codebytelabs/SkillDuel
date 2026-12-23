import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Info,
  Network,
  TrendingUp,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { LandingHero } from "@/components/chrome/LandingHero";
import { DivisionShowcase } from "@/components/chrome/DivisionShowcase";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const HOME_JSON_LD: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://skillduel.xyz/#organization",
      name: "Codebyte Labs",
      url: "https://codebytelabs.com",
      logo: "https://skillduel.xyz/apple-icon.png",
      email: "founder@codebytelabs.com",
      founder: {
        "@type": "Person",
        name: "Vishnu M",
      },
      address: {
        "@type": "PostalAddress",
        addressCountry: "SG",
      },
      sameAs: [
        "https://codebytelabs.com",
        "https://github.com/codebytelabs",
        "https://skillduel.xyz",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://skillduel.xyz/#website",
      name: "SkillDuel",
      url: "https://skillduel.xyz",
      publisher: {
        "@id": "https://skillduel.xyz/#organization",
      },
    },
    {
      "@type": "WebApplication",
      "@id": "https://skillduel.xyz/#app",
      name: "SkillDuel",
      url: "https://skillduel.xyz",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      browserRequirements: "Requires modern browser with WebAssembly support",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Free during Live Preview",
      },
      publisher: {
        "@id": "https://skillduel.xyz/#organization",
      },
      featureList: [
        "Bug Hunt 180s JavaScript debugging arena",
        "SQL Speedrun 180s PGlite WebAssembly PostgreSQL arena",
        "AI vs Real Forensics 120s 10-round detection arena",
        "Server-verified OpenSkill Elo ratings across six divisions",
        "Ed25519 signed Match Proof Receipts",
      ],
    },
    {
      "@type": "VideoObject",
      name: "SkillDuel 25-Second Product Demo",
      description:
        "Watch 3-minute verified skill duels in Bug Hunt, SQL Speedrun, and AI vs Real Forensics with OpenSkill Elo and Ed25519 Match Proof Receipts.",
      thumbnailUrl: "https://skillduel.xyz/media/skillduel-demo-poster.jpg",
      contentUrl: "https://skillduel.xyz/media/skillduel-demo.mp4",
      embedUrl: "https://skillduel.xyz/",
      uploadDate: "2026-12-23T00:00:00Z",
      duration: "PT25S",
    },
    {
      "@type": "ItemList",
      name: "SkillDuel Playable Arenas",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Bug Hunt",
          url: "https://skillduel.xyz/arena/bug-hunt",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "SQL Speedrun",
          url: "https://skillduel.xyz/arena/sql-speedrun",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "AI vs Real Forensics",
          url: "https://skillduel.xyz/arena/ai-vs-real",
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": "https://skillduel.xyz/#webpage",
      url: "https://skillduel.xyz",
      name: "SkillDuel | 3-Minute Skill Duels. Verified Elo.",
      isPartOf: {
        "@id": "https://skillduel.xyz/#website",
      },
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [".geo-answer-block"],
      },
    },
  ],
};

const COMING_NEXT_ARENAS = [
  {
    name: "System Architecture Crisis",
    format: "Outage Graph",
    icon: Network,
    cardClass:
      "border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-[var(--sd-lavender-ink)]",
    badgeClass: "border-[var(--sd-lavender-border)] bg-white text-[var(--sd-lavender-ink)]",
  },
  {
    name: "Finance & DCF Sprint",
    format: "Live Model",
    icon: TrendingUp,
    cardClass:
      "border-[var(--sd-butter-border)] bg-[var(--sd-butter-bg)] text-[var(--sd-butter-ink)]",
    badgeClass: "border-[var(--sd-butter-border)] bg-white text-[var(--sd-butter-ink)]",
  },
  {
    name: "AI Agent Debug",
    format: "Trace Fix",
    icon: Bot,
    cardClass:
      "border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] text-[var(--sd-sky-ink)]",
    badgeClass: "border-[var(--sd-sky-border)] bg-white text-[var(--sd-sky-ink)]",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--sd-bg)] text-[var(--sd-ink)]">
      <JsonLd data={HOME_JSON_LD} />
      <TopNav variant="light" />

      <main>
        {/* Section 1: Daylight Soft Cloud Hero + Watch Demo / Interactive Preview Stage */}
        <LandingHero />

        {/* Section 2: Pastel Bento Arena Bays with Embedded Traditional Dark #16181D IDEs */}
        <section
          data-surface="concrete"
          aria-labelledby="arenas-heading"
          className="bg-[var(--sd-bg)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-7">
              <h2
                id="arenas-heading"
                className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Three Arenas. Separate Ladders.
              </h2>
              <Link
                href="/arena"
                title="Open the SkillDuel arena picker to choose a live ladder"
                className="inline-flex items-center text-[0.875rem] font-bold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/40 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#9A3412]"
              >
                Open Arena picker
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Bay 1 (7 Cols): Bug Hunt in Soft Mint Frame with Dark IDE */}
              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6 lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="sd-tabular rounded-full border border-[var(--sd-mint-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
                      JS Worker (2s watchdog)
                    </span>
                    <span className="sd-tabular text-[0.75rem] font-semibold text-[var(--sd-ink-muted)]">
                      180s / 3 Stages
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-[1.7rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Bug Hunt
                  </h3>
                  <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                    Diagnose boundary errors, stale state, and interval merges in
                    deterministic JavaScript functions against the clock.
                  </p>

                  {/* Traditional Dark #16181D IDE nestled inside Soft Mint */}
                  <div className="mt-5 overflow-hidden rounded-[16px] border border-[var(--sd-ide-border)] bg-[var(--sd-ide-bg)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-ide-border)] bg-[var(--sd-ide-header)] px-4 py-2.5 text-[0.75rem]">
                      <span className="sd-tabular font-semibold text-[var(--sd-ide-ink)]">
                        window-boundary.test.js (JS Worker)
                      </span>
                      <span className="sd-tabular font-semibold text-[#34D399]">
                        3/3 assertions passed
                      </span>
                    </div>
                    <div className="sd-tabular space-y-2 overflow-x-auto px-4 py-4 font-mono text-[0.8125rem] leading-[1.5]">
                      <div className="min-w-[320px] rounded-[8px] bg-[#2C1517] px-3 py-1.5 text-[#FCA5A5]">
                        - FAIL countRecent([100], 200, 100): expected 1, received 0
                      </div>
                      <div className="min-w-[320px] rounded-[8px] bg-[#0F2C22] px-3 py-1.5 text-[#6EE7B7]">
                        + PASS countRecent([100], 200, 100) === 1 (inclusive lower)
                      </div>
                      <div className="min-w-[320px] rounded-[8px] bg-[#0F2C22] px-3 py-1.5 text-[#6EE7B7]">
                        + PASS countRecent([200], 200, 100) === 1 (inclusive upper)
                      </div>
                      <div className="min-w-[320px] rounded-[8px] bg-[#0F2C22] px-3 py-1.5 text-[#6EE7B7]">
                        + PASS countRecent([99, 201], 200, 100) === 0 (outside window)
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <Link
                    href="/arena/bug-hunt"
                    title="Enter the Bug Hunt 180-second JavaScript debugging arena"
                    className="group inline-flex h-11 items-center justify-center gap-2.5 rounded-full border border-[var(--sd-mint-cta-press)] border-b-[3px] bg-[var(--sd-mint-cta)] pl-5 pr-2.5 text-[0.875rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#34D399] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    <span>Enter Bug Hunt</span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1C1917]/12 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </article>

              {/* Bay 2 (5 Cols): AI vs Real Forensics in Soft Peach Frame */}
              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-peach-border)] border-b-[4px] bg-[var(--sd-peach-bg)] p-6 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="sd-tabular rounded-full border border-[var(--sd-peach-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-peach-ink)]">
                      12s rounds (Mobile Ready)
                    </span>
                    <span className="sd-tabular text-[0.75rem] font-semibold text-[var(--sd-ink-muted)]">
                      120s / 10 Rounds
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-[1.7rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    AI vs Real Forensics
                  </h3>
                  <p className="mt-2 text-[0.9375rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                    Pin lighting glitches, garbled typography, and audio artifacts
                    faster than your opponent.
                  </p>

                  <div className="relative mt-5 overflow-hidden rounded-[16px] border border-[var(--sd-ide-border)] bg-[var(--sd-ide-bg)]">
                    <img
                      src="/assets/forensics/photo-cafe-ai.jpg"
                      alt="Cafe interior forensics image for AI vs Real arena"
                      width={640}
                      height={360}
                      className="block h-[196px] w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-[24%] top-[24%] h-12 w-12 rounded-[8px] border-2 border-[#FF5A2C] shadow-[0_0_0_2px_rgba(22,24,29,0.75)]"
                    >
                      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#FF5A2C]/80" />
                      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#FF5A2C]/80" />
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <Link
                    href="/arena/ai-vs-real"
                    title="Enter the AI vs Real Forensics 10-round detection arena"
                    className="group inline-flex h-11 items-center justify-center gap-2.5 rounded-full border border-[var(--sd-accent-press)] border-b-[3px] bg-[var(--sd-accent)] pl-5 pr-2.5 text-[0.875rem] font-extrabold text-[var(--sd-accent-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    <span>Enter Forensics</span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1C1917]/12 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </article>

              {/* Bay 3 (12 Cols Split Horizontal): SQL Speedrun in Soft Sky Frame with Dark Postgres IDE */}
              <article className="grid grid-cols-1 items-center gap-6 rounded-[24px] border border-[var(--sd-sky-border)] border-b-[4px] bg-[var(--sd-sky-bg)] p-6 lg:col-span-12 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="sd-tabular rounded-full border border-[var(--sd-sky-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-sky-ink)]">
                      PGlite 1.2ms WASM
                    </span>
                    <span className="sd-tabular text-[0.75rem] font-semibold text-[var(--sd-ink-muted)]">
                      180s / 3 Stages
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-[1.7rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    SQL Speedrun
                  </h3>
                  <p className="mt-2 max-w-[46ch] text-[0.9375rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                    Write exact PostgreSQL queries across normalized schemas. Instant
                    local execution with deterministic hash checks on the server.
                  </p>

                  <div className="mt-6">
                    <Link
                      href="/arena/sql-speedrun"
                      title="Enter the SQL Speedrun PGlite WebAssembly PostgreSQL arena"
                      className="group inline-flex h-11 items-center justify-center gap-2.5 rounded-full border border-[var(--sd-sky-cta-press)] border-b-[3px] bg-[var(--sd-sky-cta)] pl-5 pr-2.5 text-[0.875rem] font-extrabold text-white transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#1D4ED8] active:translate-y-[1px] active:border-b-[2px]"
                    >
                      <span>Enter SQL Arena</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/18 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>
                </div>

                {/* Traditional Dark #16181D Postgres SQL Editor */}
                <div className="overflow-hidden rounded-[16px] border border-[var(--sd-ide-border)] bg-[var(--sd-ide-bg)] lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-ide-border)] bg-[var(--sd-ide-header)] px-4 py-2.5 text-[0.75rem]">
                    <span className="sd-tabular font-semibold text-[var(--sd-ide-ink)]">
                      query.sql (PGlite 1.2ms)
                    </span>
                    <div className="sd-tabular flex items-center gap-2 text-[0.6875rem] font-bold">
                      <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 text-[#6EE7B7]">
                        S1 PASS
                      </span>
                      <span className="rounded-full bg-[#2563EB]/25 px-2 py-0.5 text-[#93C5FD]">
                        S2 LIVE
                      </span>
                      <span className="text-[#9CA3AF]">S3</span>
                    </div>
                  </div>
                  <div className="sd-tabular overflow-x-auto px-4 py-4 font-mono text-[0.8125rem] leading-[1.68]">
                    <div className="min-w-[340px] whitespace-pre text-[#F3F4F6]">
                      <span className="text-[#FF9E80]">SELECT</span> tier,{" "}
                      <span className="text-[#93C5FD]">COUNT</span>(*) <span className="text-[#FF9E80]">AS</span> n
                      {"\n"}
                      <span className="text-[#FF9E80]">FROM</span> duels
                      {"\n"}
                      <span className="text-[#FF9E80]">WHERE</span> rated = <span className="text-[#6EE7B7]">true</span>
                      {"\n"}
                      <span className="text-[#FF9E80]">GROUP BY</span> tier{" "}
                      <span className="text-[#FF9E80]">ORDER BY</span> n <span className="text-[#FF9E80]">DESC</span>;
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* Expanding Next (V2 to V3) Compact Pastel Teaser Strip */}
            <div className="mt-6 rounded-[24px] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <h3
                  className="text-[1.125rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                  style={{ fontFamily: "var(--sd-font-display)" }}
                >
                  Expanding Next (V2 to V3)
                </h3>
                <p className="text-[0.8125rem] text-[var(--sd-ink-muted)]">
                  V1 focuses live matchmaking liquidity on our three core arenas first.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {COMING_NEXT_ARENAS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.name}
                      className={`flex items-center justify-between gap-3 rounded-[16px] border px-4 py-3.5 ${item.cardClass}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white/80">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div
                            className="truncate text-[0.9rem] font-extrabold leading-tight text-[var(--sd-ink)]"
                            style={{ fontFamily: "var(--sd-font-display)" }}
                          >
                            {item.name}
                          </div>
                          <div className="mt-0.5 text-[0.75rem] font-semibold">
                            {item.format}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-bold leading-none ${item.badgeClass}`}
                      >
                        Coming Next
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Earned Divisions & Satori Calibration Slip */}
        <DivisionShowcase />

        {/* Verification Link Strip (aligned right beneath the Divisions band) */}
        <div
          data-surface="concrete"
          className="bg-[var(--sd-bg)] text-[var(--sd-ink)]"
        >
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-end gap-x-5 gap-y-2 px-4 pb-2 sm:px-6 lg:px-8">
            <Link
              href="/arena/bug-hunt?mode=daily"
              title="Play today's Daily Bug Hunt duel to earn a Calibration Slip"
              className="text-[0.8125rem] font-extrabold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/40 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#9A3412]"
            >
              Play to Earn Yours
            </Link>
            <Link
              href="/verification"
              title="Learn how SkillDuel verifies match scores and signs receipts"
              className="group inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-[var(--sd-verified)] underline decoration-[var(--sd-verified)]/35 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#065F46]"
            >
              <span>How verification works</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Section 3.5: Transparent Pricing & Live Preview */}
        <section
          data-surface="concrete"
          aria-labelledby="pricing-heading"
          className="bg-[var(--sd-bg)] text-[var(--sd-ink)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5">
              <h2
                id="pricing-heading"
                className="text-[clamp(1.5rem,2.4vw,2rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Transparent Pricing &amp; Live Preview
              </h2>
              <span className="sd-tabular rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-ink-muted)]">
                Zero card charges during Live Preview
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Card 1: Players (Soft Mint) */}
              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="sd-tabular rounded-full border border-[var(--sd-mint-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
                      Free During Live Preview
                    </span>
                    <span className="sd-tabular text-[0.75rem] font-bold text-[var(--sd-ink-muted)]">
                      Planned Pro: $9/mo
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Players
                  </h3>
                  <p className="mt-2 text-[0.9rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                    Unlimited Daily Duels, live 3-minute ladders, server-verified OpenSkill
                    Elo, and signed Ed25519 Match Proof Receipts. Subscription-only model
                    with zero player cash wagers and zero pay-to-win.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="sd-tabular text-[0.8125rem] font-extrabold text-[var(--sd-mint-ink)]">
                    $0 today
                  </span>
                  <Link
                    href="/arena"
                    title="Start playing free SkillDuel arenas during Live Preview"
                    className="group inline-flex items-center gap-1.5 text-[0.8125rem] font-extrabold text-[var(--sd-ink)] underline decoration-[var(--sd-mint-border)] underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[var(--sd-mint-ink)]"
                  >
                    <span>Start playing free</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>

              {/* Card 2: Hiring Teams / SkillDuel Scout (Soft Lavender) */}
              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="sd-tabular rounded-full border border-[var(--sd-lavender-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-lavender-ink)]">
                      $0 Today · Early Access
                    </span>
                    <span className="sd-tabular text-[0.75rem] font-bold text-[var(--sd-ink-muted)]">
                      Planned: $499/mo Starter · $1,299/mo Growth
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Hiring Teams / SkillDuel Scout
                  </h3>
                  <p className="mt-2 text-[0.9rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                    Built to filter opted-in Champions, review accelerated Skill
                    Reels and Ed25519 receipts, and send double-opt-in Scout Intros
                    with upfront compensation bands. Live Preview currently shows 1
                    seeded sample profile (0 live opted-in); zero card charges today.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="sd-tabular text-[0.8125rem] font-extrabold text-[var(--sd-lavender-ink)]">
                    $0 today · No card required
                  </span>
                  <Link
                    href="/scout"
                    title="Explore the SkillDuel Scout hiring preview"
                    className="group inline-flex items-center gap-1.5 text-[0.8125rem] font-extrabold text-[var(--sd-ink)] underline decoration-[var(--sd-lavender-border)] underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[var(--sd-lavender-ink)]"
                  >
                    <span>Explore Scout preview</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Section 4: Soft Lavender Mist SkillDuel Scout Band */}
        <section
          data-surface="concrete"
          aria-labelledby="scout-bridge-heading"
          className="bg-[var(--sd-bg)] text-[var(--sd-ink)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
            <div className="rounded-[28px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6 sm:p-8 lg:p-10">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-[60ch]">
                  <h2
                    id="scout-bridge-heading"
                    className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Skip 5,000 AI Resumes. Scout Verified Champions.
                  </h2>
                  <p className="mt-3 text-[1rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                    Built for hiring teams to review accelerated Skill Reels and
                    Ed25519 receipts from opted-in players with upfront compensation
                    bands. Live Preview currently shows 1 seeded sample split
                    timeline (0 live opted-in candidates).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/scout"
                    title="Open SkillDuel Scout to preview verified candidate timelines"
                    className="group inline-flex h-11 shrink-0 items-center justify-center gap-2.5 rounded-full border border-[#3B0764] border-b-[3px] bg-[#5B21B6] pl-5 pr-2.5 text-[0.9375rem] font-bold text-white transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#4C1D95] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    <span>Open SkillDuel Scout</span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/18 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                  <Link
                    href="/settings"
                    title="Opt in to SkillDuel Scout introductions in Settings"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[var(--sd-lavender-border)] border-b-[3px] bg-[var(--sd-surface)] px-5 text-[0.875rem] font-bold text-[var(--sd-lavender-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FAF8FF] active:translate-y-[1px] active:border-b-[2px]"
                  >
                    Opt In at /settings
                  </Link>
                </div>
              </div>

              {/* Authentic Candidate #9F4A Preview Card */}
              <div className="mt-8 overflow-hidden rounded-[20px] border border-[var(--sd-lavender-border)] bg-[var(--sd-surface)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-lavender-border)] bg-[#ECE6FF] px-5 py-2.5 text-[0.75rem]">
                  <span className="sd-tabular font-bold text-[var(--sd-lavender-ink)]">
                    Pseudonymous Scout Preview
                  </span>
                  <span className="sd-tabular rounded-full border border-[var(--sd-lavender-border)] bg-white px-2.5 py-0.5 font-bold text-[var(--sd-ink-muted)]">
                    Sample Opt-In Profile
                  </span>
                </div>

                <div className="grid grid-cols-1 items-center gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr_1fr]">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="sd-tabular inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-[0.8125rem] font-extrabold text-[var(--sd-lavender-ink)]"
                    >
                      9F4A
                    </span>
                    <div>
                      <div className="text-[0.9375rem] font-extrabold text-[var(--sd-ink)]">
                        Candidate #9F4A
                      </div>
                      <div className="sd-tabular text-[0.75rem] text-[var(--sd-ink-muted)]">
                        SQL Speedrun (Open to intros)
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
                      Verified Rating
                    </div>
                    <div className="sd-tabular text-[0.9375rem] font-bold text-[var(--sd-ink)]">
                      1842 Elo · <span className="text-[var(--sd-champion)]">Master</span>
                    </div>
                  </div>

                  <div>
                    <div className="text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
                      Timeline Preview
                    </div>
                    <div className="text-[0.875rem] font-bold text-[var(--sd-ink)]">
                      Sample Split Timeline
                    </div>
                  </div>

                  <div>
                    <div className="text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
                      Cryptographic Check
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-[#92400E]">
                      <Info className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                      Ed25519 Signed (Live Duels)
                    </div>
                  </div>

                  <div>
                    <div className="text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
                      Upfront Comp Band
                    </div>
                    <div className="sd-tabular inline-flex items-center gap-1.5 text-[0.875rem] font-bold text-[var(--sd-ink)]">
                      <CheckCircle2
                        className="h-4 w-4 text-[var(--sd-verified)]"
                        aria-hidden="true"
                      />
                      $180k-$220k
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* Section 5: How SkillDuel Works & Common Questions (GEO Passage Optimization) */}
        <section
          data-surface="concrete"
          aria-labelledby="faq-heading"
          className="bg-[var(--sd-bg)] text-[var(--sd-ink)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 pb-14 pt-2 sm:px-6 lg:px-8 lg:pb-20">
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-6">
              <h2
                id="faq-heading"
                className="text-[clamp(1.5rem,2.4vw,2rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                How SkillDuel Works &amp; Common Questions
              </h2>
              <Link
                href="/compare"
                title="Compare SkillDuel with LeetCode, HackerRank, and take-home tests"
                className="group inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/40 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#9A3412]"
              >
                <span>Compare platforms</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-border)] bg-white p-6">
                <div>
                  <h3
                    className="text-[1.125rem] font-extrabold leading-[1.28] tracking-[-0.015em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    What is SkillDuel and how do 3-minute skill duels work?
                  </h3>
                  <p className="geo-answer-block mt-3 text-[0.9rem] leading-[1.65] text-[var(--sd-ink-muted)]">
                    SkillDuel is a competitive web arena built by Codebyte Labs
                    where developers, analysts, and technical generalists prove
                    applied skills in timed 3-minute duels rather than unverified
                    trivia or lengthy resumes. Players can start immediately as a
                    guest with zero signup required across three live ladders
                    that each track an independent rating. Bug Hunt runs for 180
                    seconds across three JavaScript debugging stages executed
                    inside an isolated worker with a 2-second watchdog. SQL
                    Speedrun runs for 180 seconds across three PostgreSQL schema
                    tasks powered locally by PGlite WebAssembly for sub-50ms
                    query feedback. AI vs Real Forensics runs for 120 seconds
                    across ten 12-second rounds focused on spotting lighting
                    glitches, garbled typography, and audio artifacts. When no
                    live opponent joins within 8 seconds, SkillDuel pairs players
                    with a Calibrated Ghost human timeline within +/-150 Elo so
                    every match starts immediately without empty rooms.
                  </p>
                </div>
              </article>

              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-border)] bg-white p-6">
                <div>
                  <h3
                    className="text-[1.125rem] font-extrabold leading-[1.28] tracking-[-0.015em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    How does SkillDuel verify coding and SQL scores without client-side cheating?
                  </h3>
                  <p className="geo-answer-block mt-3 text-[0.9rem] leading-[1.65] text-[var(--sd-ink-muted)]">
                    SkillDuel enforces zero client score trust on every rated
                    submission. Browser WebAssembly sandboxes such as PGlite and
                    isolated JavaScript workers provide instant local feedback
                    during a match, yet the browser never decides a final result
                    or rating change. After a player finishes, the server
                    verifier re-executes deterministic stage checks and compares
                    canonical SHA-256 output hashes before mutating OpenSkill Elo
                    across Bronze, Silver, Gold, Platinum, Master, and Champion
                    divisions. During live play, telemetry monitors paste events
                    with a pre-deduction pause and enforces a 0.80 Integrity
                    floor across scoped session traces before awarding a verified
                    result. Every completed duel issues a signed Ed25519 Match
                    Proof Receipt verifiable publicly at {"/v/<id>"} alongside
                    its Satori Calibration Slip. SkillDuel also supports optional
                    @zekko/pq-sdk hybrid ML-DSA-65 signing labeled honestly as an
                    audit-pending Developer Preview, and players can review every
                    check inside our{" "}
                    <Link
                      href="/verification"
                      title="Read the SkillDuel cryptographic verification architecture"
                      className="font-semibold text-[var(--sd-verified)] underline decoration-[var(--sd-verified)]/35 underline-offset-2 hover:text-[#065F46]"
                    >
                      verification docs
                    </Link>
                    .
                  </p>
                </div>
              </article>

              <article className="flex flex-col justify-between rounded-[24px] border border-[var(--sd-border)] bg-white p-6">
                <div>
                  <h3
                    className="text-[1.125rem] font-extrabold leading-[1.28] tracking-[-0.015em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    How does SkillDuel compare to LeetCode, HackerRank, and traditional take-home tests?
                  </h3>
                  <p className="geo-answer-block mt-3 text-[0.9rem] leading-[1.65] text-[var(--sd-ink-muted)]">
                    SkillDuel replaces marathon 90-minute take-home assignments
                    and memorized algorithm drills with fast 3-minute production
                    tasks that produce shareable cryptographic proof. Traditional
                    practice platforms like LeetCode focus on solitary puzzle
                    grinding without tamper-evident duel receipts, while
                    screening tools like HackerRank often ask candidates to spend
                    over an hour on repetitive boilerplate. SkillDuel scores real
                    PostgreSQL queries, JavaScript boundary debugging, and AI
                    media forensics in quick competitive rounds that fit between
                    meetings or study sessions. Opted-in players can attach
                    public Ed25519 Match Proof Receipts directly to profiles
                    instead of relying on self-reported resume claims, and hiring
                    teams on SkillDuel Scout only send double-opt-in intros with
                    upfront compensation bands. Competition stays strictly
                    subscription-only with zero player cash wagers and free
                    access during Live Preview. Explore detailed breakdowns in
                    our{" "}
                    <Link
                      href="/compare"
                      title="Compare SkillDuel with LeetCode, HackerRank, and take-home tests"
                      className="font-semibold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/35 underline-offset-2 hover:text-[#9A3412]"
                    >
                      platform comparison
                    </Link>
                    ,{" "}
                    <Link
                      href="/guides/sql-speedrun"
                      title="Read the SQL Speedrun PGlite arena guide"
                      className="font-semibold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/35 underline-offset-2 hover:text-[#9A3412]"
                    >
                      SQL Speedrun guide
                    </Link>
                    ,{" "}
                    <Link
                      href="/guides/bug-hunt"
                      title="Read the Bug Hunt JavaScript debugging guide"
                      className="font-semibold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/35 underline-offset-2 hover:text-[#9A3412]"
                    >
                      Bug Hunt guide
                    </Link>
                    ,{" "}
                    <Link
                      href="/guides/ai-vs-real"
                      title="Read the AI vs Real Forensics guide"
                      className="font-semibold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/35 underline-offset-2 hover:text-[#9A3412]"
                    >
                      AI vs Real guide
                    </Link>
                    , and{" "}
                    <Link
                      href="/verification"
                      title="Read how SkillDuel verifies scores with Ed25519 proofs"
                      className="font-semibold text-[var(--sd-verified)] underline decoration-[var(--sd-verified)]/35 underline-offset-2 hover:text-[#065F46]"
                    >
                      verification guide
                    </Link>
                    .
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
