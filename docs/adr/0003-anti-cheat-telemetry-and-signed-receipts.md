# ADR-0003: Anti-Cheat Telemetry (`rrweb`) and Cryptographically Signed Match Proof Receipts

- **Status:** Accepted
- **Date:** December 23, 2026

## Context
Up to 48% of remote technical candidates in 2026 are suspected of AI-assisted cheating, and over 60% bypass static tests undetected. However, forcing invasive webcam proctoring on casual B2C players kills viral consumer adoption. SkillDuel needs non-invasive integrity enforcement for everyday play plus verifiable trust for B2B recruiters.

## Decision
1. Capture lightweight, arena-scoped DOM interaction streams using **`rrweb-io/rrweb`** (MIT) alongside tab-focus transitions, paste-burst length, and keystroke cadence inside the browser sandbox.
2. Compute a server-side **`integrity_score` (`0.0` to `1.0`)** on every completed Duel. Scores `<0.80` settle as `Unrated` without banning on first offense; repeated flags require the Proctored Champion Gate.
3. Reuse the exact same `rrweb` stream to power **30-second B2B Skill Reels** for opted-in Talent Profiles (turning anti-cheat telemetry into a high-value recruiting feature).
4. Issue an immutable **`Match Proof Receipt`** signed server-side via standard `Ed25519` (with optional experimental hybrid `ML-DSA-65` verification via Codebyte Labs' `@zekko/pq-sdk`, explicitly preserving its audit-pending preview disclosure).

## Consequences
- **Positive:** Preserves zero-friction B2C gaming UX while giving B2B employers replay-backed proof that candidates solved real problems under time pressure.
- **Negative:** Requires strict privacy scoping (never record outside the Arena container; auto-purge replays at 90 days unless pinned by an opted-in candidate).
