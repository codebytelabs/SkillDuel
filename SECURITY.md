# Security Policy

SkillDuel (`skillduel.xyz`) treats competitive integrity, cryptographic proof
verification, and candidate privacy as core engineering invariants.

## Responsible Disclosure

If you discover a security vulnerability, anti-cheat bypass, privacy leak, or
cryptographic issue in this repository or any SkillDuel service, please report
it privately before public disclosure.

- **Security Contact:** `security@skillduel.xyz`
- **Do Not:** Open public GitHub issues for exploitable vulnerabilities.
- **Include in Your Report:**
  - Clear description of the issue and affected surface, route, or package.
  - Minimal reproducible steps or proof-of-concept request/response payloads.
  - Potential impact assessment (rating tampering, answer leakage, privacy
    exposure, receipt forgery, auth bypass, etc.).
  - Your preferred contact email for coordination and credit.

### Response Targets
- **Acknowledgment:** Within 48 hours of receipt.
- **Initial Triage & Severity Rating:** Within 5 business days.
- **Fix & Coordinated Disclosure:** Prioritized by severity once reproduced.

### Safe Harbor & Rules of Engagement
Good-faith security research conducted privately against local instances or
explicitly authorized environments will not be met with legal action under the
terms of `LICENSE`. Please do not:
- Access, modify, or exfiltrate other users' personal data or replays.
- Run denial-of-service, credential-stuffing, or automated spam attacks.
- Perform social engineering against team members or users.
- Retain sensitive data after proof-of-concept verification.

## Supported Versions

| Track | Status | Security Fixes |
| :--- | :--- | :--- |
| Current V1 MVP (`feat/v1-mvp-local` / `main`) | Active development | Yes |
| Earlier snapshots / unmerged prototypes | Unsupported | No |

## Core Security & Privacy Invariants

All changes to SkillDuel must uphold the following invariants:

1. **Zero Client Score Trust**
   Browser WASM sandboxes (`PGlite`, client workers) deliver fast UX, but the
   server verifier always re-validates submitted queries, patches, verdicts,
   and canonical expected hashes before mutating OpenSkill / Display Elo
   ratings. Client-supplied fields such as `claimedPassed`, `claimedScore`,
   `correct`, or `roundScore` are ignored during settlement.

2. **Secret & Answer-Key Non-Disclosure**
   Server-rendered arena HTML, public API responses, and WebSocket room
   broadcasts must never leak secret grading fields (`expected_hash`,
   `reference_sql`, `reference_solution`, `artifact_hint`, `artifact_region`,
   or ground-truth labels) prior to verification.

3. **Telemetry Isolation (`#skillduel-arena-root`)**
   `rrweb` DOM telemetry attaches exclusively to the `#skillduel-arena-root`
   sandbox container with sensitive inputs masked. External browser tabs,
   account forms, and settings pages are never recorded. Casual B2C play never
   requires webcam or microphone proctoring.

4. **Strict Opt-In Privacy on `/scout`**
   SkillDuel Scout (`/scout`) exposes only candidates who explicitly enable
   `TALENT_PROFILES.open_to_intros = true`. Unopted users, emails, and private
   handles must never appear in Scout API payloads or SSR output. Identities
   remain pseudonymous (for example, `Candidate #9F4A`) until the candidate
   accepts a double-opt-in Scout Intro containing upfront compensation terms.

5. **Authoritative `Ed25519` Match Proof Receipts**
   Verified Duels generate immutable Match Proof Receipts signed server-side
   with standard `Ed25519` (RFC 8032, WebCrypto-compatible). Receipt verifiers
   must validate canonical hash integrity, algorithm allow-listing, and SPKI
   public-key signatures before displaying verified status.

6. **Optional `@zekko/pq-sdk` Hybrid `ML-DSA-65` Preview Policy**
   Where hybrid `Ed25519+ML-DSA-65-preview` signing is enabled, `Ed25519`
   remains the sole authoritative signature. Hybrid receipts must carry the
   mandatory disclosure text (`Developer Preview only; independent third-party
   cryptographic audit pending; not FIPS-validated.`), and verification rejects
   any hybrid receipt with a missing or altered disclosure.

7. **Fair Integrity Settlement & Zero False Bans**
   Integrity Score (`0.0` to `1.0`) combines `rrweb` telemetry, tab-blur
   events, paste bursts, and keystroke cadence. Matches scoring below `0.80`
   settle as `Unrated` without distorting opponent Elo or issuing automatic
   first-flag bans.

8. **Secrets & Local Artifact Hygiene**
   - Never commit `.env.local`, private signing keys, database dumps, or
     `.local-r2/` replay artifacts.
   - Always replace the development `BETTER_AUTH_SECRET` from
     `.env.local.example` with a high-entropy secret outside local dev.
   - Zero gambling mechanics: no player cash wagering or entry-fee pools.

---

Copyright (c) 2026 Vishnu M / Codebyte Labs. All Rights Reserved.
See `LICENSE` for proprietary access and confidentiality terms.
