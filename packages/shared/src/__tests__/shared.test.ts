import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  ArenaSchema,
  canonicalHash,
  canonicalJson,
  computeDivision,
  createStorageProvider,
  getEnv,
  GHOST_FALLBACK_MS,
  INTEGRITY_THRESHOLD,
  LocalStorageProvider,
  MatchProofReceiptSchema,
  VerifiedGhostSchema,
} from "../index.js";

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

describe("@skillduel/shared domain & invariants", () => {
  it("enforces core SkillDuel constants and division bands", () => {
    expect(GHOST_FALLBACK_MS).toBe(8000);
    expect(INTEGRITY_THRESHOLD).toBe(0.8);
    expect(computeDivision(980)).toBe("Bronze");
    expect(computeDivision(1100)).toBe("Silver");
    expect(computeDivision(1300)).toBe("Gold");
    expect(computeDivision(1550)).toBe("Platinum");
    expect(computeDivision(1842)).toBe("Master");
    expect(computeDivision(2050)).toBe("Champion");
  });

  it("validates Arena and rejects invalid duration", () => {
    expect(
      ArenaSchema.parse({
        slug: "sql-speedrun",
        title: "SQL Speedrun",
        runtime_type: "pglite-wasm",
        duration_sec: 180,
        active: true,
      }).slug
    ).toBe("sql-speedrun");

    expect(() =>
      ArenaSchema.parse({
        slug: "sql-speedrun",
        title: "SQL Speedrun",
        runtime_type: "pglite-wasm",
        duration_sec: 30,
        active: true,
      })
    ).toThrow();
  });

  it("requires is_ghost: true and integrity >= 0.80 on VerifiedGhostSchema", () => {
    const valid = VerifiedGhostSchema.parse({
      match_id: "00000000-0000-4000-8000-000000000001",
      user_id: "00000000-0000-4000-8000-000000000002",
      arena_slug: "bug-hunt",
      display_elo: 1435,
      division: "Gold",
      is_ghost: true,
      disclosure: "Matched with Verified Ghost (1435 Elo) - real recorded human run.",
      integrity_score: 0.96,
      solve_ms: 94200,
      stage_splits_ms: [24100, 38100, 32000],
      events: [
        { t_ms: 0, stage: 1, type: "stage_start", progress_pct: 0 },
        { t_ms: 94200, stage: 3, type: "duel_finish", progress_pct: 100 },
      ],
    });
    expect(valid.is_ghost).toBe(true);

    expect(() =>
      VerifiedGhostSchema.parse({ ...valid, is_ghost: false })
    ).toThrow();
    expect(() =>
      VerifiedGhostSchema.parse({ ...valid, integrity_score: 0.72 })
    ).toThrow();
  });

  it("validates MatchProofReceiptSchema with strict SHA-256 hex", () => {
    const digest = canonicalHash({ ok: true });
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    const receipt = MatchProofReceiptSchema.parse({
      match_id: "00000000-0000-4000-8000-000000000010",
      arena: "bug-hunt",
      expected_hash: digest,
      solve_ms: 82100,
      elo_delta: 28,
      integrity_score: 0.99,
      rated: true,
      signature_alg: "Ed25519",
      receipt_hash: digest,
      signature_b64: "c2lnbmF0dXJl",
      signed_at: "2026-12-23T12:00:00.000Z",
    });
    expect(receipt.signature_alg).toBe("Ed25519");
  });
});

describe("canonicalHash", () => {
  it("produces identical SHA-256 hash regardless of object key order", () => {
    const a = { b: 2, a: 1, nested: { z: true, y: [1, 2, 3] } };
    const b = { nested: { y: [1, 2, 3], z: true }, a: 1, b: 2 };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
    expect(canonicalHash(a)).toBe(canonicalHash(b));
    expect(canonicalHash(a)).not.toBe(canonicalHash({ a: 1, b: 3 }));
  });
});

describe("LocalStorageProvider", () => {
  it("writes, reads, lists, checks existence, and deletes files", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "sd-r2-"));
    tempDirs.push(dir);
    const storage = new LocalStorageProvider(dir);

    expect(await storage.exists("replays/sample.json")).toBe(false);
    expect(await storage.get("replays/sample.json")).toBeNull();

    const payload = { arena: "sql-speedrun", events: [1, 2, 3] };
    await storage.put("replays/sample.json", JSON.stringify(payload), "application/json");
    await storage.put("receipts/r1.json", JSON.stringify({ id: "r1" }), "application/json");

    expect(await storage.exists("replays/sample.json")).toBe(true);
    expect(await storage.getJson("replays/sample.json")).toEqual(payload);
    expect(await storage.list("replays")).toEqual(["replays/sample.json"]);
    expect(await storage.list()).toEqual(["receipts/r1.json", "replays/sample.json"]);

    await storage.delete("replays/sample.json");
    expect(await storage.exists("replays/sample.json")).toBe(false);
  });

  it("blocks path traversal attempts", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "sd-r2-"));
    tempDirs.push(dir);
    const storage = new LocalStorageProvider(dir);
    await expect(storage.put("../escape.txt", "nope")).rejects.toThrow(/Invalid storage key/);
    await expect(storage.get("../../etc/passwd")).rejects.toThrow(/Invalid storage key/);
    await expect(storage.put("replays/\0bad.json", "nope")).rejects.toThrow(/Invalid storage key/);
  });

  it("supports createStorageProvider local default and rejects unconfigured r2", () => {
    const env = getEnv({});
    expect(env.DATABASE_URL).toBe("postgresql://localhost:5432/skillduel_dev");
    expect(env.STORAGE_DRIVER).toBe("local");
    expect(createStorageProvider({ driver: "local" })).toBeInstanceOf(LocalStorageProvider);
    expect(() => createStorageProvider({ driver: "r2" })).toThrow(/not configured/);
  });
});
