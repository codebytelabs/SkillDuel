import crypto from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { readReplayEvents } from "@skillduel/anticheat";
import { closeDb, getSqlClient } from "@skillduel/db";
import { createStorageProvider } from "@skillduel/shared/storage";
import { POST as settlePost } from "../settle/route";
import { GET as getMatch } from "../[matchId]/route";

const sql = getSqlClient();
const createdUserIds: string[] = [];
const createdMatchIds: string[] = [];
const storage = createStorageProvider();

async function createTempUser(label: string): Promise<{ id: string; email: string }> {
  const id = crypto.randomUUID();
  const suffix = id.slice(0, 8);
  const email = `api_test_${label}_${suffix}@skillduel.local`;
  await sql`
    INSERT INTO users (id, handle, email, name, plan_tier, role)
    VALUES (${id}, ${`api_${label}_${suffix}`}, ${email}, ${`API ${label}`}, 'free', 'player')
  `;
  createdUserIds.push(id);
  return { id, email };
}

afterAll(async () => {
  for (const matchId of createdMatchIds) {
    await sql`DELETE FROM matches WHERE id = ${matchId}`;
    await storage.delete(`replays/${matchId}.json.gz`);
    await rm(path.resolve(process.cwd(), ".local-r2/replays", `${matchId}.json.gz`), {
      force: true,
    });
  }
  for (const userId of createdUserIds) {
    await sql`DELETE FROM users WHERE id = ${userId}`;
  }
  await closeDb();
});

describe("match settlement & public lookup API routes", () => {
  it("rejects spoofed client claims, settles paste-burst as unrated, archives gzip replay, and hides private emails", async () => {
    const player = await createTempUser("player");
    const opponent = await createTempUser("opponent");
    const matchId = crypto.randomUUID();
    createdMatchIds.push(matchId);

    const req = new Request("http://localhost:3000/api/matches/settle", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        matchId,
        arenaSlug: "bug-hunt",
        userId: player.id,
        opponentUserId: opponent.id,
        isGhost: false,
        submissions: [
          {
            puzzleSlug: "bug-retry-backoff",
            code: "function retryDelay() { return 0; }",
            solveMs: 12_500,
            claimedPassed: true,
            claimedScore: 9999,
          },
        ],
        opponentRawScore: 100,
        opponentSolveMs: 25_000,
        telemetry: {
          tabBlurCount: 1,
          tabBlurTotalMs: 3_500,
          pasteBursts: [{ chars: 220, elapsedFromBlurMs: 500, stageIndex: 0 }],
          rrwebEventCount: 5,
        },
        rrwebEvents: [
          { type: 2, timestamp: 1000, data: { node: {} } },
          { type: 3, timestamp: 1500, data: { source: 5, text: "return 0;" } },
          { type: 3, timestamp: 2000, data: { source: 5, text: "return 0;" } },
        ],
      }),
    });

    const res = await settlePost(req);
    expect(res.status).toBe(200);
    const payload = await res.json();

    expect(payload.matchId).toBe(matchId);
    expect(payload.verified).toBe(false);
    expect(payload.rawScore).toBe(0);
    expect(payload.status).toBe("unrated");
    expect(payload.rated).toBe(false);
    expect(payload.integrityScore).toBeLessThan(0.8);
    expect(payload.eloDelta).toBe(0);
    expect(payload.displayEloBefore).toBe(1000);
    expect(payload.displayEloAfter).toBe(1000);
    expect(payload.replayR2Key).toBe(`replays/${matchId}.json.gz`);
    expect(payload.verificationResults[0]?.code).toBe("TAMPER_DETECTED");

    const archive = await readReplayEvents(matchId, storage);
    expect(archive).not.toBeNull();
    expect(archive?.scopedSelector).toBe("#skillduel-arena-root");
    expect(archive?.eventCount).toBe(3);

    const getRes = await getMatch(new Request(`http://localhost:3000/api/matches/${matchId}`), {
      params: Promise.resolve({ matchId }),
    });
    expect(getRes.status).toBe(200);
    const bodyText = await getRes.text();
    expect(bodyText).not.toContain(player.email);
    expect(bodyText).not.toContain(opponent.email);
    const summary = JSON.parse(bodyText);
    expect(summary.status).toBe("unrated");
    expect(summary.participants).toHaveLength(2);
  });

  it("returns 400 on invalid UUID and 404 on unknown matchId", async () => {
    const badRes = await getMatch(new Request("http://localhost:3000/api/matches/nope"), {
      params: Promise.resolve({ matchId: "nope" }),
    });
    expect(badRes.status).toBe(400);

    const missingId = crypto.randomUUID();
    const missingRes = await getMatch(
      new Request(`http://localhost:3000/api/matches/${missingId}`),
      { params: Promise.resolve({ matchId: missingId }) }
    );
    expect(missingRes.status).toBe(404);
  });
});
