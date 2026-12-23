# Graph Report - SkillDuel  (2026-12-23)

## Corpus Check
- Corpus is ~9,673 words - fits in a single context window. You may not need a graph.

## Summary
- 45 nodes · 74 edges · 6 communities (3 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Realtime Matchmaking & Rating
- Governance, Specs & Glossary
- WASM Arenas & Sandboxing
- Anti-Cheat, Receipts & B2B
- Repo Verification Script

## God Nodes (most connected - your core abstractions)
1. `V1 MVP Spec (v1-mvp)` - 10 edges
2. `Ticket 04 Anti-Cheat Replay & Elo Card` - 10 edges
3. `Ticket 05 B2B Scout Opt-In & Billing` - 7 edges
4. `ADR-0001 Browser WASM-First Sandboxing` - 6 edges
5. `Ticket 01 Matchmaking & Ghost Engine` - 5 edges
6. `Ticket 02 WASM Arena (Bug Hunt & SQL)` - 5 edges
7. `ADR-0002 Colyseus & OpenSkill` - 4 edges
8. `ADR-0003 Anti-Cheat rrweb & Receipts` - 4 edges
9. `Ticket 03 AI vs Real Visual Arena` - 4 edges
10. `Integrity Score (rrweb)` - 4 edges

## Surprising Connections (you probably didn't know these)
- `Ticket 04 Anti-Cheat Replay & Elo Card` --implements--> `Rank Card (Satori PNG)`  [EXTRACTED]
  .scratch/v1-mvp/issues/04-anti-cheat-replay-and-elo-card.md → GLOSSARY.md
- `V1 MVP Spec (v1-mvp)` --references--> `ADR-0001 Browser WASM-First Sandboxing`  [EXTRACTED]
  .scratch/v1-mvp/spec.md → docs/adr/0001-browser-wasm-first-sandboxing.md
- `V1 MVP Spec (v1-mvp)` --references--> `ADR-0003 Anti-Cheat rrweb & Receipts`  [EXTRACTED]
  .scratch/v1-mvp/spec.md → docs/adr/0003-anti-cheat-telemetry-and-signed-receipts.md
- `Ticket 01 Matchmaking & Ghost Engine` --implements--> `Duel`  [EXTRACTED]
  .scratch/v1-mvp/issues/01-matchmaking-and-ghost-engine.md → GLOSSARY.md
- `Ticket 01 Matchmaking & Ghost Engine` --implements--> `Colyseus Real-Time Rooms`  [EXTRACTED]
  .scratch/v1-mvp/issues/01-matchmaking-and-ghost-engine.md → docs/adr/0002-colyseus-realtime-and-openskill.md

## Import Cycles
- None detected.

## Communities (6 total, 3 thin omitted)

### Community 0 - "Realtime Matchmaking & Rating"
Cohesion: 0.33
Nodes (6): Colyseus Real-Time Rooms, Cloudflare R2, Ticket 01 Matchmaking & Ghost Engine, Ticket 03 AI vs Real Visual Arena, Ticket 04 Anti-Cheat Replay & Elo Card, V1 MVP Spec (v1-mvp)

### Community 2 - "WASM Arenas & Sandboxing"
Cohesion: 0.32
Nodes (5): DuckDB-Wasm, E2B MicroVMs, PGlite (Postgres WASM), Pyodide WASM, Ticket 02 WASM Arena (Bug Hunt & SQL)

### Community 3 - "Anti-Cheat, Receipts & B2B"
Cohesion: 0.32
Nodes (3): Better Auth, Stripe SetupIntent / Dodo, Ticket 05 B2B Scout Opt-In & Billing

## Knowledge Gaps
- **3 isolated node(s):** `DuckDB-Wasm`, `Better Auth`, `Stripe SetupIntent / Dodo`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 13 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `V1 MVP Spec (v1-mvp)` connect `Realtime Matchmaking & Rating` to `Governance, Specs & Glossary`, `WASM Arenas & Sandboxing`, `Anti-Cheat, Receipts & B2B`?**
  _High betweenness centrality (0.219) - this node is a cross-community bridge._
- **What connects `DuckDB-Wasm`, `Better Auth`, `Stripe SetupIntent / Dodo` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `Ticket 04 Anti-Cheat Replay & Elo Card` connect `Realtime Matchmaking & Rating` to `Governance, Specs & Glossary`, `WASM Arenas & Sandboxing`, `Anti-Cheat, Receipts & B2B`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Why does `Ticket 05 B2B Scout Opt-In & Billing` connect `Anti-Cheat, Receipts & B2B` to `Realtime Matchmaking & Rating`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._