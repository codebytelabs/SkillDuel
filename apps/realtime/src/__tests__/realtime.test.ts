import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Client as ColyseusClient, type Room as ColyseusRoom } from "colyseus.js";
import { closeDb } from "@skillduel/db";
import { ARENA_SLUGS } from "@skillduel/shared";
import {
  createRealtimeServer,
  type RealtimeServerHandle,
} from "../index.js";
import {
  getCooldownKey,
  getQueueKey,
  GhostSelector,
} from "../matchmaker.js";
import type {
  DuelSettlementPayload,
  OpponentProgressBroadcast,
} from "../rooms/DuelRoom.js";

interface MatchmakeJoinResponse {
  matched: boolean;
  roomId: string;
  matchId: string;
  role: "host" | "guest";
  is_ghost: boolean;
  ghostFallbackMs: number;
  opponent?: {
    userId: string;
    handle: string;
    displayElo: number;
  };
}

function waitForMessage<T>(room: ColyseusRoom, type: string, timeoutMs = 4_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for message "${type}" after ${timeoutMs}ms`));
    }, timeoutMs);
    room.onMessage(type, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

function waitForCondition(
  predicate: () => boolean,
  timeoutMs = 3_000,
  intervalMs = 15
): Promise<void> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const check = () => {
      if (predicate()) {
        resolve();
        return;
      }
      if (Date.now() - started >= timeoutMs) {
        reject(new Error(`Timed out waiting for condition after ${timeoutMs}ms`));
        return;
      }
      setTimeout(check, intervalMs);
    };
    check();
  });
}

async function joinViaHttp(
  baseUrl: string,
  body: { arenaSlug: string; userId: string; handle?: string; displayElo: number }
): Promise<MatchmakeJoinResponse> {
  const res = await fetch(`${baseUrl}/queue/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`HTTP /queue/join failed with ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as MatchmakeJoinResponse;
}

describe("SkillDuel Realtime: Colyseus DuelRoom, Redis Queue & Verified Ghost Fallback", () => {
  let server: RealtimeServerHandle;
  let httpUrl: string;
  let wsUrl: string;
  const openRooms: ColyseusRoom[] = [];
  const cooldownPairsToClean: Array<[string, string]> = [];
  const origFallbackMs = process.env.GHOST_FALLBACK_MS;
  const origTimeScale = process.env.GHOST_TIME_SCALE;

  beforeAll(async () => {
    process.env.GHOST_FALLBACK_MS = "400";
    process.env.GHOST_TIME_SCALE = "0.002";
    server = await createRealtimeServer({ port: 0 });
    httpUrl = `http://localhost:${server.port}`;
    wsUrl = `ws://localhost:${server.port}`;
  });

  beforeEach(async () => {
    for (const slug of ARENA_SLUGS) {
      await server.matchmaker.clearArenaQueue(slug);
    }
    for (const [a, b] of cooldownPairsToClean.splice(0)) {
      await server.matchmaker.clearCooldown(a, b);
    }
  });

  afterAll(async () => {
    for (const room of openRooms.splice(0)) {
      try {
        if (room.connection.isOpen) {
          await room.leave(true);
        }
      } catch {
        // already closed
      }
    }
    for (const slug of ARENA_SLUGS) {
      await server.matchmaker.clearArenaQueue(slug);
    }
    for (const [a, b] of cooldownPairsToClean.splice(0)) {
      await server.matchmaker.clearCooldown(a, b);
    }
    await server.close();
    await closeDb();

    if (origFallbackMs === undefined) delete process.env.GHOST_FALLBACK_MS;
    else process.env.GHOST_FALLBACK_MS = origFallbackMs;

    if (origTimeScale === undefined) delete process.env.GHOST_TIME_SCALE;
    else process.env.GHOST_TIME_SCALE = origTimeScale;
  });

  it("exposes /health with Redis OK and configured ghostFallbackMs", async () => {
    const res = await fetch(`${httpUrl}/health`);
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      status: string;
      redis: string;
      ghostFallbackMs: number;
    };
    expect(data.status).toBe("ok");
    expect(data.redis).toBe("ok");
    expect(data.ghostFallbackMs).toBe(400);
  });

  it("Test 1: pairs 2 live players within +/-150 Elo in <1.0s, syncs stage pips <50ms, never leaks raw solution/query", async () => {
    const userA = randomUUID();
    const userB = randomUUID();
    cooldownPairsToClean.push([userA, userB]);

    const t0 = Date.now();
    const ticketA = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userA,
      handle: "alice",
      displayElo: 1200,
    });
    expect(ticketA.matched).toBe(false);
    expect(await server.matchmaker.queueSize("bug-hunt")).toBe(1);
    const queueKey = getQueueKey("bug-hunt");
    expect(await server.matchmaker.redis.zscore(queueKey, userA)).toBe("1200");

    const ticketB = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userB,
      handle: "bob",
      displayElo: 1320, // +120 Elo, inside +/-150 band
    });
    const pairElapsedMs = Date.now() - t0;

    expect(ticketB.matched).toBe(true);
    expect(ticketB.roomId).toBe(ticketA.roomId);
    expect(ticketB.matchId).toBe(ticketA.matchId);
    expect(ticketB.is_ghost).toBe(false);
    expect(pairElapsedMs).toBeLessThan(1_000);
    expect(await server.matchmaker.queueSize("bug-hunt")).toBe(0);

    const clientA = new ColyseusClient(wsUrl);
    const clientB = new ColyseusClient(wsUrl);
    const roomA = await clientA.joinById(ticketA.roomId, {
      userId: userA,
      handle: "alice",
      arenaSlug: "bug-hunt",
      displayElo: 1200,
    });
    const roomB = await clientB.joinById(ticketB.roomId, {
      userId: userB,
      handle: "bob",
      arenaSlug: "bug-hunt",
      displayElo: 1320,
    });
    openRooms.push(roomA, roomB);

    const settledAPromise = waitForMessage<DuelSettlementPayload>(roomA, "duel_settled", 4_000);
    const settledBPromise = waitForMessage<DuelSettlementPayload>(roomB, "duel_settled", 4_000);

    await waitForCondition(() => roomA.state.status === "active" && roomB.state.status === "active");
    expect(roomA.state.isGhostMatch).toBe(false);
    expect(roomA.state.durationMs).toBe(180_000);

    // Measure live state sync latency (stage_progress -> opponent_progress)
    const secretSolution = "SUPER_SECRET_SOLUTION_TOKEN_98765";
    const secretQuery = "SELECT secret_key FROM vault WHERE id = 1;";
    const progressReceived = waitForMessage<Record<string, unknown>>(roomB, "opponent_progress");

    const sendAt = performance.now();
    roomA.send("stage_progress", {
      stage: 1,
      passed: true,
      progressPct: 33,
      solution: secretSolution,
      query: secretQuery,
      code: secretSolution,
      patch: "diff --git a/secret",
    });

    const received = (await progressReceived) as unknown as OpponentProgressBroadcast &
      Record<string, unknown>;
    const syncLatencyMs = performance.now() - sendAt;

    expect(syncLatencyMs).toBeLessThan(50);
    expect(received.userId).toBe(userA);
    expect(received.is_ghost).toBe(false);
    expect(received.stagesCompleted).toBe(1);
    expect(received.progressPct).toBe(33);
    expect(received.stageTimestampsMs.length).toBe(1);

    // Strictly verify ZERO raw solution/query/code/patch leaks in broadcast OR room state
    const serializedBroadcast = JSON.stringify(received);
    expect(serializedBroadcast).not.toContain(secretSolution);
    expect(serializedBroadcast).not.toContain(secretQuery);
    expect(serializedBroadcast).not.toContain("solution");
    expect(serializedBroadcast).not.toContain("query");
    expect(serializedBroadcast).not.toContain("code");
    expect(serializedBroadcast).not.toContain("patch");

    const serializedState = JSON.stringify(roomB.state.toJSON());
    expect(serializedState).not.toContain(secretSolution);
    expect(serializedState).not.toContain(secretQuery);

    // Finish both players; spoofed solveMs must NOT be trusted over server clock
    await new Promise((r) => setTimeout(r, 80));
    roomA.send("submit_finish", { solveMs: 1, solution: secretSolution });
    roomB.send("submit_finish", { solveMs: 2, query: secretQuery });

    const [settledA, settledB] = await Promise.all([settledAPromise, settledBPromise]);
    expect(settledA.is_ghost).toBe(false);
    expect(settledB.is_ghost).toBe(false);
    expect(settledA.status).toBe("finished");
    expect(settledA.authority).toBe("server_clock_pending_verifier");

    const partA = settledA.participants.find((p) => p.userId === userA);
    expect(partA).toBeDefined();
    expect(partA!.solveMs).toBeGreaterThanOrEqual(50); // server clock ignored spoofed 1ms
    expect(JSON.stringify(settledA)).not.toContain(secretSolution);

    await Promise.all([roomA.leave(true), roomB.leave(true)]);
  });

  it("Test 2: solo player falls back cleanly to a Verified Ghost with is_ghost: true disclosed", async () => {
    const soloUser = randomUUID();
    const ticket = await joinViaHttp(httpUrl, {
      arenaSlug: "sql-speedrun",
      userId: soloUser,
      handle: "solo-sql",
      displayElo: 1200, // within +/-150 of seeded 1220 Verified Ghost
    });
    expect(ticket.matched).toBe(false);

    const client = new ColyseusClient(wsUrl);
    const room = await client.joinById(ticket.roomId, {
      userId: soloUser,
      handle: "solo-sql",
      arenaSlug: "sql-speedrun",
      displayElo: 1200,
    });
    openRooms.push(room);

    const ghostMatchedPromise = waitForMessage<{
      is_ghost: boolean;
      disclosure: string;
      ghost: { userId: string; displayElo: number; totalStages: number };
    }>(room, "ghost_matched", 2_000);
    const ghostPips: OpponentProgressBroadcast[] = [];
    room.onMessage("opponent_progress", (msg: OpponentProgressBroadcast) => {
      if (msg.is_ghost) ghostPips.push(msg);
    });
    const settledPromise = waitForMessage<DuelSettlementPayload>(room, "duel_settled", 4_000);

    const joinAt = Date.now();
    const ghostMatched = await ghostMatchedPromise;
    const fallbackElapsed = Date.now() - joinAt;

    expect(fallbackElapsed).toBeGreaterThanOrEqual(350);
    expect(fallbackElapsed).toBeLessThan(1_500);
    expect(ghostMatched.is_ghost).toBe(true);
    expect(ghostMatched.disclosure).toContain("Verified Ghost");
    expect(ghostMatched.disclosure).not.toContain("—");
    expect(Math.abs(ghostMatched.ghost.displayElo - 1200)).toBeLessThanOrEqual(150);

    // Ghost replay finishes quickly under GHOST_TIME_SCALE=0.002; submit solo finish to settle
    await waitForCondition(() => ghostPips.length >= 2, 2_000);
    room.send("submit_finish", {});

    const settled = await settledPromise;
    expect(settled.is_ghost).toBe(true);
    expect(settled.ghost_disclosure).toContain("Verified Ghost");
    expect(settled.participants.some((p) => p.is_ghost === true)).toBe(true);
    expect(settled.participants.some((p) => p.userId === soloUser && p.is_ghost === false)).toBe(true);

    // Verify GhostSelector directly loads closest Elo fallback even outside +/-150 band
    const selector = new GhostSelector();
    const farGhost = await selector.selectGhost("bug-hunt", 2400);
    expect(farGhost.is_ghost).toBe(true);
    expect(farGhost.inEloBand).toBe(false);
    expect(farGhost.timeline.display_elo).toBe(1520);

    await room.leave(true);
  });

  it("Test 3: prevents same 2 users from re-matching within 30-min Redis cooldown and enforces +/-150 Elo band", async () => {
    const userA = randomUUID();
    const userB = randomUUID();
    const userOutOfBand = randomUUID();
    cooldownPairsToClean.push([userA, userB], [userA, userOutOfBand], [userB, userOutOfBand]);

    // First match pairs A & B and sets 1800s Redis cooldown
    const firstA = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userA,
      displayElo: 1100,
    });
    const firstB = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userB,
      displayElo: 1150,
    });
    expect(firstA.matched).toBe(false);
    expect(firstB.matched).toBe(true);

    const ttl = await server.matchmaker.getCooldownTtl(userA, userB);
    expect(ttl).toBeGreaterThan(1700);
    expect(ttl).toBeLessThanOrEqual(1800);
    expect(getCooldownKey(userA, userB)).toBe(getCooldownKey(userB, userA));

    // Re-queueing same pair MUST NOT match during cooldown
    const retryA = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userA,
      displayElo: 1100,
    });
    const retryB = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userB,
      displayElo: 1150,
    });
    expect(retryA.matched).toBe(false);
    expect(retryB.matched).toBe(false);
    expect(retryB.roomId).not.toBe(retryA.roomId);

    // Out-of-band Elo player (1400 vs 1100 = +300 diff) MUST NOT match either
    const outBand = await joinViaHttp(httpUrl, {
      arenaSlug: "bug-hunt",
      userId: userOutOfBand,
      displayElo: 1400,
    });
    expect(outBand.matched).toBe(false);

    // Clean up queue entries
    await server.matchmaker.dequeuePlayer("bug-hunt", userA);
    await server.matchmaker.dequeuePlayer("bug-hunt", userB);
    await server.matchmaker.dequeuePlayer("bug-hunt", userOutOfBand);
  });

  it("Test 4: 15s reconnect grace preserves player state across simulated unconsented disconnect", async () => {
    const userA = randomUUID();
    const userB = randomUUID();
    cooldownPairsToClean.push([userA, userB]);

    const ticketA = await joinViaHttp(httpUrl, {
      arenaSlug: "ai-vs-real",
      userId: userA,
      handle: "recon-a",
      displayElo: 1380,
    });
    const ticketB = await joinViaHttp(httpUrl, {
      arenaSlug: "ai-vs-real",
      userId: userB,
      handle: "recon-b",
      displayElo: 1390,
    });
    expect(ticketB.matched).toBe(true);

    const clientA = new ColyseusClient(wsUrl);
    const clientB = new ColyseusClient(wsUrl);
    const roomA = await clientA.joinById(ticketA.roomId, {
      userId: userA,
      handle: "recon-a",
      arenaSlug: "ai-vs-real",
      displayElo: 1380,
    });
    const roomB = await clientB.joinById(ticketB.roomId, {
      userId: userB,
      handle: "recon-b",
      arenaSlug: "ai-vs-real",
      displayElo: 1390,
    });
    openRooms.push(roomB);

    await waitForCondition(() => roomA.state.status === "active" && roomB.state.status === "active");

    // Advance player A to stage 2 before unconsented drop
    roomA.send("stage_progress", { stage: 1, passed: true, progressPct: 33 });
    roomA.send("stage_progress", { stage: 2, passed: true, progressPct: 67 });
    await waitForCondition(() => roomB.state.players.get(userA)?.stagesCompleted === 2);

    const reconnectionToken = roomA.reconnectionToken;
    const savedMatchId = roomA.state.matchId;

    // Simulate unconsented disconnect (close code 4001, NOT 4000 which is Colyseus CONSENTED)
    roomA.connection.close(4001, "simulated drop");
    await waitForCondition(() => roomB.state.players.get(userA)?.connected === false, 2_000);
    // Room stays active and player A state is preserved during 15s grace
    expect(roomB.state.status).toBe("active");
    expect(roomB.state.players.get(userA)?.stagesCompleted).toBe(2);

    // Reconnect within 15s grace window
    const reconnectedA = await clientA.reconnect(reconnectionToken);
    openRooms.push(reconnectedA);

    await waitForCondition(
      () =>
        reconnectedA.state?.players?.get(userA)?.connected === true &&
        roomB.state?.players?.get(userA)?.connected === true,
      2_000
    );

    expect(reconnectedA.state.matchId).toBe(savedMatchId);
    expect(reconnectedA.state.status).toBe("active");
    expect(reconnectedA.state.players.get(userA)?.stagesCompleted).toBe(2);
    expect(reconnectedA.state.players.get(userA)?.progressPct).toBe(67);

    await Promise.all([reconnectedA.leave(true), roomB.leave(true)]);
  });
});
