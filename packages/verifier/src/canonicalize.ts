import { timingSafeEqual } from "node:crypto";
import { canonicalHash } from "@skillduel/shared/hash";
import { canonicalJson } from "@skillduel/shared/domain";

export interface CanonicalizeSqlOptions {
  sortRows?: boolean;
  trimStrings?: boolean;
  lowercaseKeys?: boolean;
}

export function canonicalizeValue(
  value: unknown,
  options: { trimStrings?: boolean } = {}
): unknown {
  const { trimStrings = true } = options;

  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "bigint") {
    const asNumber = Number(value);
    return Number.isSafeInteger(asNumber) ? asNumber : value.toString();
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return String(value);
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === "string") {
    return trimStrings ? value.trim() : value;
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((entry) => canonicalizeValue(entry, options));
  }
  if (typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const entry = (value as Record<string, unknown>)[key];
      if (entry !== undefined) {
        sorted[key] = canonicalizeValue(entry, options);
      }
    }
    return sorted;
  }
  return String(value);
}

export function canonicalizeSqlRows(
  rows: Record<string, unknown>[],
  options: CanonicalizeSqlOptions = {}
): Record<string, unknown>[] {
  const { sortRows = true, trimStrings = true, lowercaseKeys = false } = options;

  const normalized = rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const rawKey of Object.keys(row)) {
      const trimmedKey = rawKey.trim();
      const key = lowercaseKeys ? trimmedKey.toLowerCase() : trimmedKey;
      next[key] = canonicalizeValue(row[rawKey], { trimStrings });
    }
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(next).sort()) {
      sorted[key] = next[key];
    }
    return sorted;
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

export function canonicalizeSqlColumns(columns: string[]): string[] {
  return columns.map((col) => col.trim().toLowerCase());
}

export function canonicalizeBugHuntOutputs(outputs: unknown[]): unknown[] {
  return outputs.map((item) => canonicalizeValue(item));
}

export function canonicalizeForensicsLabel(
  label: string
): "real" | "synthetic" | null {
  const cleaned = label.trim().toLowerCase();
  if (cleaned === "real" || cleaned === "synthetic") {
    return cleaned;
  }
  return null;
}

export function hashCanonical(value: unknown): string {
  return canonicalHash(canonicalizeValue(value));
}

export function compareCanonicalHashes(
  computedHex: string | null | undefined,
  expectedHex: string | null | undefined
): boolean {
  if (!computedHex || !expectedHex) return false;
  const a = computedHex.trim().toLowerCase();
  const b = expectedHex.trim().toLowerCase();
  if (a.length !== 64 || b.length !== 64) return false;
  if (!/^[a-f0-9]{64}$/.test(a) || !/^[a-f0-9]{64}$/.test(b)) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
