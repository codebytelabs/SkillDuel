import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  IntegrityTelemetrySchema,
  archiveReplayEvents,
  computeIntegrityScore,
} from "@skillduel/anticheat";
import { settleMatchRatings } from "@skillduel/rating";
import { signMatchReceipt } from "@skillduel/receipts";
import { ArenaSlugSchema, MatchModeSchema } from "@skillduel/shared/domain";
import { verifySubmission, type VerifySubmissionResult } from "@skillduel/verifier";

export const dynamic = "force-dynamic";

const StageSubmissionSchema = z
  .object({
    puzzleId: z.string().uuid().optional(),
    puzzleSlug: z.string().min(1).optional(),
    query: z.string().optional(),
    code: z.string().optional(),
    label: z.string().optional(),
    solveMs: z.number().finite().nonnegative(),
    // Untrusted client claims passed strictly for tamper detection inside verifySubmission.
    claimedPassed: z.boolean().optional(),
    claimedScore: z.number().optional(),
    claimedHash: z.string().optional(),
  })
  .refine((value) => Boolean(value.puzzleId || value.puzzleSlug), {
    message: "Each submission requires puzzleId or puzzleSlug.",
  });

const SettleRequestSchema = z
  .object({
    matchId: z.string().uuid().optional(),
    arenaSlug: ArenaSlugSchema,
    mode: MatchModeSchema.default("ranked-1v1"),
    userId: z.string().uuid(),
    opponentUserId: z.string().uuid(),
    isGhost: z.boolean().default(false),
    submissions: z.array(StageSubmissionSchema).min(1).max(3),
    opponentRawScore: z.number().int().nonnegative().default(0),
    opponentSolveMs: z.number().int().nonnegative().default(90_000),
    opponentStageSplitsMs: z.array(z.number().int().nonnegative()).optional(),
    opponentIntegrityScore: z.number().min(0).max(1).default(1),
    telemetry: IntegrityTelemetrySchema.partial().default({}),
    rrwebEvents: z.array(z.unknown()).default([]),
  })
  .refine((value) => value.userId !== value.opponentUserId, {
    message: "userId and opponentUserId must be distinct.",
  });

const POINTS_PER_VERIFIED_STAGE = 100;

function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const direct = (error as { code?: unknown }).code;
  if (typeof direct === "string") return direct;
  const cause = (error as { cause?: { code?: unknown } }).cause;
  return typeof cause?.code === "string" ? cause.code : undefined;
}

