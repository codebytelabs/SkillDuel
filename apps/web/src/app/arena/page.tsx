import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Code2, Cpu, Database, Eye, Layers, TrendingUp } from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

const ARENA_PAGE_DESCRIPTION =
  "Choose from 3 verified skill arenas: Bug Hunt (180s JS debugging), SQL Speedrun (180s PGlite WASM), and AI vs Real Forensics (120s / 10 rounds).";

export const metadata: Metadata = {
  title: "Playable Skill Arenas",
  description: ARENA_PAGE_DESCRIPTION,
  alternates: {
    canonical: "/arena",
  },
  openGraph: {
    title: "Playable Skill Arenas | SkillDuel",
    description: ARENA_PAGE_DESCRIPTION,
    url: "https://skillduel.xyz/arena",
    type: "website",
    images: [
      {
        url: "/api/og/rank-card?demo=1",
        width: 1200,
        height: 630,
        alt: "SkillDuel Playable Skill Arenas",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Playable Skill Arenas | SkillDuel",
    description: ARENA_PAGE_DESCRIPTION,
    images: ["/api/og/rank-card?demo=1"],
  },
};

const ARENA_BREADCRUMB_JSON_LD = {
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
      name: "Arenas",
      item: "https://skillduel.xyz/arena",
    },
  ],
};

const ARENAS = [
  {
    slug: "sql-speedrun",
    title: "SQL Speedrun",
    duration: "180s",
    runtime: "pglite-wasm",
    stages: "3 Stages",
    description:
      "Write exact PostgreSQL queries over normalized schemas. Every submission is re-verified against canonical result hashes on the server.",
    cardClass:
      "border-[#C7DCFE] bg-[#EEF4FF] border-b-[4px] border-b-[#93C5FD]",
    pillClass: "border-[#BFDBFE] bg-white/85 text-[#1E40AF]",
    iconWrapClass: "bg-white text-[#2563EB] border border-[#BFDBFE]",
    ctaClass:
      "bg-[#2563EB] border-b-[3px] border-[#1D4ED8] text-white hover:bg-[#1D4ED8]",
    ghostClass:
      "border-[#BFDBFE] bg-white/80 text-[#1E3A8A] hover:bg-white",
    icon: "sql" as const,
    flagship: false,
  },
  {
    slug: "bug-hunt",
    title: "Bug Hunt",
    duration: "180s",
    runtime: "js-worker",
    stages: "3 Stages",
    description:
      "Spot boundary errors, state overwrites, and sorting bugs inside deterministic JavaScript functions with isolated Worker test execution.",
    cardClass:
      "border-[#86EFAC] bg-[#EBF9F2] border-b-[4px] border-b-[#34D399] ring-1 ring-[#10B981]/20",
    pillClass: "border-[#A7F3D0] bg-white/90 text-[#065F46]",
    iconWrapClass: "bg-white text-[#059669] border border-[#A7F3D0]",
    ctaClass:
      "bg-[#10B981] border-b-[3px] border-[#059669] text-[#06130E] hover:bg-[#059669] hover:text-white",
    ghostClass:
      "border-[#A7F3D0] bg-white/85 text-[#065F46] hover:bg-white",
    icon: "bug" as const,
    flagship: true,
  },
  {
    slug: "ai-vs-real",
    title: "AI vs Real Forensics",
    duration: "120s",
    runtime: "forensics-media",
    stages: "10 Rounds",
    description:
      "Audit lighting, reflections, and synthetic artifacts across 10 rounds (12s/round · 120s total). Tap directly on the image to pin evidence.",
    cardClass:
      "border-[#FED7AA] bg-[#FFF1EB] border-b-[4px] border-b-[#FDBA74]",
    pillClass: "border-[#FED7AA] bg-white/85 text-[#9A3412]",
    iconWrapClass: "bg-white text-[#C2410C] border border-[#FED7AA]",
    ctaClass:
      "bg-[#FF5A2C] border-b-[3px] border-[#C23B15] text-[#111214] hover:bg-[#E84D20]",
    ghostClass:
      "border-[#FED7AA] bg-white/80 text-[#9A3412] hover:bg-white",
    icon: "forensics" as const,
    flagship: false,
  },
] as const;

const COMING_NEXT = [
  {
    title: "System Architecture Crisis",
    summary: "Triage cascading queue backpressure and replication lag on live topology graphs.",
    status: "In Design",
    tileClass: "border-[#DDD6FE] bg-[#F3F0FF]",
    badgeClass: "bg-white text-[#5B21B6] border border-[#DDD6FE]",
    iconClass: "text-[#5B21B6]",
    icon: "arch" as const,
  },
  {
    title: "Finance & DCF Sprint",
    summary: "Audit broken working-capital bridges and terminal assumptions under a 3-minute clock.",
    status: "Planned",
    tileClass: "border-[#FDE68A] bg-[#FEF9E7]",
    badgeClass: "bg-white text-[#92400E] border border-[#FDE68A]",
    iconClass: "text-[#92400E]",
    icon: "finance" as const,
  },
  {
    title: "AI Agent Debug",
    summary: "Patch runaway tool-call loops and malformed prompt schemas in isolated traces.",
    status: "Planned",
    tileClass: "border-[#BAE6FD] bg-[#F0F9FF]",
    badgeClass: "bg-white text-[#075985] border border-[#BAE6FD]",
    iconClass: "text-[#075985]",
    icon: "agent" as const,
  },
] as const;

