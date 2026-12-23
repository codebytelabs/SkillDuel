# 09: Full-Stack Local E2E Suite, Anti-Slop Audit & Performance Release Gate

- **Status:** ready-for-agent
- **Wave:** 3 (Integration & Release Sign-Off)
- **Blocked by:** `04: Swiss Chrono-Lab Landing Hero & Live 180s Split-Sector Arena Shell UI`, `05: AI vs Real Forensics Arena (12-Second Mobile Rounds & Daily Global Mode)`, `07: Ed25519 Match Proof Receipts & Vercel Satori PNG Rank Cards`, `08: Better Auth, Opt-In Talent Profiles, B2B Radar & 30s rrweb Skill Reels`
- **Tier:** judgment
- **OWNS:** `tests/e2e/**`, `scripts/verify-local-mvp.mjs`

## What to build
Create the end-to-end Playwright test suite (`tests/e2e/`) and one-command local verification harness (`scripts/verify-local-mvp.mjs`) that boots local Next.js (`:3000`) + Colyseus (`:2567`) against native local Postgres (`:5432`) and Redis (`:6379`) and proves every core invariant, visual craft rule, and responsive breakpoint before any cloud deployment.

## Acceptance Criteria
- [ ] Playwright proves `<10s` guest entry from `/` into playable Daily Duel with zero signup modal.
- [ ] Playwright proves live 2-browser 1v1 pairing AND solo 8-second `Verified Ghost` fallback with `is_ghost: true` disclosure.
- [ ] Playwright proves `PGlite` SQL execution (`<50ms`), server rejection of tampered client score, and paste-burst `<0.80` `Unrated` settlement.
- [ ] Playwright proves valid duel updates OpenSkill Elo, signs `Ed25519` receipt, renders `1200x630` Satori PNG (`<200ms`), and verifies `/v/[matchId]`.
- [ ] Playwright proves B2B Talent Radar privacy (unopted hidden), 30s `rrweb` Skill Reel playback, and double-opt-in Scout Intro flow.
- [ ] Responsive visual sweep at `375px`, `768px`, `1280px`, and `1920px` confirms zero horizontal scroll, zero console errors, and clean `unslop-anything` web detector run.

## Runnable Gate
- **CHECK:** `node scripts/verify-local-mvp.mjs`
- **EXPECT:** `LOCAL_MVP_VERIFICATION_PASSED`
