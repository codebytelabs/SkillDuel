import type { ArenaSlug, Division, RuntimeType } from "@skillduel/shared/domain";

export interface ClientArenaMeta {
  slug: ArenaSlug;
  title: string;
  runtimeType: RuntimeType;
  durationSec: number;
  stageCount: number;
  isDaily: boolean;
}

export interface ClientBugHuntStage {
  kind: "bug-hunt";
  id: string;
  slug: string;
  title: string;
  stageOrder: number;
  difficultyBand: number;
  promptMarkdown: string;
  entryFn: string;
  buggyCode: string;
  testCases: Array<{
    name: string;
    args: unknown[];
    expected: unknown;
  }>;
}

export interface ClientSqlSpeedrunStage {
  kind: "sql-speedrun";
  id: string;
  slug: string;
  title: string;
  stageOrder: number;
  difficultyBand: number;
  promptMarkdown: string;
  schemaSql: string;
  starterSql: string;
  expectedColumns: string[];
  tableColumns: Array<{
    table: string;
    columns: Array<{ name: string; type: string }>;
  }>;
}

export interface ClientForensicsStage {
  kind: "ai-vs-real";
  id: string;
  slug: string;
  title: string;
  stageOrder: number;
  difficultyBand: number;
  promptMarkdown: string;
  mediaUrl: string;
  mediaType: "image" | "audio" | "profile";
  roundTimeMs: number;
}

export type ClientStagePuzzle =
  | ClientBugHuntStage
  | ClientSqlSpeedrunStage
  | ClientForensicsStage;

export interface GhostOpponentMeta {
  userId: string;
  label: string;
  displayElo: number;
  division: Division;
  isGhost: true;
  disclosure: string;
  solveMs: number;
  stageSplitsMs: number[];
}

export interface TestAssertionResult {
  name: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export interface SqlResultTable {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  durationMs: number;
  source: "server" | "preview";
  message?: string;
}

export interface SettlementSummary {
  matchId: string;
  arenaSlug: ArenaSlug;
  rated: boolean;
  won: boolean;
  eloBefore: number;
  eloAfter: number;
  eloDelta: number;
  division: Division;
  integrityScore: number;
  solveMs: number;
  stageSplitsMs: number[];
  isGhostOpponent: boolean;
  opponentElo: number;
  opponentDisclosure: string;
  serverVerified: boolean;
  receiptPath: string | null;
  note: string | null;
}

export type MatchPhase = "queue" | "active" | "settling" | "settled";

export function formatChrono(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((clamped % 1000) / 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

export function formatQueueSeconds(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const secs = Math.floor(clamped / 1000);
  const tenths = Math.floor((clamped % 1000) / 100);
  return `00:${String(secs).padStart(2, "0")}.${tenths}`;
}
