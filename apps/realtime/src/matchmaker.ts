import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Redis from "ioredis";
import { getSqlClient } from "@skillduel/db";
import {
  ArenaSlugSchema,
  createStorageProvider,
  GHOST_ELO_BAND,
  GHOST_FALLBACK_MS,
  INTEGRITY_THRESHOLD,
  VerifiedGhostSchema,
  type ArenaSlug,
  type StorageProvider,
  type VerifiedGhost,
} from "@skillduel/shared";

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(MODULE_DIR, "../../..");

export const DEFAULT_COOLDOWN_SECONDS = 1800; // 30 minutes
export const QUEUE_META_TTL_SECONDS = 120;
export const MATCHED_FLAG_TTL_SECONDS = 120;

export function getQueueKey(arenaSlug: string): string {
  return `sd:queue:${arenaSlug}`;
}

export function getQueueMetaKey(arenaSlug: string, userId: string): string {
  return `sd:queue:meta:${arenaSlug}:${userId}`;
}

export function getCooldownKey(userA: string, userB: string): string {
  const [first, second] = [userA, userB].sort();
  return `sd:cooldown:${first}:${second}`;
}

export function getMatchedRoomKey(roomId: string): string {
  return `sd:matched:${roomId}`;
}

export function resolveLocalR2Dir(): string {
  const configured = process.env.LOCAL_R2_DIR ?? ".local-r2";
  if (path.isAbsolute(configured)) {
    return configured;
  }
  const fromCwd = path.resolve(process.cwd(), configured);
  if (existsSync(path.join(fromCwd, "replays"))) {
    return fromCwd;
  }
  return path.resolve(REPO_ROOT, configured);
}

export function getGhostFallbackMs(): number {
  const raw = process.env.GHOST_FALLBACK_MS;
  if (raw !== undefined && raw !== "") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }
  return GHOST_FALLBACK_MS;
}

export interface QueueEntryMeta {
  userId: string;
  handle: string;
  displayElo: number;
  roomId: string;
  matchId: string;
  enqueuedAtMs: number;
}

export interface EnqueuePlayerInput {
  arenaSlug: ArenaSlug;
  userId: string;
  handle?: string;
  displayElo: number;
  roomId: string;
  matchId: string;
}

export type EnqueueResult =
  | {
      matched: true;
      roomId: string;
      matchId: string;
      opponentUserId: string;
      opponentHandle: string;
      opponentDisplayElo: number;
    }
  | {
      matched: false;
      roomId: string;
      matchId: string;
    };

export interface MatchmakerOptions {
  redisUrl?: string;
  redis?: Redis;
  eloBand?: number;
  cooldownSeconds?: number;
}

/**
 * Atomic Lua script: pairs candidateId (already in sorted set) with requesterId
 * only if candidate is still present and no cooldown key exists between them.
 * Removes both from queue, deletes candidate meta, and sets 30-min cooldown.
 */
const ATOMIC_PAIR_SCRIPT = `
local queueKey = KEYS[1]
local cooldownKey = KEYS[2]
local candidateMetaKey = KEYS[3]
local requesterMetaKey = KEYS[4]

local candidateId = ARGV[1]
local requesterId = ARGV[2]
local cooldownTtl = tonumber(ARGV[3])

local candidateScore = redis.call("ZSCORE", queueKey, candidateId)
if not candidateScore then
  return 0
end

if redis.call("EXISTS", cooldownKey) == 1 then
  return 0
end

redis.call("ZREM", queueKey, candidateId, requesterId)
redis.call("DEL", candidateMetaKey, requesterMetaKey)
redis.call("SET", cooldownKey, "1", "EX", cooldownTtl)
return 1
`;

export class RedisMatchmaker {
  public readonly redis: Redis;
  public readonly eloBand: number;
  public readonly cooldownSeconds: number;
  private readonly ownsRedis: boolean;

  constructor(options: MatchmakerOptions = {}) {
    if (options.redis) {
      this.redis = options.redis;
      this.ownsRedis = false;
    } else {
      const redisUrl = options.redisUrl ?? process.env.REDIS_URL ?? "redis://localhost:6379";
      this.redis = new Redis(redisUrl, { maxRetriesPerRequest: 3 });
      this.ownsRedis = true;
    }
    this.eloBand = options.eloBand ?? GHOST_ELO_BAND;
    this.cooldownSeconds = options.cooldownSeconds ?? DEFAULT_COOLDOWN_SECONDS;
  }

  async ping(): Promise<boolean> {
    try {
      const pong = await this.redis.ping();
      return pong === "PONG";
    } catch {
      return false;
    }
  }

  async hasCooldown(userA: string, userB: string): Promise<boolean> {
    const exists = await this.redis.exists(getCooldownKey(userA, userB));
    return exists === 1;
  }

