# Gates: SkillDuel V1 MVP Local-First Burst Build

OWNS: apps/**, packages/**, tests/**, scripts/dev-bootstrap.mjs, scripts/verify-local-mvp.mjs, package.json, pnpm-workspace.yaml, turbo.json, docker-compose.yml

Scope: Execute 9 vertical-slice burst tickets (Waves 0 to 3) on branch `feat/v1-mvp-local` against native local Postgres, Redis, and `.local-r2/` storage before cloud deployment.

- [ ] T01: Monorepo, local Postgres/Redis bootstrap, 10-table Drizzle schema, seed data, and Swiss Chrono-Lab tokens are green
  CHECK: pnpm run db:local:setup && pnpm --filter @skillduel/db test
  EXPECT: DB_BOOTSTRAP_OK

- [ ] T02: Colyseus 180s authoritative room, Redis matchmaker, 15s reconnect grace, and 8s Verified Ghost fallback pass tests
  CHECK: pnpm --filter @skillduel/realtime test
  EXPECT: REALTIME_TESTS_PASSED

- [ ] T03: Browser WASM PGlite + Bug Hunt workers (<50ms, network stripped) and server SHA-256 tamper verifier pass tests
  CHECK: pnpm --filter @skillduel/sandbox-wasm test && pnpm --filter @skillduel/verifier test
  EXPECT: VERIFIER_TESTS_PASSED

- [ ] T04: Swiss Chrono-Lab landing hero and 180s Split-Sector Arena shell pass typecheck and unslop-anything web detector
  CHECK: pnpm --filter @skillduel/web typecheck && node /Users/vishnuvardhanmedara/.agents/skills/unslop-anything/scripts/detect.js apps/web/src --platform web && echo WEB_SHELL_VERIFIED
  EXPECT: WEB_SHELL_VERIFIED

- [ ] T05: AI vs Real Forensics 12s mobile arena and Daily Global mode pass server-scoring and zero-answer-leak tests
  CHECK: pnpm --filter @skillduel/web test:forensics
  EXPECT: FORENSICS_TESTS_PASSED

- [ ] T06: Arena-scoped rrweb anti-cheat scorer (<0.80 Unrated) and OpenSkill Bayesian Elo rating engine pass tests
  CHECK: pnpm --filter @skillduel/anticheat test && pnpm --filter @skillduel/rating test
  EXPECT: ANTICHEAT_RATING_PASSED

- [ ] T07: Ed25519 Match Proof Receipt signer and Vercel Satori PNG Rank Card renderer (<200ms) pass tests
  CHECK: pnpm --filter @skillduel/receipts test && pnpm --filter @skillduel/web test:og
  EXPECT: RECEIPTS_OG_PASSED

- [ ] T08: Better Auth, opt-in Talent Profiles, B2B Talent Radar, 30s Skill Reels, and negative privacy tests pass
  CHECK: pnpm --filter @skillduel/web test:b2b
  EXPECT: B2B_PRIVACY_TESTS_PASSED

- [ ] T09: Full-stack local Playwright E2E, responsive 375-1920px check, and unslop release gate pass
  CHECK: node scripts/verify-local-mvp.mjs
  EXPECT: LOCAL_MVP_VERIFICATION_PASSED
