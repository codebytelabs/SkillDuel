# SkillDuel V1 MVP Full-Stack UAT & Honest Functionality Report

**Date:** 2026-12-23
**Test Runner:** `scripts/uat-validation.mjs`
**Targets:** `http://localhost:3000` (Next.js `next start`, `NODE_ENV=production`), `http://localhost:2567` (Colyseus + Redis), `postgresql://localhost:5432/skillduel_dev`, `.local-r2/` and `apps/web/.local-r2/`
**Final Run Result:** **6/6 PASS** (all synthetic Postgres rows, sessions, intros, LOIs, replays, and receipts cleaned up in `finally`; verified 0 leftover synthetic rows and 0 leftover files).

---

## 1. UAT Execution Matrix

| ID | Scenario | Status | Duration | Live Proof |
| :--- | :--- | :---: | :---: | :--- |
| **UAT-01** | SQL Speedrun Real Playthrough & Full Settlement Chain | **PASS** | 900ms | `puzzle=sql-top-spenders`, wrong SQL hash mismatch verified, reference SQL returned `3` rows (`coldExecMs=1.6ms`, `warmExecMs=1.2ms` < 50ms PGlite target), `eloDelta=124`, `receiptSigned=true`, `/v/11d65cce` returned `200` with `Ed25519 Signature Valid`, `/api/og/rank-card` returned valid `1200x630` PNG (`44,509` bytes). |
| **UAT-02** | Bug Hunt Real JS Execution & Anti-Tamper Enforcement | **PASS** | 39ms | `puzzle=bug-window-rate-limit`, buggy JS with spoofed `claimedPassed: true, claimedScore: 100` rejected with `verified=false`, `rawScore=0`, `code=TAMPER_DETECTED`; fixed reference JS independently verified (`verified=true`, `rawScore=100`, `receiptSigned=true`). *(See P0 receipt-signing finding below.)* |
| **UAT-03** | Anti-Cheat `rrweb` Paste-Burst Unrated Protection | **PASS** | 65ms | Match with `tabBlurCount=4`, `tabBlurTotalMs=14000`, and `240`-char post-blur paste burst returned `integrityScore=0.332` (`< 0.80`), `status=unrated`, `rated=false`, flags `[EXCESSIVE_TAB_BLURS, EXTENDED_TAB_BLUR_DURATION, POST_BLUR_LARGE_PASTE]`. Opponent `private@local.dev` `(mu, sigma, display_elo)` stayed `1815 -> 1815` (unchanged in Postgres). |
| **UAT-04** | AI vs Real Forensics 10-Round Daily Global Flow | **PASS** | 7ms | Two calls to `GET /api/forensics/session?mode=daily` returned identical deterministic 10-round sequences with `0` leaked answer keys (`expected_hash`, `expectedHash`, `trueLabel`, `isSynthetic`, `explanation`, `artifact_hint`, `label`). Spoofed `correct: true, roundScore: 9999` on wrong verdict was ignored (`correct=false`, `roundScore=0`), authoritative `trueLabel=ai`, `explanation`, and `artifactRegion=(0.52, 0.44)` returned. |
| **UAT-05** | Live Colyseus Realtime Multiplayer + 8s Verified Ghost Fallback | **PASS** | 16ms | `GET /health` returned `redis=ok`, `ghostFallbackMs=8000`. Two players within `+/-150` Elo (`1400` vs `1460`) paired via `POST /queue/join` in `4ms` into the same `roomId=DULVrt2au` (`matched=true`, `is_ghost=false`). `GET /ghosts/sql-speedrun?elo=1400` returned seeded Verified Ghost (`is_ghost=true`, `display_elo=1220`, `7` timeline events, `inEloBand=false` because seeded SQL ghosts are at `1220`, `1690`, `1842`). |
| **UAT-06** | Recruiter & Candidate Double-Opt-In Lifecycle (Auth, Privacy, Credits, LOI) | **PASS** | 111ms | Recruiter authenticated via Better Auth `POST /api/auth/sign-in/email` (`Origin` header required; `/api/auth/demo` returned `403` in `NODE_ENV=production`). Radar returned `[Candidate #9F4A]` only; `Candidate #4B2C`, `private@local.dev`, and `champion@local.dev` strictly absent. Intro to `private@local.dev` rejected (`403`, credits stayed `25`). Intro to `Candidate #9F4A` created (`credits: 25 -> 24`). Skill Reel loaded `7` events for 30s playback. Candidate accepted via `POST /api/b2b/intros/:id/respond` (`decision: "accept"` -> `status="accepted"`). Local LOI recorded with `liveChargeCents=0`. |

