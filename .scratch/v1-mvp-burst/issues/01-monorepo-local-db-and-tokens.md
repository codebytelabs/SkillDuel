# 01: Monorepo Scaffold, Local Postgres/Redis Bootstrap & Swiss Chrono-Lab Tokens

- **Status:** ready-for-agent
- **Wave:** 0 (Foundation Lock)
- **Blocked by:** None (can start immediately)
- **Tier:** judgment
- **OWNS:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.env.local.example`, `docker-compose.yml`, `packages/shared/**`, `packages/db/**`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `scripts/dev-bootstrap.mjs`

## What to build
Stand up the pnpm Turborepo monorepo (`apps/web`, `apps/realtime`, `packages/*`) wired to native macOS local Postgres (`localhost:5432/skillduel_dev`), native local Redis (`localhost:6379`), and a local `.local-r2/` filesystem object storage adapter (`StorageProvider` interface swappable to Cloudflare R2). Define the 10-table Drizzle ORM schema from `docs/SKILLDUEL_MASTER_PAPER.md` using exact `GLOSSARY.md` names, seed 3 flagship Arenas (`bug-hunt`, `sql-speedrun`, `ai-vs-real`), 15 verified puzzles (5 per arena), and 6 calibrated `Verified Ghost` timelines across Elo bands. Wire `docs/tokens.css` and self-hosted Google Fonts (`Bricolage Grotesque`, `IBM Plex Sans`, `JetBrains Mono`) into Next.js 15 + Tailwind v4 root layout.

## Acceptance Criteria
- [ ] `pnpm install` succeeds cleanly on Node 22 + pnpm 9 with zero peer conflicts.
- [ ] `pnpm run db:local:setup` creates `skillduel_dev` on local Postgres, verifies Redis `PING`, pushes all 10 Drizzle tables, and idempotently seeds 3 Arenas, 15 Puzzles, and 6 Verified Ghosts.
- [ ] `packages/shared` exports strict Zod schemas matching `GLOSSARY.md` and `LocalStorageProvider` writing/reading `.local-r2/`.
- [ ] `apps/web` renders root layout with `[data-surface="concrete"]` / `[data-surface="graphite"]` variables from `docs/tokens.css` and zero CLS font variables.
- [ ] Optional `docker-compose.yml` provides `postgres:16` and `redis:7` for CI portability.

## Runnable Gate
- **CHECK:** `pnpm run db:local:setup && pnpm --filter @skillduel/db test`
- **EXPECT:** `DB_BOOTSTRAP_OK`
