# SkillDuel Engineering & Agent Guide

**Repository:** `/Users/vishnuvardhanmedara/SkillDuel`
**Master Spec:** `docs/SKILLDUEL_MASTER_PAPER.md`
**Completion Ledger:** `GATES.md`

## Core Invariants (Non-Negotiable)
1. **Zero Client Score Trust:** Browser WASM sandboxes (`PGlite`, `DuckDB-Wasm`, `Pyodide`) provide instant `<50ms` UX, yet the server verifier ALWAYS re-validates deterministic outputs before mutating OpenSkill / Elo ratings.
2. **Zero Empty Matchmaking Queues:** Live 1v1 matchmaking falls back to a calibrated `Verified Ghost` human timeline after `8 seconds` so a player never stalls in an empty room.
3. **Zero Gambling Mechanics:** B2C monetization is subscription-only (`$9/mo` Pro); tournament prizes are sponsor-funded skill awards, never player cash wagers.
4. **Honest Disclosures:** Optional `@zekko/pq-sdk` hybrid ML-DSA signing must retain its audit-pending preview disclosure; B2B Talent Matching never fabricates candidate facts.

## Agent skills

### Issue tracker

Issues and specs are tracked as local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context repo with root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
