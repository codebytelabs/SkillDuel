# ADR-0001: Browser WASM-First Sandboxing with Selective E2B MicroVM Escalation

- **Status:** Accepted
- **Date:** December 23, 2026

## Context
SkillDuel relies on free, high-volume B2C viral duels (potentially 100,000+ matches/month before B2B monetization scales). Traditional technical assessment platforms spin up server-side Docker containers or Firecracker VMs for every code or SQL run (`$0.03` to `$0.08` per match), which would cost `$3,000` to `$8,000/month` in idle and execution overhead and destroy solo-founder runway.

## Decision
1. Execute **98% of standard B2C Duels client-side inside isolated browser Web Workers** using permissive open-source WASM runtimes:
   - **`electric-sql/pglite`** (Apache-2.0) for real PostgreSQL SQL Speedrun arenas.
   - **`duckdb/duckdb-wasm`** (MIT) for analytical CSV/Parquet arenas.
   - **`pyodide/pyodide`** (MPL-2.0) and sandboxed JS Workers for Bug Hunt arenas.
2. Enforce strict server-side determinism: the client submits its query/patch plus computed output hash; the server verifier independently validates the canonical output hash (and runs lightweight server checks where required) before awarding Elo.
3. Reserve **`e2b-dev/E2B`** (Apache-2.0 Firecracker microVMs) strictly for **Proctored Champion Gates** and paid **B2B Sponsored Arenas** requiring multi-container backend environments.

## Consequences
- **Positive:** Drops per-match compute cost to `~$0.0001`, enables `<50ms` instant feedback in the browser, and allows zero-auth viral traffic spikes without cloud bill shocks.
- **Negative:** Browser memory limits (`~128 MB` worker budget) cap dataset sizes in standard matches; heavy multi-service backend scenarios must wait for the `E2B` tier.
