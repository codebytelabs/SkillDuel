# 04: Swiss Chrono-Lab Landing Hero & Live 180s Split-Sector Arena Shell UI

- **Status:** ready-for-agent
- **Wave:** 1 (Parallel)
- **Blocked by:** `01: Monorepo Scaffold, Local Postgres/Redis Bootstrap & Swiss Chrono-Lab Tokens`
- **Tier:** judgment
- **OWNS:** `apps/web/src/components/chrome/**`, `apps/web/src/components/arena/**`, `apps/web/src/app/page.tsx`, `apps/web/src/app/arena/**`

## What to build
Build the pixel-faithful **Swiss Chrono-Lab Telemetry** user interface strictly following `BRAND.md`, `DESIGN.md`, `docs/tokens.css`, and the reference mockups (`docs/assets/mockup-landing-hero.png`, `docs/assets/mockup-live-arena.jpg`). Deliver:
1. `/` Landing Hero in Daylight Instrument Concrete (`#F3F3EF`) with zero signup wall, bold `3-Minute Skill Duels. Verified Elo.` headline (NO eyebrow kicker, NO fake user count), segmented Arena picker (`Bug Hunt`, `SQL Speedrun`, `AI vs Real`), single Signal Orange `Play Today's Duel` CTA, and live interactive Graphite preview bezel.
2. `/arena/[slug]` 100dvh Match Workbench in Anodized Graphite (`#111215`) anchored by the 64px **Split-Sector Telemetry Bar** (`YOU` vs `VERIFIED GHOST` S1/S2/S3 pips, tabular `01:48.4` chronograph tick ruler, `LIVE SYNC` badge), 40/60 mission brief + schema + SQL/Code editor + result grid, `PGLITE WASM` telemetry footer, 8s inline matchmaking overlay, and `15s` reconnect banner.

## Acceptance Criteria
- [ ] First playable Daily Duel starts in `<10s` from `/` with ephemeral guest session (zero forced auth modal).
- [ ] All tokens come from `var(--sd-*)`; zero purple gradients, zero eyebrow kickers, zero invented stats, zero clickable `<div>` elements.
- [ ] All timers, Elo scores, and latencies use `tabular-nums` with zero layout shift (CLS = 0).
- [ ] Responsive across `375px`, `768px`, `1280px`, and `1920px` with zero horizontal scroll and `prefers-reduced-motion` support.
- [ ] Passes `unslop-anything` static web detector with zero critical hits.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/web typecheck && node /Users/vishnuvardhanmedara/.agents/skills/unslop-anything/scripts/detect.js apps/web/src --platform web && echo WEB_SHELL_VERIFIED`
- **EXPECT:** `WEB_SHELL_VERIFIED`
