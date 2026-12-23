import { gunzipSync, gzipSync } from "node:zlib";
import {
  createStorageProvider,
  type StorageProvider,
} from "@skillduel/shared/storage";
import { ARENA_ROOT_SELECTOR } from "./rrweb-scope.js";

const SAFE_MATCH_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export interface ReplayArchiveEnvelope {
  matchId: string;
  scopedSelector: typeof ARENA_ROOT_SELECTOR;
  eventCount: number;
  archivedAt: string;
  metadata?: Record<string, unknown>;
  events: unknown[];
}

export interface ArchiveReplayInput {
  matchId: string;
  events: unknown[];
  storage?: StorageProvider;
  metadata?: Record<string, unknown>;
}

export interface ArchiveReplayResult {
  key: string;
  compressedBytes: number;
  rawBytes: number;
  eventCount: number;
}

export function getReplayStorageKey(matchId: string): string {
  if (!SAFE_MATCH_ID_REGEX.test(matchId)) {
    throw new Error(`Invalid matchId for replay archive: "${matchId}"`);
  }
  return `replays/${matchId}.json.gz`;
}

/**
 * Gzip-compresses arena-scoped rrweb replay events and stores them under
 * `replays/<matchId>.json.gz` via the configured StorageProvider (`.local-r2/replays/`).
 */
export async function archiveReplayEvents(
  input: ArchiveReplayInput
): Promise<ArchiveReplayResult> {
  const key = getReplayStorageKey(input.matchId);
  const storage = input.storage ?? createStorageProvider();

  const envelope: ReplayArchiveEnvelope = {
    matchId: input.matchId,
    scopedSelector: ARENA_ROOT_SELECTOR,
    eventCount: input.events.length,
    archivedAt: new Date().toISOString(),
    ...(input.metadata ? { metadata: input.metadata } : {}),
    events: input.events,
  };

  const rawBuffer = Buffer.from(JSON.stringify(envelope), "utf8");
  const compressedBuffer = gzipSync(rawBuffer, { level: 6 });

  await storage.put(key, compressedBuffer, "application/gzip");

  return {
    key,
    compressedBytes: compressedBuffer.byteLength,
    rawBytes: rawBuffer.byteLength,
    eventCount: input.events.length,
  };
}

/**
 * Reads and decompresses a replay archive from `replays/<matchId>.json.gz`.
 * Returns null if the archive does not exist.
 */
export async function readReplayEvents(
  matchId: string,
  storage: StorageProvider = createStorageProvider()
): Promise<ReplayArchiveEnvelope | null> {
  const key = getReplayStorageKey(matchId);
  const compressed = await storage.get(key);
  if (!compressed) return null;

  const decompressed = gunzipSync(compressed);
  return JSON.parse(decompressed.toString("utf8")) as ReplayArchiveEnvelope;
}
