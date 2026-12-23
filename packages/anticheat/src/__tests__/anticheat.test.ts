import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createStorageProvider } from "@skillduel/shared/storage";
import {
  ARENA_ROOT_SELECTOR,
  INTEGRITY_THRESHOLD,
  archiveReplayEvents,
  assertArenaRootScope,
  buildArenaRecorderConfig,
  computeIntegrityScore,
  getReplayStorageKey,
  isScopedToArenaRoot,
  readReplayEvents,
  resolveArenaRootElement,
} from "../index.js";

const tempDirs: string[] = [];

async function makeTempStorage() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "skillduel-anticheat-"));
  tempDirs.push(dir);
  return { dir, storage: createStorageProvider({ localDir: dir }) };
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))
  );
});

describe("rrweb arena root scoping", () => {
  it("accepts only #skillduel-arena-root and its strict descendants", () => {
    expect(ARENA_ROOT_SELECTOR).toBe("#skillduel-arena-root");
    expect(isScopedToArenaRoot("#skillduel-arena-root")).toBe(true);
    expect(isScopedToArenaRoot(" #skillduel-arena-root ")).toBe(true);
    expect(isScopedToArenaRoot("#skillduel-arena-root .editor")).toBe(true);
    expect(isScopedToArenaRoot("#skillduel-arena-root > main")).toBe(true);
  });

  it("rejects body, html, document, window, multi-selectors, and lookalikes", () => {
    const rejected = [
      "",
      "body",
      "BODY",
      "html",
      "document",
      "window",
      ":root",
      "*",
      ".arena-wrapper",
      "#skillduel-arena-root-evil",
      "#skillduel-arena-root, body",
      "#skillduel-arena-root + div",
      "#skillduel-arena-root ~ footer",
    ];
    for (const sel of rejected) {
      expect(isScopedToArenaRoot(sel), `expected reject for "${sel}"`).toBe(false);
      expect(() => assertArenaRootScope(sel)).toThrow(/#skillduel-arena-root/);
    }
  });

  it("builds recorder config with selective masking and disabled inline stylesheets", () => {
    const config = buildArenaRecorderConfig();
    expect(config.selector).toBe("#skillduel-arena-root");
    expect(config.maskAllInputs).toBe(false);
    expect(config.maskInputOptions.password).toBe(true);
    expect(config.maskInputOptions.email).toBe(true);
    expect(config.inlineStylesheet).toBe(false);
    expect(() => buildArenaRecorderConfig({ selector: "body" })).toThrow();
  });

  it("resolves element strictly from #skillduel-arena-root with no body fallback", () => {
    const seen: string[] = [];
    const fakeNode = { id: "skillduel-arena-root" };
    const doc = {
      querySelector(selector: string) {
        seen.push(selector);
        return selector === "#skillduel-arena-root" ? fakeNode : null;
      },
    };
    expect(resolveArenaRootElement(doc)).toBe(fakeNode);
    expect(seen).toEqual(["#skillduel-arena-root"]);
    expect(() => resolveArenaRootElement(doc, "html")).toThrow();
  });
});

describe("behavioral integrity scorer", () => {
  it("scores a clean human run >= 0.90 as verified with zero em-dashes", () => {
    const result = computeIntegrityScore({
      tabBlurCount: 0,
      tabBlurTotalMs: 0,
      pasteBursts: [],
      keystrokeIntervalsMs: [
        95, 132, 88, 174, 110, 67, 205, 121, 93, 146, 82, 160, 118, 141, 79,
      ],
      solveMs: 38_400,
      minPlausibleSolveMs: 2_500,
      rrwebEventCount: 64,
    });

    expect(result.threshold).toBe(INTEGRITY_THRESHOLD);
    expect(result.integrityScore).toBeGreaterThanOrEqual(0.9);
    expect(result.status).toBe("verified");
    expect(result.flags).toEqual([]);
    expect(result.explanation).not.toContain("\u2014");
  });

  it("flags tab-blur plus 220-char paste burst as < 0.80 unrated without harsh ban copy", () => {
    const result = computeIntegrityScore({
      tabBlurCount: 1,
      tabBlurTotalMs: 4_200,
      pasteBursts: [{ chars: 220, elapsedFromBlurMs: 650, stageIndex: 0 }],
      keystrokeIntervalsMs: [120, 95, 140, 88, 112],
      solveMs: 14_000,
      minPlausibleSolveMs: 2_500,
      rrwebEventCount: 19,
    });

    expect(result.integrityScore).toBeLessThan(0.8);
    expect(result.status).toBe("unrated");
    expect(result.flags).toContain("TAB_BLUR_DETECTED");
    expect(result.flags).toContain("POST_BLUR_LARGE_PASTE");
    expect(result.explanation).toContain("Unrated");
    expect(result.explanation).toContain("No account penalty");
    expect(result.explanation).not.toContain("\u2014");
  });

  it("flags inhumanly uniform zero-variance keystroke cadence as < 0.80 unrated", () => {
    const result = computeIntegrityScore({
      tabBlurCount: 0,
      tabBlurTotalMs: 0,
      pasteBursts: [],
      keystrokeIntervalsMs: Array.from({ length: 24 }, () => 50),
      solveMs: 22_000,
      minPlausibleSolveMs: 2_500,
      rrwebEventCount: 40,
    });

    expect(result.integrityScore).toBeLessThan(0.8);
    expect(result.status).toBe("unrated");
    expect(result.flags).toContain("BOT_UNIFORM_KEYSTROKE_CADENCE");
  });

  it("flags missing rrweb telemetry on live matches and implausibly fast solves", () => {
    const noTelemetry = computeIntegrityScore({
      solveMs: 30_000,
      rrwebEventCount: 0,
    });
    expect(noTelemetry.integrityScore).toBeLessThan(0.8);
    expect(noTelemetry.status).toBe("unrated");
    expect(noTelemetry.flags).toContain("MISSING_RRWEB_TELEMETRY");

    const tooFast = computeIntegrityScore({
      solveMs: 900,
      minPlausibleSolveMs: 2_500,
      rrwebEventCount: 10,
    });
    expect(tooFast.integrityScore).toBeLessThan(0.8);
    expect(tooFast.status).toBe("unrated");
    expect(tooFast.flags).toContain("SOLVE_BELOW_HUMAN_FLOOR");
  });

  it("allows ghost replay runs without live rrweb event count", () => {
    const ghost = computeIntegrityScore({
      solveMs: 42_000,
      rrwebEventCount: 0,
      isGhostReplay: true,
    });
    expect(ghost.integrityScore).toBe(1);
    expect(ghost.status).toBe("verified");
  });
});

describe("rrweb gzip replay archive", () => {
  it("compresses and round-trips replay events at replays/<matchId>.json.gz", async () => {
    const { storage } = await makeTempStorage();
    const matchId = "11111111-2222-3333-4444-555555555555";
    const events = Array.from({ length: 40 }, (_, i) => ({
      type: 3,
      timestamp: 1700000000000 + i * 250,
      data: {
        source: 5,
        text: "SELECT id, total FROM orders ORDER BY total DESC;",
        id: 12,
      },
    }));

    const saved = await archiveReplayEvents({
      matchId,
      events,
      storage,
      metadata: { arenaSlug: "sql-speedrun", isGhost: false },
    });

    expect(saved.key).toBe(`replays/${matchId}.json.gz`);
    expect(saved.eventCount).toBe(40);
    expect(saved.compressedBytes).toBeLessThan(saved.rawBytes);

    const rawGz = await storage.get(saved.key);
    expect(rawGz).not.toBeNull();
    // Gzip magic bytes: 0x1f 0x8b
    expect(rawGz![0]).toBe(0x1f);
    expect(rawGz![1]).toBe(0x8b);

    const restored = await readReplayEvents(matchId, storage);
    expect(restored).not.toBeNull();
    expect(restored!.matchId).toBe(matchId);
    expect(restored!.scopedSelector).toBe("#skillduel-arena-root");
    expect(restored!.eventCount).toBe(40);
    expect(restored!.events).toEqual(events);
    expect(restored!.metadata).toEqual({ arenaSlug: "sql-speedrun", isGhost: false });
  });

  it("returns null for missing replay archives and rejects traversal matchIds", async () => {
    const { storage } = await makeTempStorage();
    expect(await readReplayEvents("nonexistent-match", storage)).toBeNull();
    expect(() => getReplayStorageKey("../etc/passwd")).toThrow();
    expect(() => getReplayStorageKey("a/b")).toThrow();
  });
});
