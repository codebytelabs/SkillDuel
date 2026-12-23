import { createHash } from "node:crypto";
import { canonicalJson } from "./domain.js";

export function canonicalHash(value: unknown): string {
  const serialized = typeof value === "string" ? value : canonicalJson(value);
  return createHash("sha256").update(serialized, "utf8").digest("hex");
}

export function sha256Hex(raw: string | Uint8Array): string {
  return createHash("sha256").update(raw).digest("hex");
}
