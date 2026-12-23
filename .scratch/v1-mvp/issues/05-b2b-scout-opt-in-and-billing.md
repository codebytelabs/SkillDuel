# Ticket 05: Better Auth, Opt-In B2B Talent Radar & EP-Safe Billing Hooks

- **Status:** open
- **Type:** task
- **Blocked by:** 04

## Goal
Add `Better Auth` user & organization accounts, the candidate `"Open to Scout Intros"` toggle with 30-second Skill Reel playback, and EP-compliant billing/LOI readiness for B2C Pro (`$9/mo`) and B2B Scout (`$499/mo`).

## Deliverables
- `better-auth/better-auth` setup supporting GitHub/Google OAuth for players and Organization/RBAC seats for B2B hiring teams.
- Candidate `TALENT_PROFILES` settings page (opt-in toggle, minimum comp band, preferred roles, pinned 30s `rrweb` Skill Reels).
- B2B Talent Radar dashboard allowing filtered search by Arena, Display Elo, and verified clean match count + double-opt-in Scout Intro flow.
- Stripe `SetupIntent` card-verified LOI flow for early B2B validation (zero live revenue captured until Delaware C-Corp / EP clearance is confirmed) + Dodo Payments / Stripe checkout adapter ready for post-incorporation flip.

## Acceptance Criteria
- Unopted players NEVER appear in B2B Scout search results (verified by negative integration test).
- Recruiter can watch a 30-second accelerated `rrweb` Skill Reel and inspect the linked `Ed25519` Match Proof Receipt.
- Zero fabricated candidate attributes appear anywhere in Talent Profiles.
