import { NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  getRecruiterOrg,
  queryOptedInRadarCandidates,
} from "../_lib";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const arena = url.searchParams.get("arena") ?? "";
  const minEloRaw = url.searchParams.get("minElo");
  const minCleanRaw = url.searchParams.get("minClean");
  const proctoredOnly = url.searchParams.get("proctoredOnly") === "true";
  const compBand = url.searchParams.get("compBand") ?? "";

  const minElo = minEloRaw ? Number(minEloRaw) : 0;
  const minClean = minCleanRaw ? Number(minCleanRaw) : 0;

  if ((minEloRaw && !Number.isFinite(minElo)) || (minCleanRaw && !Number.isFinite(minClean))) {
    return NextResponse.json(
      { error: "minElo and minClean must be valid numbers." },
      { status: 400 }
    );
  }

  const candidates = await queryOptedInRadarCandidates({
    arena: arena || undefined,
    minElo,
    minClean,
    proctoredOnly,
    compBand: compBand || undefined,
  });

  const user = await getAuthenticatedUser(request);
  const org = user ? await getRecruiterOrg(user.id) : null;

  return NextResponse.json({
    candidates,
    total: candidates.length,
    privacyMode: "pseudonymous_until_accepted",
    org,
    viewer: user
      ? {
          id: user.id,
          role: user.role,
          handle: user.handle,
        }
      : null,
  });
}
