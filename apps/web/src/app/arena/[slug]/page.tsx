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
