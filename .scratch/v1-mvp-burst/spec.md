# V1 MVP Local-First Burst Build Specification

**Feature Slug:** `v1-mvp-burst`
**Integration Branch:** `feat/v1-mvp-local`
**Parent Docs:** [docs/SKILLDUEL_MASTER_PAPER.md](file:///Users/vishnuvardhanmedara/SkillDuel/docs/SKILLDUEL_MASTER_PAPER.md), [docs/BURST_SPRINT_PLAN.md](file:///Users/vishnuvardhanmedara/SkillDuel/docs/BURST_SPRINT_PLAN.md), [BRAND.md](file:///Users/vishnuvardhanmedara/SkillDuel/BRAND.md), [DESIGN.md](file:///Users/vishnuvardhanmedara/SkillDuel/DESIGN.md)

## Objective
Ship a 100% locally runnable, production-architected V1 of SkillDuel on macOS (native Homebrew `postgresql@14`, native Homebrew `redis`, local `.local-r2/` object storage, Next.js 15 + Tailwind v4, Colyseus WS, PGlite WASM, rrweb, OpenSkill, Ed25519 receipts, Vercel Satori PNG cards, Better Auth, and B2B Talent Radar) executed via 4 parallel burst waves (9 vertical-slice tickets).

## Ticket Graph (4 Waves)
- **Wave 0 (Sequential):** `01-monorepo-local-db-and-tokens.md`
- **Wave 1 (Parallel x4):** `02-colyseus-matchmaker-and-ghost-engine.md`, `03-wasm-sandbox-pglite-and-bughunt.md`, `04-landing-hero-and-arena-shell-ui.md`, `05-ai-vs-real-visual-arena.md`
- **Wave 2 (Parallel x3):** `06-anticheat-rrweb-and-openskill-rating.md`, `07-ed25519-receipts-and-satori-rank-card.md`, `08-better-auth-b2b-radar-and-skill-reels.md`
- **Wave 3 (Integration QA):** `09-local-e2e-qa-unslop-and-perf-gate.md`

## Explicit Local-First Rules
- Zero mandatory cloud API keys to run, test, or demo the complete app locally.
- Every external dependency (Postgres, Redis, R2, Auth, Stripe LOI) uses a clean local adapter so production deployment is strictly an environment-variable switch.
