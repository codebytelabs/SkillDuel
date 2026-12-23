import { canonicalJson } from "@skillduel/shared/domain";

export const SANDBOX_TIMEOUT_MS = 2_000;

export const BLOCKED_NETWORK_GLOBALS = [
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "importScripts",
] as const;

export type BlockedNetworkGlobal = (typeof BLOCKED_NETWORK_GLOBALS)[number];

export type SandboxErrorCode =
  | "TIMEOUT"
  | "NETWORK_DISABLED"
  | "EXECUTION_ERROR"
  | "INVALID_SUBMISSION"
  | "EMPTY_QUERY";

export interface SqlRunInput {
  schemaSql: string;
  seedSql: string;
  query: string;
  timeoutMs?: number;
  sortRows?: boolean;
}

export interface SqlRunResult {
  ok: boolean;
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  outputHash: string | null;
  execMs: number;
  coldStart: boolean;
  errorCode?: SandboxErrorCode;
  error?: string;
}

export interface BugHuntTestCase {
  name: string;
  args: readonly unknown[];
  expected?: unknown;
}

export interface BugHuntRunInput {
  code: string;
  entryFn: string;
  testCases: BugHuntTestCase[];
  timeoutMs?: number;
}

export interface BugHuntCaseResult {
  name: string;
  passed: boolean;
  actual: unknown;
  expected: unknown;
  error?: string;
}

export interface BugHuntRunResult {
  ok: boolean;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  outputs: unknown[];
  cases: BugHuntCaseResult[];
  outputHash: string | null;
  execMs: number;
  errorCode?: SandboxErrorCode;
  error?: string;
}

export interface PyodideStatus {
  loaded: boolean;
  loading: boolean;
  indexUrl: string;
  version: string;
}

export type SandboxWorkerRequest =
  | {
      id: string;
      type: "sql-warm";
      schemaSql: string;
      seedSql: string;
    }
  | {
      id: string;
      type: "sql-run";
      payload: SqlRunInput;
    }
  | {
      id: string;
      type: "sql-reset";
    }
  | {
      id: string;
      type: "bug-hunt-run";
      payload: BugHuntRunInput;
    }
  | {
      id: string;
      type: "pyodide-status";
    }
  | {
      id: string;
      type: "dispose";
    };

export type SandboxWorkerResponse =
  | {
      id: string;
      type: "sql-warm";
      ok: boolean;
      initMs: number;
      error?: string;
    }
  | {
      id: string;
      type: "sql-run";
      result: SqlRunResult;
    }
  | {
      id: string;
      type: "sql-reset";
      ok: boolean;
    }
  | {
      id: string;
      type: "bug-hunt-run";
      result: BugHuntRunResult;
    }
  | {
      id: string;
      type: "pyodide-status";
      status: PyodideStatus;
    }
  | {
      id: string;
      type: "dispose";
      ok: boolean;
    }
  | {
      id: string;
      type: "error";
      errorCode: SandboxErrorCode;
      error: string;
    };

export function clampTimeoutMs(timeoutMs?: number): number {
  if (typeof timeoutMs !== "number" || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return SANDBOX_TIMEOUT_MS;
  }
  return Math.min(Math.floor(timeoutMs), SANDBOX_TIMEOUT_MS);
}

export function normalizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "bigint") {
    const asNumber = Number(value);
    if (Number.isSafeInteger(asNumber)) {
      return asNumber;
    }
    return value.toString();
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return String(value);
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const entry = (value as Record<string, unknown>)[key];
      if (entry !== undefined) {
        out[key] = normalizeValue(entry);
      }
    }
    return out;
  }
  return String(value);
}

export function normalizeSqlRows(
  rows: Record<string, unknown>[],
  options: { sortRows?: boolean; lowercaseKeys?: boolean } = {}
): Record<string, unknown>[] {
  const { sortRows = false, lowercaseKeys = false } = options;
  const normalized = rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const rawKey of Object.keys(row)) {
      const trimmedKey = rawKey.trim();
      const key = lowercaseKeys ? trimmedKey.toLowerCase() : trimmedKey;
      next[key] = normalizeValue(row[rawKey]);
    }
    const sortedObj: Record<string, unknown> = {};
    for (const key of Object.keys(next).sort()) {
      sortedObj[key] = next[key];
    }
    return sortedObj;
  });

  if (!sortRows) {
    return normalized;
  }

  return normalized.slice().sort((a, b) => {
    const ca = canonicalJson(a);
    const cb = canonicalJson(b);
    return ca < cb ? -1 : ca > cb ? 1 : 0;
  });
}

export async function sha256HexBrowserSafe(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(input);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < view.length; i++) {
    hex += view[i]!.toString(16).padStart(2, "0");
  }
  return hex;
}

export async function canonicalHashBrowserSafe(value: unknown): Promise<string> {
  const serialized = typeof value === "string" ? value : canonicalJson(value);
  return sha256HexBrowserSafe(serialized);
}
