# 07: Ed25519 Match Proof Receipts & Vercel Satori PNG Rank Cards

- **Status:** ready-for-agent
- **Wave:** 2 (Parallel)
- **Blocked by:** `06: Anti-Cheat Telemetry (rrweb) & OpenSkill Bayesian Elo Settlement`
- **Tier:** mechanical
- **OWNS:** `packages/receipts/**`, `apps/web/src/app/api/og/**`, `apps/web/src/app/v/**`

## What to build
Implement immutable server-side cryptographic **Match Proof Receipts** signed via native Node WebCrypto `Ed25519` (with optional `@zekko/pq-sdk` hybrid `ML-DSA-65` preview toggle that explicitly preserves the audit-pending preview disclosure). Build the public `/v/[matchId]` verification page in Daylight Concrete (`#F3F3EF`) displaying the cryptographic verification status alongside the collectible **Swiss Calibration Slip Satori PNG Rank Card** (`GET /api/og/rank-card?matchId=...`, `1200x630` and `1080x1080`) matching `docs/assets/mockup-rank-card-b2b.jpg`.

## Acceptance Criteria
- [ ] `packages/receipts` generates canonical JSON receipt (`match_id`, `arena`, `expected_hash`, `solve_ms`, `elo_delta`, `integrity_score`), signs with `Ed25519`, persists to `MATCH_RECEIPTS`, and rejects tampered payloads on verify.
- [ ] `/api/og/rank-card` renders crisp `1200x630` PNG via `vercel/satori` in `<200ms` locally featuring Display Elo, delta, Division/percentile, S1/S2/S3 stage split bars, and verification QR/link.
- [ ] `/v/[matchId]` lets visitors verify receipt authenticity live, copy the PNG/challenge URL in 1 click, and jump straight into `"Beat This Score"` in `<10s`.
- [ ] Any optional `ML-DSA-65` badge includes the mandatory preview disclosure verbatim.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/receipts test && pnpm --filter @skillduel/web test:og`
- **EXPECT:** `RECEIPTS_OG_PASSED`