### Page Route Smoke Check
All six primary Next.js App Router pages returned HTTP `200` against the live server:
`/` (`200`), `/arena/sql-speedrun` (`200`), `/arena/bug-hunt` (`200`), `/arena/ai-vs-real` (`200`), `/b2b/radar` (`200`), `/settings` (`200`).

### Cleanup Verification
After the final `6/6 PASS` run:
- Postgres: `matches=6` (exact seeded ghosts), `match_receipts=0`, `scout_intros=0`, `sessions=0`, `acme_credits=25`, `arena_ratings` restored to exact pre-test snapshots.
- Local storage: `.local-r2/replays/` contains only the 6 seeded ghost JSON files; `apps/web/.local-r2/{replays,receipts,loi}/` are empty.

---

## 2. Honest Functionality Matrix

### 100% Functional Today (Verified Live)
- **PostgreSQL + PGlite SQL Sandbox API (`POST /api/sandbox/sql`):** Executes real SQL queries against seeded schemas in `<2ms` warm latency (`1.2ms` measured) and computes canonical output hashes.
- **Server-Side Deterministic Verifier (`@skillduel/verifier`):** Re-executes SQL Speedrun and Bug Hunt code server-side, compares canonical hashes, and rejects spoofed client claims with `TAMPER_DETECTED` and `rawScore=0`.
- **Behavioral Anti-Cheat Scorer (`@skillduel/anticheat`):** Scores tab blurs, blur duration, post-blur paste bursts, and keystroke cadence; downgrades scores `< 0.80` to `unrated` while keeping opponent OpenSkill ratings untouched in Postgres.
- **Ed25519 Match Proof Receipts & Public Verification (`/v/[matchId]`):** Signs verified matches server-side, writes receipts to Postgres and `.local-r2/receipts/`, and validates signatures on render (`Ed25519 Signature Valid`).
- **Rank Card PNG Renderer (`GET /api/og/rank-card`):** Renders real `1200x630` PNG images via Satori + resvg-js.
- **AI vs Real Forensics API & UI (`/arena/ai-vs-real` -> `ForensicsArena.tsx`):** Deterministic 10-round Daily Global sessions, zero leaked answer fields, server-authoritative verdict scoring, and spoof stripping.
- **Colyseus + Redis Matchmaking Server (`apps/realtime` on `:2567`):** Live Redis queue pairing (`4ms` measured), same-room assignment, and Verified Ghost fallback endpoint with `is_ghost: true` disclosure.
- **Bug Hunt Browser Worker (`apps/web/src/components/arena/js-worker-runner.ts`):** Executes player JavaScript in a real isolated Blob Web Worker with `2000ms` termination timeout, console capture, and deep-equal assertions.
- **Better Auth Email/Password + Rate Limiting:** Real credential login with signed `skillduel.session_token` cookies, `Origin` CSRF check, and `429` rate limiting on rapid `/api/auth/sign-in/email` attempts.
- **B2B Talent Radar Privacy, Credits, Skill Reel & Double-Opt-In APIs:** Strict `open_to_intros = true` filtering, `403` enforcement for private candidates with zero credit deduction, transactional `intro_credits` decrement, 30s Skill Reel API, and candidate accept/decline gating.

