## Summary

<!-- Describe what this PR changes and why. Link the relevant issue or .scratch ticket. -->

## Affected Surfaces / Workspaces

- [ ] `apps/web`
- [ ] `apps/realtime`
- [ ] `packages/*`
- [ ] `docs/` or root governance files
- [ ] `.github/`

## Verification Checklist

### Domain & Copy Hygiene
- [ ] Exact canonical terminology from `GLOSSARY.md` is used (`Arena`, `Duel`, `Stage`, `Verified Ghost`, `OpenSkill`, `Integrity Score`, `Match Proof Receipt`, `Rank Card`, `Skill Reel`, `Scout Intro`)
- [ ] Zero em-dashes (`U+2014`) in user-facing copy, UI files, or documentation
- [ ] Zero legacy `.gg` domain references (canonical domain is `skillduel.xyz`)
- [ ] Zero invented stats, fake counters, or fabricated candidate facts

### Security, Privacy & Core Invariants
- [ ] Zero client score trust (server re-verifies outputs before mutating ratings)
- [ ] 8-second `Verified Ghost` fallback disclosure preserved (`is_ghost: true`)
- [ ] `rrweb` capture remains scoped strictly to `#skillduel-arena-root`
- [ ] `/scout` exposes only `TALENT_PROFILES.open_to_intros = true` (zero unopted/email leaks)
- [ ] No secrets, `.env.local`, private signing keys, or `.local-r2/` artifacts committed
- [ ] Mandatory `@zekko/pq-sdk` preview disclosure preserved where applicable (`Ed25519` authoritative)

### Automated Checks & Audits
- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes
- [ ] `node scripts/verify-local-mvp.mjs` passes (if web/realtime/db/sandbox changed)
- [ ] `node scripts/uat-validation.mjs` passes (if end-to-end user flows changed)
- [ ] `unslop-anything` web detector reports zero findings (if UI changed)
- [ ] `node scripts/verify-repo.mjs paper` and `node scripts/verify-repo.mjs scaffold` pass (if docs changed)
