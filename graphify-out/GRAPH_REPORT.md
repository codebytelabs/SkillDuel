# Graph Report - SkillDuel  (2026-12-23)

## Corpus Check
- Corpus is ~19,790 words - fits in a single context window. You may not need a graph.

## Summary
- 60 nodes · 98 edges · 11 communities (5 shown, 6 thin omitted)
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
- Cluster 8

## God Nodes (most connected - your core abstractions)
1. `Ticket 04 Anti-Cheat Replay & Elo Card` - 10 edges
2. `V1 MVP Spec (v1-mvp)` - 10 edges
3. `Ticket 05 B2B Scout Opt-In & Billing` - 7 edges
4. `ADR-0001 Browser WASM-First Sandboxing` - 6 edges
5. `Ticket 01 Matchmaking & Ghost Engine` - 5 edges
6. `Ticket 02 WASM Arena (Bug Hunt & SQL)` - 5 edges
7. `Ticket 03 AI vs Real Visual Arena` - 4 edges
8. `ADR-0002 Colyseus & OpenSkill` - 4 edges
9. `ADR-0003 Anti-Cheat rrweb & Receipts` - 4 edges
10. `Integrity Score (rrweb)` - 4 edges

## Surprising Connections (you probably didn't know these)
- `Ticket 04 Anti-Cheat Replay & Elo Card` --implements--> `Rank Card (Satori PNG)`  [EXTRACTED]
  .scratch/v1-mvp/issues/04-anti-cheat-replay-and-elo-card.md → GLOSSARY.md
- `Ticket 05 B2B Scout Opt-In & Billing` --implements--> `Scout Intro (B2B)`  [EXTRACTED]
  .scratch/v1-mvp/issues/05-b2b-scout-opt-in-and-billing.md → GLOSSARY.md
- `Brand Kit & UI Mockups (docs/assets/)` --implements--> `BRAND.md (Swiss Chrono-Lab)`  [EXTRACTED]
  docs/assets/brandkit-board.png → BRAND.md
- `BRAND.md (Swiss Chrono-Lab)` --references--> `docs/tokens.css (WCAG Tokens)`  [EXTRACTED]
  BRAND.md → docs/tokens.css
- `DESIGN.md (UI/UX System)` --implements--> `docs/tokens.css (WCAG Tokens)`  [EXTRACTED]
  DESIGN.md → docs/tokens.css

## Import Cycles
- None detected.

## Communities (11 total, 6 thin omitted)

### Community 0 - "Cluster 0"
Cohesion: 0.32
Nodes (5): DuckDB-Wasm, E2B MicroVMs, PGlite (Postgres WASM), Pyodide WASM, Ticket 02 WASM Arena (Bug Hunt & SQL)

### Community 1 - "Cluster 1"
Cohesion: 0.50
Nodes (3): main(), run_mirofish_swarm(), run_monte_carlo()

### Community 3 - "Cluster 3"
Cohesion: 0.43
Nodes (5): Brand Kit & UI Mockups (docs/assets/), BRAND.md (Swiss Chrono-Lab), DESIGN.md (UI/UX System), docs/tokens.css (WCAG Tokens), PRODUCT.md (Surface Modes)

### Community 6 - "Cluster 6"
Cohesion: 0.50
Nodes (3): Better Auth, Stripe SetupIntent / Dodo, Ticket 05 B2B Scout Opt-In & Billing

### Community 8 - "Cluster 8"
Cohesion: 0.83
Nodes (4): Cloudflare R2, Ticket 03 AI vs Real Visual Arena, Ticket 04 Anti-Cheat Replay & Elo Card, V1 MVP Spec (v1-mvp)

## Knowledge Gaps
- **4 isolated node(s):** `DuckDB-Wasm`, `Better Auth`, `Stripe SetupIntent / Dodo`, `PRODUCT.md (Surface Modes)`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 15 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `V1 MVP Spec (v1-mvp)` connect `Cluster 8` to `Cluster 0`, `Cluster 2`, `Cluster 4`, `Cluster 6`, `Cluster 9`, `Cluster 10`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **What connects `DuckDB-Wasm`, `Better Auth`, `Stripe SetupIntent / Dodo` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `Ticket 04 Anti-Cheat Replay & Elo Card` connect `Cluster 8` to `Cluster 0`, `Cluster 4`, `Cluster 6`, `Cluster 9`, `Cluster 10`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Why does `Ticket 05 B2B Scout Opt-In & Billing` connect `Cluster 6` to `Cluster 8`, `Cluster 9`, `Cluster 10`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._