# Graph Report - SkillDuel  (2026-12-23)

## Corpus Check
- Corpus is ~24,072 words - fits in a single context window. You may not need a graph.

## Summary
- 72 nodes · 115 edges · 10 communities (6 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Cluster 0
- Cluster 1
- Cluster 2
- Cluster 3
- Cluster 4
- Cluster 5
- Cluster 6
- Cluster 7
- Cluster 8

## God Nodes (most connected - your core abstractions)
1. `Ticket 04 Anti-Cheat Replay & Elo Card` - 10 edges
2. `V1 MVP Spec (v1-mvp)` - 10 edges
3. `Ticket 05 B2B Scout Opt-In & Billing` - 7 edges
4. `ADR-0001 Browser WASM-First Sandboxing` - 6 edges
5. `Ticket 02 WASM Arena (Bug Hunt & SQL)` - 5 edges
6. `Ticket 01 Matchmaking & Ghost Engine` - 5 edges
7. `T01 Monorepo Local DB & Tokens` - 5 edges
8. `T09 Local E2E & Unslop QA Gate` - 5 edges
9. `main()` - 4 edges
10. `run_mirofish_swarm()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `PGlite (Postgres WASM)` --implements--> `Ticket 02 WASM Arena (Bug Hunt & SQL)`  [EXTRACTED]
  docs/adr/0001-browser-wasm-first-sandboxing.md → .scratch/v1-mvp/issues/02-wasm-arena-bug-hunt-and-sql.md
- `Pyodide WASM` --implements--> `Ticket 02 WASM Arena (Bug Hunt & SQL)`  [EXTRACTED]
  docs/adr/0001-browser-wasm-first-sandboxing.md → .scratch/v1-mvp/issues/02-wasm-arena-bug-hunt-and-sql.md
- `Rank Card (Satori PNG)` --implements--> `Ticket 04 Anti-Cheat Replay & Elo Card`  [EXTRACTED]
  GLOSSARY.md → .scratch/v1-mvp/issues/04-anti-cheat-replay-and-elo-card.md
- `docs/tokens.css (WCAG Tokens)` --implements--> `DESIGN.md (UI/UX System)`  [EXTRACTED]
  docs/tokens.css → DESIGN.md
- `docs/tokens.css (WCAG Tokens)` --references--> `BRAND.md (Swiss Chrono-Lab)`  [EXTRACTED]
  docs/tokens.css → BRAND.md

## Import Cycles
- None detected.

## Communities (10 total, 4 thin omitted)

### Community 0 - "Cluster 0"
Cohesion: 0.26
Nodes (11): T01 Monorepo Local DB & Tokens, T02 Colyseus & 8s Ghost Engine, T03 WASM Sandboxes & Verifier, T04 Swiss Chrono-Lab Shell UI, T05 AI vs Real Visual Arena, T06 Anti-Cheat rrweb & OpenSkill, T07 Ed25519 Receipts & Satori Card, T08 Better Auth & B2B Radar (+3 more)

### Community 1 - "Cluster 1"
Cohesion: 0.27
Nodes (3): main(), run_mirofish_swarm(), run_monte_carlo()

### Community 4 - "Cluster 4"
Cohesion: 0.43
Nodes (5): Brand Kit & UI Mockups (docs/assets/), BRAND.md (Swiss Chrono-Lab), DESIGN.md (UI/UX System), docs/tokens.css (WCAG Tokens), PRODUCT.md (Surface Modes)

### Community 5 - "Cluster 5"
Cohesion: 0.40
Nodes (4): DuckDB-Wasm, E2B MicroVMs, PGlite (Postgres WASM), Pyodide WASM

### Community 6 - "Cluster 6"
Cohesion: 0.60
Nodes (5): Cloudflare R2, Ticket 02 WASM Arena (Bug Hunt & SQL), Ticket 03 AI vs Real Visual Arena, Ticket 04 Anti-Cheat Replay & Elo Card, V1 MVP Spec (v1-mvp)

### Community 8 - "Cluster 8"
Cohesion: 0.40
Nodes (3): Better Auth, Stripe SetupIntent / Dodo, Ticket 05 B2B Scout Opt-In & Billing

## Knowledge Gaps
- **5 isolated node(s):** `DuckDB-Wasm`, `PRODUCT.md (Surface Modes)`, `Better Auth`, `Stripe SetupIntent / Dodo`, `v1-mvp-burst Unlazy GATES.md`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 16 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `V1 MVP Spec (v1-mvp)` connect `Cluster 6` to `Cluster 2`, `Cluster 3`, `Cluster 5`, `Cluster 8`, `Cluster 9`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **What connects `DuckDB-Wasm`, `PRODUCT.md (Surface Modes)`, `Better Auth` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `Ticket 04 Anti-Cheat Replay & Elo Card` connect `Cluster 6` to `Cluster 2`, `Cluster 8`, `Cluster 9`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Why does `Ticket 05 B2B Scout Opt-In & Billing` connect `Cluster 8` to `Cluster 6`, `Cluster 9`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._