  async setCooldown(
    userA: string,
    userB: string,
    ttlSeconds: number = this.cooldownSeconds
  ): Promise<void> {
    await this.redis.set(getCooldownKey(userA, userB), "1", "EX", ttlSeconds);
  }

  async clearCooldown(userA: string, userB: string): Promise<void> {
    await this.redis.del(getCooldownKey(userA, userB));
  }

  async getCooldownTtl(userA: string, userB: string): Promise<number> {
    return this.redis.ttl(getCooldownKey(userA, userB));
  }

  async markRoomMatched(roomId: string, ttlSeconds: number = MATCHED_FLAG_TTL_SECONDS): Promise<void> {
    await this.redis.set(getMatchedRoomKey(roomId), "1", "EX", ttlSeconds);
  }

  async isRoomMatched(roomId: string): Promise<boolean> {
    const exists = await this.redis.exists(getMatchedRoomKey(roomId));
    return exists === 1;
  }

  async clearRoomMatched(roomId: string): Promise<void> {
    await this.redis.del(getMatchedRoomKey(roomId));
  }

  async queueSize(arenaSlug: ArenaSlug): Promise<number> {
    return this.redis.zcard(getQueueKey(arenaSlug));
  }

  async dequeuePlayer(arenaSlug: ArenaSlug, userId: string): Promise<void> {
    await this.redis
      .multi()
      .zrem(getQueueKey(arenaSlug), userId)
      .del(getQueueMetaKey(arenaSlug, userId))
      .exec();
  }

  async clearArenaQueue(arenaSlug: ArenaSlug): Promise<void> {
    const queueKey = getQueueKey(arenaSlug);
    const members = await this.redis.zrange(queueKey, 0, -1);
    const multi = this.redis.multi();
    multi.del(queueKey);
    for (const userId of members) {
      multi.del(getQueueMetaKey(arenaSlug, userId));
    }
    await multi.exec();
  }

  async findLiveOpponent(
    arenaSlug: ArenaSlug,
    userId: string,
    displayElo: number
  ): Promise<Array<{ userId: string; displayElo: number; eloDiff: number }>> {
    const minScore = displayElo - this.eloBand;
    const maxScore = displayElo + this.eloBand;
    const raw = await this.redis.zrangebyscore(
      getQueueKey(arenaSlug),
      minScore,
      maxScore,
      "WITHSCORES"
    );

    const candidates: Array<{ userId: string; displayElo: number; eloDiff: number }> = [];
    for (let i = 0; i < raw.length; i += 2) {
      const candidateId = raw[i];
      const score = Number(raw[i + 1]);
      if (!candidateId || candidateId === userId || !Number.isFinite(score)) {
        continue;
      }
      candidates.push({
        userId: candidateId,
        displayElo: score,
        eloDiff: Math.abs(score - displayElo),
      });
    }

    candidates.sort((a, b) => a.eloDiff - b.eloDiff);
    return candidates;
  }

  async tryPair(
    arenaSlug: ArenaSlug,
    requesterId: string,
    candidateId: string
  ): Promise<boolean> {
    const res = await this.redis.eval(
      ATOMIC_PAIR_SCRIPT,
      4,
      getQueueKey(arenaSlug),
      getCooldownKey(requesterId, candidateId),
      getQueueMetaKey(arenaSlug, candidateId),
      getQueueMetaKey(arenaSlug, requesterId),
      candidateId,
      requesterId,
      String(this.cooldownSeconds)
    );
    return Number(res) === 1;
  }

  async enqueuePlayer(input: EnqueuePlayerInput): Promise<EnqueueResult> {
    const arenaSlug = ArenaSlugSchema.parse(input.arenaSlug);
    const displayElo = Math.round(input.displayElo);
    const handle = input.handle ?? `player-${input.userId.slice(0, 6)}`;
    const queueKey = getQueueKey(arenaSlug);

    // Search closest live candidates within +/- eloBand
    const candidates = await this.findLiveOpponent(arenaSlug, input.userId, displayElo);
    for (const candidate of candidates) {
      if (await this.hasCooldown(input.userId, candidate.userId)) {
        continue;
      }

      const metaRaw = await this.redis.get(getQueueMetaKey(arenaSlug, candidate.userId));
      let meta: QueueEntryMeta | null = null;
      if (metaRaw) {
        try {
          meta = JSON.parse(metaRaw) as QueueEntryMeta;
        } catch {
          meta = null;
        }
      }

      if (!meta || !meta.roomId) {
        // Stale queue entry without room metadata; clean it up and continue
        await this.dequeuePlayer(arenaSlug, candidate.userId);
        continue;
      }

      const paired = await this.tryPair(arenaSlug, input.userId, candidate.userId);
      if (paired) {
        await this.markRoomMatched(meta.roomId);
        return {
          matched: true,
          roomId: meta.roomId,
          matchId: meta.matchId,
          opponentUserId: candidate.userId,
          opponentHandle: meta.handle,
          opponentDisplayElo: candidate.displayElo,
        };
      }
    }

    // No live match found; add player to sorted set with room metadata
    const meta: QueueEntryMeta = {
      userId: input.userId,
      handle,
      displayElo,
      roomId: input.roomId,
      matchId: input.matchId,
      enqueuedAtMs: Date.now(),
    };

    await this.redis
      .multi()
      .zadd(queueKey, displayElo, input.userId)
      .set(
        getQueueMetaKey(arenaSlug, input.userId),
        JSON.stringify(meta),
        "EX",
        QUEUE_META_TTL_SECONDS
      )
      .exec();

    return {
      matched: false,
      roomId: input.roomId,
      matchId: input.matchId,
    };
  }

