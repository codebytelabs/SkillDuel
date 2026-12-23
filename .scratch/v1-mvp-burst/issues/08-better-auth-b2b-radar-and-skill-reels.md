# 08: Better Auth, Opt-In Talent Profiles, B2B Radar & 30s rrweb Skill Reels

- **Status:** ready-for-agent
- **Wave:** 2 (Parallel)
- **Blocked by:** `06: Anti-Cheat Telemetry (rrweb) & OpenSkill Bayesian Elo Settlement`, `04: Swiss Chrono-Lab Landing Hero & Live 180s Split-Sector Arena Shell UI`
- **Tier:** judgment
- **OWNS:** `packages/auth/**`, `apps/web/src/app/api/auth/**`, `apps/web/src/app/api/b2b/**`, `apps/web/src/app/b2b/**`, `apps/web/src/app/settings/**`

## What to build
Wire `better-auth/better-auth` with local email/password + seeded dev accounts (`player@local.dev`, `champion@local.dev`, `recruiter@local.dev`) plus GitHub/Google OAuth adapter hooks and Organization/RBAC seats. Build:
1. `/settings`: Candidate `TALENT_PROFILES` privacy controls (`open_to_intros` toggle defaulting `false`, minimum comp band, preferred roles, pinned 30s `rrweb` Skill Reels).
2. `/b2b/radar`: Daylight Concrete (`#F3F3EF`) architectural table matching `docs/assets/mockup-rank-card-b2b.jpg` with URL-synced filters (`Arena`, `Min Elo`, `Clean Matches`), right-side 30-second accelerated `rrweb` **Skill Reel** player drawer, inline `Ed25519` receipt verifier, double-opt-in **Scout Intro** composer with upfront comp band, and zero-charge Stripe `SetupIntent` / local mock LOI flow (strictly `$0` live charge until Delaware C-Corp / EP clearance).

## Acceptance Criteria
- [ ] Negative privacy integration test proves players with `open_to_intros = false` NEVER appear in `/api/b2b/radar` queries or HTML output.
- [ ] Recruiter can filter opted-in Champions, scrub a 30-second accelerated `rrweb` Skill Reel loaded from `.local-r2/`, inspect the verified `Ed25519` receipt, and dispatch a double-opt-in Scout Intro.
- [ ] Candidate sees upfront role + compensation band on `/settings` and can Accept or Decline the Scout Intro.
- [ ] Zero fabricated candidate attributes appear anywhere; B2B LOI records card-verified/mock intent with `$0` live capture.

## Runnable Gate
- **CHECK:** `pnpm --filter @skillduel/web test:b2b`
- **EXPECT:** `B2B_PRIVACY_TESTS_PASSED`
