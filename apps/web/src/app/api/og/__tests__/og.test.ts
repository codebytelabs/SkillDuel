import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getSqlClient } from "@skillduel/db";
import {
  ML_DSA_PREVIEW_DISCLOSURE,
  resolveLocalR2Dir,
  signMatchReceipt,
} from "@skillduel/receipts";
import { canonicalHash } from "@skillduel/shared/hash";
import { GET } from "../rank-card/route";
import { loadMatchVerificationData } from "../rank-card/data";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TEST_MATCH_ID = randomUUID();
const TEST_USER_ID = "10000000-0000-4000-8000-000000000002";

function readPngDimensions(buffer: Buffer): { width: number; height: number } {
  expect(buffer.length).toBeGreaterThan(24);
  expect(buffer.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
  const ihdrType = buffer.subarray(12, 16).toString("ascii");
  expect(ihdrType).toBe("IHDR");
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

describe("Satori Rank Card OG PNG API", () => {
  const expectedHash = canonicalHash({ stage: "sql-speedrun", total: 1842 });
  let passedCount = 0;

  beforeAll(async () => {
    const sql = getSqlClient();
    await sql`
      INSERT INTO matches (id, arena_slug, mode, puzzle_ids, status)
      VALUES (${TEST_MATCH_ID}::uuid, 'sql-speedrun', 'ranked-1v1', '[]'::jsonb, 'completed')
    `;

    await sql`
      INSERT INTO match_participants (
        match_id,
        user_id,
        is_ghost,
        raw_score,
        solve_ms,
        stage_splits_ms,
        integrity_score,
        elo_before,
        elo_after,
        elo_delta,
        replay_r2_key
      )
      VALUES (
        ${TEST_MATCH_ID}::uuid,
        ${TEST_USER_ID}::uuid,
        false,
        300,
        74900,
        ${JSON.stringify([19800, 29600, 25500])}::jsonb,
        0.99,
        1808,
        1842,
        34,
        NULL
      )
    `;

    await signMatchReceipt(
      {
        match_id: TEST_MATCH_ID,
        arena: "sql-speedrun",
        expected_hash: expectedHash,
        solve_ms: 74900,
        elo_delta: 34,
        integrity_score: 0.99,
        stage_splits_ms: [19800, 29600, 25500],
        issued_at: "2026-12-23T12:15:00.000Z",
      },
      { enableMlDsaPreview: true }
    );
  });

  afterAll(async () => {
    const sql = getSqlClient();
    await sql`DELETE FROM matches WHERE id = ${TEST_MATCH_ID}::uuid`;
    const receiptFile = path.join(
      resolveLocalR2Dir(),
      "receipts",
      `${TEST_MATCH_ID}.json`
    );
    rmSync(receiptFile, { force: true });
    await closeDb();
    if (passedCount === 3) {
      console.log("RECEIPTS_OG_PASSED");
    }
  });

  it("renders valid 1200x630 OG and 1080x1080 square PNGs via ?demo=1 with fast warm timing", async () => {
    // Cold render (loads TTF font buffers and initializes Satori/Resvg).
    const coldRes = await GET(
      new Request("http://localhost:3000/api/og/rank-card?demo=1&format=og")
    );
    expect(coldRes.status).toBe(200);
    expect(coldRes.headers.get("content-type")).toBe("image/png");
    const coldMs = Number(coldRes.headers.get("x-skillduel-render-ms"));
    const coldBuf = Buffer.from(await coldRes.arrayBuffer());
    expect(readPngDimensions(coldBuf)).toEqual({ width: 1200, height: 630 });

    // One additional JIT warmup pass so steady-state matches live server traffic.
    await GET(new Request("http://localhost:3000/api/og/rank-card?demo=1&format=og"));

    // Warm OG render timing measurement across 3 consecutive calls.
    const warmSamples: number[] = [];
    let warmOgBuf = Buffer.alloc(0);
    for (let i = 0; i < 3; i += 1) {
      const t0 = performance.now();
      const warmOgRes = await GET(
        new Request("http://localhost:3000/api/og/rank-card?demo=1&format=og")
      );
      warmSamples.push(Math.round(performance.now() - t0));
      expect(warmOgRes.status).toBe(200);
      warmOgBuf = Buffer.from(await warmOgRes.arrayBuffer());
      expect(readPngDimensions(warmOgBuf)).toEqual({ width: 1200, height: 630 });
    }
    const sorted = [...warmSamples].sort((a, b) => a - b);
    const medianWarmMs = sorted[1];
    console.log(
      `[og.test] OG 1200x630 render timings -> cold: ${coldMs}ms, warm samples: [${warmSamples.join(", ")}]ms, median: ${medianWarmMs}ms (${warmOgBuf.byteLength} bytes)`
    );
    expect(medianWarmMs).toBeLessThan(200);

    // Square render.
    const t1 = performance.now();
    const squareRes = await GET(
      new Request("http://localhost:3000/api/og/rank-card?demo=1&format=square")
    );
    const squareMs = Math.round(performance.now() - t1);
    expect(squareRes.status).toBe(200);
    const squareBuf = Buffer.from(await squareRes.arrayBuffer());
    expect(readPngDimensions(squareBuf)).toEqual({ width: 1080, height: 1080 });
    console.log(`[og.test] Warm 1080x1080 PNG render: ${squareMs}ms (${squareBuf.byteLength} bytes)`);
    passedCount += 1;
  });

  it("renders a verified signed match card with ML-DSA-65 disclosure and rejects tampered receipts", async () => {
    const data = await loadMatchVerificationData(TEST_MATCH_ID, "http://localhost:3000");
    expect(data).not.toBeNull();
    expect(data?.receiptState).toBe("verified");
    expect(data?.verification?.valid).toBe(true);
    expect(data?.pqPreviewDisclosure).toBe(ML_DSA_PREVIEW_DISCLOSURE);

    const res = await GET(
      new Request(
        `http://localhost:3000/api/og/rank-card?matchId=${TEST_MATCH_ID}&format=og`
      )
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("x-skillduel-receipt-state")).toBe("verified");
    const pngBuf = Buffer.from(await res.arrayBuffer());
    expect(readPngDimensions(pngBuf)).toEqual({ width: 1200, height: 630 });

    // Tamper stored elo_delta in Postgres and ensure live server verification catches it.
    const sql = getSqlClient();
    const existingRows = await sql<{ receipt_json: { receipt: Record<string, unknown>; payload: Record<string, unknown> } }[]>`
      SELECT receipt_json
      FROM match_receipts
      WHERE match_id = ${TEST_MATCH_ID}::uuid
    `;
    const existing = existingRows[0];
    expect(existing).toBeDefined();
    const tamperedJson = {
      receipt: existing.receipt_json.receipt,
      payload: { ...existing.receipt_json.payload, elo_delta: 999 },
    };
    await sql`
      UPDATE match_receipts
      SET receipt_json = ${JSON.stringify(tamperedJson)}::jsonb
      WHERE match_id = ${TEST_MATCH_ID}::uuid
    `;

    const tamperedData = await loadMatchVerificationData(
      TEST_MATCH_ID,
      "http://localhost:3000"
    );
    expect(tamperedData?.receiptState).toBe("failed");
    expect(tamperedData?.verification?.valid).toBe(false);

    const tamperedRes = await GET(
      new Request(
        `http://localhost:3000/api/og/rank-card?matchId=${TEST_MATCH_ID}&format=og`
      )
    );
    expect(tamperedRes.status).toBe(200);
    expect(tamperedRes.headers.get("x-skillduel-receipt-state")).toBe("failed");
    expect(tamperedRes.headers.get("cache-control")).toContain("no-store");
    passedCount += 1;
  });

  it("handles missing, malformed, and unknown matchId cleanly", async () => {
    const missing = await GET(new Request("http://localhost:3000/api/og/rank-card"));
    expect(missing.status).toBe(400);

    const malformed = await GET(
      new Request("http://localhost:3000/api/og/rank-card?matchId=not-a-uuid")
    );
    expect(malformed.status).toBe(400);

    const unknown = await GET(
      new Request(`http://localhost:3000/api/og/rank-card?matchId=${randomUUID()}`)
    );
    expect(unknown.status).toBe(404);
    passedCount += 1;
  });
});
