import { NextResponse } from "next/server";
import { getSqlClient } from "@skillduel/db";
import { UUID_REGEX, readReplayBufferFromLocalR2 } from "../../_lib";

export const dynamic = "force-dynamic";

const TARGET_REEL_MS = 30_000;

interface NormalizedReelEvent {
  index: number;
  origMs: number;
  reelMs: number;
  type: string;
  stage: number | null;
  progressPct: number | null;
  label: string;
}

function normalizeReplayEvents(
  parsed: Record<string, unknown>,
  fallbackSplitsMs: number[],
  solveMs: number
): {
  format: "rrweb" | "verified_ghost_timeline";
  rawEventCount: number;
  events: NormalizedReelEvent[];
  totalDurationMs: number;
  speedMultiplier: number;
} {
  const rawEvents = Array.isArray(parsed.events) ? parsed.events : [];
  const totalDurationMs = Math.max(
    solveMs > 0 ? solveMs : 0,
    fallbackSplitsMs.reduce((acc, v) => acc + v, 0),
    1000
  );

  // Ghost timeline format (t_ms / stage / type / progress_pct)
  const looksLikeGhost =
    rawEvents.length > 0 &&
    typeof rawEvents[0] === "object" &&
    rawEvents[0] !== null &&
    "t_ms" in (rawEvents[0] as Record<string, unknown>);

  if (looksLikeGhost) {
    const lastT = Number(
      (rawEvents[rawEvents.length - 1] as Record<string, unknown>).t_ms ?? totalDurationMs
    );
    const effectiveTotal = Math.max(lastT, totalDurationMs, 1000);
    const speedMultiplier = Number((effectiveTotal / TARGET_REEL_MS).toFixed(2));
    const events: NormalizedReelEvent[] = rawEvents.map((ev, index) => {
      const rec = ev as Record<string, unknown>;
      const origMs = Math.max(0, Number(rec.t_ms ?? 0));
      const stage = typeof rec.stage === "number" ? rec.stage : null;
      const progressPct = typeof rec.progress_pct === "number" ? rec.progress_pct : null;
      const evType = typeof rec.type === "string" ? rec.type : "checkpoint";
      const label =
        evType === "stage_start"
          ? `Stage ${stage ?? 1} started`
          : evType === "stage_pass"
            ? `Stage ${stage ?? 1} passed`
            : evType === "duel_finish"
              ? "Duel verified complete"
              : `Stage ${stage ?? 1} checkpoint`;
      return {
        index,
        origMs,
        reelMs: Math.round((origMs / effectiveTotal) * TARGET_REEL_MS),
        type: evType,
        stage,
        progressPct,
        label,
      };
    });

    return {
      format: "verified_ghost_timeline",
      rawEventCount: rawEvents.length,
      events,
      totalDurationMs: effectiveTotal,
      speedMultiplier,
    };
  }

  // rrweb event stream format (type / timestamp / data)
  if (rawEvents.length > 0) {
    const firstTs = Number(
      (rawEvents[0] as Record<string, unknown>).timestamp ?? 0
    );
    const lastTs = Number(
      (rawEvents[rawEvents.length - 1] as Record<string, unknown>).timestamp ?? firstTs + totalDurationMs
    );
    const span = Math.max(lastTs - firstTs, 1000);
    const speedMultiplier = Number((span / TARGET_REEL_MS).toFixed(2));
    const sampleStep = Math.max(1, Math.floor(rawEvents.length / 40));
    const sampled = rawEvents.filter((_, i) => i % sampleStep === 0 || i === rawEvents.length - 1);

    const events: NormalizedReelEvent[] = sampled.map((ev, index) => {
      const rec = ev as Record<string, unknown>;
      const rawTs = Number(rec.timestamp ?? firstTs);
      const origMs = Math.max(0, rawTs - firstTs);
      const rrType = Number(rec.type ?? 0);
      const typeLabel =
        rrType === 2
          ? "full_snapshot"
          : rrType === 3
            ? "incremental_mutation"
            : rrType === 4
              ? "meta"
              : "telemetry_event";
      const pct = Math.min(100, Math.round((origMs / span) * 100));
      return {
        index,
        origMs,
        reelMs: Math.round((origMs / span) * TARGET_REEL_MS),
        type: typeLabel,
        stage: null,
        progressPct: pct,
        label:
          typeLabel === "full_snapshot"
            ? "Arena DOM snapshot captured"
            : typeLabel === "incremental_mutation"
              ? "DOM input / edit telemetry"
              : "Arena telemetry frame",
      };
    });

    return {
      format: "rrweb",
      rawEventCount: rawEvents.length,
      events,
      totalDurationMs: span,
      speedMultiplier,
    };
  }

  // Fallback derived strictly from real stageSplitsMs stored in Postgres.
  const effectiveTotal = Math.max(
    fallbackSplitsMs.reduce((a, b) => a + b, 0),
    totalDurationMs,
    1000
  );
  let cursor = 0;
  const events: NormalizedReelEvent[] = [
    {
      index: 0,
      origMs: 0,
      reelMs: 0,
      type: "stage_start",
      stage: 1,
      progressPct: 0,
      label: "Duel started",
    },
  ];
  fallbackSplitsMs.forEach((splitMs, idx) => {
    cursor += splitMs;
    const pct = Math.round(((idx + 1) / Math.max(fallbackSplitsMs.length, 1)) * 100);
    events.push({
      index: idx + 1,
      origMs: cursor,
      reelMs: Math.round((cursor / effectiveTotal) * TARGET_REEL_MS),
      type: idx === fallbackSplitsMs.length - 1 ? "duel_finish" : "stage_pass",
      stage: idx + 1,
      progressPct: pct,
      label: `Stage ${idx + 1} verified (${(splitMs / 1000).toFixed(1)}s)`,
    });
  });

  return {
    format: "verified_ghost_timeline",
    rawEventCount: 0,
    events,
    totalDurationMs: effectiveTotal,
    speedMultiplier: Number((effectiveTotal / TARGET_REEL_MS).toFixed(2)),
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ matchId: string }> }
): Promise<NextResponse> {
  const { matchId } = await context.params;
  if (!UUID_REGEX.test(matchId)) {
    return NextResponse.json({ error: "Invalid matchId UUID." }, { status: 400 });
  }

  const sql = getSqlClient();
  // STRICT PRIVACY GATE: only return replay data when the owning participant has open_to_intros = true.
  const rows = await sql<
    Array<{
      match_id: string;
      arena_slug: string;
      arena_title: string;
      pseudonym: string;
      proctored_verified: boolean;
      solve_ms: number;
      stage_splits_ms: number[] | null;
      integrity_score: number;
      elo_before: number | null;
      elo_after: number | null;
      replay_r2_key: string | null;
      is_ghost: boolean;
      receipt_hash: string | null;
      receipt_json: Record<string, unknown> | null;
      signature_alg: string | null;
      signature_b64: string | null;
      public_key_b64: string | null;
      signed_at: Date | null;
    }>
  >`
    SELECT
      mp.match_id,
      m.arena_slug,
      a.title AS arena_title,
      tp.pseudonym,
      tp.proctored_verified,
      mp.solve_ms,
      mp.stage_splits_ms,
      mp.integrity_score,
      mp.elo_before,
      mp.elo_after,
      mp.replay_r2_key,
      mp.is_ghost,
      mr.receipt_hash,
      mr.receipt_json,
      mr.signature_alg,
      mr.signature_b64,
      mr.public_key_b64,
      mr.signed_at
    FROM match_participants mp
    INNER JOIN matches m ON m.id = mp.match_id
    INNER JOIN arenas a ON a.slug = m.arena_slug
    INNER JOIN talent_profiles tp ON tp.user_id = mp.user_id
    LEFT JOIN match_receipts mr ON mr.match_id = mp.match_id
    WHERE mp.match_id = ${matchId}
      AND tp.open_to_intros = true
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json(
      { error: "Skill Reel unavailable or candidate is not open to Scout Intros." },
      { status: 403 }
    );
  }

  const row = rows[0];
  const stageSplitsMs = Array.isArray(row.stage_splits_ms) ? row.stage_splits_ms : [];
  const replayFile = await readReplayBufferFromLocalR2(row.replay_r2_key, row.match_id);

  let parsedReplay: Record<string, unknown> = {};
  if (replayFile) {
    try {
      parsedReplay = JSON.parse(replayFile.rawText) as Record<string, unknown>;
    } catch {
      parsedReplay = {};
    }
  }

  const reel = normalizeReplayEvents(parsedReplay, stageSplitsMs, row.solve_ms);

  return NextResponse.json({
    matchId: row.match_id,
    pseudonym: row.pseudonym,
    arenaSlug: row.arena_slug,
    arenaTitle: row.arena_title,
    proctoredVerified: row.proctored_verified,
    isGhost: row.is_ghost,
    integrityScore: row.integrity_score,
    solveMs: row.solve_ms,
    stageSplitsMs,
    elo: row.elo_after ?? row.elo_before ?? null,
    targetDurationMs: TARGET_REEL_MS,
    hasArchivedReplay: Boolean(replayFile),
    storageKey: replayFile?.key ?? null,
    storageCompressed: replayFile?.isGzip ?? false,
    reel,
    receipt: row.signature_alg
      ? {
          verified: true,
          status: "signed",
          signatureAlg: row.signature_alg,
          receiptHash: row.receipt_hash,
          signaturePreview: row.signature_b64?.slice(0, 32) ?? null,
          publicKeyPreview: row.public_key_b64?.slice(0, 32) ?? null,
          signedAt: row.signed_at,
          payload: row.receipt_json,
          disclosure:
            row.signature_alg.includes("ML-DSA")
              ? "ML-DSA-65 Developer Preview (audit pending; Ed25519 authoritative)."
              : "Signed server-side with Ed25519.",
        }
      : {
          verified: false,
          status: "unsigned_seed_ghost",
          signatureAlg: null,
          receiptHash: null,
          signaturePreview: null,
          publicKeyPreview: null,
          signedAt: null,
          payload: null,
          disclosure:
            "Seeded Verified Ghost run without a live match_receipts signature row.",
        },
  });
}
