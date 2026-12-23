import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = process.cwd();
const WEB_PORT = Number(process.env.VERIFY_WEB_PORT ?? 3000);
const RT_PORT = Number(process.env.VERIFY_REALTIME_PORT ?? 2567);
const WEB_BASE = `http://127.0.0.1:${WEB_PORT}`;
const RT_BASE = `http://127.0.0.1:${RT_PORT}`;
const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://localhost:5432/skillduel_dev";

const SEEDED_USER_ID = "10000000-0000-4000-8000-000000000001";
const SEEDED_OPPONENT_ID = "10000000-0000-4000-8000-000000000002";
const SEEDED_SQL_PUZZLE_ID = "30000000-0000-4000-8000-000000000011";
const SEEDED_SQL_REFERENCE =
  "SELECT c.name, SUM(o.amount_cents)::int AS total_cents FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid' GROUP BY c.id, c.name ORDER BY total_cents DESC, c.name ASC LIMIT 3;";

const UNSLOP_DETECT = path.join(
  process.env.HOME ?? "",
  ".agents/skills/unslop-anything/scripts/detect.js"
);

const requireFromDb = createRequire(path.join(ROOT, "packages/db/package.json"));
const postgres = requireFromDb("postgres");

const results = [];
const syntheticMatchIds = [];

function record(step, ok, detail, ms = null) {
  results.push({ step, ok, detail, ms });
  const badge = ok ? "PASS" : "FAIL";
  const timing = ms !== null ? ` (${ms}ms)` : "";
  console.log(`[${badge}] ${step}${timing} - ${detail}`);
}

function assert(cond, message) {
  if (!cond) {
    throw new Error(message);
  }
}

function checkTcpPort(port, host = "127.0.0.1", timeoutMs = 1500) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.setTimeout(timeoutMs);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function redisPing(port = 6379, host = "127.0.0.1", timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ port, host });
    let buffer = "";
    socket.setTimeout(timeoutMs);
    socket.on("connect", () => {
      socket.write("*1\r\n$4\r\nPING\r\n");
    });
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      if (buffer.includes("\r\n")) {
        socket.destroy();
        resolve(buffer.trim());
      }
    });
    socket.on("error", (err) => {
      socket.destroy();
      reject(err);
    });
    socket.on("timeout", () => {
      socket.destroy();
      reject(new Error("Redis PING timed out"));
    });
  });
}

function walkFiles(dir, matcher) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, matcher));
    } else if (matcher(full)) {
      out.push(full);
    }
  }
  return out;
}