function ArenaIcon({ kind }: { kind: "sql" | "bug" | "forensics" }) {
  if (kind === "sql") return <Database className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />;
  if (kind === "bug") return <Code2 className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />;
  return <Eye className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />;
}

function UpcomingIcon({ kind }: { kind: "arch" | "finance" | "agent" }) {
  if (kind === "arch") return <Layers className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />;
  if (kind === "finance") return <TrendingUp className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />;
  return <Cpu className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />;
}

export default function ArenaPickerPage() {
  return (
    <div
      data-surface="concrete"
      className="min-h-screen overflow-x-hidden bg-[#FAF8F5] text-[#1A1D24]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <JsonLd data={ARENA_BREADCRUMB_JSON_LD} />
      <TopNav />

      <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Header Bar */}
        <div className="flex flex-wrap items-end justify-between gap-5 pb-8">
          <div>
            <h1
              className="text-[clamp(2rem,4vw,2.75rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#1A1D24]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Choose an Arena
            </h1>
            <p className="mt-2.5 max-w-[56ch] text-[1rem] leading-[1.55] text-[#525866]">
              Each Arena keeps its own independent OpenSkill ladder. Guest sessions
              start immediately with zero signup modal.
            </p>
          </div>

          <Link
            href="/arena/daily"
            className="inline-flex h-12 items-center gap-2 rounded-2xl border-b-[3px] border-[#C23B15] bg-[#FF5A2C] px-6 text-[0.9375rem] font-bold text-[#111214] transition-[transform,background-color] duration-150 hover:bg-[#E84D20] active:translate-y-[1px] active:border-b-[2px]"
          >
            Play Daily Duel
          </Link>
        </div>

        {/* 3 Playable V1 Arenas: SQL (Sky), Bug Hunt (Mint Flagship Center), AI vs Real (Peach) */}
        <section
          aria-label="Playable V1 arenas"
          className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3 lg:gap-6"
        >
          {ARENAS.map((arena) => (
            <article
              key={arena.slug}
              className={`flex flex-col justify-between rounded-[24px] border p-6 sm:p-7 ${arena.cardClass} ${
                arena.flagship ? "md:-my-1.5" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${arena.iconWrapClass}`}
                  >
                    <ArenaIcon kind={arena.icon} />
                  </span>

                  <div className="flex items-center gap-2">
                    {arena.flagship ? (
                      <span className="rounded-full border border-[#6EE7B7] bg-white px-2.5 py-1 text-[0.6875rem] font-bold text-[#065F46]">
                        Center Flagship
                      </span>
                    ) : null}
                    <span
                      className={`sd-tabular inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.6875rem] font-semibold ${arena.pillClass}`}
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {arena.duration}
                    </span>
                  </div>
                </div>

                <h2
                  className="mt-5 text-[1.625rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#111214]"
                  style={{ fontFamily: "var(--sd-font-display)" }}
                >
                  {arena.title}
                </h2>

                <div className="sd-tabular mt-2 flex flex-wrap items-center gap-2 text-[0.75rem] font-medium text-[#525866]">
                  <span>{arena.runtime}</span>
                  <span aria-hidden="true">/</span>
                  <span>{arena.stages}</span>
                </div>

                <p className="mt-3.5 text-[0.9375rem] leading-[1.58] text-[#3F4552]">
                  {arena.description}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/arena/${arena.slug}`}
                  className={`inline-flex h-11 flex-1 items-center justify-center rounded-2xl px-4 text-[0.875rem] font-bold transition-[transform,background-color,color] duration-150 active:translate-y-[1px] active:border-b-[2px] ${arena.ctaClass}`}
                >
                  Enter Arena
                </Link>
                <Link
                  href={`/arena/${arena.slug}?mode=ghost`}
                  className={`inline-flex h-11 items-center justify-center rounded-2xl border px-3.5 text-[0.8125rem] font-semibold transition-colors duration-150 ${arena.ghostClass}`}
                >
                  Instant Ghost
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Coming Next Strip */}
        <section
          aria-labelledby="coming-next-heading"
          className="mt-10 rounded-[24px] border border-[#E5E2DC] bg-white p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5">
            <h2
              id="coming-next-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[#1A1D24]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Coming Next
            </h2>
            <p className="text-[0.8125rem] text-[#525866]">
              Upcoming tracks built on the same server-verified duel engine.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {COMING_NEXT.map((item) => (
              <div
                key={item.title}
                className={`rounded-2xl border p-4 sm:p-5 ${item.tileClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center ${item.iconClass}`}>
                    <UpcomingIcon kind={item.icon} />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold ${item.badgeClass}`}
                  >
                    {item.status}
                  </span>
                </div>
                <h3
                  className="mt-3 text-[1.0625rem] font-bold tracking-[-0.015em] text-[#111214]"
                  style={{ fontFamily: "var(--sd-font-display)" }}
                >
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[0.875rem] leading-[1.5] text-[#525866]">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
