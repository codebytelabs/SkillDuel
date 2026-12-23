# 05: AI vs Real Forensics Arena (12-Second Mobile Rounds & Daily Global Mode)

- **Status:** ready-for-agent
- **Wave:** 1 (Parallel)
- **Blocked by:** `01: Monorepo Scaffold, Local Postgres/Redis Bootstrap & Swiss Chrono-Lab Tokens`
- **Tier:** mechanical
- **OWNS:** `apps/web/src/components/forensics/**`, `apps/web/src/app/api/forensics/**`, `public/assets/forensics/**`

## What to build
Ship the universal, non-coder viral wedge: **AI vs Real Forensics**. Players complete 10 rapid `12.0s` rounds (`120s` total Duel) spotting synthetic images, audio clips, fake profiles, or hallucinated text claims using a single-thumb mobile-first UX (`REAL` vs `SYNTHETIC AI` tactile action bar + keyboard `1`/`2` hotkeys). Support **Daily Global Challenge** mode (deterministic UTC-day 10-item selection + streak tracking) backed by local curated ground-truth fixtures in `public/assets/forensics/`.

## Acceptance Criteria
- [ ] Single-thumb mobile UX works cleanly at `375px` width on touch and desktop keyboard (`1`/`2` hotkeys + `12.0s` tick bar).
- [ ] Ground-truth answers NEVER ship in SSR HTML, client JS bundles, or pre-submission API payloads; verdicts are scored server-side via `POST /api/forensics/verify`.
- [ ] Daily Global Challenge returns the identical 10-item puzzle sequence for all players on the same UTC date.
- [ ] Automated test confirms zero answer leakage in initial `/api/forensics/session` payload and accurate round-by-round scoring.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/web test:forensics`
- **EXPECT:** `FORENSICS_TESTS_PASSED`
