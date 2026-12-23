import { randomUUID } from "node:crypto";
import { Room, type Client } from "colyseus";
import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import {
  ArenaSlugSchema,
  DEFAULT_DISPLAY_ELO,
  DISCONNECT_GRACE_MS,
  type ArenaSlug,
} from "@skillduel/shared";
import {
  getGhostFallbackMs,
  GhostSelector,
  RedisMatchmaker,
  type SelectedGhost,
} from "../matchmaker.js";

export const DEFAULT_DUEL_DURATION_MS = 180_000;
export const DEFAULT_TOTAL_STAGES = 3;
export const ROOM_PATCH_RATE_MS = 20;

export class PlayerState extends Schema {
  @type("string") userId = "";
  @type("string") handle = "";
  @type("number") displayElo = DEFAULT_DISPLAY_ELO;
  @type("boolean") isGhost = false;
  @type("boolean") connected = true;
  @type("number") stagesCompleted = 0;
  @type("number") totalStages = DEFAULT_TOTAL_STAGES;
  @type("number") progressPct = 0;
  @type("number") solveMs = 0;
  @type("boolean") finished = false;
  @type(["number"]) stageTimestampsMs = new ArraySchema<number>();
}

export class DuelState extends Schema {
  @type("string") matchId = "";
  @type("string") arenaSlug = "bug-hunt";
  @type("string") status = "waiting"; // "waiting" | "active" | "finished"
  @type("number") durationMs = DEFAULT_DUEL_DURATION_MS;
  @type("number") remainingMs = DEFAULT_DUEL_DURATION_MS;
  @type("number") startedAt = 0;
  @type("number") endedAt = 0;
  @type("boolean") isGhostMatch = false;
  @type("string") ghostDisclosure = "";
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
}

export interface DuelRoomCreateOptions {
  arenaSlug?: ArenaSlug;
  matchId?: string;
  durationMs?: number;
  totalStages?: number;
  matchmaker?: RedisMatchmaker;
  ghostSelector?: GhostSelector;
}

export interface DuelJoinOptions {
  userId: string;
  handle?: string;
  arenaSlug?: ArenaSlug;
  displayElo?: number;
  durationMs?: number;
  totalStages?: number;
  matchId?: string;
}

export interface StageProgressMessage {
  stage?: number;
  stagesCompleted?: number;
  progressPct?: number;
  passed?: boolean;
  // Raw fields below may be sent by untrusted clients; always stripped and never broadcast.
  solution?: unknown;
  query?: unknown;
  code?: unknown;
  patch?: unknown;
}

export interface OpponentProgressBroadcast {
  userId: string;
  is_ghost: boolean;
  stagesCompleted: number;
  totalStages: number;
  progressPct: number;
  stageTimestampsMs: number[];
}

export interface DuelSettlementPayload {
  matchId: string;
  arenaSlug: string;
  status: "finished";
  is_ghost: boolean;
  ghost_disclosure: string | null;
  startedAt: number;
  endedAt: number;
  durationMs: number;
  elapsedMs: number;
  reason: "all_finished" | "clock_expired" | "opponent_forfeit";
  authority: "server_clock_pending_verifier";
  participants: Array<{
    userId: string;
    handle: string;
    displayElo: number;
    is_ghost: boolean;
    stagesCompleted: number;
    totalStages: number;
    stageTimestampsMs: number[];
    solveMs: number;
    finished: boolean;
  }>;
}

let sharedMatchmaker: RedisMatchmaker | null = null;
let sharedGhostSelector: GhostSelector | null = null;

export function configureDuelRoomDependencies(deps: {
  matchmaker: RedisMatchmaker;
  ghostSelector: GhostSelector;
}): void {
  sharedMatchmaker = deps.matchmaker;
  sharedGhostSelector = deps.ghostSelector;
}

function getMatchmaker(): RedisMatchmaker {
  if (!sharedMatchmaker) {
    sharedMatchmaker = new RedisMatchmaker();
  }
  return sharedMatchmaker;
}

function getGhostSelector(): GhostSelector {
  if (!sharedGhostSelector) {
    sharedGhostSelector = new GhostSelector();
  }
  return sharedGhostSelector;
}

export class DuelRoom extends Room<DuelState> {
  public maxClients = 2;
  public patchRate = ROOM_PATCH_RATE_MS;
  public autoDispose = true;

