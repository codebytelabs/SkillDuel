# V1 MVP Tracer-Bullet Specification: SkillDuel

**Feature Slug:** `v1-mvp`
**Parent Spec:** `docs/SKILLDUEL_MASTER_PAPER.md`
**Target Timeline:** 3 to 4 Weeks (Solo Founder Build)

## Objective
Ship a playable, viral, zero-cold-start V1 of **SkillDuel** supporting 3 flagship Arenas (*Bug Hunt*, *SQL Speedrun*, *AI vs Real Forensics*), live 1v1 + 8-second Ghost Fallback matchmaking, `openskill.js` Elo rating + Satori Rank Cards, `rrweb` integrity telemetry, and a minimal B2B `"Open to Scout Intros"` opt-in funnel.

## Architectural Constraints
- Follow `ADR-0001` (WASM-first via `PGlite` / `Pyodide` / JS Worker; zero cloud VM cost for standard duels).
- Follow `ADR-0002` (`Colyseus` rooms, 8s Ghost Fallback, `openskill.js`).
- Follow `ADR-0003` (`rrweb` arena-scoped replay + `Ed25519` Match Proof Receipts; `<0.80` integrity settles `Unrated`).
- Follow `GLOSSARY.md` naming strictly across schema, API, and UI.

## Ticket Graph (Execution Order)
1. `01-matchmaking-and-ghost-engine.md` (Unblocked)
2. `02-wasm-arena-bug-hunt-and-sql.md` (Unblocked; parallel with `01`)
3. `03-ai-vs-real-visual-arena.md` (Unblocked; parallel with `01`)
4. `04-anti-cheat-replay-and-elo-card.md` (Blocked by `01`, `02`, `03`)
5. `05-b2b-scout-opt-in-and-billing.md` (Blocked by `04`)

## Explicit Non-Goals for V1
- No cash wagering or peer-to-peer gambling pools.
- No webcam proctoring for casual B2C matches (reserve proctoring for V2 Proctored Champion Gate).
- No native iOS/Android binaries in V1 (mobile-responsive PWA web app first).