  async registerWaitingPlayer(input: EnqueuePlayerInput): Promise<void> {
    const arenaSlug = ArenaSlugSchema.parse(input.arenaSlug);
    const displayElo = Math.round(input.displayElo);
    const handle = input.handle ?? `player-${input.userId.slice(0, 6)}`;
    const meta: QueueEntryMeta = {
      userId: input.userId,
      handle,
      displayElo,
      roomId: input.roomId,
      matchId: input.matchId,
      enqueuedAtMs: Date.now(),
    };

    await this.redis
      .multi()
      .zadd(getQueueKey(arenaSlug), displayElo, input.userId)
      .set(
        getQueueMetaKey(arenaSlug, input.userId),
        JSON.stringify(meta),
        "EX",
        QUEUE_META_TTL_SECONDS
      )
      .exec();
  }

  async close(): Promise<void> {
    if (this.ownsRedis) {
      await this.redis.quit();
    }
  }
}

export interface SelectedGhost {
  is_ghost: true;
  handle: string;
  disclosure: string;
  replayKey: string;
  inEloBand: boolean;
  timeline: VerifiedGhost;
}

export class GhostSelector {
  private readonly storage: StorageProvider;
  private readonly eloBand: number;

  constructor(options?: { storage?: StorageProvider; eloBand?: number }) {
    this.storage =
      options?.storage ??
      createStorageProvider({
        driver: process.env.STORAGE_DRIVER ?? "local",
        localDir: resolveLocalR2Dir(),
      });
    this.eloBand = options?.eloBand ?? GHOST_ELO_BAND;
  }

  async selectGhost(arenaSlug: ArenaSlug, targetElo: number): Promise<SelectedGhost> {
    const validatedArena = ArenaSlugSchema.parse(arenaSlug);

    const sql = getSqlClient();
    const rows = await sql<
      Array<{
        matchId: string;
        userId: string;
        eloBefore: number | null;
        solveMs: number;
        stageSplitsMs: number[];
        integrityScore: number;
        replayR2Key: string | null;
        handle: string;
      }>
    >`
      SELECT
        mp.match_id AS "matchId",
        mp.user_id AS "userId",
        mp.elo_before AS "eloBefore",
        mp.solve_ms AS "solveMs",
        mp.stage_splits_ms AS "stageSplitsMs",
        mp.integrity_score AS "integrityScore",
        mp.replay_r2_key AS "replayR2Key",
        u.handle AS "handle"
      FROM match_participants mp
      INNER JOIN matches m ON m.id = mp.match_id
      INNER JOIN users u ON u.id = mp.user_id
      WHERE m.arena_slug = ${validatedArena}
        AND m.status = 'completed'
        AND mp.is_ghost = true
        AND mp.integrity_score >= ${INTEGRITY_THRESHOLD}
    `;

    const validRows = rows.filter((row) => Boolean(row.replayR2Key));
    if (validRows.length === 0) {
      throw new Error(`No Verified Ghost timelines available for arena "${validatedArena}".`);
    }

    const withDiff = validRows
      .map((row) => ({
        row,
        elo: row.eloBefore ?? 1000,
        diff: Math.abs((row.eloBefore ?? 1000) - targetElo),
      }))
      .sort((a, b) => a.diff - b.diff);

    const inBand = withDiff.filter((item) => item.diff <= this.eloBand);
    const chosen = inBand[0] ?? withDiff[0];
    const replayKey = chosen.row.replayR2Key as string;

    const rawTimeline = await this.storage.getJson<unknown>(replayKey);
    if (!rawTimeline) {
      throw new Error(`Verified Ghost replay missing in storage at key "${replayKey}".`);
    }

    const timeline = VerifiedGhostSchema.parse(rawTimeline);
    const disclosure = `Matched with Verified Ghost (${timeline.display_elo} Elo) - real recorded human run.`;

    return {
      is_ghost: true,
      handle: `Verified Ghost (${timeline.display_elo})`,
      disclosure,
      replayKey,
      inEloBand: chosen.diff <= this.eloBand,
      timeline: {
        ...timeline,
        is_ghost: true,
        disclosure,
      },
    };
  }
}
