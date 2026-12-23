import { NextResponse } from "next/server";
import {
  buildPublicRoundDTO,
  createSessionId,
  createSessionSeed,
  DAILY_ROUND_COUNT,
  getUtcDateString,
  isValidUtcDate,
  listForensicsPuzzles,
  selectRoundSequence,
  type ForensicsMode,
  type ForensicsSessionDTO,
} from "../lib";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const rawMode = url.searchParams.get("mode") ?? "daily";
  if (rawMode !== "daily" && rawMode !== "ranked") {
    return NextResponse.json(
      { error: "Invalid mode. Expected 'daily' or 'ranked'." },
      { status: 400 }
    );
  }
  const mode: ForensicsMode = rawMode;

  const dateParam = url.searchParams.get("date");
  const utcDate = dateParam ?? getUtcDateString();
  if (!isValidUtcDate(utcDate)) {
    return NextResponse.json(
      { error: "Invalid date format. Expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  const puzzles = await listForensicsPuzzles();
  if (puzzles.length === 0) {
    return NextResponse.json(
      { error: "No active forensics puzzles available." },
      { status: 503 }
    );
  }

  const sessionSeed = createSessionSeed(mode, utcDate);
  const selected = selectRoundSequence(puzzles, sessionSeed, DAILY_ROUND_COUNT);
  const rounds = selected.map((row, index) =>
    buildPublicRoundDTO(row, index, sessionSeed, mode, utcDate)
  );

  const totalDurationMs = rounds.reduce((sum, round) => sum + round.durationMs, 0);
  const body: ForensicsSessionDTO = {
    sessionId: createSessionId(mode, sessionSeed, utcDate),
    mode,
    utcDate,
    roundCount: rounds.length,
    totalDurationMs,
    rounds,
  };

  return NextResponse.json(body, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