### Local Adapter / Ready for Cloud Env Swap
- **Object Storage (`.local-r2/`):** Emulates Cloudflare R2 locally for replays, receipts, Ed25519 keys, and LOIs. Swap via env vars for production R2/S3. Note: `apps/web` writes runtime artifacts to `apps/web/.local-r2/` while DB seeding writes ghost timelines to repo-root `.local-r2/replays/` (readers currently search both roots).
- **B2B Billing LOI (`POST /api/b2b/loi`):** Mock SetupIntent adapter (`stripeMode: "setup_intent_mock"`, `liveChargeCents: 0`). Never charges a card. Ready to swap for Stripe once entity/account setup is complete.
- **Auth Providers:** Email/password runs against local Postgres; GitHub/Google OAuth activate automatically when `GITHUB_CLIENT_ID`/`SECRET` or `GOOGLE_CLIENT_ID`/`SECRET` are provided.
- **Post-Quantum Signature Preview:** Optional `ML-DSA-65` remains clearly labeled as audit-pending developer preview; `Ed25519` is authoritative.

### Known V1 Limitations & Real Bugs Found During UAT
These findings were discovered directly through source audit and live testing. No `apps/**` or `packages/**` files were modified in this UAT ticket.

1. **P0 Integrity Bug: `TAMPER_DETECTED` Match Still Signed Receipt (`apps/web/src/app/api/matches/settle/route.ts`)**
   - In UAT-02's adversarial test (`rawScore: 0`, `verified: false`, `code: "TAMPER_DETECTED"`), clean telemetry (`integrityScore: 1`) paired with default `opponentRawScore: 0` and faster `solveMs: 12000 < 90000` let OpenSkill treat the tampered player as winner (`elo_delta: 124`, `rated: true`).
   - Because line 172 checks `if (settlement.status === "verified" && firstExpectedHash)` without checking `allVerified`, the server signed and wrote an `Ed25519` Match Proof Receipt JSON to `apps/web/.local-r2/receipts/` for the tampered match.
   - **Recommended Fix:** Gate `receiptSigned` on `allVerified && settlement.status === "verified"`, and disallow rating gain / tie-break victory when a submission fails server verification or triggers `TAMPER_DETECTED`.

2. **P0 UI/API Contract Mismatch: `ArenaWorkbench.tsx` -> `POST /api/sandbox/sql`**
   - `ArenaWorkbench.tsx` sends `{ puzzle_id, sql }` (snake_case).
   - `apps/web/src/app/api/sandbox/sql/route.ts` validates `{ puzzleId, sql }` (camelCase UUID).
   - **Impact:** Clicking "Run Query" in the SQL Speedrun browser UI currently receives HTTP `400` and falls back to the local `preview` message instead of showing real PGlite rows.

3. **P0 UI/API Contract Mismatch: `ArenaWorkbench.tsx` -> `POST /api/matches/settle`**
   - `ArenaWorkbench.tsx` sends snake_case fields (`arena_slug`, `guest_id`, `is_ghost_opponent`, `opponent_user_id`, `opponent_elo`, `solve_ms`, `stage_splits_ms`, `submissions: [{ puzzleId, content }]`, `telemetry.tab_switches`).
   - `apps/web/src/app/api/matches/settle/route.ts` validates camelCase fields (`arenaSlug`, `userId`, `opponentUserId`, `isGhost`, `submissions: [{ puzzleId, query|code|label, solveMs }]`, `telemetry`, `rrwebEvents`).
   - **Impact:** Submitting a finished match from the SQL Speedrun or Bug Hunt browser UI currently receives HTTP `400` and falls back to `serverVerified: false` (rating unchanged).

4. **P1 Realtime Not Wired in Browser UI: `ArenaWorkbench.tsx` vs Colyseus `:2567`**
   - Although `colyseus.js` is listed in `apps/web/package.json` and `apps/realtime` is live on `:2567`, `ArenaWorkbench.tsx` does not open a WebSocket connection.
   - It runs a local `window.setInterval` 8-second queue overlay and jumps straight to `startMatchWithGhost()` using the SSR-loaded Verified Ghost. Live human-vs-human pairing works via `:2567` HTTP/WS APIs, not yet inside `/arena/[slug]`.

5. **P1 Demo Switcher Disabled Under `next start` (`POST /api/auth/demo`)**
   - Because the live server runs with `NODE_ENV=production`, `POST /api/auth/demo` correctly returns `403`. This protects production safety, but disables one-click demo account switching in `/b2b/radar` and `/settings` during local `next start` demos. Real email/password sign-in works with `Origin: http://localhost:3000`.