export async function POST(request: Request): Promise<NextResponse> {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SettleRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid match settlement payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const matchId = input.matchId ?? crypto.randomUUID();

  // 1. Server-authoritative deterministic verification (zero client score trust).
  const verificationResults: VerifySubmissionResult[] = [];
  const stageSplitsMs: number[] = [];
  const puzzleIds: string[] = [];

  for (const stage of input.submissions) {
    const result = await verifySubmission({
      puzzleId: stage.puzzleId,
      puzzleSlug: stage.puzzleSlug,
      arenaSlug: input.arenaSlug,
      query: stage.query,
      code: stage.code,
      label: stage.label,
      claimedPassed: stage.claimedPassed,
      claimedScore: stage.claimedScore,
      claimedHash: stage.claimedHash,
    });
    verificationResults.push(result);
    stageSplitsMs.push(Math.round(stage.solveMs));
    if (result.puzzleId) {
      puzzleIds.push(result.puzzleId);
    }
  }

  const verifiedStageCount = verificationResults.filter((r) => r.verified).length;
  const allVerified =
    verificationResults.length > 0 && verifiedStageCount === verificationResults.length;
  const serverRawScore = verifiedStageCount * POINTS_PER_VERIFIED_STAGE;
  const totalSolveMs = stageSplitsMs.reduce((sum, ms) => sum + ms, 0);

  // 2. Behavioral integrity scoring from arena-scoped telemetry.
  const integrity = computeIntegrityScore({
    tabBlurCount: input.telemetry.tabBlurCount ?? 0,
    tabBlurTotalMs: input.telemetry.tabBlurTotalMs ?? 0,
    pasteBursts: input.telemetry.pasteBursts ?? [],
    keystrokeIntervalsMs: input.telemetry.keystrokeIntervalsMs ?? [],
    solveMs: input.telemetry.solveMs ?? totalSolveMs,
    minPlausibleSolveMs: input.telemetry.minPlausibleSolveMs ?? 2_500,
    rrwebEventCount: Math.max(
      input.telemetry.rrwebEventCount ?? 0,
      input.rrwebEvents.length
    ),
    isGhostReplay: false,
    stageCount: input.submissions.length,
  });

  // 3. Compress and persist rrweb replay archive to .local-r2/replays/<matchId>.json.gz.
  const archive = await archiveReplayEvents({
    matchId,
    events: input.rrwebEvents,
    metadata: {
      arenaSlug: input.arenaSlug,
      mode: input.mode,
      isGhost: input.isGhost,
      integrityScore: integrity.integrityScore,
      status: integrity.status,
    },
  });

  // 4. Transactional OpenSkill settlement in Postgres.
  try {
    const settlement = await settleMatchRatings({
      matchId,
      arenaSlug: input.arenaSlug,
      mode: input.mode,
      puzzleIds,
      players: [
        {
          userId: input.userId,
          isGhost: false,
          rawScore: serverRawScore,
          solveMs: totalSolveMs,
          stageSplitsMs,
          integrityScore: integrity.integrityScore,
          replayR2Key: archive.key,
        },
        {
          userId: input.opponentUserId,
          isGhost: input.isGhost,
          rawScore: input.opponentRawScore,
          solveMs: input.opponentSolveMs,
          stageSplitsMs: input.opponentStageSplitsMs ?? [],
          integrityScore: input.opponentIntegrityScore,
          replayR2Key: null,
        },
      ],
    });

    const primaryPlayer = settlement.players[0];

    let receiptSigned = false;
    let receiptHash: string | null = null;
    const firstExpectedHash = verificationResults[0]?.expectedHash ?? null;
    if (settlement.status === "verified" && firstExpectedHash) {
      try {
        const signed = await signMatchReceipt({
          match_id: settlement.matchId,
          arena: settlement.arenaSlug,
          expected_hash: firstExpectedHash,
          solve_ms: totalSolveMs,
          elo_delta: primaryPlayer.eloDelta,
          integrity_score: integrity.integrityScore,
          stage_splits_ms: stageSplitsMs,
        });
        receiptSigned = true;
        receiptHash = signed.receipt.receipt_hash;
      } catch {
        receiptSigned = false;
      }
    }

    return NextResponse.json(
      {
        matchId: settlement.matchId,
        arenaSlug: settlement.arenaSlug,
        status: settlement.status,
        rated: settlement.rated,
        integrityScore: integrity.integrityScore,
        integrityThreshold: integrity.threshold,
        flags: integrity.flags,
        explanation: integrity.explanation,
        displayEloBefore: primaryPlayer.displayEloBefore,
        displayEloAfter: primaryPlayer.displayEloAfter,
        eloDelta: primaryPlayer.eloDelta,
        division: primaryPlayer.division,
        isGhost: settlement.isGhost,
        replayR2Key: archive.key,
        verified: allVerified,
        receiptSigned,
        receiptHash,
        receiptUrl: `/v/${settlement.matchId}`,
        rankCardUrl: `/api/og/rank-card?matchId=${settlement.matchId}`,
        rawScore: serverRawScore,
        solveMs: totalSolveMs,
        verificationResults,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    const pgCode = getPgErrorCode(error);
    if (pgCode === "23503") {
      return NextResponse.json(
        { error: "Referenced user or arena does not exist." },
        { status: 404 }
      );
    }
    throw error;
  }
}
