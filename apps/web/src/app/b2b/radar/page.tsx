import type { Metadata } from "next";
import { headers } from "next/headers";
import { getSessionFromHeaders } from "@skillduel/auth";
import {
  getRecruiterOrg,
  queryOptedInRadarCandidates,
} from "../../api/b2b/_lib";
import { RadarClient } from "./RadarClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SkillDuel Scout | Verified Engineering Talent Directory",
  description:
    "Browse pseudonymized engineers ranked by replay-verified OpenSkill Elo, Ed25519 Match Proof Receipts, and 30-second Skill Reels.",
  alternates: {
    canonical: "/scout",
  },
  robots: {
    index: false,
    follow: true,
  },
};

interface RadarPageProps {
  searchParams: Promise<{
    arena?: string;
    minElo?: string;
    minClean?: string;
    proctoredOnly?: string;
  }>;
}

export default async function B2bRadarPage({ searchParams }: RadarPageProps) {
  const sp = await searchParams;
  const arena = sp.arena ?? "";
  const minEloStr = sp.minElo ?? "";
  const minCleanStr = sp.minClean ?? "";
  const proctoredOnly = sp.proctoredOnly === "true";

  const minEloNum = minEloStr ? Number(minEloStr) : 0;
  const minCleanNum = minCleanStr ? Number(minCleanStr) : 0;

  const initialCandidates = await queryOptedInRadarCandidates({
    arena: arena || undefined,
    minElo: Number.isFinite(minEloNum) ? minEloNum : 0,
    minClean: Number.isFinite(minCleanNum) ? minCleanNum : 0,
    proctoredOnly,
  });

  const reqHeaders = await headers();
  const user = await getSessionFromHeaders(reqHeaders);
  const org = user ? await getRecruiterOrg(user.id) : null;

  return (
    <RadarClient
      initialCandidates={initialCandidates}
      initialOrg={org}
      initialViewer={
        user ? { id: user.id, role: user.role, handle: user.handle } : null
      }
      initialFilters={{
        arena,
        minElo: minEloStr,
        minClean: minCleanStr,
        proctoredOnly,
      }}
    />
  );
}
