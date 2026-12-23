# DESIGN.md - SkillDuel UI/UX Design System

**Visual World:** Swiss Chrono-Lab Telemetry (Teenage Engineering x F1 Pit-Wall x Chess Grandmaster Broadcast)
**Canonical Brand Tokens:** [BRAND.md](file:///Users/vishnuvardhanmedara/SkillDuel/BRAND.md) | [docs/tokens.css](file:///Users/vishnuvardhanmedara/SkillDuel/docs/tokens.css)
**Domain Vocabulary Source:** [GLOSSARY.md](file:///Users/vishnuvardhanmedara/SkillDuel/GLOSSARY.md)

---

## 1. Design Thesis (Premium-UI Gate)
1. **Subject, Audience & One Job:** SkillDuel (`skillduel.xyz`) converts visitors (developers, analysts, and daily brain-sport players) into a live 3-minute competitive duel in `<10s` with zero signup friction, while presenting replay-verified Elo proof to B2B hiring leaders.
2. **Dual Register:** **Persuade** (`/` landing, `/v/[match_id]` share verification) and **Operate** (`/arena/[slug]` 180s live duel, `/b2b/radar` Talent Radar).
3. **Color Strategy:** Committed Dual-Surface Minimalism. 5 measured roles (`Instrument Concrete #F3F3EF`, `Anodized Graphite #111215`, `Signal Orange #FF4D00`, `Precision Teal #0B7A55 / #14C58A`, `Titanium Gold #8F6812 / #E0B145`). Zero purple gradients, zero neon hacker green.
4. **Type Pairing:** `Bricolage Grotesque` (Display) + `IBM Plex Sans` (UI/B2B) + `JetBrains Mono` (strictly timers, code, Elo, hashes).
5. **Layout Concept:** Architectural 1px-ruled instrument workbenches and asymmetric 12-column editorial splits, replacing generic centered hero + 3-card icon-tile SaaS grids.
6. **Signature Element:** The **64px Live Split-Sector Telemetry Bar** (`S1 / S2 / S3` progress segments + mechanical `01:48.4` chronograph tick ruler + live opponent/Verified Ghost pips) paired with the collectible **Swiss Calibration Slip Satori Rank Card**.
7. **Anti-References:** HackerRank (HR exam dread), CodinGame (neon arcade toy), Generic AI SaaS (purple gradients, eyebrow pill kickers, fake hero stat counters, nested bordered cards).

---

## 2. Core Surface Blueprints

### 2.1 Landing Page (`/`) - Persuade Mode (Daylight Concrete `#F3F3EF`)
- **Reference Mockup:** [mockup-landing-hero.png](file:///Users/vishnuvardhanmedara/SkillDuel/docs/assets/mockup-landing-hero.png)
- **Above-the-Fold Discipline (1280x800):** Headline, 2-line subtitle, primary `Play Today's Duel` CTA, Arena segmented switcher (`Bug Hunt` | `SQL Speedrun` | `AI vs Real`), and interactive Live Arena Preview ALL visible without scrolling.
- **Zero-Signup Instant Play Rule:** Clicking `Play Today's Duel` routes straight into `/arena/daily` with an ephemeral guest session ID in `<300ms`. Account creation (`Better Auth`) is requested ONLY *after* the player sees their first verified Elo reveal and wants to save their Rank Card or enter Ranked 1v1.
- **Banned Patterns on `/`:** No eyebrow pill above headline, no fake user count ticker, no logo wall of unverified companies, no cookie/newsletter modal interrupting play.

### 2.2 Live 180s Duel Arena (`/arena/[slug]`) - Operate Mode (Anodized Graphite `#111215`)
- **Reference Mockup:** [mockup-live-arena.jpg](file:///Users/vishnuvardhanmedara/SkillDuel/docs/assets/mockup-live-arena.jpg)
- **Full-Viewport Lock (`100dvh`, zero body scroll on desktop):**
  - **Top 64px Split-Sector Telemetry HUD:**
    - Left: `YOU (1420 ELO)` + 3 horizontal stage pills (`S1` Precision Teal passed, `S2` Signal Orange active, `S3` hollow).
    - Center: `01:48.4` tabular monospace chronograph with calibrated micro-tick ruler below and `STAGE 2 / 3`. Clock turns Crimson Fault (`#FF5C5C`) under `00:15.0`.
    - Right: Opponent or `VERIFIED GHOST · 1435 ELO` milestone pips + `LIVE SYNC 24ms` status pill. Never exposes opponent code or queries.
  - **Main Split Workbench (`40% / 60%` desktop; tabbed swipe on mobile `<768px`):**
    - *Bug Hunt / SQL Speedrun*: Left pane houses Mission Brief, collapsible PostgreSQL/code schema tree, and Live Test Assertions list (`Passed 4ms` vs `Running`). Right pane houses Code/SQL Editor (top 60%) and Deterministic Result Grid (bottom 40%) anchored by a single 44px status footer (`PGLITE WASM · 19ms · 0 SERVER COST`, `INTEGRITY 0.98 · RRWEB ACTIVE`, and primary `SUBMIT STAGE [Cmd+Enter]` Signal Orange button).
    - *AI vs Real Forensics (Mobile-First Viral Wedge)*: Single-thumb centered high-resolution media stage (image/audio waveform/profile claim) with tactile bottom dual action bar (`REAL` vs `SYNTHETIC AI`) and tap-to-pin artifact coordinate mode on a crisp `12.0s` per-round tick bar (10 rounds = `120s` Duel).
- **8-Second Matchmaking Queue Overlay:** Transparent, calm inline waiting state (`Searching +/-150 Elo... 00:05.2`). At `00:08.0`, smoothly locks in a calibrated `Verified Ghost` without flashing an error or stall screen.
- **Disconnect Grace (`15s`):** Top-bar inline amber notice (`Reconnecting... 12s grace window`), preserving local WASM editor buffer in `sessionStorage` so refresh never wipes work.

### 2.3 Settlement, Satori Rank Card & Verification (`/v/[match_id]`)
- **Reference Mockup:** [mockup-rank-card-b2b.jpg](file:///Users/vishnuvardhanmedara/SkillDuel/docs/assets/mockup-rank-card-b2b.jpg)
- **Instant Post-Match Loop (Maximizing Rematch & Viral Share):**
  1. Primary Action (largest button): **`Rematch / Next Duel`** (Chess.com 1-click impulse loop).
  2. Secondary Viral Action: **`Copy Rank Card PNG`** + **`Challenge Link`** (zero-friction 1-tap clipboard copy of the `1200x630` Satori PNG + prefilled curiosity-gap text: *"Solved SQL Speedrun #42 in 1:44.1 (Elo 1842, Top 1.8%). Beat my splits: skillduel.xyz/v/9f4a"*).
  3. Pro Upsell Hook (non-intrusive): Inline 1-line diff preview (*"You lost 18.4s on Stage 2 vs Top 10% -> Unlock Replay Coach ($9/mo)"*).
- **Satori PNG Card Spec (`1200x630` OG & `1080x1080` Square):**
  - Anodized Graphite `#111215` slip with 1px micro-tick chronograph border + Signal Orange `#FF4D00` left calibration notch.
  - Displays: Arena & Daily ID (`BUG HUNT #042`), huge tabular Display Elo (`1842`), Precision Teal delta (`+34 ELO`), Division pill (`MASTER · TOP 1.8%`), 3 proportional stage-split bars (`S1 0:24.1 | S2 0:41.8 | S3 0:38.2`), and verifiable footer (`INTEGRITY 0.99 · ED25519 SIGNED · skillduel.xyz/v/9f4a` + QR code).
  - If `@zekko/pq-sdk` hybrid `ML-DSA-65` preview is enabled, displays explicit disclosure note: *"ML-DSA-65 Developer Preview (audit pending; Ed25519 authoritative)."*

### 2.4 B2B Verified Talent Radar (`/b2b/radar`) - Operate Mode (Daylight Concrete `#F3F3EF`)
- **Reference Mockup:** [mockup-rank-card-b2b.jpg](file:///Users/vishnuvardhanmedara/SkillDuel/docs/assets/mockup-rank-card-b2b.jpg)
- **Layout:** Clean architectural data table (NEVER card grids on desktop!) with URL-synced filter bar (`Arena`, `Min Elo >= 1750`, `Clean Matches >= 15`, `Proctored Verified`, `Comp Band`).
- **Privacy Guarantee:** Only candidates with `TALENT_PROFILES.open_to_intros = true` render. Identities remain pseudonymous (`Candidate #9F4A`) until the candidate accepts a double-opt-in **Scout Intro** containing transparent role + compensation band.
- **Right Inspection Drawer (420px):** Embedded 30-second accelerated `rrweb` **Skill Reel** timeline scrubber with stage pass markers (`0:00 -> 0:30`), expandable `Ed25519` Match Proof Receipt JSON inspector, and upfront comp-band Scout Intro composer.

---

## 3. Component & Accessibility Floor (Unslop-Anything + Impeccable)

| Requirement | Concrete Enforcement Rule |
| :--- | :--- |
| **Semantic HTML Controls** | Actions use `<button>`, navigation uses `<a href>`, dialogs use `<dialog>`. Zero clickable `<div>` or `<span>`. |
| **Keyboard & Focus** | Every control shows `2px solid var(--sd-accent-text)` `:focus-visible` ring. `Cmd+Enter` submits stages; `1`/`2` hotkeys trigger Real/AI verdicts; `Escape` closes drawers. |
| **Zero Layout Shift (CLS = 0)** | All timers, Elo counters, and latency readouts use `font-variant-numeric: tabular-nums` (`JetBrains Mono` / `IBM Plex Sans`) with fixed `ch` widths. |
| **Mobile & Zoom** | Full functionality at `375px` width with zero horizontal overflow; inputs `>=16px` to prevent iOS Safari focus zoom; pinch-zoom never disabled; clean at `200%` browser zoom. |
| **Complete UI States** | Every route implements explicit `loading` (skeleton/WASM boot progress), `empty`, `error` (plain cause + recovery action, never "Oops"), `offline`, and `unrated` (`integrity < 0.80`) states. |
| **Elevation & Borders** | Declare elevation ONCE per component: crisp `1px solid var(--sd-border)` hairline OR soft offset shadow on floating drawers - never both combined. Radii: `4px` inputs/buttons, `8px` panels, `12px` calibration slips, `9999px` compact status pills. |
| **Telemetry Privacy Scope** | `rrweb` attaches exclusively to `#skillduel-arena-root` with sensitive inputs masked. |
