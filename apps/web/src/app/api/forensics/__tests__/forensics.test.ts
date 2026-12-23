import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb } from "@skillduel/db";
import { GET as getSession } from "../session/route";
import { POST as postVerify } from "../verify/route";
import type { ForensicsSessionDTO, ForensicsVerifyResultDTO } from "../lib";

const FORBIDDEN_ANSWER_KEYS = [
  "expected_hash",
  "expectedHash",
  "trueLabel",
  "true_label",
  "isAi",
  "is_ai",
  "isSynthetic",
  "is_synthetic",
  "explanation",
  "artifact_hint",
  "artifactHint",
  "artifact_region",
  "artifactRegion",
  "label",
  "answer",
  "payload_encrypted",
  "payloadEncrypted",
] as const;

afterAll(async () => {
  await closeDb();
});

function makeGetRequest(urlPath: string): Request {
  return new Request(`http://localhost:3000${urlPath}`, { method: "GET" });
}

function makePostRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/forensics/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("AI vs Real Forensics API", () => {
  it("returns a deterministic 10-round Daily Global sequence for the same UTC date", async () => {
    const fixedDate = "2026-12-23";
    const res1 = await getSession(makeGetRequest(`/api/forensics/session?mode=daily&date=${fixedDate}`));
    const res2 = await getSession(makeGetRequest(`/api/forensics/session?mode=daily&date=${fixedDate}`));

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(res1.headers.get("cache-control")).toContain("no-store");

    const data1 = (await res1.json()) as ForensicsSessionDTO;
    const data2 = (await res2.json()) as ForensicsSessionDTO;

    expect(data1.mode).toBe("daily");
    expect(data1.utcDate).toBe(fixedDate);
    expect(data1.roundCount).toBe(10);
    expect(data1.rounds).toHaveLength(10);
    expect(data1.totalDurationMs).toBe(120_000);
    expect(data1.rounds.map((r) => r.puzzleId)).toEqual(data2.rounds.map((r) => r.puzzleId));
    expect(data1.rounds.map((r) => r.roundId)).toEqual(data2.rounds.map((r) => r.roundId));

    // Unique round IDs and no immediate back-to-back duplicate puzzle
    expect(new Set(data1.rounds.map((r) => r.roundId)).size).toBe(10);
    for (let i = 1; i < data1.rounds.length; i += 1) {
      expect(data1.rounds[i].puzzleId).not.toBe(data1.rounds[i - 1].puzzleId);
    }

    // All referenced media files exist on disk under apps/web/public/
    const publicDir = path.resolve(process.cwd(), "public");
    for (const round of data1.rounds) {
      expect(round.durationMs).toBe(12_000);
      expect(round.mediaUrl.startsWith("/assets/forensics/")).toBe(true);
      const filePath = path.join(publicDir, round.mediaUrl.replace(/^\//, ""));
      expect(existsSync(filePath), `Missing forensics asset ${filePath}`).toBe(true);
      if (filePath.endsWith(".svg")) {
        const svgContent = readFileSync(filePath, "utf8");
        expect(svgContent).toContain("<svg");
        expect(svgContent).not.toContain("—");
      }
    }
  });

  it("leaks zero ground-truth answers in GET /api/forensics/session payloads or tokens", async () => {
    for (const mode of ["daily", "ranked"] as const) {
      const res = await getSession(makeGetRequest(`/api/forensics/session?mode=${mode}&date=2026-12-23`));
      expect(res.status).toBe(200);
      const rawText = await res.text();

      for (const forbidden of FORBIDDEN_ANSWER_KEYS) {
        expect(rawText, `Leaked key '${forbidden}' in ${mode} session response`).not.toContain(
          `"${forbidden}"`
        );
      }

      const parsed = JSON.parse(rawText) as ForensicsSessionDTO;
      for (const round of parsed.rounds) {
        const [tokenBody] = round.roundToken.split(".");
        expect(tokenBody).toBeTruthy();
        const decodedToken = Buffer.from(tokenBody, "base64url").toString("utf8");
        expect(decodedToken).not.toMatch(/synthetic|trueLabel|expected|artifact|hint/i);
        expect(Object.keys(round).sort()).toEqual([
          "difficultyBand",
          "durationMs",
          "kind",
          "mediaUrl",
          "prompt",
          "puzzleId",
          "roundId",
          "roundIndex",
          "roundToken",
          "slug",
          "title",
        ]);
      }
    }
  });

  it("rejects invalid mode, date, malformed JSON, tampered tokens, and unknown puzzles", async () => {
    const badMode = await getSession(makeGetRequest("/api/forensics/session?mode=practice"));
    expect(badMode.status).toBe(400);

    const badDate = await getSession(makeGetRequest("/api/forensics/session?mode=daily&date=2026-13-40"));
    expect(badDate.status).toBe(400);

    const badJson = await postVerify(
      new Request("http://localhost:3000/api/forensics/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{not-json",
      })
    );
    expect(badJson.status).toBe(400);

    const sessionRes = await getSession(makeGetRequest("/api/forensics/session?mode=daily&date=2026-12-23"));
    const session = (await sessionRes.json()) as ForensicsSessionDTO;
    const sample = session.rounds[0];

    const tampered = await postVerify(
      makePostRequest({
        roundId: sample.roundId,
        puzzleId: sample.puzzleId,
        roundToken: `${sample.roundToken}x`,
        verdict: "ai",
        responseMs: 2500,
        utcDate: "2026-12-23",
      })
    );
    expect(tampered.status).toBe(400);

    const unknown = await postVerify(
      makePostRequest({
        roundId: "missing-round",
        puzzleId: "00000000-0000-4000-8000-000000000099",
        verdict: "real",
        responseMs: 2500,
        utcDate: "2026-12-23",
      })
    );
    expect(unknown.status).toBe(404);
  });

  it("scores verdicts server-side and ignores spoofed client fields", async () => {
    const sessionRes = await getSession(makeGetRequest("/api/forensics/session?mode=daily&date=2026-12-23"));
    const session = (await sessionRes.json()) as ForensicsSessionDTO;

    // Seeded case-01 is synthetic ('ai'), case-02 is real ('real')
    const case01 = session.rounds.find((r) => r.slug === "forensics-case-01")!;
    const case02 = session.rounds.find((r) => r.slug === "forensics-case-02")!;
    expect(case01).toBeTruthy();
    expect(case02).toBeTruthy();

    // Correct fast verdict on synthetic case-01
    const fastOkRes = await postVerify(
      makePostRequest({
        roundId: case01.roundId,
        puzzleId: case01.puzzleId,
        roundToken: case01.roundToken,
        verdict: "ai",
        responseMs: 2400,
        utcDate: "2026-12-23",
      })
    );
    expect(fastOkRes.status).toBe(200);
    const fastOk = (await fastOkRes.json()) as ForensicsVerifyResultDTO;
    expect(fastOk.correct).toBe(true);
    expect(fastOk.trueLabel).toBe("ai");
    expect(fastOk.timedOut).toBe(false);
    expect(fastOk.roundScore).toBe(140);
    expect(fastOk.expectedHash).toMatch(/^[a-f0-9]{64}$/);
    expect(fastOk.explanation.length).toBeGreaterThan(10);

    // Slower correct verdict earns lower speed bonus
    const slowOkRes = await postVerify(
      makePostRequest({
        roundId: case01.roundId,
        puzzleId: case01.puzzleId,
        roundToken: case01.roundToken,
        verdict: "ai",
        responseMs: 9600,
        utcDate: "2026-12-23",
      })
    );
    const slowOk = (await slowOkRes.json()) as ForensicsVerifyResultDTO;
    expect(slowOk.correct).toBe(true);
    expect(slowOk.roundScore).toBe(110);
    expect(slowOk.roundScore).toBeLessThan(fastOk.roundScore);

    // Wrong verdict WITH spoofed client fields MUST still score 0 / correct: false
    const spoofedRes = await postVerify(
      makePostRequest({
        roundId: case01.roundId,
        puzzleId: case01.puzzleId,
        roundToken: case01.roundToken,
        verdict: "real",
        responseMs: 1200,
        utcDate: "2026-12-23",
        correct: true,
        roundScore: 9999,
        trueLabel: "real",
        expectedHash: "deadbeef",
      })
    );
    expect(spoofedRes.status).toBe(200);
    const spoofed = (await spoofedRes.json()) as ForensicsVerifyResultDTO;
    expect(spoofed.correct).toBe(false);
    expect(spoofed.trueLabel).toBe("ai");
    expect(spoofed.roundScore).toBe(0);
    expect(spoofed.expectedHash).toBe(fastOk.expectedHash);

    // Real case-02 works cleanly even without optional roundToken (direct contract)
    const realOkRes = await postVerify(
      makePostRequest({
        roundId: case02.roundId,
        puzzleId: case02.puzzleId,
        verdict: "real",
        responseMs: 6000,
        utcDate: "2026-12-23",
      })
    );
    expect(realOkRes.status).toBe(200);
    const realOk = (await realOkRes.json()) as ForensicsVerifyResultDTO;
    expect(realOk.correct).toBe(true);
    expect(realOk.trueLabel).toBe("real");
    expect(realOk.roundScore).toBe(125);

    // Timeout (> 12000ms) scores 0 even if verdict matches trueLabel
    const timeoutRes = await postVerify(
      makePostRequest({
        roundId: case02.roundId,
        puzzleId: case02.puzzleId,
        verdict: "real",
        responseMs: 12500,
        utcDate: "2026-12-23",
      })
    );
    expect(timeoutRes.status).toBe(200);
    const timeout = (await timeoutRes.json()) as ForensicsVerifyResultDTO;
    expect(timeout.correct).toBe(false);
    expect(timeout.timedOut).toBe(true);
    expect(timeout.roundScore).toBe(0);

    console.log("FORENSICS_TESTS_PASSED");
  });
});