function parsePngDimensions(buf) {
  const magic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isPng = buf.length >= 24 && buf.subarray(0, 8).equals(magic);
  if (!isPng) {
    return { isPng: false, width: 0, height: 0 };
  }
  return {
    isPng: true,
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function spawnDetached(cmd, args, envExtra = {}) {
  const logs = [];
  const child = spawn(cmd, args, {
    cwd: ROOT,
    env: { ...process.env, ...envExtra },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout?.on("data", (d) => logs.push(d.toString("utf8")));
  child.stderr?.on("data", (d) => logs.push(d.toString("utf8")));
  return {
    child,
    getLogs: () => logs.join("").slice(-2000),
  };
}

function killProcessGroup(child) {
  if (!child || child.exitCode !== null || child.pid === undefined) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    try {
      child.kill("SIGTERM");
    } catch {
      // Already stopped
    }
  }
}

async function waitForHealth(url, label, timeoutMs = 25_000, getLogs = () => "") {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        return { elapsedMs: Date.now() - start, json: await res.json() };
      }
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(
    `Timed out waiting for ${label} at ${url} after ${timeoutMs}ms.\nRecent logs:\n${getLogs()}`
  );
}

async function fetchTimed(url, init) {
  const start = performance.now();
  const res = await fetch(url, { cache: "no-store", ...init });
  const elapsedMs = Math.round(performance.now() - start);
  return { res, elapsedMs };
}

function containsAnyLeak(text, patterns) {
  return patterns.filter((p) => text.includes(p));
}

async function main() {
  let sql = null;
  let webProc = null;
  let rtProc = null;
  let ratingSnapshot = [];

  try {
    // -------------------------------------------------------------------------
    // Pre-flight 1: Postgres + Redis live
    // -------------------------------------------------------------------------
    const tInfra = performance.now();
    const [pgOpen, redisOpen] = await Promise.all([
      checkTcpPort(5432),
      checkTcpPort(6379),
    ]);
    assert(pgOpen, "Local Postgres is not listening on 127.0.0.1:5432");
    assert(redisOpen, "Local Redis is not listening on 127.0.0.1:6379");

    sql = postgres(DATABASE_URL, { max: 2, connect_timeout: 5 });
    const [pgCheck] = await sql`SELECT current_database() AS db, 1 AS ok`;
    assert(pgCheck?.ok === 1, "Postgres SELECT 1 failed");
    const pong = await redisPing(6379);
    assert(pong.startsWith("+PONG"), `Unexpected Redis PING response: ${pong}`);
    record(
      "Infra: Postgres & Redis",
      true,
      `db=${pgCheck.db}, redis=${pong}`,
      Math.round(performance.now() - tInfra)
    );

    // Snapshot seeded user ratings before synthetic settlements so cleanup restores them.
    ratingSnapshot = await sql`
      SELECT user_id, arena_slug, mu, sigma, display_elo, division, verified_matches
      FROM arena_ratings
      WHERE user_id IN (${SEEDED_USER_ID}, ${SEEDED_OPPONENT_ID})
    `;

    // -------------------------------------------------------------------------
    // Pre-flight 2: unslop-anything web detector
    // -------------------------------------------------------------------------
    const tUnslop = performance.now();
    assert(fs.existsSync(UNSLOP_DETECT), `Missing unslop detector: ${UNSLOP_DETECT}`);
    const unslopOut = execFileSync(
      process.execPath,
      [UNSLOP_DETECT, "apps/web/src", "--platform", "web"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert(
      unslopOut.includes("found nothing"),
      `unslop-anything reported findings:\n${unslopOut}`
    );
    record(
      "Audit: unslop-anything",
      true,
      unslopOut.split("\n")[0].trim(),
      Math.round(performance.now() - tUnslop)
    );

    // -------------------------------------------------------------------------
    // Pre-flight 3: Em-dash check across UI/prose files under apps/web/src
    // -------------------------------------------------------------------------
    const tEmDash = performance.now();
    const uiFiles = walkFiles(
      path.join(ROOT, "apps/web/src"),
      (f) =>
        /\.(ts|tsx|css|md)$/.test(f) &&
        !f.includes(`${path.sep}__tests__${path.sep}`) &&
        !/\.test\.(ts|tsx)$/.test(f)
    );
    const emDashHits = [];
    for (const file of uiFiles) {
      const lines = fs.readFileSync(file, "utf8").split("\n");
      lines.forEach((line, idx) => {
        if (line.includes("\u2014")) {
          emDashHits.push(`${path.relative(ROOT, file)}:${idx + 1}`);
        }
      });
    }
    assert(
      emDashHits.length === 0,
      `Found prohibited em-dash in UI/prose files: ${emDashHits.join(", ")}`
    );
    record(
      "Audit: Zero em-dashes",
      true,
      `${uiFiles.length} UI/prose files clean`,
      Math.round(performance.now() - tEmDash)
    );

    // -------------------------------------------------------------------------
    // Pre-flight 4: Governance continuity (paper & scaffold)
    // -------------------------------------------------------------------------
    const tGov = performance.now();
    execFileSync(process.execPath, ["scripts/verify-repo.mjs", "paper"], {
      cwd: ROOT,
      stdio: "pipe",
    });
    execFileSync(process.execPath, ["scripts/verify-repo.mjs", "scaffold"], {
      cwd: ROOT,
      stdio: "pipe",
    });
    record(
      "Audit: Repo Governance",
      true,
      "paper + scaffold passed",
      Math.round(performance.now() - tGov)
    );

    // -------------------------------------------------------------------------
    // Boot temporary Next.js (:3000) and Colyseus Realtime (:2567) servers
    // -------------------------------------------------------------------------
    const nextBuildId = path.join(ROOT, "apps/web/.next/BUILD_ID");
    assert(
      fs.existsSync(nextBuildId),
      "apps/web/.next is missing. Run pnpm --filter @skillduel/web build first."
    );

    const webAlreadyUp = await checkTcpPort(WEB_PORT);
    assert(
      !webAlreadyUp,
      `Port ${WEB_PORT} is already in use; stop existing process before running gate.`
    );
    const rtAlreadyUp = await checkTcpPort(RT_PORT);
    assert(
      !rtAlreadyUp,
      `Port ${RT_PORT} is already in use; stop existing process before running gate.`
    );

    webProc = spawnDetached("pnpm", ["--filter", "@skillduel/web", "start", "-p", String(WEB_PORT)], {
      DATABASE_URL,
      REALTIME_PORT: String(RT_PORT),
    });
    rtProc = spawnDetached("pnpm", ["--filter", "@skillduel/realtime", "start"], {
      DATABASE_URL,
      REALTIME_PORT: String(RT_PORT),
    });

    const [webHealth, rtHealth] = await Promise.all([
      waitForHealth(`${WEB_BASE}/api/health`, "apps/web", 25_000, webProc.getLogs),
      waitForHealth(`${RT_BASE}/health`, "apps/realtime", 25_000, rtProc.getLogs),
    ]);
    assert(webHealth.json.status === "ok", "web /api/health not ok");
    assert(rtHealth.json.status === "ok", "realtime /health not ok");
    record(
      "Servers: Web + Realtime",
      true,
      `web=${webHealth.elapsedMs}ms, rt=${rtHealth.elapsedMs}ms (ghost=${rtHealth.json.ghostFallbackMs}ms)`
    );

    // -------------------------------------------------------------------------
    // Check 1: GET / (200, CTA, no invented counter, no eyebrow, fast TTFB)
    // -------------------------------------------------------------------------
    {
      // Warm once so Next route cache is initialized, then measure TTFB.
      await fetch(`${WEB_BASE}/`, { cache: "no-store" });
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/`);
      const html = await res.text();
      assert(res.status === 200, `GET / returned ${res.status}`);
      assert(
        html.includes("Play Bug Hunt Now") ||
          html.includes("Play Today&#x27;s Duel") ||
          html.includes("Play Today's Duel"),
        "GET / missing primary Play Duel CTA"
      );
      assert(!html.includes("14,281"), "GET / contains banned fake stat 14,281");
      assert(!html.toLowerCase().includes("eyebrow"), "GET / contains eyebrow kicker reference");
      assert(elapsedMs < 1000, `GET / TTFB too slow: ${elapsedMs}ms`);
      record("1. GET / Landing", true, `200 OK, CTA verified, clean HTML`, elapsedMs);
    }

    // -------------------------------------------------------------------------
    // Check 2: GET /arena/sql-speedrun, /arena/bug-hunt, /arena/ai-vs-real
    // -------------------------------------------------------------------------
    {
      const leakPatterns = ["expected_hash", "reference_sql", "reference_solution", "artifact_hint"];
      const slugs = ["sql-speedrun", "bug-hunt", "ai-vs-real"];
      const summaryParts = [];
      for (const slug of slugs) {
        const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/arena/${slug}`);
        const html = await res.text();
        assert(res.status === 200, `GET /arena/${slug} returned ${res.status}`);
        assert(
          html.includes("skillduel-arena-root") ||
            html.includes("AI vs Real") ||
            html.includes("Forensics"),
          `GET /arena/${slug} missing arena mount`
        );
        const leaks = containsAnyLeak(html, leakPatterns);
        assert(
          leaks.length === 0,
          `GET /arena/${slug} leaked secret fields in SSR HTML: ${leaks.join(", ")}`
        );
        summaryParts.push(`${slug}:${elapsedMs}ms`);
      }
      record("2. GET /arena/* SSR", true, `All 3 arenas 200 OK, 0 leaks (${summaryParts.join(", ")})`);
    }

    // -------------------------------------------------------------------------
    // Check 3: GET /api/forensics/session?mode=daily
    // -------------------------------------------------------------------------
    let forensicsRound = null;
    {
      const { res, elapsedMs } = await fetchTimed(
        `${WEB_BASE}/api/forensics/session?mode=daily`
      );
      const text = await res.text();
      assert(res.status === 200, `GET /api/forensics/session returned ${res.status}`);
      const leaks = containsAnyLeak(text, [
        "expected_hash",
        "expectedHash",
        "artifact_hint",
        "artifact_region",
        "\"label\":",
        "groundTruth",
        "trueLabel",
      ]);
      assert(leaks.length === 0, `Forensics session leaked answer keys: ${leaks.join(", ")}`);
      const data = JSON.parse(text);
      assert(data.roundCount === 10, `Expected 10 rounds, got ${data.roundCount}`);
      assert(Array.isArray(data.rounds) && data.rounds.length === 10, "rounds array != 10");
      forensicsRound = data.rounds[0];
      record("3. GET /api/forensics/session", true, `10 rounds, 0 leaked keys`, elapsedMs);
    }

    // -------------------------------------------------------------------------
    // Check 4: POST /api/forensics/verify (server scores; spoofed correct:true ignored)
    // -------------------------------------------------------------------------
    {
      const baseBody = {
        roundId: forensicsRound.roundId,
        puzzleId: forensicsRound.puzzleId,
        roundToken: forensicsRound.roundToken,
        responseMs: 2400,
        correct: true,
        roundScore: 99999,
      };
      const [realRes, aiRes] = await Promise.all([
        fetch(`${WEB_BASE}/api/forensics/verify`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...baseBody, verdict: "real" }),
        }),
        fetch(`${WEB_BASE}/api/forensics/verify`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...baseBody, verdict: "ai" }),
        }),
      ]);
      assert(realRes.status === 200 && aiRes.status === 200, "Forensics verify failed status");
      const realData = await realRes.json();
      const aiData = await aiRes.json();
      assert(
        realData.correct !== aiData.correct,
        "Server failed to ignore spoofed correct:true on opposing verdicts"
      );
      assert(
        realData.roundScore !== 99999 && aiData.roundScore !== 99999,
        "Server trusted spoofed roundScore:99999"
      );
      record(
        "4. POST /api/forensics/verify",
        true,
        `server authoritative (real=${realData.correct}, ai=${aiData.correct}, spoof ignored)`
      );
    }

    // -------------------------------------------------------------------------
    // Check 5: POST /api/sandbox/sql (PGlite real query execution)
    // -------------------------------------------------------------------------
    {
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/api/sandbox/sql`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          puzzleId: SEEDED_SQL_PUZZLE_ID,
          sql: SEEDED_SQL_REFERENCE,
        }),
      });
      const rawText = await res.text();
      if (res.status === 200) {
        const data = JSON.parse(rawText);
        assert(data.ok === true, `Sandbox SQL returned ok=false: ${data.error}`);
        assert(Array.isArray(data.rows) && data.rows.length === 3, `Expected 3 rows, got ${data.rows?.length}`);
        assert(typeof data.outputHash === "string" && data.outputHash.length >= 16, "Missing outputHash");
        record(
          "5. POST /api/sandbox/sql",
          true,
          `PGlite executed (${data.rows.length} rows, exec=${data.execMs}ms, hash=${data.outputHash.slice(0, 12)}...)`,
          elapsedMs
        );
      } else {
        record(
          "5. POST /api/sandbox/sql",
          false,
          `HTTP ${res.status}: ${rawText}`,
          elapsedMs
        );
        throw new Error(`POST /api/sandbox/sql failed with HTTP ${res.status}: ${rawText}`);
      }
    }

    // -------------------------------------------------------------------------
    // Check 6: POST /api/matches/settle (Tamper + Paste-burst + Clean Ed25519)
    // -------------------------------------------------------------------------
    const tamperMatchId = crypto.randomUUID();
    const pasteMatchId = crypto.randomUUID();
    const cleanMatchId = crypto.randomUUID();
    syntheticMatchIds.push(tamperMatchId, pasteMatchId, cleanMatchId);

    // 6a. Tamper test
    {
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/api/matches/settle`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          matchId: tamperMatchId,
          arenaSlug: "sql-speedrun",
          mode: "ranked-1v1",
          userId: SEEDED_USER_ID,
          opponentUserId: SEEDED_OPPONENT_ID,
          isGhost: true,
          submissions: [
            {
              puzzleSlug: "sql-top-spenders",
              query: "SELECT 1 AS wrong;",
              solveMs: 12_000,
              claimedPassed: true,
              claimedScore: 9999,
            },
          ],
          opponentRawScore: 100,
          opponentSolveMs: 40_000,
          telemetry: {
            tabBlurCount: 0,
            tabBlurTotalMs: 0,
            pasteBursts: [],
            keystrokeIntervalsMs: [120, 140, 130, 160],
            solveMs: 12_000,
            rrwebEventCount: 8,
          },
          rrwebEvents: [{ type: 2, timestamp: 1000, data: {} }],
        }),
      });
      assert(res.status === 200, `Tamper settle returned ${res.status}`);
      const data = await res.json();
      assert(data.verified === false, `Tamper test expected verified=false, got ${data.verified}`);
      assert(data.rawScore === 0, `Tamper test expected rawScore=0, got ${data.rawScore}`);
      record("6a. Settle Tamper Reject", true, `verified=false, rawScore=0`, elapsedMs);
    }

    // 6b. Paste-burst test (<0.80 -> unrated)
    {
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/api/matches/settle`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          matchId: pasteMatchId,
          arenaSlug: "sql-speedrun",
          mode: "ranked-1v1",
          userId: SEEDED_USER_ID,
          opponentUserId: SEEDED_OPPONENT_ID,
          isGhost: true,
          submissions: [
            {
              puzzleSlug: "sql-top-spenders",
              query: SEEDED_SQL_REFERENCE,
              solveMs: 9_000,
            },
          ],
          opponentRawScore: 0,
          opponentSolveMs: 60_000,
          telemetry: {
            tabBlurCount: 2,
            tabBlurTotalMs: 5_000,
            pasteBursts: [{ chars: 240, elapsedFromBlurMs: 400, stageIndex: 0 }],
            keystrokeIntervalsMs: [],
            solveMs: 9_000,
            rrwebEventCount: 4,
          },
          rrwebEvents: [{ type: 2, timestamp: 1000, data: {} }],
        }),
      });
      assert(res.status === 200, `Paste-burst settle returned ${res.status}`);
      const data = await res.json();
      assert(data.integrityScore < 0.8, `Expected integrityScore < 0.80, got ${data.integrityScore}`);
      assert(data.status === "unrated", `Expected status='unrated', got ${data.status}`);
      assert(data.rated === false, "Expected rated=false");
      record(
        "6b. Settle Paste-Burst Unrated",
        true,
        `integrity=${data.integrityScore}, status=${data.status}`,
        elapsedMs
      );
    }

    // 6c. Clean verified match test (signs real Ed25519 receipt)
    {
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/api/matches/settle`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          matchId: cleanMatchId,
          arenaSlug: "sql-speedrun",
          mode: "ranked-1v1",
          userId: SEEDED_USER_ID,
          opponentUserId: SEEDED_OPPONENT_ID,
          isGhost: true,
          submissions: [
            {
              puzzleSlug: "sql-top-spenders",
              query: SEEDED_SQL_REFERENCE,
              solveMs: 24_100,
            },
          ],
          opponentRawScore: 0,
          opponentSolveMs: 65_000,
          telemetry: {
            tabBlurCount: 0,
            tabBlurTotalMs: 0,
            pasteBursts: [],
            keystrokeIntervalsMs: [140, 165, 130, 185, 150, 160],
            solveMs: 24_100,
            rrwebEventCount: 12,
          },
          rrwebEvents: [
            { type: 2, timestamp: 1000, data: { node: {} } },
            { type: 3, timestamp: 4500, data: { source: 5, text: "SELECT" } },
          ],
        }),
      });
      assert(res.status === 200, `Clean settle returned ${res.status}`);
      const data = await res.json();
      assert(data.verified === true, `Expected verified=true, got ${data.verified}`);
      assert(data.status === "verified", `Expected status='verified', got ${data.status}`);
      assert(data.receiptSigned === true, "Expected receiptSigned=true");
      assert(data.integrityScore >= 0.8, `Expected integrityScore >= 0.80, got ${data.integrityScore}`);
      record(
        "6c. Settle Clean Ed25519",
        true,
        `verified=true, receiptSigned=true, integrity=${data.integrityScore}`,
        elapsedMs
      );
    }

    // -------------------------------------------------------------------------
    // Check 7: GET /v/<cleanMatchId>
    // -------------------------------------------------------------------------
    {
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/v/${cleanMatchId}`);
      const html = await res.text();
      assert(res.status === 200, `GET /v/${cleanMatchId} returned ${res.status}`);
      assert(
        html.includes("Ed25519 Signature Valid"),
        "GET /v/<cleanMatchId> missing 'Ed25519 Signature Valid'"
      );
      record("7. GET /v/<matchId>", true, `200 OK, Ed25519 Signature Valid`, elapsedMs);
    }

    // -------------------------------------------------------------------------
    // Check 8: GET /api/og/rank-card?matchId=<cleanMatchId>&format=og (1200x630 PNG, warm <200ms)
    // -------------------------------------------------------------------------
    {
      const ogUrl = `${WEB_BASE}/api/og/rank-card?matchId=${cleanMatchId}&format=og`;
      // Cold warmup pass first
      const warmRes = await fetch(ogUrl, { cache: "no-store" });
      assert(warmRes.status === 200, `Warmup OG render returned ${warmRes.status}`);
      await warmRes.arrayBuffer();

      const { res, elapsedMs } = await fetchTimed(ogUrl);
      assert(res.status === 200, `OG rank card returned ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const dims = parsePngDimensions(buf);
      const renderHeaderMs = Number(res.headers.get("x-skillduel-render-ms") ?? elapsedMs);
      assert(dims.isPng, "OG rank card missing PNG magic bytes");
      assert(
        dims.width === 1200 && dims.height === 630,
        `Expected 1200x630 PNG, got ${dims.width}x${dims.height}`
      );
      assert(
        renderHeaderMs < 200,
        `Warm Satori PNG render exceeded 200ms: header=${renderHeaderMs}ms, http=${elapsedMs}ms`
      );
      record(
        "8. GET /api/og/rank-card",
        true,
        `PNG ${dims.width}x${dims.height}, ${buf.length}B, render=${renderHeaderMs}ms`,
        elapsedMs
      );
    }

    // -------------------------------------------------------------------------
    // Check 9: GET /api/b2b/radar (opt-in privacy invariant)
    // -------------------------------------------------------------------------
    {
      const { res, elapsedMs } = await fetchTimed(`${WEB_BASE}/api/b2b/radar`);
      const text = await res.text();
      assert(res.status === 200, `GET /api/b2b/radar returned ${res.status}`);
      assert(text.includes("Candidate #9F4A"), "Radar API missing opted-in Candidate #9F4A");
      assert(!text.includes("Candidate #4B2C"), "PRIVACY LEAK: Candidate #4B2C present in radar API");
      assert(!text.includes("private@local.dev"), "PRIVACY LEAK: private@local.dev present in radar API");
      record("9. GET /api/b2b/radar", true, `Candidate #9F4A present, unopted excluded`, elapsedMs);
    }

    // -------------------------------------------------------------------------
    // Check 10: GET /b2b/radar & GET /settings
    // -------------------------------------------------------------------------
    {
      const [radarR, settingsR] = await Promise.all([
        fetchTimed(`${WEB_BASE}/b2b/radar`),
        fetchTimed(`${WEB_BASE}/settings`),
      ]);
      const radarHtml = await radarR.res.text();
      const settingsHtml = await settingsR.res.text();
      assert(radarR.res.status === 200, `GET /b2b/radar returned ${radarR.res.status}`);
      assert(settingsR.res.status === 200, `GET /settings returned ${settingsR.res.status}`);
      assert(radarHtml.includes("Candidate #9F4A"), "SSR /b2b/radar missing Candidate #9F4A");
      assert(!radarHtml.includes("Candidate #4B2C"), "PRIVACY LEAK in SSR /b2b/radar: #4B2C");
      assert(!radarHtml.includes("private@local.dev"), "PRIVACY LEAK in SSR /b2b/radar: email");
      assert(!settingsHtml.includes("private@local.dev"), "PRIVACY LEAK in SSR /settings: email");
      record(
        "10. GET /b2b/radar & /settings",
        true,
        `both 200 OK, zero unopted leaks (radar=${radarR.elapsedMs}ms, settings=${settingsR.elapsedMs}ms)`
      );
    }
  } finally {
    // 1. Cleanly stop temporary servers first.
    killProcessGroup(webProc?.child);
    killProcessGroup(rtProc?.child);
    await new Promise((r) => setTimeout(r, 400));

    // 2. Clean up synthetic matches, receipts, replays, and restore seeded Elo ratings.
    if (sql) {
      try {
        for (const matchId of syntheticMatchIds) {
          await sql`DELETE FROM match_receipts WHERE match_id = ${matchId}`.catch(() => {});
          await sql`DELETE FROM match_participants WHERE match_id = ${matchId}`.catch(() => {});
          await sql`DELETE FROM matches WHERE id = ${matchId}`.catch(() => {});

          const roots = [
            path.join(ROOT, ".local-r2"),
            path.join(ROOT, "apps/web/.local-r2"),
          ];
          for (const rootDir of roots) {
            await fsp.rm(path.join(rootDir, "replays", `${matchId}.json.gz`), { force: true });
            await fsp.rm(path.join(rootDir, "replays", `${matchId}.json`), { force: true });
            await fsp.rm(path.join(rootDir, "receipts", `${matchId}.json`), { force: true });
          }
        }
        for (const row of ratingSnapshot) {
          await sql`
            UPDATE arena_ratings
            SET mu = ${row.mu},
                sigma = ${row.sigma},
                display_elo = ${row.display_elo},
                division = ${row.division},
                verified_matches = ${row.verified_matches}
            WHERE user_id = ${row.user_id} AND arena_slug = ${row.arena_slug}
          `;
        }
      } finally {
        await sql.end({ timeout: 2 }).catch(() => {});
      }
    }
  }

  console.log("\n=== SkillDuel Local MVP Release Gate Summary ===");
  console.log("Step".padEnd(32) + "Status".padEnd(8) + "Detail");
  console.log("-".repeat(90));
  for (const r of results) {
    console.log(
      r.step.padEnd(32) + (r.ok ? "PASS" : "FAIL").padEnd(8) + r.detail
    );
  }
  console.log("-".repeat(90));
  console.log("Cleanup: synthetic matches, receipts, replays removed; seeded ratings restored.");
  console.log("LOCAL_MVP_VERIFICATION_PASSED");
}

main().catch((err) => {
  console.error("\n[GATE FAILED]", err instanceof Error ? err.message : err);
  process.exit(1);
});
