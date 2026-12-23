# SkillDuel Domain Glossary

Canonical vocabulary for all product specs, tickets, code identifiers, and tests. Do not invent synonyms when an established term exists below.

- **Arena:** A themed 3-minute competitive skill category with a dedicated runtime and rating ladder (e.g., `bug-hunt`, `sql-speedrun`, `ai-vs-real`). Do not call it "course" or "quiz".
- **Duel:** A single timed competitive match (90 to 180 seconds) consisting of 1 to 3 deterministic Stages played 1v1 or in Daily Global mode.
- **Stage:** One discrete puzzle step inside a Duel with a deterministic expected output hash and independent timing measurement.
- **Ghost (Verified Ghost):** A previously recorded real human player timeline within `+/-150` Elo replayed live as a fallback opponent when live matchmaking exceeds 8 seconds. Never an unlabeled fake AI bot.
- **OpenSkill / Display Elo:** Underlying Bayesian rating tuple `(mu, sigma)` calculated via `philihp/openskill.js` and mapped to an integer Display Elo (starting at `1000`) and Division (`Bronze`, `Silver`, `Gold`, `Platinum`, `Master`, `Champion`).
- **Integrity Score:** Server-computed float (`0.0` to `1.0`) derived from `rrweb` DOM telemetry, tab-focus switches, paste bursts, and keystroke cadence. Matches below `0.80` settle as `Unrated`.
- **Match Proof Receipt:** Immutable JSON summary of a verified Duel (`match_id`, `arena`, `expected_hash`, `solve_ms`, `elo_delta`, `integrity_score`) signed server-side with `Ed25519` (plus optional `ML-DSA-65` preview).
- **Rank Card:** Shareable PNG image rendered via `vercel/satori` displaying a player's Arena, Display Elo, global percentile, and verification link.
- **Skill Reel:** A 30-second accelerated `rrweb` playback of a candidate's clean Duel performance viewable by B2B Scout organizations.
- **Scout Intro:** A double-opt-in recruiting invitation sent by a verified `B2B Org` to an opted-in `Talent Profile`, containing upfront role and compensation band.
- **Proctored Champion Gate:** A one-time 10-minute screen/webcam-monitored `E2B` microVM gauntlet that grants the `Proctored Verified` checkmark on a candidate's B2B Talent Profile.
