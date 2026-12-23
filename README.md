<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-mark-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-mark.svg">
  <img src="docs/assets/logo-mark.svg" alt="SkillDuel Caliper-Clash Mark" width="76" height="76">
</picture>

# SkillDuel

**3-Minute Skill Duels. Verified Elo.**

Live 1v1 competitive skill battles in browser WASM at **[skillduel.xyz](https://skillduel.xyz)** with an 8-second Verified Ghost fallback, `rrweb` Integrity Scoring, `Ed25519`-signed Match Proof Receipts, and opt-in hiring through **SkillDuel Scout**.

[![Live Site: skillduel.xyz](https://img.shields.io/badge/Live%20Preview-skillduel.xyz-FF5A2C.svg?style=flat-square)](https://skillduel.xyz)
[![License: Proprietary](https://img.shields.io/badge/License-Proprietary%20--%20All%20Rights%20Reserved-C62828.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-2563EB.svg?style=flat-square&logo=typescript&logoColor=white)](package.json)
[![Next.js](https://img.shields.io/badge/Next.js-15-16181D.svg?style=flat-square&logo=next.js&logoColor=white)](apps/web/package.json)
[![PGlite WASM](https://img.shields.io/badge/PGlite-WASM-10B981.svg?style=flat-square)](packages/sandbox-wasm)
[![Colyseus](https://img.shields.io/badge/Colyseus-0.16-FF5A2C.svg?style=flat-square)](apps/realtime/package.json)

</div>

---

## 25-Second Product Demo

<p align="center">
  <a href="https://skillduel.xyz">
    <img src="docs/assets/skillduel-demo.gif" alt="SkillDuel 25-second product demo" width="100%">
  </a>
</p>

> *Auto-playing 25-second preview. Click above to open the live experience with full audio at [skillduel.xyz](https://skillduel.xyz), or download the 1080p MP4: [`skillduel-demo.mp4`](apps/web/public/media/skillduel-demo.mp4).*

---

## Product Overview

**SkillDuel** combines the 3-minute competitive loop of Chess.com and GeoGuessr with deterministic server verification and cryptographic proof of human skill. Built by **[Codebyte Labs](https://codebytelabs.com)** for **[skillduel.xyz](https://skillduel.xyz)**.

### V1 Playable Arenas (Local-First MVP)

| Arena | Slug | Gameplay Mechanic | Runtime |
| :--- | :--- | :--- | :--- |
| **SQL Speedrun** | `/arena/sql-speedrun` | Query realistic multi-table e-commerce/fintech schemas to answer 3 timed business questions | `PGlite` (Postgres WASM) |
| **Bug Hunt** | `/arena/bug-hunt` | Diagnose and fix escalating broken backend/API snippets against deterministic failing tests | Browser Worker / JS-TS |
| **AI vs Real Forensics** | `/arena/ai-vs-real` | Rapid-fire 12-second rounds flagging synthetic image, audio, and profile artifacts | Edge Media + Server Scorer |

### V2-V3 Arena Roadmap

| Phase | Arena | Focus |
| :--- | :--- | :--- |
| **V2 (Month 2)** | **System Architecture Crisis** | Interactive node-graph outage simulator under traffic spikes |
| **V2 (Month 3)** | **Finance & Spreadsheet Sprint** | DCF and unit-economics formula debugging in a live web grid |
| **V3 (Month 4+)** | **Live Market & Product Calls** | Historical regime reading and product-metrics root-cause diagnosis |

### SkillDuel Scout (`/scout`)

Top-performing players can opt in from `/settings` to appear pseudonymously in **SkillDuel Scout** (`/scout`), allowing hiring teams to filter verified Elo tiers, inspect 30-second accelerated `rrweb` **Skill Reels**, verify `Ed25519` **Match Proof Receipts**, and send double-opt-in **Scout Intros** with upfront compensation bands. Unopted profiles and private emails never leave the database boundary.

### Core Engineering Invariants

- **Zero Client Score Trust:** Browser WASM delivers `<50ms` interactive feedback, but the server verifier re-validates deterministic outputs before mutating OpenSkill / Display Elo ratings.
- **8-Second Verified Ghost Fallback:** Live 1v1 matchmaking pairs players within `+/-150` Elo and falls back after 8 seconds to a real recorded human timeline clearly disclosed as `Verified Ghost` (`is_ghost: true`).
- **Scoped Telemetry Privacy:** `rrweb` attaches exclusively to `#skillduel-arena-root` with sensitive inputs masked; matches with Integrity Score `<0.80` settle as `Unrated` without first-flag bans.
- **Cryptographic Proof Receipts:** Verified Duels emit immutable JSON receipts signed server-side with `Ed25519`. Optional `@zekko/pq-sdk` hybrid `ML-DSA-65` preview preserves its mandatory audit-pending disclosure.
- **Zero Gambling Mechanics:** Flat B2C subscription (`$9/mo` Pro) and B2B Scout / sponsor-funded arenas only; no player cash wagering.

---

## Architecture & Local-First Stack

| Layer | Workspace Path | Technology / Library | Purpose |
| :--- | :--- | :--- | :--- |
| **Web App & API** | `apps/web` | Next.js 15, React 19, Tailwind CSS v4 | Landing, Arena picker, live duels, `/v/[matchId]`, `/scout`, `/settings`, OG Rank Cards |
| **Realtime Server** | `apps/realtime` | Colyseus 0.16, Express 5, `ioredis` | Authoritative 180s duel rooms, Redis matchmaking queue, 8s Verified Ghost fallback |
| **Database & Schema** | `packages/db` | PostgreSQL 16, Drizzle ORM, `postgres` | Arenas, puzzles, ratings, matches, receipts, talent profiles, Scout Intros |
| **WASM Sandbox** | `packages/sandbox-wasm` | `@electric-sql/pglite` (Postgres WASM) | Client-side zero-cloud-compute SQL execution and sandbox runtime |
| **Verifier** | `packages/verifier` | TypeScript, Node crypto | Server-side deterministic re-validation of SQL, patch, and forensics outputs |
| **Rating Engine** | `packages/rating` | `openskill` (Weng-Lin Bayesian) | `(mu, sigma)` rating updates mapped to Display Elo and Bronze-to-Champion divisions |
| **Anti-Cheat** | `packages/anticheat` | `rrweb`, DOM/timing analyzers | Computes Integrity Score (`0.0` to `1.0`) from telemetry, blurs, and paste bursts |
| **Receipts** | `packages/receipts` | `Ed25519` (RFC 8032) + preview flag | Immutable Match Proof Receipt signing and public-key verification |
| **Auth** | `packages/auth` & `apps/web/src/lib/supabase` | Supabase Auth (`@supabase/ssr`) + Better Auth | Production email/password & Magic Link sessions with `public.users` sync and local test fallback |
| **Shared Types** | `packages/shared` | TypeScript, Zod | Canonical domain contracts and schemas shared across apps/packages |
| **Rank Cards** | `apps/web/src/app/api/og` | Vercel Satori, `@resvg/resvg-js`, `qrcode` | Dynamic `1200x630` PNG Rank Cards rendered server-side |
| **Local Infra** | `docker-compose.yml` | Postgres 16 + Redis 7 + `.local-r2/` | Zero external cloud dependency for full local development and testing |

---

## 3-Command Local Quick Start

**Prerequisites:** Node.js `>=22`, `pnpm@9.15.9`, and local PostgreSQL 16 (`:5432`) + Redis 7 (`:6379`). If you use Docker, run `docker compose up -d` and copy `.env.local.example` to `.env.local` first.

```bash
pnpm install
pnpm run db:local:setup
pnpm dev
```

Once running locally:
- **Landing:** `http://localhost:3000`
- **Arena Picker:** `http://localhost:3000/arena`
- **SkillDuel Scout:** `http://localhost:3000/scout`
- **Player Settings & Opt-In:** `http://localhost:3000/settings`
- **Colyseus Realtime Server:** `ws://localhost:2567` (`GET /health` for readiness)

---

## Verification & UAT Commands

Build the web app before running the full local release gate (`pnpm --filter @skillduel/web build`).

| Command | Scope | What It Verifies |
| :--- | :--- | :--- |
| `node scripts/verify-local-mvp.mjs` | Full local MVP gate | Postgres/Redis health, static accessibility and UI craft checks, governance checks, SSR leak checks, PGlite SQL execution, tamper/paste-burst settlement, Ed25519 receipt page, `1200x630` Satori PNG (<200ms warm), and `/scout` opt-in privacy |
| `node scripts/uat-validation.mjs` | End-to-end UAT (`UAT-01` to `UAT-06`) | Live full-stack user flows across web (`:3000`), realtime (`:2567`), Postgres, Redis, and `.local-r2/` with full cleanup |
| `pnpm --filter @skillduel/web test:og` | Rank Card renderer tests | Satori PNG rendering, dimensions, headers, and receipt metadata |
| `pnpm --filter @skillduel/web test:b2b` | SkillDuel Scout API tests | Opt-in privacy enforcement, double-opt-in Scout Intros, and zero-charge LOI flow |
| `pnpm --filter @skillduel/web test:forensics` | AI vs Real Forensics API tests | Session key non-disclosure and server-authoritative verdict scoring |
| `pnpm typecheck` | Monorepo | Strict TypeScript checks across all apps and packages |
| `pnpm test` | Monorepo | Vitest unit and integration test suites via Turborepo |
| `node scripts/verify-repo.mjs paper` | Governance | Master Paper structure, Mermaid diagrams, OSS refs, and zero em-dashes |
| `node scripts/verify-repo.mjs scaffold` | Governance | Required docs, ADRs, and repository structure integrity |

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [`docs/SKILLDUEL_MASTER_PAPER.md`](docs/SKILLDUEL_MASTER_PAPER.md) | Complete product, economics, architecture, OSS matrix, and security specification |
| [`PRODUCT.md`](PRODUCT.md) | Product context, primary users, surface registers, and non-negotiable invariants |
| [`BRAND.md`](BRAND.md) | Canonical Soft Arcade Studio identity, Caliper-Clash logo, palette, and voice rules |
| [`DESIGN.md`](DESIGN.md) | UI/UX design system, viewport layouts, component specs, and WCAG 2.1 AA floor |
| [`GLOSSARY.md`](GLOSSARY.md) | Canonical domain terminology (Arena, Duel, Stage, Verified Ghost, Scout Intro, etc.) |
| [`docs/adr/`](docs/adr/) | Architecture Decision Records ([0001 WASM Sandboxing](docs/adr/0001-browser-wasm-first-sandboxing.md), [0002 Colyseus & OpenSkill](docs/adr/0002-colyseus-realtime-and-openskill.md), [0003 Anti-Cheat & Receipts](docs/adr/0003-anti-cheat-telemetry-and-signed-receipts.md)) |
| [`SECURITY.md`](SECURITY.md) | Responsible disclosure policy (`security@skillduel.xyz`) and security invariants |
| [`NOTICE`](NOTICE) | Proprietary trademark notices and third-party open-source attributions |

---

## Proprietary License & Confidentiality Notice

**Copyright (c) 2026 Vishnu M / Codebyte Labs (`codebytelabs.com`). All Rights Reserved.**

This repository and all source code, schemas, design assets, brand marks, media (including `apps/web/public/media/skillduel-demo.mp4` and `apps/web/public/media/skillduel-demo-poster.jpg`), and documentation are **strictly proprietary and confidential**. Without express prior written permission from Vishnu M / Codebyte Labs, you may **not** copy, clone, reproduce, modify, create derivative works from, redistribute, sublicense, reverse engineer, publicly display, train AI/ML models on, or use any part of this repository commercially or non-commercially.

Third-party open-source dependencies listed in workspace `package.json` manifests and [`NOTICE`](NOTICE) remain governed by their respective permissive open-source licenses (MIT, Apache-2.0, MPL-2.0).

See [`LICENSE`](LICENSE) for full legal terms. For licensing inquiries, contact `legal@skillduel.xyz`.
