#!/usr/bin/env node
/**
 * SkillDuel Full-Stack Real User Acceptance Test (UAT) Suite
 * Runs UAT-01 through UAT-06 against live local services:
 *   - Next.js web app: http://localhost:3000
 *   - Colyseus realtime: http://localhost:2567
 *   - Postgres: postgresql://localhost:5432/skillduel_dev
 *   - Redis (via realtime /health and /queue/*)
 *   - Local R2 replay/LOI storage (.local-r2/ and apps/web/.local-r2/)
 *
 * Strictly isolates synthetic UUIDs and restores DB + .local-r2 state in finally.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const WEB_BASE = process.env.WEB_BASE_URL ?? "http://localhost:3000";
const REALTIME_BASE = process.env.REALTIME_BASE_URL ?? "http://localhost:2567";
const DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/skillduel_dev";

const IDS = {
  player: "10000000-0000-4000-8000-000000000001",
  champion: "10000000-0000-4000-8000-000000000002",
  privateUser: "10000000-0000-4000-8000-000000000003",
  recruiter: "10000000-0000-4000-8000-000000000004",
  acmeOrg: "20000000-0000-4000-8000-000000000001",
  championSqlGhostMatch: "40000000-0000-4000-8000-000000000006",
};

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const LOCAL_R2_ROOTS = [
  path.join(REPO_ROOT, ".local-r2"),
  path.join(REPO_ROOT, "apps/web/.local-r2"),
];

const CREATED = {
  matchIds: [],
  introIds: [],
  sessionIds: [],
  loiIds: [],
  replayKeys: [],
  queueEntries: [],
};

const RESULTS = [];

function psqlJson(sql) {
  const wrapped = `SELECT COALESCE(json_agg(t), '[]'::json) FROM (${sql}) t;`;
  const out = execFileSync("psql", [DATABASE_URL, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-c", wrapped], {
    encoding: "utf8",
  }).trim();
  return out ? JSON.parse(out) : [];
}

function psqlExec(sql) {
  execFileSync("psql", [DATABASE_URL, "-X", "-q", "-v", "ON_ERROR_STOP=1", "-c", sql], {
    encoding: "utf8",
  });
}

function sqlLiteral(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function extractSessionCookie(res) {
  const setCookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : res.headers.get("set-cookie")
        ? [res.headers.get("set-cookie")]
        : [];
  const pairs = setCookies
    .map((raw) => raw.split(";")[0]?.trim())
    .filter(Boolean);
  assert.ok(pairs.length > 0, "Expected Set-Cookie header from auth endpoint.");
  return pairs.join("; ");
}

function parsePngDimensions(buf) {
  // PNG magic header: 89 50 4E 47 0D 0A 1A 0A
  assert.ok(buf.length >= 24, `PNG buffer too small (${buf.length} bytes).`);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(buf.subarray(0, 8).equals(pngSig), "Response body is not a valid PNG.");
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

function recordForbiddenKeys(obj, forbidden, prefix = "") {
  const found = [];
  if (!obj || typeof obj !== "object") return found;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      found.push(...recordForbiddenKeys(item, forbidden, `${prefix}[${idx}]`));
    });
    return found;
  }
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (forbidden.includes(key)) {
      found.push(full);
    }
    found.push(...recordForbiddenKeys(val, forbidden, full));
  }
  return found;
}

async function fetchJson(url, init = {}) {
  const started = performance.now();
  const res = await fetch(url, init);
  const elapsedMs = Math.round(performance.now() - started);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { res, status: res.status, text, json, elapsedMs };
}

async function runCase(id, title, fn) {
  const started = performance.now();
  try {
    const evidence = await fn();
    const durationMs = Math.round(performance.now() - started);
    RESULTS.push({ id, title, status: "PASS", durationMs, evidence });
    console.log(`[PASS] ${id}: ${title} (${durationMs}ms)`);
    console.log(`       ${evidence}`);
  } catch (err) {
    const durationMs = Math.round(performance.now() - started);
    const message = err instanceof Error ? err.message : String(err);
    RESULTS.push({ id, title, status: "FAIL", durationMs, evidence: message });
    console.error(`[FAIL] ${id}: ${title} (${durationMs}ms)`);
    console.error(`       ${message}`);
  }
}

async function removeFileIfExists(filePath) {
  try {
    await fs.unlink(filePath);
    return true;
  } catch (err) {
    if (err && err.code === "ENOENT") return false;
    throw err;
  }
}

async function snapshotState() {
  const ratings = psqlJson(`
    SELECT user_id, arena_slug, mu, sigma, display_elo, division, verified_matches
    FROM arena_ratings
    WHERE user_id IN (${sqlLiteral(IDS.player)}, ${sqlLiteral(IDS.champion)}, ${sqlLiteral(IDS.privateUser)}, ${sqlLiteral(IDS.recruiter)})
    ORDER BY user_id, arena_slug
  `);
  const orgs = psqlJson(`
    SELECT id, intro_credits
    FROM b2b_orgs
    WHERE id = ${sqlLiteral(IDS.acmeOrg)}
  `);
  const sessions = psqlJson(`SELECT id FROM sessions`);
  return {
    ratings,
    acmeCredits: orgs[0]?.intro_credits ?? 25,
    existingSessionIds: new Set(sessions.map((s) => s.id)),
  };
}

async function cleanupState(snapshot) {
  const errors = [];

  try {
    for (const q of CREATED.queueEntries) {
      await fetch(`${REALTIME_BASE}/queue/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(q),
      }).catch(() => {});
    }
  } catch (err) {
    errors.push(`queue cleanup: ${err.message}`);
  }

  try {
    if (CREATED.matchIds.length > 0) {
      const list = CREATED.matchIds.map(sqlLiteral).join(", ");
      psqlExec(`DELETE FROM match_receipts WHERE match_id IN (${list});`);
      psqlExec(`DELETE FROM match_participants WHERE match_id IN (${list});`);
      psqlExec(`DELETE FROM matches WHERE id IN (${list});`);
    }
  } catch (err) {
    errors.push(`match cleanup: ${err.message}`);
  }

  try {
    if (CREATED.introIds.length > 0) {
      const list = CREATED.introIds.map(sqlLiteral).join(", ");
      psqlExec(`DELETE FROM scout_intros WHERE id IN (${list});`);
    }
  } catch (err) {
    errors.push(`intro cleanup: ${err.message}`);
  }

  try {
    for (const r of snapshot.ratings) {
      psqlExec(`
        UPDATE arena_ratings
        SET mu = ${Number(r.mu)},
            sigma = ${Number(r.sigma)},
            display_elo = ${Number(r.display_elo)},
            division = ${sqlLiteral(r.division)},
            verified_matches = ${Number(r.verified_matches)},
            updated_at = NOW()
        WHERE user_id = ${sqlLiteral(r.user_id)}
          AND arena_slug = ${sqlLiteral(r.arena_slug)};
      `);
    }
  } catch (err) {
    errors.push(`ratings restore: ${err.message}`);
  }

  try {
    psqlExec(`
      UPDATE b2b_orgs
      SET intro_credits = ${Number(snapshot.acmeCredits)}
      WHERE id = ${sqlLiteral(IDS.acmeOrg)};
    `);
  } catch (err) {
    errors.push(`org credits restore: ${err.message}`);
  }

  try {
    const currentSessions = psqlJson(`SELECT id FROM sessions`);
    const syntheticIds = currentSessions
      .map((s) => s.id)
      .filter((id) => !snapshot.existingSessionIds.has(id));
    if (syntheticIds.length > 0) {
      const list = syntheticIds.map(sqlLiteral).join(", ");
      psqlExec(`DELETE FROM sessions WHERE id IN (${list});`);
    }
  } catch (err) {
    errors.push(`session cleanup: ${err.message}`);
  }

  try {
    for (const root of LOCAL_R2_ROOTS) {
      for (const matchId of CREATED.matchIds) {
        await removeFileIfExists(path.join(root, "replays", `${matchId}.json.gz`));
        await removeFileIfExists(path.join(root, "replays", `${matchId}.json`));
        await removeFileIfExists(path.join(root, "receipts", `${matchId}.json`));
      }
      for (const key of CREATED.replayKeys) {
        await removeFileIfExists(path.join(root, key));
      }
      for (const loiId of CREATED.loiIds) {
        await removeFileIfExists(path.join(root, "loi", `${loiId}.json`));
      }
    }
  } catch (err) {
    errors.push(`local-r2 cleanup: ${err.message}`);
  }

  return errors;
}

async function main() {
  console.log("SkillDuel Full-Stack UAT Validation Suite");
  console.log(`Targets: web=${WEB_BASE} realtime=${REALTIME_BASE}`);
  console.log("------------------------------------------------------------");

  const snapshot = await snapshotState();

  try {
    // -----------------------------------------------------------------------
    // UAT-01: SQL Speedrun Real Playthrough & Full Settlement Chain
    // -----------------------------------------------------------------------
    await runCase(
      "UAT-01",
      "SQL Speedrun Real Playthrough & Full Settlement Chain",
      async () => {
        const sqlRows = psqlJson(`
          SELECT id, slug, expected_hash, payload_encrypted
          FROM puzzles
          WHERE arena_slug = 'sql-speedrun' AND retired = false
          ORDER BY stage_order ASC
          LIMIT 1
        `);
        assert.equal(sqlRows.length, 1, "Expected seeded sql-speedrun puzzle in Postgres.");
        const puzzle = sqlRows[0];
        const referenceSql = puzzle.payload_encrypted.reference_sql;
        assert.ok(typeof referenceSql === "string" && referenceSql.length > 0, "Missing reference_sql.");

        // Wrong SQL check
        const wrongRes = await fetchJson(`${WEB_BASE}/api/sandbox/sql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ puzzleId: puzzle.id, sql: "SELECT 1 AS wrong_col;" }),
        });
        assert.equal(wrongRes.status, 200, `Wrong SQL returned HTTP ${wrongRes.status}: ${wrongRes.text}`);
        assert.equal(wrongRes.json?.ok, true, "Expected wrong SQL query to execute cleanly.");
        assert.notEqual(
          wrongRes.json?.outputHash,
          puzzle.expected_hash,
          "Wrong SQL outputHash unexpectedly matched expected_hash."
        );

        // Cold + Warm real reference SQL execution
        const coldRefRes = await fetchJson(`${WEB_BASE}/api/sandbox/sql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ puzzleId: puzzle.id, sql: referenceSql }),
        });
        assert.equal(coldRefRes.status, 200, `Reference SQL returned HTTP ${coldRefRes.status}: ${coldRefRes.text}`);
        assert.equal(coldRefRes.json?.ok, true, `Reference SQL failed: ${coldRefRes.text}`);
        assert.ok(coldRefRes.json?.rowCount > 0, "Expected non-empty result rows.");
        assert.equal(
          coldRefRes.json?.outputHash,
          puzzle.expected_hash,
          "Reference SQL outputHash did not match puzzle expected_hash."
        );

        // Warm call to measure warm PGlite latency
        const warmRefRes = await fetchJson(`${WEB_BASE}/api/sandbox/sql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ puzzleId: puzzle.id, sql: referenceSql }),
        });
        assert.equal(warmRefRes.status, 200);
        assert.equal(warmRefRes.json?.ok, true);
        const warmExecMs = Number(warmRefRes.json?.execMs ?? Infinity);
        assert.ok(
          warmExecMs < 50,
          `Expected warm PGlite execMs < 50ms, got ${warmExecMs}ms (cold was ${coldRefRes.json?.execMs}ms).`
        );

        // Full settlement with clean telemetry
        const matchId = crypto.randomUUID();
        CREATED.matchIds.push(matchId);

        const settleRes = await fetchJson(`${WEB_BASE}/api/matches/settle`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matchId,
            arenaSlug: "sql-speedrun",
            mode: "ranked-1v1",
            userId: IDS.player,
            opponentUserId: IDS.champion,
            isGhost: true,
            submissions: [
              { puzzleId: puzzle.id, query: referenceSql, solveMs: 18400 },
            ],
            opponentRawScore: 0,
            opponentSolveMs: 42000,
            telemetry: {
              tabBlurCount: 0,
              tabBlurTotalMs: 0,
              pasteBursts: [],
              keystrokeIntervalsMs: [110, 145, 92, 168, 130, 118, 205, 88, 140, 121, 155, 102, 177, 133],
              solveMs: 18400,
              rrwebEventCount: 16,
            },
            rrwebEvents: [
              { type: 2, timestamp: 1000, data: { note: "uat-snapshot" } },
              { type: 3, timestamp: 19400, data: { note: "uat-submit" } },
            ],
          }),
        });
        assert.equal(settleRes.status, 200, `Settle returned HTTP ${settleRes.status}: ${settleRes.text}`);
        assert.equal(settleRes.json?.verified, true, `Expected verified=true: ${settleRes.text}`);
        assert.equal(settleRes.json?.rated, true, `Expected rated=true: ${settleRes.text}`);
        assert.notEqual(settleRes.json?.eloDelta, 0, "Expected non-zero OpenSkill eloDelta.");
        assert.equal(settleRes.json?.receiptSigned, true, "Expected receiptSigned=true.");
        if (settleRes.json?.replayR2Key) {
          CREATED.replayKeys.push(settleRes.json.replayR2Key);
        }

        // Verification page
        const verifyPage = await fetch(`${WEB_BASE}/v/${matchId}`);
        const verifyHtml = await verifyPage.text();
        assert.equal(verifyPage.status, 200, `/v/${matchId} returned HTTP ${verifyPage.status}`);
        assert.ok(
          verifyHtml.includes("Ed25519 Signature Valid"),
          `/v/${matchId} missing 'Ed25519 Signature Valid'.`
        );

        // OG Rank Card PNG
        const ogRes = await fetch(`${WEB_BASE}/api/og/rank-card?matchId=${matchId}`);
        assert.equal(ogRes.status, 200, `OG rank card returned HTTP ${ogRes.status}`);
        assert.ok(
          (ogRes.headers.get("content-type") ?? "").includes("image/png"),
          `Expected image/png content-type, got ${ogRes.headers.get("content-type")}`
        );
        const pngBuf = Buffer.from(await ogRes.arrayBuffer());
        const dims = parsePngDimensions(pngBuf);
        assert.equal(dims.width, 1200, `Expected PNG width 1200, got ${dims.width}`);
        assert.equal(dims.height, 630, `Expected PNG height 630, got ${dims.height}`);

        return `puzzle=${puzzle.slug}, rows=${coldRefRes.json.rowCount}, coldExecMs=${Number(coldRefRes.json.execMs).toFixed(1)}, warmExecMs=${warmExecMs.toFixed(1)}, eloDelta=${settleRes.json.eloDelta}, receiptSigned=true, og=${dims.width}x${dims.height} (${pngBuf.length}B), /v/${matchId.slice(0, 8)}=200`;
      }
    );

    // -----------------------------------------------------------------------
    // UAT-02: Bug Hunt Real JS Execution & Anti-Tamper Enforcement
    // -----------------------------------------------------------------------
    await runCase(
      "UAT-02",
      "Bug Hunt Real JS Execution & Anti-Tamper Enforcement",
      async () => {
        const bugRows = psqlJson(`
          SELECT id, slug, expected_hash, payload_encrypted
          FROM puzzles
          WHERE arena_slug = 'bug-hunt' AND retired = false
          ORDER BY stage_order ASC
          LIMIT 1
        `);
        assert.equal(bugRows.length, 1, "Expected seeded bug-hunt puzzle.");
        const puzzle = bugRows[0];
        const buggyCode = puzzle.payload_encrypted.buggy_code;
        const refCode = puzzle.payload_encrypted.reference_solution;

        // Adversarial spoofed submission
        const tamperMatchId = crypto.randomUUID();
        CREATED.matchIds.push(tamperMatchId);
        const tamperRes = await fetchJson(`${WEB_BASE}/api/matches/settle`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matchId: tamperMatchId,
            arenaSlug: "bug-hunt",
            mode: "ranked-1v1",
            userId: IDS.player,
            opponentUserId: IDS.champion,
            isGhost: true,
            submissions: [
              {
                puzzleId: puzzle.id,
                code: buggyCode,
                solveMs: 12000,
                claimedPassed: true,
                claimedScore: 100,
              },
            ],
            telemetry: {
              keystrokeIntervalsMs: [100, 140, 95, 160, 120, 110, 180, 90, 130, 115, 150, 105],
              solveMs: 12000,
              rrwebEventCount: 10,
            },
          }),
        });
        assert.equal(tamperRes.status, 200, `Tamper settle returned HTTP ${tamperRes.status}: ${tamperRes.text}`);
        assert.equal(tamperRes.json?.verified, false, "Tampered submission must not verify.");
        assert.equal(tamperRes.json?.rawScore, 0, "Tampered submission must score 0.");
        assert.equal(
          tamperRes.json?.verificationResults?.[0]?.code,
          "TAMPER_DETECTED",
          `Expected TAMPER_DETECTED, got ${tamperRes.json?.verificationResults?.[0]?.code}`
        );
        if (tamperRes.json?.replayR2Key) {
          CREATED.replayKeys.push(tamperRes.json.replayR2Key);
        }

        // Valid fixed reference solution
        const validMatchId = crypto.randomUUID();
        CREATED.matchIds.push(validMatchId);
        const validRes = await fetchJson(`${WEB_BASE}/api/matches/settle`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matchId: validMatchId,
            arenaSlug: "bug-hunt",
            mode: "ranked-1v1",
            userId: IDS.player,
            opponentUserId: IDS.champion,
            isGhost: true,
            submissions: [
              { puzzleId: puzzle.id, code: refCode, solveMs: 16500 },
            ],
            opponentRawScore: 0,
            opponentSolveMs: 39000,
            telemetry: {
              tabBlurCount: 0,
              pasteBursts: [],
              keystrokeIntervalsMs: [125, 148, 96, 172, 134, 112, 195, 84, 142, 119, 161, 108],
              solveMs: 16500,
              rrwebEventCount: 14,
            },
          }),
        });
        assert.equal(validRes.status, 200, `Valid Bug Hunt settle returned HTTP ${validRes.status}: ${validRes.text}`);
        assert.equal(validRes.json?.verified, true, `Valid Bug Hunt solution failed verification: ${validRes.text}`);
        assert.equal(validRes.json?.rawScore, 100, "Expected server rawScore=100.");
        assert.equal(validRes.json?.receiptSigned, true, "Expected receiptSigned=true.");
        if (validRes.json?.replayR2Key) {
          CREATED.replayKeys.push(validRes.json.replayR2Key);
        }

        return `puzzle=${puzzle.slug}, spoofCode=${tamperRes.json.verificationResults[0].code}, spoofRawScore=0, refVerified=true, refRawScore=100, receiptSigned=true`;
      }
    );

    // -----------------------------------------------------------------------
    // UAT-03: Anti-Cheat rrweb Paste-Burst Unrated Protection
    // -----------------------------------------------------------------------
    await runCase(
      "UAT-03",
      "Anti-Cheat rrweb Paste-Burst Unrated Protection",
      async () => {
        const oppBeforeRows = psqlJson(`
          SELECT mu, sigma, display_elo
          FROM arena_ratings
          WHERE user_id = ${sqlLiteral(IDS.privateUser)} AND arena_slug = 'sql-speedrun'
        `);
        assert.equal(oppBeforeRows.length, 1, "Expected opponent rating row.");
        const oppBefore = oppBeforeRows[0];

        const sqlRows = psqlJson(`
          SELECT id, payload_encrypted
          FROM puzzles
          WHERE arena_slug = 'sql-speedrun' AND retired = false
          ORDER BY stage_order ASC
          LIMIT 1
        `);
        const puzzle = sqlRows[0];
        const matchId = crypto.randomUUID();
        CREATED.matchIds.push(matchId);

        const settleRes = await fetchJson(`${WEB_BASE}/api/matches/settle`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matchId,
            arenaSlug: "sql-speedrun",
            mode: "ranked-1v1",
            userId: IDS.player,
            opponentUserId: IDS.privateUser,
            isGhost: false,
            submissions: [
              { puzzleId: puzzle.id, query: puzzle.payload_encrypted.reference_sql, solveMs: 14000 },
            ],
            opponentRawScore: 0,
            opponentSolveMs: 45000,
            telemetry: {
              tabBlurCount: 4,
              tabBlurTotalMs: 14000,
              pasteBursts: [{ chars: 240, elapsedFromBlurMs: 800, stageIndex: 0 }],
              keystrokeIntervalsMs: [120, 130, 125],
              solveMs: 14000,
              rrwebEventCount: 8,
            },
          }),
        });
        assert.equal(settleRes.status, 200, `Unrated settle returned HTTP ${settleRes.status}: ${settleRes.text}`);
        assert.ok(
          settleRes.json?.integrityScore < 0.8,
          `Expected integrityScore < 0.80, got ${settleRes.json?.integrityScore}`
        );
        assert.equal(settleRes.json?.status, "unrated", `Expected status='unrated', got ${settleRes.json?.status}`);
        assert.equal(settleRes.json?.rated, false, "Expected rated=false.");
        if (settleRes.json?.replayR2Key) {
          CREATED.replayKeys.push(settleRes.json.replayR2Key);
        }

        const oppAfterRows = psqlJson(`
          SELECT mu, sigma, display_elo
          FROM arena_ratings
          WHERE user_id = ${sqlLiteral(IDS.privateUser)} AND arena_slug = 'sql-speedrun'
        `);
        const oppAfter = oppAfterRows[0];
        assert.equal(Number(oppAfter.mu), Number(oppBefore.mu), "Opponent mu mutated on unrated match!");
        assert.equal(Number(oppAfter.sigma), Number(oppBefore.sigma), "Opponent sigma mutated on unrated match!");
        assert.equal(Number(oppAfter.display_elo), Number(oppBefore.display_elo), "Opponent display_elo mutated on unrated match!");

        return `integrityScore=${settleRes.json.integrityScore}, status=${settleRes.json.status}, rated=false, flags=[${settleRes.json.flags.join(",")}], opponentElo=${oppBefore.display_elo}->${oppAfter.display_elo} (unchanged)`;
      }
    );

    // -----------------------------------------------------------------------
    // UAT-04: AI vs Real Forensics Full 10-Round Daily Global Flow
    // -----------------------------------------------------------------------
    await runCase(
      "UAT-04",
      "AI vs Real Forensics Full 10-Round Daily Global Flow",
      async () => {
        const s1 = await fetchJson(`${WEB_BASE}/api/forensics/session?mode=daily`);
        const s2 = await fetchJson(`${WEB_BASE}/api/forensics/session?mode=daily`);
        assert.equal(s1.status, 200, `Session 1 returned HTTP ${s1.status}: ${s1.text}`);
        assert.equal(s2.status, 200, `Session 2 returned HTTP ${s2.status}: ${s2.text}`);
        assert.equal(s1.json?.roundCount, 10, `Expected 10 rounds, got ${s1.json?.roundCount}`);
        assert.equal(s1.json?.rounds?.length, 10, "Expected rounds array length 10.");

        const ids1 = s1.json.rounds.map((r) => `${r.roundIndex}:${r.puzzleId}`).join(",");
        const ids2 = s2.json.rounds.map((r) => `${r.roundIndex}:${r.puzzleId}`).join(",");
        assert.equal(ids1, ids2, "Daily global session rounds were not deterministic.");

        const forbidden = [
          "expected_hash",
          "expectedHash",
          "trueLabel",
          "isSynthetic",
          "explanation",
          "artifact_hint",
          "label",
        ];
        const leaked = recordForbiddenKeys(s1.json, forbidden);
        assert.equal(leaked.length, 0, `Leaked answer fields in session payload: ${leaked.join(", ")}`);

        const round0 = s1.json.rounds[0];
        const vReal = await fetchJson(`${WEB_BASE}/api/forensics/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roundId: round0.roundId,
            puzzleId: round0.puzzleId,
            roundToken: round0.roundToken,
            verdict: "real",
            responseMs: 2400,
            utcDate: s1.json.utcDate,
            correct: true,
            roundScore: 9999,
          }),
        });
        assert.equal(vReal.status, 200, `Verify(real) returned HTTP ${vReal.status}: ${vReal.text}`);
        assert.notEqual(vReal.json?.roundScore, 9999, "Server accepted spoofed roundScore=9999!");
        assert.ok(typeof vReal.json?.trueLabel === "string", "Missing authoritative trueLabel.");
        assert.ok(typeof vReal.json?.explanation === "string" && vReal.json.explanation.length > 0, "Missing explanation.");
        assert.ok(vReal.json?.artifactRegion && typeof vReal.json.artifactRegion.x === "number", "Missing artifactRegion.");

        const oppositeVerdict = vReal.json.trueLabel === "real" ? "ai" : "real";
        const vWrong = await fetchJson(`${WEB_BASE}/api/forensics/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roundId: round0.roundId,
            puzzleId: round0.puzzleId,
            roundToken: round0.roundToken,
            verdict: oppositeVerdict,
            responseMs: 2400,
            utcDate: s1.json.utcDate,
            correct: true,
            roundScore: 9999,
          }),
        });
        assert.equal(vWrong.status, 200);
        assert.equal(vWrong.json?.correct, false, "Server accepted spoofed correct=true on wrong verdict!");
        assert.equal(vWrong.json?.roundScore, 0, "Expected roundScore=0 on wrong verdict.");

        return `rounds=10 (deterministic), leakedFields=0, trueLabel=${vReal.json.trueLabel}, spoofIgnored=true (wrong verdict -> correct=false, roundScore=0), artifactRegion=(${vReal.json.artifactRegion.x},${vReal.json.artifactRegion.y})`;
      }
    );

    // -----------------------------------------------------------------------
    // UAT-05: Live Colyseus Realtime Multiplayer + 8s Verified Ghost Fallback
    // -----------------------------------------------------------------------
    await runCase(
      "UAT-05",
      "Live Colyseus Realtime Multiplayer + 8s Verified Ghost Fallback",
      async () => {
        const health = await fetchJson(`${REALTIME_BASE}/health`);
        assert.equal(health.status, 200, `Realtime health returned HTTP ${health.status}: ${health.text}`);
        assert.equal(health.json?.redis, "ok", `Expected redis='ok', got ${health.json?.redis}`);
        assert.equal(health.json?.ghostFallbackMs, 8000, "Expected ghostFallbackMs=8000.");

        const u1 = {
          arenaSlug: "sql-speedrun",
          userId: `uat-p1-${crypto.randomUUID().slice(0, 8)}`,
          handle: "uat_alpha",
          displayElo: 1400,
        };
        const u2 = {
          arenaSlug: "sql-speedrun",
          userId: `uat-p2-${crypto.randomUUID().slice(0, 8)}`,
          handle: "uat_beta",
          displayElo: 1460,
        };
        CREATED.queueEntries.push({ arenaSlug: u1.arenaSlug, userId: u1.userId });
        CREATED.queueEntries.push({ arenaSlug: u2.arenaSlug, userId: u2.userId });

        const pairStart = performance.now();
        const j1 = await fetchJson(`${REALTIME_BASE}/queue/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(u1),
        });
        assert.equal(j1.status, 200, `Queue join 1 failed: ${j1.text}`);
        assert.equal(j1.json?.matched, false, "First player should wait in queue.");

        const j2 = await fetchJson(`${REALTIME_BASE}/queue/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(u2),
        });
        const pairMs = Math.round(performance.now() - pairStart);
        assert.equal(j2.status, 200, `Queue join 2 failed: ${j2.text}`);
        assert.equal(j2.json?.matched, true, `Expected second player matched=true: ${j2.text}`);
        assert.equal(j2.json?.is_ghost, false, "Expected live pairing is_ghost=false.");
        assert.equal(j2.json?.roomId, j1.json?.roomId, "Expected both players paired into same roomId.");
        assert.ok(pairMs < 1000, `Expected live pairing <1000ms, took ${pairMs}ms.`);

        // Ghost fallback check
        const ghostRes = await fetchJson(`${REALTIME_BASE}/ghosts/sql-speedrun?elo=1400`);
        assert.equal(ghostRes.status, 200, `Ghost fetch failed: ${ghostRes.text}`);
        assert.equal(ghostRes.json?.is_ghost, true, "Expected is_ghost=true.");
        const ghostEvents = ghostRes.json?.ghost?.timeline?.events ?? ghostRes.json?.ghost?.events ?? [];
        assert.ok(
          Array.isArray(ghostEvents) && ghostEvents.length > 0,
          "Expected non-empty Verified Ghost timeline events."
        );
        const ghostElo = ghostRes.json?.ghost?.timeline?.display_elo ?? ghostRes.json?.ghost?.display_elo;
        const inBand = Boolean(ghostRes.json?.ghost?.inEloBand);

        return `redis=ok, ghostFallbackMs=8000, livePair=${pairMs}ms roomId=${j2.json.roomId} is_ghost=false, fallbackGhostElo=${ghostElo} inEloBand=${inBand} events=${ghostEvents.length}`;
      }
    );

    // -----------------------------------------------------------------------
    // UAT-06: Recruiter & Candidate Double-Opt-In Lifecycle
    // -----------------------------------------------------------------------
    await runCase(
      "UAT-06",
      "Recruiter & Candidate Double-Opt-In Lifecycle (Auth + Privacy + Credits + LOI)",
      async () => {
        // Sign-in helper: tries /api/auth/demo first; if disabled in production (next start),
        // uses real Better Auth email/password sign-in (/api/auth/sign-in/email).
        const demoPassword = process.env.LOCAL_DEV_PASSWORD ?? "SkillDuelLocal2026!";
        let authMode = "demo";
        async function signIn(email) {
          const demoRes = await fetch(`${WEB_BASE}/api/auth/demo`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          if (demoRes.status === 200) {
            return extractSessionCookie(demoRes);
          }
          if (demoRes.status === 403) {
            authMode = "better-auth-email (demo=403 in NODE_ENV=production)";
            const baRes = await fetch(`${WEB_BASE}/api/auth/sign-in/email`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Origin: WEB_BASE,
              },
              body: JSON.stringify({ email, password: demoPassword }),
            });
            assert.equal(baRes.status, 200, `Better Auth sign-in failed for ${email}: HTTP ${baRes.status}`);
            return extractSessionCookie(baRes);
          }
          throw new Error(`Unexpected auth status ${demoRes.status} for ${email}`);
        }

        // Recruiter sign in
        const recCookie = await signIn("recruiter@local.dev");

        // Radar privacy check
        const radarRes = await fetchJson(`${WEB_BASE}/api/b2b/radar`, {
          headers: { Cookie: recCookie },
        });
        assert.equal(radarRes.status, 200, `Radar failed: ${radarRes.text}`);
        const pseudonyms = (radarRes.json?.candidates ?? []).map((c) => c.pseudonym);
        assert.ok(pseudonyms.includes("Candidate #9F4A"), `Expected Candidate #9F4A in radar: ${JSON.stringify(pseudonyms)}`);
        assert.ok(!pseudonyms.includes("Candidate #4B2C"), "Private Candidate #4B2C leaked in radar!");
        assert.ok(!radarRes.text.includes("private@local.dev"), "private@local.dev leaked in radar!");
        assert.ok(!radarRes.text.includes("champion@local.dev"), "champion@local.dev leaked pre-accept in radar!");

        // Blocked intro to non-opted-in private user
        const blockedIntro = await fetchJson(`${WEB_BASE}/api/b2b/intros`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: recCookie },
          body: JSON.stringify({
            candidateUserId: IDS.privateUser,
            roleTitle: "Senior Data Engineer",
            compBand: "$180k-$210k",
            message: "Testing opt-in privacy enforcement gate.",
          }),
        });
        assert.equal(blockedIntro.status, 403, `Expected 403 for private user intro, got ${blockedIntro.status}`);
        const creditsAfterBlocked = psqlJson(
          `SELECT intro_credits FROM b2b_orgs WHERE id = ${sqlLiteral(IDS.acmeOrg)}`
        )[0].intro_credits;
        assert.equal(creditsAfterBlocked, snapshot.acmeCredits, "Credits changed after rejected 403 intro!");

        // Valid intro to opted-in Candidate #9F4A
        const validIntro = await fetchJson(`${WEB_BASE}/api/b2b/intros`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: recCookie },
          body: JSON.stringify({
            candidateUserId: IDS.champion,
            roleTitle: "Staff Backend Engineer",
            compBand: "$185k-$220k",
            message: "Impressed by your verified SQL Speedrun proof. Open to chat?",
          }),
        });
        assert.ok(
          validIntro.status === 201 || validIntro.status === 200,
          `Valid intro failed HTTP ${validIntro.status}: ${validIntro.text}`
        );
        const introId = validIntro.json?.intro?.id;
        assert.ok(introId, "Missing intro.id in response.");
        CREATED.introIds.push(introId);
        assert.equal(
          validIntro.json?.introCreditsRemaining,
          snapshot.acmeCredits - 1,
          `Expected intro credits ${snapshot.acmeCredits - 1}, got ${validIntro.json?.introCreditsRemaining}`
        );

        // Skill Reel load for opted-in candidate
        const reelRes = await fetchJson(`${WEB_BASE}/api/b2b/reel/${IDS.championSqlGhostMatch}`, {
          headers: { Cookie: recCookie },
        });
        assert.equal(reelRes.status, 200, `Skill Reel failed HTTP ${reelRes.status}: ${reelRes.text}`);
        assert.equal(reelRes.json?.targetDurationMs, 30000, "Expected 30s targetDurationMs.");
        assert.ok(
          Array.isArray(reelRes.json?.reel?.events) && reelRes.json.reel.events.length > 0,
          "Expected non-empty Skill Reel events."
        );

        // Candidate accepts intro (API schema expects decision: 'accept' | 'decline')
        const champCookie = await signIn("champion@local.dev");

        const acceptRes = await fetchJson(`${WEB_BASE}/api/b2b/intros/${introId}/respond`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: champCookie },
          body: JSON.stringify({ decision: "accept" }),
        });
        assert.equal(acceptRes.status, 200, `Intro accept failed HTTP ${acceptRes.status}: ${acceptRes.text}`);
        assert.equal(acceptRes.json?.status, "accepted", `Expected status='accepted', got ${acceptRes.json?.status}`);

        // $0-capture LOI
        const loiRes = await fetchJson(`${WEB_BASE}/api/b2b/loi`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: recCookie },
          body: JSON.stringify({
            companyName: "Acme Systems UAT",
            contactEmail: "recruiter@local.dev",
            planTier: "b2b_starter",
            targetRoles: "Staff Systems & SQL Engineers",
          }),
        });
        assert.equal(loiRes.status, 201, `LOI failed HTTP ${loiRes.status}: ${loiRes.text}`);
        assert.equal(loiRes.json?.loi?.liveChargeCents, 0, "LOI liveChargeCents must be 0!");
        if (loiRes.json?.loi?.id) {
          CREATED.loiIds.push(loiRes.json.loi.id);
        }

        return `auth=${authMode}, radar=[${pseudonyms.join(",")}], privateBlocked=403 (credits=${creditsAfterBlocked}), introCreated=${introId.slice(0, 8)} credits=${snapshot.acmeCredits}->${validIntro.json.introCreditsRemaining}, reelEvents=${reelRes.json.reel.events.length} (30s), accepted=true, loiChargeCents=0`;
      }
    );
  } finally {
    const cleanupErrors = await cleanupState(snapshot);
    console.log("------------------------------------------------------------");
    if (cleanupErrors.length > 0) {
      console.error("CLEANUP WARNINGS:", cleanupErrors.join(" | "));
    } else {
      console.log(
        `Cleanup OK: removed ${CREATED.matchIds.length} matches, ${CREATED.introIds.length} intros, ${CREATED.loiIds.length} LOIs, restored ratings & Acme credits=${snapshot.acmeCredits}.`
      );
    }
  }

  const passed = RESULTS.filter((r) => r.status === "PASS").length;
  const total = RESULTS.length;
  console.log(`UAT SUMMARY: ${passed}/${total} PASS`);
  if (passed !== total) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal UAT runner error:", err);
  process.exit(1);
});
