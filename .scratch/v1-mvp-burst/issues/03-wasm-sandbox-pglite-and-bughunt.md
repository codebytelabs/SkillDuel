# 03: Browser WASM Sandboxes (PGlite SQL + Bug Hunt Worker) & Deterministic Server Verifier

- **Status:** ready-for-agent
- **Wave:** 1 (Parallel)
- **Blocked by:** `01: Monorepo Scaffold, Local Postgres/Redis Bootstrap & Swiss Chrono-Lab Tokens`
- **Tier:** judgment
- **OWNS:** `packages/sandbox-wasm/**`, `packages/verifier/**`

## What to build
Implement the zero-server-cost browser WASM execution layer (`packages/sandbox-wasm`) running real PostgreSQL via `electric-sql/pglite` and JS/TS (plus `Pyodide` loader hook) inside isolated Web Workers with stripped network globals (`fetch`/`XMLHttpRequest` disabled) and a hard `2,000ms` execution watchdog. Pair with `packages/verifier` on the server to canonicalize deterministic outputs, compute SHA-256 expected hashes, and reject any tampered client score.

## Acceptance Criteria
- [ ] `PGlite` runner executes seeded fintech/e-commerce SQL queries in `<50ms` after worker initialization.
- [ ] Bug Hunt JS/TS worker executes 3 escalating failing unit test stages cleanly with `2,000ms` infinite-loop termination.
- [ ] Worker sandbox blocks `fetch`, `XMLHttpRequest`, and `WebSocket` calls (verified by negative test).
- [ ] `packages/verifier` normalizes row ordering/whitespace, compares canonical SHA-256 hash against Postgres `PUZZLES.expected_hash`, and rejects tampered client scores with `TAMPER_DETECTED`.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/sandbox-wasm test && pnpm --filter @skillduel/verifier test`
- **EXPECT:** `VERIFIER_TESTS_PASSED`
