import { NextResponse } from "next/server";
import { z } from "zod";
import { ForensicsPayloadSchema } from "@skillduel/shared";
import {
  DEFAULT_ROUND_DURATION_MS,
  getForensicsPuzzleById,
  getUtcDateString,
  scoreForensicsVerdict,
  verifyRoundToken,
  type ForensicsVerifyResultDTO,
} from "../lib";

export const dynamic = "force-dynamic";

const VerifyBodySchema = z.object({
  roundId: z.string().min(1).max(200),
  puzzleId: z.string().uuid(),
  verdict: z.enum(["real", "ai", "timeout"]),
  responseMs: z.number().finite().min(0).max(60_000),
  utcDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  roundToken: z.string().min(1).max(512).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Strictly parse allowed fields; spoofed fields like `correct` or `roundScore` are stripped.
  const parsed = VerifyBodySchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid verification payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;

  if (input.roundToken && !verifyRoundToken(input.roundToken, input.roundId, input.puzzleId)) {
    return NextResponse.json(
      { error: "Invalid or mismatched round token." },
      { status: 400 }
    );
  }

  const puzzleRow = await getForensicsPuzzleById(input.puzzleId);
  if (!puzzleRow) {
    return NextResponse.json({ error: "Forensics puzzle not found." }, { status: 404 });
  }

  const payload = ForensicsPayloadSchema.parse(puzzleRow.payload_encrypted);
  const durationMs = payload.round_time_ms ?? DEFAULT_ROUND_DURATION_MS;
  const scored = scoreForensicsVerdict({
    groundTruthLabel: payload.label,
    verdict: input.verdict,
    responseMs: input.responseMs,
    durationMs,
  });

  const body: ForensicsVerifyResultDTO = {
    roundId: input.roundId,
    puzzleId: puzzleRow.id,
    correct: scored.correct,
    trueLabel: scored.trueLabel,
    explanation: payload.artifact_hint,
    roundScore: scored.roundScore,
    expectedHash: puzzleRow.expected_hash,
    artifactRegion: payload.artifact_region,
    responseMs: Math.round(input.responseMs),
    timedOut: scored.timedOut,
    utcDate: input.utcDate ?? getUtcDateString(),
  };

  return NextResponse.json(body, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