6. **P2 Minor Contract & Legacy Code Notes**
   - `apps/web/src/components/arena/ForensicsRunner.tsx` is a legacy unused runner with old `POST /api/forensics/session` and snake_case payload calls; `/arena/ai-vs-real` correctly renders `ForensicsArena.tsx`, which matches `/api/forensics/*`.
   - `POST /api/b2b/intros/:id/respond` accepts `decision: "accept" | "decline"` (not `"accepted"`).
   - `GET /ghosts/sql-speedrun?elo=1400` returns timeline events nested at `ghost.timeline.events` and flags `inEloBand: false` because seeded SQL ghosts are at `1220`, `1690`, and `1842`.

---

## 3. Re-Run Command

```bash
node scripts/uat-validation.mjs
```

Note: `UAT-06` executes two Better Auth sign-in requests (`recruiter@local.dev` and `champion@local.dev`). Repeated back-to-back runs within Better Auth's rate-limit window will receive HTTP `429` until the window resets.


---

## Post-Hotfix Verification & Live Browser Click-Through UAT Addendum (Dec 23, 2026)

### P0 Issues Resolved & Verified
1. **P0-1 Resolved (`POST /api/matches/settle`):** `TAMPER_DETECTED` now forces `status: "unrated"`, `rated: false`, `eloDelta: 0`, zero `arena_ratings` mutation, and strictly blocks `signMatchReceipt(...)` (`receiptSigned: false`, `receiptHash: null`). Proven by regression tests (`4/4` passing in `matches.test.ts`).
2. **P0-2 Resolved (`ArenaWorkbench.tsx` -> `/api/sandbox/sql`):** Payload aligned to `{ puzzleId, sql }` (+ defensive `puzzle_id` support). Proven live in browser: clicking `Run Query` on `/arena/sql-speedrun` returned `QUERY RESULT (3 ROWS) 6.1ms PGLITE WASM` (`Ada: 20000`, `Alan: 15000`, `Grace: 13000`) with zero HTTP 400s.
3. **P0-3 Resolved (`ArenaWorkbench.tsx` -> `/api/matches/settle`):** Payload aligned to camelCase schema with `#skillduel-arena-root` telemetry + localhost guest UUID fallback so live browser duels settle real OpenSkill Elo and Ed25519 receipts into Postgres.
4. **Localhost Demo Sign-In:** `/api/auth/demo` enabled strictly on `localhost` / `127.0.0.1` / non-production while remaining blocked (`403`) on production hosts (`skillduel.xyz`).
5. **Rebrand Complete:** Replaced `"B2B Radar"` with **`Hire Talent`** (top nav -> `/scout`) and **`SkillDuel Scout`** (preserving `/b2b/radar` backward compatibility).

### Live Browser Interactive Click-Through UAT (`1280x800`, `http://localhost:3000`)
| Flow | Route | Status | Verified Result |
| :--- | :--- | :---: | :--- |
| 1. Landing Page | `/` | **PASS** | `Hire Talent` nav, 0 `"B2B Radar"`, all 3 Hero spec chips on 1 horizontal row (`y=582.6`) |
| 2. Live SQL Playthrough | `/arena/sql-speedrun` | **PASS** | `Start with Verified Ghost Now` -> `Run Query` -> `QUERY RESULT (3 ROWS) 6.1ms PGLITE WASM`, 0 console/400 errors |
| 3. AI vs Real Round | `/arena/ai-vs-real` | **PASS** | Clicked `SYNTHETIC AI 2` -> `CORRECT +121` server verdict + forensic explanation + artifact pin, 0 console errors |
| 4. SkillDuel Scout | `/scout` | **PASS** | Heading `SkillDuel Scout`, `Candidate #9F4A` visible, `#4B2C`/`private@local.dev` hidden, drawer opens cleanly with 0 horizontal clip |

### Re-Run Automated Gates Post-Hotfix
- `node scripts/verify-local-mvp.mjs`: **17/17 PASS** (`LOCAL_MVP_VERIFICATION_PASSED`, `0/45` unslop findings, `0` em-dashes)
- `node scripts/uat-validation.mjs`: **6/6 PASS** (`1.1ms` warm PGlite, `5ms` live Colyseus pairing, full DB cleanup verified)
