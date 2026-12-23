import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ARENA_SLUGS, type ArenaSlug } from "@skillduel/shared/domain";
import { ArenaWorkbench } from "@/components/arena/ArenaWorkbench";
import { loadArenaBundle } from "@/components/arena/arena-data";
import { ForensicsArena } from "@/components/forensics/ForensicsArena";
import { TopNav } from "@/components/chrome/TopNav";

export const dynamic = "force-dynamic";

interface ArenaPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string }>;
}

const ARENA_METADATA: Record<
  ArenaSlug,
  { title: string; description: string; canonical: string }
> = {
  "bug-hunt": {
    title: "Bug Hunt Arena | 180s JavaScript Debugging Duel",
    description:
      "Debug JavaScript functions inside an isolated Worker sandbox in 180s. Deterministic assertions, server-verified OpenSkill Elo, and Ed25519 receipts.",
    canonical: "/arena/bug-hunt",
  },
  "sql-speedrun": {
    title: "SQL Speedrun Arena | 180s PostgreSQL WASM Duel",
    description:
      "Write PostgreSQL queries in an in-browser PGlite WASM sandbox in 180s. Canonical server hash checks, OpenSkill Elo ratings, and Ed25519 receipts.",
    canonical: "/arena/sql-speedrun",
  },
  "ai-vs-real": {
    title: "AI vs Real Forensics | 10-Round Synthetic Media Duel",
    description:
      "Inspect lighting, reflections, and synthetic artifacts across 10 rounds (12s each, 120s total) with server-scored verdicts and Ed25519 Match Proof Receipts.",
    canonical: "/arena/ai-vs-real",
  },
};

export async function generateMetadata({
  params,
}: ArenaPageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const resolved = resolveArenaSlug(rawSlug);
  if (!resolved) {
    return {
      title: "Arena Not Found",
      robots: { index: false, follow: false },
    };
  }

  const meta = ARENA_METADATA[resolved.slug];
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: meta.canonical,
    },
    openGraph: {
      title: `${meta.title} | SkillDuel`,
      description: meta.description,
      url: `https://skillduel.xyz${meta.canonical}`,
      type: "website",
      images: [
        {
          url: "/api/og/rank-card?demo=1",
          width: 1200,
          height: 630,
          alt: meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.title} | SkillDuel`,
      description: meta.description,
      images: ["/api/og/rank-card?demo=1"],
    },
  };
}

function resolveArenaSlug(raw: string): { slug: ArenaSlug; isDaily: boolean } | null {
  if (raw === "daily") {
    return { slug: "sql-speedrun", isDaily: true };
  }
  if ((ARENA_SLUGS as readonly string[]).includes(raw)) {
    return { slug: raw as ArenaSlug, isDaily: false };
  }
  return null;
}

export default async function ArenaSlugPage({
  params,
  searchParams,
}: ArenaPageProps) {
  const { slug: rawSlug } = await params;
  const { mode } = await searchParams;

  const resolved = resolveArenaSlug(rawSlug);
  if (!resolved) {
    notFound();
  }

  if (resolved.slug === "ai-vs-real") {
    return (
      <div
        className="flex min-h-dvh flex-col"
        data-surface="graphite"
        style={{ backgroundColor: "var(--sd-bg)", color: "var(--sd-ink)" }}
      >
        <TopNav />
        <main className="flex-1">
          <h1 className="sr-only">
            AI vs Real Forensics Arena: 10-Round Synthetic Media Detection Duel
          </h1>
          <ForensicsArena initialMode={mode === "ranked" ? "ranked" : "daily"} />
        </main>
      </div>
    );
  }

  const bundle = await loadArenaBundle(
    resolved.slug,
    resolved.isDaily || mode === "daily"
  );

  return (
    <ArenaWorkbench
      arena={bundle.arena}
      stages={bundle.stages}
      ghost={bundle.ghost}
      playerElo={bundle.playerElo}
      initialMode={mode}
    />
  );
}
