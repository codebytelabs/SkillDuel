# 06: Anti-Cheat Telemetry (rrweb) & OpenSkill Bayesian Elo Settlement

- **Status:** ready-for-agent
- **Wave:** 2 (Parallel)
- **Blocked by:** `02: Colyseus 180s Authoritative Room, Redis Queue & 8-Second Verified Ghost Fallback`, `03: Browser WASM Sandboxes (PGlite SQL + Bug Hunt Worker) & Deterministic Server Verifier`
- **Tier:** judgment
- **OWNS:** `packages/rating/**`, `packages/anticheat/**`, `apps/web/src/app/api/matches/**`

## What to build
Connect match settlement to arena-scoped `rrweb` DOM telemetry (`#skillduel-arena-root` only), behavioral integrity scoring (`integrity_score 0.0 to 1.0`), and Bayesian skill updates via `philihp/openskill.js`. Compress and persist replay chunks to `.local-r2/replays/` via `StorageProvider`. When `integrity_score < 0.80` (e.g., tab blur + large single-frame paste burst), settle the match calmly as `Unrated` without mutating opponent Elo or issuing a harsh first-offense ban.

## Acceptance Criteria
- [ ] `rrweb` capture mounts exclusively on `#skillduel-arena-root` and ignores all outer DOM nodes.
- [ ] Synthetic paste-burst + tab-blur fixture reliably produces `integrity_score < 0.80` and settles `Unrated` while preserving opponent `(mu, sigma)`.
- [ ] Clean Duel (`integrity_score >= 0.80`) updates `ARENA_RATINGS` (`mu`, `sigma`, integer `display_elo` starting at `1000`, `division` across `Bronze` to `Champion`, `verified_matches`).
- [ ] Replay archive saves compressed JSON to `.local-r2/replays/<match_id>.json.gz` and persists `replay_r2_key` in local Postgres.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/anticheat test && pnpm --filter @skillduel/rating test`
- **EXPECT:** `ANTICHEAT_RATING_PASSED`
