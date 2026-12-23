# Ticket 02: Browser WASM Sandboxes (Bug Hunt + SQL Speedrun)

- **Status:** open
- **Type:** task
- **Blocked by:** none

## Goal
Build the zero-server-cost browser WASM execution layer (`packages/sandbox-wasm`) supporting real PostgreSQL (`PGlite`) and JS/Python (`Pyodide`) 3-stage Duels with deterministic server-side output verification.

## Deliverables
- `PGlite` Web Worker runner preloaded with seeded e-commerce/fintech SQL datasets + `2,000ms` execution timeout watchdog.
- Sandboxed JS/TS & `Pyodide` Bug Hunt runner executing live failing unit tests across 3 escalating stages.
- Canonical deterministic output normalizer + SHA-256 expected-hash verifier on the backend (`services/verifier`).
- Seed 15 verified puzzles per arena calibrated via `promptfoo/promptfoo` to reject naive copy-paste LLM solves under 20s.

## Acceptance Criteria
- Client SQL query execution returns in `<50ms` after WASM init.
- Network access inside worker is strictly disabled (`fetch`/`XMLHttpRequest` stripped).
- Server rejects any tampered client score whose output hash mismatches the canonical puzzle dataset.
