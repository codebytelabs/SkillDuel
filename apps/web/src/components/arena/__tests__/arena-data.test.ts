import { describe, expect, it } from "vitest";
import { loadArenaBundle } from "../arena-data";
import { formatChrono, formatQueueSeconds } from "../types";

const FORBIDDEN_CLIENT_KEYS = [
  "expected_hash",
  "expectedHash",
  "reference_sql",
  "referenceSql",
  "reference_solution",
  "referenceSolution",
  "artifact_hint",
  "artifactHint",
  "artifact_region",
  "artifactRegion",
];

describe("arena formatting helpers", () => {
  it("formats match chronograph with fixed tenths precision", () => {
    expect(formatChrono(108_450)).toBe("01:48.4");
    expect(formatChrono(0)).toBe("00:00.0");
    expect(formatChrono(-500)).toBe("00:00.0");
    expect(formatChrono(180_000)).toBe("03:00.0");
  });

  it("formats 8s matchmaking queue clock with zero clamping", () => {
    expect(formatQueueSeconds(5_240)).toBe("00:05.2");
    expect(formatQueueSeconds(8_000)).toBe("00:08.0");
    expect(formatQueueSeconds(-1)).toBe("00:00.0");
  });
});

describe("loadArenaBundle client safety", () => {
  it.each(["sql-speedrun", "bug-hunt", "ai-vs-real"] as const)(
    "strips secret verification fields for %s",
    async (slug) => {
      const bundle = await loadArenaBundle(slug, false);

      expect(bundle.arena.slug).toBe(slug);
      expect(bundle.stages.length).toBeGreaterThan(0);
      expect(bundle.ghost.isGhost).toBe(true);
      expect(bundle.ghost.disclosure).toContain("Calibrated Ghost Benchmark");

      const serialized = JSON.stringify(bundle.stages);
      for (const forbidden of FORBIDDEN_CLIENT_KEYS) {
        expect(serialized).not.toContain(`"${forbidden}"`);
      }

      if (slug === "ai-vs-real") {
        expect(serialized).not.toContain('"label"');
      }
    }
  );
});