  private arenaSlug: ArenaSlug = "bug-hunt";
  private totalStages = DEFAULT_TOTAL_STAGES;
  private matchmaker!: RedisMatchmaker;
  private ghostSelector!: GhostSelector;
  private sessionToUser = new Map<string, string>();
  private userToSession = new Map<string, string>();
  private ghostTimer: ReturnType<typeof setTimeout> | null = null;
  private clockInterval: ReturnType<typeof setInterval> | null = null;
  private ghostEventTimers: Array<ReturnType<typeof setTimeout>> = [];
  private activeGhost: SelectedGhost | null = null;
  private settled = false;
  private ghostFallbackMs = getGhostFallbackMs();

  async onCreate(options: DuelRoomCreateOptions = {}): Promise<void> {
    this.matchmaker = options.matchmaker ?? getMatchmaker();
    this.ghostSelector = options.ghostSelector ?? getGhostSelector();
    this.arenaSlug = ArenaSlugSchema.parse(options.arenaSlug ?? "bug-hunt");
    this.ghostFallbackMs = getGhostFallbackMs();

    const durationMs =
      typeof options.durationMs === "number" &&
      options.durationMs >= 1_000 &&
      options.durationMs <= DEFAULT_DUEL_DURATION_MS
        ? Math.floor(options.durationMs)
        : DEFAULT_DUEL_DURATION_MS;

    this.totalStages =
      typeof options.totalStages === "number" &&
      options.totalStages >= 1 &&
      options.totalStages <= 5
        ? Math.floor(options.totalStages)
        : DEFAULT_TOTAL_STAGES;

    const state = new DuelState();
    state.matchId = options.matchId ?? randomUUID();
    state.arenaSlug = this.arenaSlug;
    state.status = "waiting";
    state.durationMs = durationMs;
    state.remainingMs = durationMs;
    this.state = state;

    await this.setMetadata({
      arenaSlug: this.arenaSlug,
      matchId: state.matchId,
      status: state.status,
    });

    this.onMessage("stage_progress", (client, payload: StageProgressMessage) => {
      this.handleStageProgress(client, payload);
    });

    this.onMessage("submit_finish", (client) => {
      this.handleSubmitFinish(client);
    });

    this.onMessage("ping_sync", (client, payload: { clientSentAt?: number }) => {
      client.send("pong_sync", {
        clientSentAt: typeof payload?.clientSentAt === "number" ? payload.clientSentAt : 0,
        serverTime: Date.now(),
      });
    });
  }

  async onJoin(client: Client, options: DuelJoinOptions): Promise<void> {
    if (!options?.userId || typeof options.userId !== "string") {
      throw new Error("userId is required to join DuelRoom");
    }

    const userId = options.userId;
    const displayElo =
      typeof options.displayElo === "number" && Number.isFinite(options.displayElo)
        ? Math.round(options.displayElo)
        : DEFAULT_DISPLAY_ELO;
    const handle = options.handle?.trim() || `player-${userId.slice(0, 6)}`;

    // Reconnection guard: restore existing player slot if same userId is already present
    const existing = this.state.players.get(userId);
    if (existing) {
      existing.connected = true;
      this.sessionToUser.set(client.sessionId, userId);
      this.userToSession.set(userId, client.sessionId);
      return;
    }

    if (this.state.status !== "waiting") {
      throw new Error("DuelRoom is already active or finished");
    }

    // If a second human player tries to join directly (outside /matchmake/join),
    // verify Elo band and 30-min Redis cooldown.
    const existingHumans = this.getHumanPlayers();
    const isPreMatched = await this.matchmaker.isRoomMatched(this.roomId);

    if (existingHumans.length === 1 && !isPreMatched) {
      const host = existingHumans[0];
      if (host.userId === userId) {
        throw new Error("Cannot match player against themselves");
      }
      if (Math.abs(host.displayElo - displayElo) > this.matchmaker.eloBand) {
        throw new Error("Opponent outside +/-150 Display Elo band");
      }
      if (await this.matchmaker.hasCooldown(host.userId, userId)) {
        throw new Error("Match cooldown active for this pair");
      }
      await this.matchmaker.setCooldown(host.userId, userId);
    }

    const player = new PlayerState();
    player.userId = userId;
    player.handle = handle;
    player.displayElo = displayElo;
    player.isGhost = false;
    player.connected = true;
    player.stagesCompleted = 0;
    player.totalStages = this.totalStages;
    player.progressPct = 0;
    player.solveMs = 0;
    player.finished = false;

    this.state.players.set(userId, player);
    this.sessionToUser.set(client.sessionId, userId);
    this.userToSession.set(userId, client.sessionId);

    if (this.getHumanPlayers().length === 1) {
      if (!isPreMatched) {
        await this.matchmaker.registerWaitingPlayer({
          arenaSlug: this.arenaSlug,
          userId,
          handle,
          displayElo,
          roomId: this.roomId,
          matchId: this.state.matchId,
        });
      }
      this.scheduleGhostFallback();
    } else if (this.getHumanPlayers().length === 2) {
      // Live 1v1 match formed
      this.clearGhostFallbackTimer();
      await this.removeAllHumansFromQueue();
      await this.lock();
      this.startDuel(false, null);
    }
  }

