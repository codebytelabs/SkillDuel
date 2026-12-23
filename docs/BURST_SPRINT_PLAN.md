# SkillDuel V1 MVP: Burst Dev Agent Sprint Plan (100% Local-First)

**Version:** 1.0 (Agent-Ready Execution Handoff)
**Date:** December 23, 2026
**Execution Mode:** Parallel Burst Dev Agents (Git Worktrees + `implement-spec` + `unlazy` Depth Tree + `ponytail` YAGNI)
**Integration Branch:** `feat/v1-mvp-local`
**Master Context Pointers (Read Before Coding):**
- Product & Technical Spec: [docs/SKILLDUEL_MASTER_PAPER.md](file:///Users/vishnuvardhanmedara/SkillDuel/docs/SKILLDUEL_MASTER_PAPER.md)
- Brand System & WCAG Tokens: [BRAND.md](file:///Users/vishnuvardhanmedara/SkillDuel/BRAND.md) | [docs/tokens.css](file:///Users/vishnuvardhanmedara/SkillDuel/docs/tokens.css)
- UI/UX Blueprint & Craft Floor: [DESIGN.md](file:///Users/vishnuvardhanmedara/SkillDuel/DESIGN.md) | [docs/UIUX_BRAND_ARCHITECTURE.md](file:///Users/vishnuvardhanmedara/SkillDuel/docs/UIUX_BRAND_ARCHITECTURE.md)
- Domain Vocabulary & ADRs: [GLOSSARY.md](file:///Users/vishnuvardhanmedara/SkillDuel/GLOSSARY.md) | `docs/adr/0001..0003`
- Graphify Index (6.6x fewer tokens): [graphify-out/GRAPH_REPORT.md](file:///Users/vishnuvardhanmedara/SkillDuel/graphify-out/GRAPH_REPORT.md)
- Ticket Graph & Unlazy Gates: [.scratch/v1-mvp-burst/issues/](file:///Users/vishnuvardhanmedara/SkillDuel/.scratch/v1-mvp-burst/issues/01-monorepo-local-db-and-tokens.md) | [.scratch/v1-mvp-burst/GATES.md](file:///Users/vishnuvardhanmedara/SkillDuel/.scratch/v1-mvp-burst/GATES.md)

---

## 1. Verified Local Machine Stack (Zero Cloud Accounts Needed to Ship V1)

Every service runs locally on macOS before touching Vercel, Neon, Fly.io, or Cloudflare:

| Service | Verified Local Runtime | Local Endpoint / Path | Production Swap Path (Post-QA) |
| :--- | :--- | :--- | :--- |
| **Package Manager / Node** | `node v22.20.0`, `pnpm 9.15.9`, `bun 1.2.22` | Monorepo root (`pnpm -r`) | Identical in CI/CD |
| **PostgreSQL** | Native Homebrew `postgresql@14` (**already started**) | `postgresql://localhost:5432/skillduel_dev` | Swap `DATABASE_URL` to Neon Postgres |
| **Redis (Matchmaker Queue)** | Native Homebrew `redis` (**already started**) | `redis://localhost:6379` | Swap `REDIS_URL` to Upstash / Valkey |
| **Object Storage (R2)** | Local filesystem adapter (`packages/shared/storage`) | `.local-r2/` (`replays/`, `receipts/`, `media/`) | Swap `STORAGE_DRIVER=r2` (Cloudflare R2) |
| **Web App (`apps/web`)** | Next.js 15 (App Router) + Tailwind v4 | `http://localhost:3000` | Deploy to Vercel |
| **Realtime Server (`apps/realtime`)** | Colyseus TypeScript WebSocket Server | `ws://localhost:2567` | Deploy to Fly.io / Railway |
| **Browser Sandboxes** | In-browser WASM (`PGlite` + JS Worker + `Pyodide`) | Client Web Worker (`$0` server cost) | Identical in production |
| **Auth (`better-auth`)** | Local Email/Password + Seeded Dev Accounts | `http://localhost:3000/api/auth/*` | Add GitHub/Google OAuth keys in prod |
| **Billing / B2B LOI** | Local Mock / Stripe Test `SetupIntent` (`$0` live charge) | `POST /api/b2b/loi` | Flip post-Delaware C-Corp & EP clearance |
| **Portable Docker Fallback** | Optional `docker-compose.yml` (Docker `29.5.3` installed) | `postgres:16` + `redis:7` | Used in GitHub Actions CI |

---

## 2. Parallel Burst Execution DAG (4 Waves, 9 Atomic Vertical Slices)

Zero file-ownership overlap across concurrent waves. Each Burst Agent gets its own Git Worktree (`git worktree add ../sd-tNN -b feat/tNN feat/v1-mvp-local`), owns ONLY its declared `OWNS:` paths, passes its runnable `unlazy` gate, merges back into `feat/v1-mvp-local`, and unblocks the next frontier immediately (rolling dispatch).

```mermaid
flowchart TD
    subgraph W0["Wave 0: Foundation Lock (1 Agent, Sequential)"]
        T01["T01: Monorepo, Local Postgres/Redis,\nDrizzle Schema, Seed & Swiss Tokens"]
    end

    subgraph W1["Wave 1: Core Engines & Flagship Arenas (4 PARALLEL Burst Agents)"]
        T02["T02: Colyseus 180s Room,\nRedis Queue & 8s Ghost Engine"]
        T03["T03: Browser WASM Sandboxes\n(PGlite + Bug Hunt) & Verifier"]
        T04["T04: Swiss Chrono-Lab UI\n(/ Landing + /arena Split HUD)"]
        T05["T05: AI vs Real Forensics Arena\n(12s Mobile Rounds + Daily Mode)"]
    end

    subgraph W2["Wave 2: Trust, Elo, Viral Card & B2B Radar (3 PARALLEL Burst Agents)"]
        T06["T06: rrweb Anti-Cheat Scorer\n& OpenSkill Bayesian Elo"]
        T07["T07: Ed25519 Proof Receipts &\nVercel Satori PNG Rank Cards"]
        T08["T08: Better Auth, Opt-In Profiles,\nB2B Radar & 30s Skill Reels"]
    end

    subgraph W3["Wave 3: Full-Stack Integration & Quality Gate (1 Agent)"]
        T09["T09: Playwright E2E Suite,\nUnslop Detect & 375-1920px QA"]
    end

    T01 --> T02
    T01 --> T03
    T01 --> T04
    T01 --> T05
    T02 --> T06
    T03 --> T06
    T06 --> T07
    T06 --> T08
    T04 --> T08
    T04 --> T09
    T05 --> T09
    T07 --> T09
    T08 --> T09
```

---

## 3. Master Burst Dispatch Table (Unlazy PLAN Authority)

| Ticket | Wave | Blocked By | Reasoning Tier | Disjoint `OWNS:` Paths (Strict Write Boundary) | Primary Runnable Gate |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **T01** | `W0` | None | `judgment` | `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.env.local.example`, `docker-compose.yml`, `packages/shared/**`, `packages/db/**`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `scripts/dev-bootstrap.mjs` | `pnpm run db:local:setup && pnpm --filter @skillduel/db test` |
| **T02** | `W1` | `T01` | `judgment` | `apps/realtime/**` | `pnpm --filter @skillduel/realtime test` (live `<1s` + Ghost `8.0s`) |
| **T03** | `W1` | `T01` | `judgment` | `packages/sandbox-wasm/**`, `packages/verifier/**` | `pnpm --filter @skillduel/sandbox-wasm test && pnpm --filter @skillduel/verifier test` |
| **T04** | `W1` | `T01` | `judgment` | `apps/web/src/components/chrome/**`, `apps/web/src/components/arena/**`, `apps/web/src/app/page.tsx`, `apps/web/src/app/arena/**` | `pnpm --filter @skillduel/web typecheck && node ~/.agents/skills/unslop-anything/scripts/detect.js apps/web/src --platform web` |
| **T05** | `W1` | `T01` | `mechanical` | `apps/web/src/components/forensics/**`, `apps/web/src/app/api/forensics/**`, `public/assets/forensics/**` | `pnpm --filter @skillduel/web test:forensics` (zero answer leak check) |
| **T06** | `W2` | `T02, T03` | `judgment` | `packages/rating/**`, `packages/anticheat/**`, `apps/web/src/app/api/matches/**` | `pnpm --filter @skillduel/anticheat test && pnpm --filter @skillduel/rating test` |
| **T07** | `W2` | `T06` | `mechanical` | `packages/receipts/**`, `apps/web/src/app/api/og/**`, `apps/web/src/app/v/**` | `pnpm --filter @skillduel/receipts test && pnpm --filter @skillduel/web test:og` |
| **T08** | `W2` | `T06, T04` | `judgment` | `packages/auth/**`, `apps/web/src/app/api/auth/**`, `apps/web/src/app/api/b2b/**`, `apps/web/src/app/b2b/**`, `apps/web/src/app/settings/**` | `pnpm --filter @skillduel/web test:b2b` (unopted negative privacy test) |
| **T09** | `W3` | `T04, T05, T07, T08` | `judgment` | `tests/e2e/**`, `scripts/verify-local-mvp.mjs` | `node scripts/verify-local-mvp.mjs` (full E2E + unslop + perf) |

---

## 4. Target Monorepo Directory Map

```text
/Users/vishnuvardhanmedara/SkillDuel
├── package.json                       # Root workspace scripts (dev, test, db:local:setup, verify:mvp)
├── pnpm-workspace.yaml
├── turbo.json
├── docker-compose.yml                 # Optional portable CI fallback (Postgres 16 + Redis 7)
├── .env.local.example                 # Pre-filled for native localhost:5432 & localhost:6379
├── apps/
│   ├── web/                           # Next.js 15 App Router + Tailwind v4 + Swiss Chrono-Lab UI
│   │   ├── src/app/
│   │   │   ├── page.tsx               # / Landing Hero (Daylight Concrete, <10s zero-signup play)
│   │   │   ├── arena/[slug]/page.tsx  # Live 180s Duel Arena (Anodized Graphite + 64px HUD)
│   │   │   ├── v/[matchId]/page.tsx   # Public Ed25519 Receipt & Calibration Slip Rank Card
│   │   │   ├── b2b/radar/page.tsx     # B2B Verified Talent Radar + 30s rrweb Skill Reel drawer
│   │   │   ├── settings/page.tsx      # Candidate "Open to Scout Intros" opt-in controls
│   │   │   └── api/                   # Route handlers: forensics, matches, og/rank-card, auth, b2b
│   │   └── src/components/            # chrome/, arena/, forensics/, b2b/
│   └── realtime/                      # Colyseus TS server (ws://localhost:2567) + Redis Matchmaker
├── packages/
│   ├── shared/                        # Glossary types, Zod schemas, Local/R2 StorageProvider
│   ├── db/                            # Drizzle ORM schema (10 tables from Master Paper) + seed.ts
│   ├── sandbox-wasm/                  # PGlite Worker + JS/Pyodide Bug Hunt Worker (<50ms)
│   ├── verifier/                      # Deterministic canonical normalizer + SHA-256 hash checker
│   ├── anticheat/                     # rrweb DOM probe + focus/paste-burst Integrity Score engine
│   ├── rating/                        # openskill.js Weng-Lin (mu, sigma) -> Display Elo & Divisions
│   ├── receipts/                      # Native WebCrypto Ed25519 signer (+ optional ML-DSA preview flag)
│   └── auth/                          # Better Auth config (local credentials + OAuth + B2B Orgs)
├── tests/e2e/                         # Playwright full-stack browser tests (375px to 1920px)
└── scripts/
    ├── dev-bootstrap.mjs              # Creates skillduel_dev DB, runs migrations, seeds puzzles/ghosts
    └── verify-local-mvp.mjs           # One-command release gate for Wave 3 sign-off
```

---

## 5. Mandatory Burst Dev Agent Operating Protocol

Every Burst Dev Agent spawned for Tickets `T01` through `T09` MUST follow these 7 rules without exception:

1. **Context Pointers First (Zero Full-Repo Scanning):** Read `graphify-out/GRAPH_REPORT.md`, `GLOSSARY.md`, `DESIGN.md`, `BRAND.md`, and your exact ticket file `.scratch/v1-mvp-burst/issues/<NN>-*.md` first.
2. **Ponytail YAGNI Ladder (Code Discipline):** Before creating any helper, library, or abstraction, climb the ladder: *Skip -> Reuse -> Stdlib -> Native Web Platform -> Installed Dep -> One Line -> Minimal Code*. Zero speculative abstractions, zero unused dependencies, zero premature microservices.
3. **Strict Worktree & `OWNS:` Discipline:** Never edit files outside your ticket's `OWNS:` glob. If a shared type in `packages/shared` needs an addition after Wave 0, raise a note to the coordinator/merger agent rather than causing silent merge conflicts.
4. **Domain Vocabulary & Core Invariants:**
   - Use exact terms from `GLOSSARY.md` (`Arena`, `Duel`, `Stage`, `Verified Ghost`, `Display Elo`, `Integrity Score`, `Match Proof Receipt`, `Rank Card`, `Skill Reel`, `Scout Intro`).
   - Client scores are **never trusted**; server verifier re-validates deterministic hashes before mutating OpenSkill ratings.
   - `rrweb` capture is strictly scoped to `#skillduel-arena-root`.
   - Zero gambling / cash wagering; zero live payment capture in V1 (`SetupIntent` LOI only).
5. **Visual Craft Floor (`BRAND.md` + `DESIGN.md` + `unslop-anything`):**
   - Import CSS variables from `docs/tokens.css` (`--sd-*`). Never hardcode ad-hoc hex colors or Tailwind default blue/purple.
   - Zero eyebrow kickers above headlines, zero purple gradients, zero invented stats or customer logo walls, zero clickable `<div>`s, mandatory `tabular-nums` on every timer/Elo readout, mandatory `prefers-reduced-motion` support.
6. **TDD + Four-Pass Leaf Standard (`unlazy`):**
   - Pass 1: Complete working vertical slice (no TODOs or stubs).
   - Pass 2: Replace cheap shortcuts with domain-grade craft.
   - Pass 3: Hunt edge cases (disconnects, malformed SQL, paste bursts, unopted B2B leak, mobile 375px overflow).
   - Pass 4: Run your ticket's runnable gate command and paste exact output into the ticket's `## Comments` section before requesting merge.
7. **Parent Re-Verification & Rolling Dispatch:** The coordinator merges the branch into `feat/v1-mvp-local`, re-runs the gate with `gate-check.mjs --reverify`, updates `graphify` (`graphify --update`), and immediately launches newly unblocked tickets.

---

## 6. Copy-Paste Burst Dev Agent Prompt Template

Hand this prompt directly to each parallel coding agent (Claude Code, Codex, Antigravity subagent, or Swarm worker):

```text
You are Burst Dev Agent for SkillDuel Ticket <TNN>.
Read ONLY these context pointers first:
1. /Users/vishnuvardhanmedara/SkillDuel/.scratch/v1-mvp-burst/issues/<NN>-<slug>.md
2. /Users/vishnuvardhanmedara/SkillDuel/GLOSSARY.md
3. /Users/vishnuvardhanmedara/SkillDuel/BRAND.md and DESIGN.md (if touching UI)
4. /Users/vishnuvardhanmedara/SkillDuel/docs/BURST_SPRINT_PLAN.md (Section 5)

Hard rules:
- Work exclusively inside your git worktree branched from `feat/v1-mvp-local`.
- Edit ONLY files inside your ticket's declared `OWNS:` paths.
- Follow Ponytail YAGNI (minimal code, native stdlib/platform first) and TDD (failing test first).
- Target local native Postgres (localhost:5432/skillduel_dev), local Redis (localhost:6379), and local `.local-r2/` storage. Zero external cloud keys required.
- Do NOT report done until your ticket's CHECK command exits 0 and matches EXPECT verbatim.
- Before finishing, merge `feat/v1-mvp-local` into your branch, re-run tests, and report exact changed files + test output.
```

---

## 7. Local Bring-Up Commands (Day-1 Developer Experience)

Once `T01` lands, any developer or Burst Agent boots the entire local SkillDuel stack in 3 commands:

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Create local skillduel_dev DB on running Postgres@14, push Drizzle schema, seed 3 Arenas + 15 Puzzles + 6 Ghosts
pnpm run db:local:setup

# 3. Boot Next.js (:3000) + Colyseus (:2567) concurrently with hot reload
pnpm dev
```

When all 9 tickets merge into `feat/v1-mvp-local`:

```bash
# One-command full local E2E, anti-cheat, Satori PNG, privacy, and unslop-anything verification
node scripts/verify-local-mvp.mjs
```
