import { NextResponse } from "next/server";
import { z } from "zod";
import { getSqlClient } from "@skillduel/db";

export const dynamic = "force-dynamic";

const MatchIdSchema = z.string().uuid();

interface MatchRow {
  id: string;
  arena_slug: string;
  mode: string;
  puzzle_ids: unknown;
  started_at: string | Date;
  ended_at: string | Date | null;
  status: string;
}

interface ParticipantRow {
  user_id: string;
  handle: string;
  display_name: string;
  is_ghost: boolean;
  raw_score: number;
  solve_ms: number;
  stage_splits_ms: unknown;
  integrity_score: number;
  elo_before: number | null;
  elo_after: number | null;
  elo_delta: number | null;
  replay_r2_key: string | null;
  submitted_at: string | Date | null;
}

interface ReceiptRow {
  receipt_hash: string;
  signature_alg: string;
  signed_at: string | Date;
  receipt_json: Record<string, unknown>;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ matchId: string }> }
): Promise<NextResponse> {
  const { matchId } = await context.params;
  const parsed = MatchIdSchema.safeParse(matchId);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid matchId UUID." }, { status: 400 });
  }

  const sql = getSqlClient();

  const matchRows = await sql<MatchRow[]>`
    SELECT id, arena_slug, mode, puzzle_ids, started_at, ended_at, status
    FROM matches
    WHERE id = ${parsed.data}
    LIMIT 1
  `;

  const match = matchRows[0];
  if (!match) {
    return NextResponse.json({ error: "Match not found." }, { status: 404 });
  }

  // Expose public profile fields only; never query or return private emails.
  const participants = await sql<ParticipantRow[]>`
    SELECT
      mp.user_id,
      u.handle,
      u.name AS display_name,
      mp.is_ghost,
      mp.raw_score,
      mp.solve_ms,
      mp.stage_splits_ms,
      mp.integrity_score,
      mp.elo_before,
      mp.elo_after,
      mp.elo_delta,
      mp.replay_r2_key,
      mp.submitted_at
    FROM match_participants mp
    JOIN users u ON u.id = mp.user_id
    WHERE mp.match_id = ${parsed.data}
    ORDER BY mp.is_ghost ASC, mp.raw_score DESC, mp.solve_ms ASC
  `;

  const receiptRows = await sql<ReceiptRow[]>`
    SELECT receipt_hash, signature_alg, signed_at, receipt_json
    FROM match_receipts
    WHERE match_id = ${parsed.data}
    LIMIT 1
  `;

  const receipt = receiptRows[0] ?? null;

  return NextResponse.json(
    {
      matchId: match.id,
      arenaSlug: match.arena_slug,
      mode: match.mode,
      status: match.status,
      puzzleIds: Array.isArray(match.puzzle_ids) ? match.puzzle_ids : [],
      startedAt: match.started_at,
      endedAt: match.ended_at,
      isGhost: participants.some((p) => p.is_ghost),
      participants: participants.map((p) => ({
        userId: p.user_id,
        handle: p.handle,
        displayName: p.display_name,
        isGhost: p.is_ghost,
        rawScore: p.raw_score,
        solveMs: p.solve_ms,
        stageSplitsMs: Array.isArray(p.stage_splits_ms) ? p.stage_splits_ms : [],
        integrityScore: p.integrity_score,
        eloBefore: p.elo_before,
        eloAfter: p.elo_after,
        eloDelta: p.elo_delta,
        replayR2Key: p.replay_r2_key,
        submittedAt: p.submitted_at,
      })),
      receipt: receipt
        ? {
            receiptHash: receipt.receipt_hash,
            signatureAlg: receipt.signature_alg,
            signedAt: receipt.signed_at,
            metadata: receipt.receipt_json,
          }
        : null,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