  async onLeave(client: Client, consented?: boolean): Promise<void> {
    const userId = this.sessionToUser.get(client.sessionId);
    if (!userId) return;

    const player = this.state.players.get(userId);
    if (!player) return;

    player.connected = false;
    this.sessionToUser.delete(client.sessionId);

    if (this.state.status === "waiting") {
      await this.matchmaker.dequeuePlayer(this.arenaSlug, userId);
    }

    if (consented || this.state.status === "finished") {
      if (this.state.status === "waiting") {
        this.state.players.delete(userId);
        this.userToSession.delete(userId);
      } else if (this.state.status === "active" && !this.settled) {
        this.settleDuel("opponent_forfeit");
      }
      return;
    }

    // Unconsented disconnect: 15s reconnect grace window preserves room & player state
    try {
      const graceSeconds = Math.max(1, Math.ceil(DISCONNECT_GRACE_MS / 1000));
      const reconnected = await this.allowReconnection(client, graceSeconds);
      player.connected = true;
      this.sessionToUser.set(reconnected.sessionId, userId);
      this.userToSession.set(userId, reconnected.sessionId);
    } catch {
      // Grace window expired without reconnect
      player.connected = false;
      if (this.state.status === "active" && !this.settled) {
        this.settleDuel("opponent_forfeit");
      }
    }
  }

  async onDispose(): Promise<void> {
    this.clearGhostFallbackTimer();
    this.clearClockInterval();
    this.clearGhostEventTimers();
    await this.removeAllHumansFromQueue();
    await this.matchmaker.clearRoomMatched(this.roomId);
  }

  private getHumanPlayers(): PlayerState[] {
    const list: PlayerState[] = [];
    this.state.players.forEach((p) => {
      if (!p.isGhost) list.push(p);
    });
    return list;
  }

  private async removeAllHumansFromQueue(): Promise<void> {
    const humans = this.getHumanPlayers();
    await Promise.all(
      humans.map((p) => this.matchmaker.dequeuePlayer(this.arenaSlug, p.userId))
    );
  }

  private scheduleGhostFallback(): void {
    this.clearGhostFallbackTimer();
    this.ghostTimer = setTimeout(() => {
      void this.triggerGhostFallback();
    }, this.ghostFallbackMs);
  }

  private clearGhostFallbackTimer(): void {
    if (this.ghostTimer) {
      clearTimeout(this.ghostTimer);
      this.ghostTimer = null;
    }
  }

