# Ticket 04: Anti-Cheat Telemetry (`rrweb`), OpenSkill Elo & Satori Rank Cards

- **Status:** open
- **Type:** task
- **Blocked by:** 01, 02, 03

## Goal
Connect end-of-match settlement to `rrweb` integrity scoring, `openskill.js` Bayesian Elo rating updates, signed Match Proof Receipts (`Ed25519`), and viral `vercel/satori` PNG Rank Cards.

## Deliverables
- Arena-scoped `rrweb` event recorder + focus/blur/paste-burst telemetry collector uploading compressed chunks to Cloudflare R2.
- `services/anticheat` scorer computing `integrity_score (0.0 to 1.0)` and marking matches `<0.80` as `Unrated`.
- `packages/rating` wrapper around `philihp/openskill.js` updating `ARENA_RATINGS` (`mu`, `sigma`, `display_elo`, `division`).
- `Ed25519` Match Proof Receipt signer + public `/verify/<match_id>` endpoint.
- Edge OG route (`/api/og/rank-card`) rendering crisp `1200x630` PNG Rank Cards via `vercel/satori`.

## Acceptance Criteria
- Synthetic paste-burst fixture triggers `integrity_score < 0.80` and settles `Unrated` without mutating opponent Elo.
- Valid Duel mutates `mu`/`sigma`, stores signed receipt, and returns Rank Card PNG in `<200ms`.
- `rrweb` capture strictly excludes DOM nodes outside `#skillduel-arena-root`.
