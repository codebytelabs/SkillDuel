import http from "node:http";
import path from "node:path";
import { randomUUID } from "node:crypto";
import cors from "cors";
import dotenv from "dotenv";
import express, { type Request, type Response } from "express";
import { matchMaker, Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ArenaSlugSchema, DEFAULT_DISPLAY_ELO } from "@skillduel/shared";
import {
  getGhostFallbackMs,
  GhostSelector,
  RedisMatchmaker,
} from "./matchmaker.js";
import { configureDuelRoomDependencies, DuelRoom } from "./rooms/DuelRoom.js";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

export interface RealtimeServerOptions {
  port?: number;
  corsOrigin?: string | string[];
  redisUrl?: string;
}

export interface RealtimeServerHandle {
  port: number;
  app: express.Express;
  httpServer: http.Server;
  gameServer: Server;
  matchmaker: RedisMatchmaker;
  ghostSelector: GhostSelector;
  close: () => Promise<void>;
}

export async function createRealtimeServer(
  options: RealtimeServerOptions = {}
): Promise<RealtimeServerHandle> {
  const startedAt = Date.now();
  const port = options.port ?? Number(process.env.REALTIME_PORT ?? 2567);
  const corsOrigin = options.corsOrigin ?? process.env.CORS_ORIGIN ?? "http://localhost:3000";

  const matchmaker = new RedisMatchmaker({ redisUrl: options.redisUrl });
  const ghostSelector = new GhostSelector();
  configureDuelRoomDependencies({ matchmaker, ghostSelector });

  const app = express();
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());

  app.get("/health", async (_req: Request, res: Response) => {
    const redisOk = await matchmaker.ping();
    res.status(redisOk ? 200 : 503).json({
      status: redisOk ? "ok" : "degraded",
      service: "skillduel-realtime",
      redis: redisOk ? "ok" : "error",
      ghostFallbackMs: getGhostFallbackMs(),
      uptimeMs: Date.now() - startedAt,
    });
  });

  app.get("/queue/:arenaSlug", async (req: Request, res: Response) => {
    const parsed = ArenaSlugSchema.safeParse(req.params.arenaSlug);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid arenaSlug" });
      return;
    }
    const queued = await matchmaker.queueSize(parsed.data);
    res.json({ arenaSlug: parsed.data, queued });
  });

  app.post("/queue/join", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        arenaSlug?: unknown;
        userId?: unknown;
        handle?: unknown;
        displayElo?: unknown;
      };
      const parsedArena = ArenaSlugSchema.safeParse(body?.arenaSlug);
      if (!parsedArena.success) {
        res.status(400).json({ error: "Invalid arenaSlug" });
        return;
      }
      if (typeof body?.userId !== "string" || !body.userId.trim()) {
        res.status(400).json({ error: "userId is required" });
        return;
      }

      const userId = body.userId.trim();
      const handle =
        typeof body.handle === "string" && body.handle.trim()
          ? body.handle.trim()
          : `player-${userId.slice(0, 6)}`;
      const displayElo =
        typeof body.displayElo === "number" && Number.isFinite(body.displayElo)
          ? Math.round(body.displayElo)
          : DEFAULT_DISPLAY_ELO;

      const candidateMatchId = randomUUID();
      const createdRoom = await matchMaker.createRoom("duel", {
        arenaSlug: parsedArena.data,
        matchId: candidateMatchId,
      });

      const result = await matchmaker.enqueuePlayer({
        arenaSlug: parsedArena.data,
        userId,
        handle,
        displayElo,
        roomId: createdRoom.roomId,
        matchId: candidateMatchId,
      });

      if (result.matched) {
        // Matched with an existing waiting room; dispose unused freshly created room.
        await matchMaker.remoteRoomCall(createdRoom.roomId, "disconnect").catch(() => {});
        res.json({
          matched: true,
          roomId: result.roomId,
          matchId: result.matchId,
          role: "guest",
          is_ghost: false,
          ghostFallbackMs: getGhostFallbackMs(),
          opponent: {
            userId: result.opponentUserId,
            handle: result.opponentHandle,
            displayElo: result.opponentDisplayElo,
          },
        });
        return;
      }

      res.json({
        matched: false,
        roomId: result.roomId,
        matchId: result.matchId,
        role: "host",
        is_ghost: false,
        ghostFallbackMs: getGhostFallbackMs(),
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Matchmaking failed",
      });
    }
  });

  app.post("/queue/leave", async (req: Request, res: Response) => {
    const body = req.body as { arenaSlug?: unknown; userId?: unknown };
    const parsedArena = ArenaSlugSchema.safeParse(body?.arenaSlug);
    if (!parsedArena.success || typeof body?.userId !== "string" || !body.userId.trim()) {
      res.status(400).json({ error: "arenaSlug and userId are required" });
      return;
    }
    await matchmaker.dequeuePlayer(parsedArena.data, body.userId.trim());
    res.json({ ok: true });
  });

  app.get("/ghosts/:arenaSlug", async (req: Request, res: Response) => {
    const parsedArena = ArenaSlugSchema.safeParse(req.params.arenaSlug);
    if (!parsedArena.success) {
      res.status(400).json({ error: "Invalid arenaSlug" });
      return;
    }
    const eloRaw = Number(req.query.elo ?? DEFAULT_DISPLAY_ELO);
    const targetElo = Number.isFinite(eloRaw) ? Math.round(eloRaw) : DEFAULT_DISPLAY_ELO;
    try {
      const ghost = await ghostSelector.selectGhost(parsedArena.data, targetElo);
      res.json({ is_ghost: true, ghost });
    } catch (error) {
      res.status(404).json({
        error: error instanceof Error ? error.message : "Ghost not found",
      });
    }
  });

  const httpServer = http.createServer(app);
  const gameServer = new Server({
    transport: new WebSocketTransport({
      server: httpServer,
    }),
  });

  gameServer.define("duel", DuelRoom);

  await gameServer.listen(port);

  const address = httpServer.address();
  const boundPort = typeof address === "object" && address ? address.port : port;

  return {
    port: boundPort,
    app,
    httpServer,
    gameServer,
    matchmaker,
    ghostSelector,
    close: async () => {
      await gameServer.gracefullyShutdown(false);
      await matchmaker.close();
      httpServer.closeAllConnections?.();
      httpServer.close();
    },
  };
}

const isDirectRun = process.argv[1]?.endsWith("src/index.ts") || process.argv[1]?.endsWith("index.js");
if (isDirectRun) {
  createRealtimeServer()
    .then((handle) => {
      console.log(`SkillDuel realtime server listening on ws://localhost:${handle.port}`);
      const shutdown = async () => {
        await handle.close();
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);
    })
    .catch((err) => {
      console.error("Failed to start SkillDuel realtime server:", err);
      process.exit(1);
    });
}