  private clearClockInterval(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  private clearGhostEventTimers(): void {
    for (const timer of this.ghostEventTimers) {
      clearTimeout(timer);
    }
    this.ghostEventTimers = [];
  }

  private async triggerGhostFallback(): Promise<void> {
    if (this.state.status !== "waiting" || this.settled) return;
    const humans = this.getHumanPlayers();
    if (humans.length !== 1) return;

    const host = humans[0];
    this.clearGhostFallbackTimer();

    try {
      await this.lock();
      await this.matchmaker.dequeuePlayer(this.arenaSlug, host.userId);
      const selected = await this.ghostSelector.selectGhost(this.arenaSlug, host.displayElo);
      this.activeGhost = selected;

      const ghostState = new PlayerState();
      ghostState.userId = `ghost:${selected.timeline.match_id}`;
      ghostState.handle = selected.handle;
      ghostState.displayElo = selected.timeline.display_elo;
      ghostState.isGhost = true;
      ghostState.connected = true;
      ghostState.stagesCompleted = 0;
      ghostState.totalStages = selected.timeline.stage_splits_ms.length;
      ghostState.progressPct = 0;
      ghostState.solveMs = 0;
      ghostState.finished = false;

      this.state.players.set(ghostState.userId, ghostState);
      this.broadcast("ghost_matched", {
        matchId: this.state.matchId,
        arenaSlug: this.arenaSlug,
        is_ghost: true,
        disclosure: selected.disclosure,
        ghost: {
          userId: ghostState.userId,
          handle: ghostState.handle,
          displayElo: selected.timeline.display_elo,
          division: selected.timeline.division,
          totalStages: ghostState.totalStages,
          solveMs: selected.timeline.solve_ms,
        },
      });

      this.startDuel(true, selected);
    } catch (error) {
      // Unlock cleanly if ghost selection fails
      await this.unlock();
      this.broadcast("match_error", {
        message: error instanceof Error ? error.message : "Ghost fallback unavailable",
      });
    }
  }

  private startDuel(isGhostMatch: boolean, ghost: SelectedGhost | null): void {
    const now = Date.now();
    this.state.status = "active";
    this.state.startedAt = now;
    this.state.remainingMs = this.state.durationMs;
    this.state.isGhostMatch = isGhostMatch;
    this.state.ghostDisclosure = ghost ? ghost.disclosure : "";

    void this.setMetadata({
      arenaSlug: this.arenaSlug,
      matchId: this.state.matchId,
      status: this.state.status,
      is_ghost: isGhostMatch,
    });

    this.broadcast("duel_started", {
      matchId: this.state.matchId,
      arenaSlug: this.arenaSlug,
      startedAt: now,
      durationMs: this.state.durationMs,
      is_ghost: isGhostMatch,
      ghost_disclosure: ghost ? ghost.disclosure : null,
      players: this.serializeParticipants(),
    });

    // Server-authoritative countdown clock tick (100ms precision)
    this.clockInterval = setInterval(() => {
      if (this.state.status !== "active" || this.settled) return;
      const elapsed = Date.now() - this.state.startedAt;
      const remaining = Math.max(0, this.state.durationMs - elapsed);
      this.state.remainingMs = remaining;
      if (remaining === 0) {
        this.settleDuel("clock_expired");
      }
    }, 100);

    if (isGhostMatch && ghost) {
      this.scheduleGhostTimeline(ghost);
    }
  }

  private scheduleGhostTimeline(ghost: SelectedGhost): void {
    const rawScale = Number(process.env.GHOST_TIME_SCALE ?? "1");
    const timeScale = Number.isFinite(rawScale) && rawScale > 0 ? rawScale : 1;
    const ghostUserId = `ghost:${ghost.timeline.match_id}`;

    for (const event of ghost.timeline.events) {
      const delayMs = Math.max(0, Math.round(event.t_ms * timeScale));
      const timer = setTimeout(() => {
        if (this.state.status !== "active" || this.settled) return;
        const player = this.state.players.get(ghostUserId);
        if (!player) return;

        player.progressPct = Math.min(100, Math.max(player.progressPct, Math.round(event.progress_pct)));

        if (event.type === "stage_pass") {
          player.stagesCompleted = Math.min(
            player.totalStages,
            Math.max(player.stagesCompleted, event.stage)
          );
          player.stageTimestampsMs.push(event.t_ms);
        } else if (event.type === "duel_finish") {
          player.stagesCompleted = player.totalStages;
          player.progressPct = 100;
          player.stageTimestampsMs.push(event.t_ms);
          player.solveMs = event.t_ms;
          player.finished = true;
        }

        const pipPayload: OpponentProgressBroadcast = {
          userId: ghostUserId,
          is_ghost: true,
          stagesCompleted: player.stagesCompleted,
          totalStages: player.totalStages,
          progressPct: player.progressPct,
          stageTimestampsMs: Array.from(player.stageTimestampsMs),
        };
        this.broadcast("opponent_progress", pipPayload);

        if (this.allPlayersFinished()) {
          this.settleDuel("all_finished");
        }
      }, delayMs);

      this.ghostEventTimers.push(timer);
    }
  }

  private handleStageProgress(client: Client, rawPayload: StageProgressMessage): void {
    if (this.state.status !== "active" || this.settled) return;
    const userId = this.sessionToUser.get(client.sessionId);
    if (!userId) return;
    const player = this.state.players.get(userId);
    if (!player || player.finished) return;

    // Never read, store, or broadcast raw solution / query / code / patch fields.
    const serverElapsedMs = Math.max(0, Date.now() - this.state.startedAt);
    const totalStages = player.totalStages;

    if (rawPayload?.passed) {
      const nextCompleted = Math.min(
        totalStages,
        typeof rawPayload.stagesCompleted === "number"
          ? Math.max(player.stagesCompleted + 1, Math.floor(rawPayload.stagesCompleted))
          : player.stagesCompleted + 1
      );
      if (nextCompleted > player.stagesCompleted) {
        player.stagesCompleted = nextCompleted;
        player.stageTimestampsMs.push(serverElapsedMs);
      }
    }

    if (typeof rawPayload?.progressPct === "number" && Number.isFinite(rawPayload.progressPct)) {
      const clamped = Math.min(100, Math.max(0, Math.round(rawPayload.progressPct)));
      player.progressPct = Math.max(player.progressPct, clamped);
    } else if (player.stagesCompleted > 0) {
      player.progressPct = Math.max(
        player.progressPct,
        Math.round((player.stagesCompleted / totalStages) * 100)
      );
    }

    const sanitizedBroadcast: OpponentProgressBroadcast = {
      userId: player.userId,
      is_ghost: false,
      stagesCompleted: player.stagesCompleted,
      totalStages: player.totalStages,
      progressPct: player.progressPct,
      stageTimestampsMs: Array.from(player.stageTimestampsMs),
    };

    this.broadcast("opponent_progress", sanitizedBroadcast, { except: client });
  }

  private handleSubmitFinish(client: Client): void {
    if (this.state.status !== "active" || this.settled) return;
    const userId = this.sessionToUser.get(client.sessionId);
    if (!userId) return;
    const player = this.state.players.get(userId);
    if (!player || player.finished) return;

    // Server clock is authoritative; never trust client-submitted solveMs.
    const serverElapsedMs = Math.max(0, Date.now() - this.state.startedAt);
    player.finished = true;
    player.solveMs = serverElapsedMs;
    player.progressPct = 100;
    if (player.stagesCompleted < player.totalStages) {
      player.stagesCompleted = player.totalStages;
      player.stageTimestampsMs.push(serverElapsedMs);
    }

    const sanitizedBroadcast: OpponentProgressBroadcast = {
      userId: player.userId,
      is_ghost: false,
      stagesCompleted: player.stagesCompleted,
      totalStages: player.totalStages,
      progressPct: player.progressPct,
      stageTimestampsMs: Array.from(player.stageTimestampsMs),
    };
    this.broadcast("opponent_progress", sanitizedBroadcast, { except: client });

    if (this.allPlayersFinished()) {
      this.settleDuel("all_finished");
    }
  }

  private allPlayersFinished(): boolean {
    let total = 0;
    let finished = 0;
    this.state.players.forEach((p) => {
      total += 1;
      if (p.finished) finished += 1;
    });
    return total >= 2 && finished === total;
  }

  private serializeParticipants(): DuelSettlementPayload["participants"] {
    const out: DuelSettlementPayload["participants"] = [];
    this.state.players.forEach((p) => {
      out.push({
        userId: p.userId,
        handle: p.handle,
        displayElo: p.displayElo,
        is_ghost: p.isGhost,
        stagesCompleted: p.stagesCompleted,
        totalStages: p.totalStages,
        stageTimestampsMs: Array.from(p.stageTimestampsMs),
        solveMs: p.solveMs,
        finished: p.finished,
      });
    });
    return out;
  }

  public settleDuel(reason: DuelSettlementPayload["reason"]): DuelSettlementPayload {
    if (this.settled) {
      return this.buildSettlementPayload(reason);
    }

    this.settled = true;
    this.clearGhostFallbackTimer();
    this.clearClockInterval();
    this.clearGhostEventTimers();

    const now = Date.now();
    this.state.status = "finished";
    this.state.endedAt = now;
    this.state.remainingMs =
      reason === "clock_expired"
        ? 0
        : Math.max(0, this.state.durationMs - Math.max(0, now - this.state.startedAt));

    const payload = this.buildSettlementPayload(reason);

    void this.setMetadata({
      arenaSlug: this.arenaSlug,
      matchId: this.state.matchId,
      status: "finished",
      is_ghost: this.state.isGhostMatch,
    });

    this.broadcast("duel_settled", payload);
    return payload;
  }

  private buildSettlementPayload(reason: DuelSettlementPayload["reason"]): DuelSettlementPayload {
    const endedAt = this.state.endedAt || Date.now();
    const startedAt = this.state.startedAt || endedAt;
    return {
      matchId: this.state.matchId,
      arenaSlug: this.arenaSlug,
      status: "finished",
      is_ghost: this.state.isGhostMatch,
      ghost_disclosure: this.state.isGhostMatch
        ? (this.activeGhost?.disclosure ?? this.state.ghostDisclosure) || null
        : null,
      startedAt,
      endedAt,
      durationMs: this.state.durationMs,
      elapsedMs: Math.max(0, endedAt - startedAt),
      reason,
      authority: "server_clock_pending_verifier",
      participants: this.serializeParticipants(),
    };
  }
}
