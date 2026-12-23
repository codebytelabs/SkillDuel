# 02: Colyseus 180s Authoritative Room, Redis Queue & 8-Second Verified Ghost Fallback

- **Status:** ready-for-agent
- **Wave:** 1 (Parallel)
- **Blocked by:** `01: Monorepo Scaffold, Local Postgres/Redis Bootstrap & Swiss Chrono-Lab Tokens`
- **Tier:** judgment
- **OWNS:** `apps/realtime/**`

## What to build
Build the TypeScript `colyseus/colyseus` real-time room server (`ws://localhost:2567`) and Redis sorted-set matchmaker (`localhost:6379`) keyed by `(arena_slug, rating_band)`. Manage authoritative 180-second Duel clocks, encrypted stage delivery, live opponent stage pips (never broadcasting raw opponent queries/code), `15s` disconnect reconnect grace windows, and seamless **8-second `Verified Ghost` fallback** pulling authentic recorded human timelines within `+/-150` Display Elo from local Postgres.

## Acceptance Criteria
- [ ] Two concurrent clients joining within `+/-150` Elo pair into a live `DuelRoom` in `<1.0s`.
- [ ] A solo client waiting in queue automatically pairs with a calibrated `Verified Ghost` at `8.0s` (configurable via env var for fast unit tests, default `8000ms`) with `is_ghost: true` explicitly disclosed in settlement payload.
- [ ] Same two user IDs are prevented from re-matching within 30 minutes via Redis cooldown key.
- [ ] Local WebSocket state sync p95 latency stays `<50ms`; `15s` disconnect grace preserves room state on client refresh.
- [ ] Zero raw opponent solution text is ever emitted in room state broadcasts.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/realtime test`
- **EXPECT:** `REALTIME_TESTS_PASSED`
