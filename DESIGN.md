# DESIGN.md - SkillDuel UI/UX Design System

**Visual World:** Soft Arcade Studio (Juicy Pastel Platform + Embedded Traditional Dark IDE)
**Canonical Brand Tokens:** [BRAND.md](file:///Users/vishnuvardhanmedara/SkillDuel/BRAND.md) | [docs/tokens.css](file:///Users/vishnuvardhanmedara/SkillDuel/docs/tokens.css)
**Domain Vocabulary Source:** [GLOSSARY.md](file:///Users/vishnuvardhanmedara/SkillDuel/GLOSSARY.md)

---

## 1. Design Thesis (Premium-UI Gate)
1. **Subject, Audience & One Job:** SkillDuel (`skillduel.xyz`) converts visitors (developers, analysts, and daily brain-sport players) into a live 3-minute competitive duel in `<10s` with zero signup friction, while presenting replay-verified Elo proof to B2B hiring leaders.
2. **Dual Register:** **Persuade** (`/` landing, `/arena` picker, `/v/[match_id]` share verification) and **Operate** (`/arena/[slug]` 180s live duel with embedded `#16181D` dark IDE, `/b2b/radar` Talent Radar, `/settings`).
3. **Color Strategy:** Soft Arcade Studio palette. Warm Daylight Cloud (`#FAF8F5`) platform canvas paired with pastel arena cards (Sky `#EEF4FF`, Mint `#EBF9F2`, Peach `#FFF1EB`, Lavender `#F3F0FF`), arena-coded tactile action buttons (Cobalt `#2563EB`, Mint `#10B981`, Coral `#FF5A2C`), and an embedded traditional dark IDE (`#16181D`) for coding and SQL focus. Zero purple gradients, zero neon hacker green.
4. **Type Pairing:** `Outfit` (Display / Bold Headings) + `Plus Jakarta Sans` (UI / Body / B2B tables) + `JetBrains Mono` (strictly timers, code, Elo, hashes).
5. **Layout Concept:** Rounded `20px`/`24px` tactile cards on Daylight Cloud `#FAF8F5`, bottom-lipped `border-b-[2px]` / `border-b-[3px]` arcade buttons, and clean split-pane live workbenches embedding the dark `#16181D` editor naturally inside the bright studio shell.
6. **Signature Element:** The **Rounded Split-Sector Telemetry HUD** (`S1 / S2 / S3` emerald/coral pills + calibrated tabular chronograph) paired with the **24px Rounded Calibration Slip** (`Rematch` + `Copy Rank Card` + `skillduel.xyz` receipt share link).
7. **Anti-References:** HackerRank (HR exam dread), CodinGame (neon arcade clutter), Generic AI SaaS (purple gradients, eyebrow pill kickers, fake hero stat counters).

---

## 2. Core Surface Blueprints

### 2.1 Arena Picker (`/arena`) - Daylight Cloud `#FAF8F5`
- **Playable V1 Arenas (ordered left to right):**
  1. **SQL Speedrun** (Sky pastel `#EEF4FF`, Cobalt tactile button `#2563EB` w/ white ink `5.17:1 AA`).
  2. **Bug Hunt** (CENTER flagship, Mint pastel `#EBF9F2`, Mint tactile button `#10B981` w/ `#06130E` ink `7.48:1 AAA`).
  3. **AI vs Real Forensics** (Peach pastel `#FFF1EB`, Coral tactile button `#FF5A2C` w/ `#111214` ink `6.03:1 AA`).
- **Card Spec:** `rounded-[24px]` tactile cards with bottom lip border, `Outfit` bold titles, tabular duration/runtime metadata, primary `Enter Arena` CTA, and secondary `Instant Ghost` button.
- **Coming Next Strip:** Calm white `rounded-[24px]` container hosting 3 preview tiles (`System Architecture Crisis`, `Finance & DCF Sprint`, `AI Agent Debug`) with honest status labels (`In Design` / `Planned`). Zero fake waitlist counts.

### 2.2 Live 180s Duel Arena (`/arena/[slug]`) - Cloud Shell + Dark `#16181D` IDE
- **Full-Viewport Lock (`100dvh`, zero body scroll on desktop):**
  - **Top Split-Sector Telemetry HUD (`#FAF8F5`):**
    - Left: Rounded `Exit` button + `YOU (Elo)` + rounded stage pills (`S1` Emerald `#10B981` passed, `S2` Coral `#FF5A2C` active, `S3` white pending).
    - Center: Tabular monospace chronograph with rounded micro-tick ruler below and stage indicator. Clock turns Crimson `#C62828` under `00:15.0`.
    - Right: Opponent or `VERIFIED GHOST` Elo + milestone pills + rounded `LIVE` / `LOCAL RUN` status badge + mute toggle.
  - **Main Split Workbench (`38% / 62%` desktop; rounded segmented tabs on mobile `<768px`):**
    - *Left Mission Pane*: White `rounded-2xl` card with arena-pastel stage pill, mission prompt, schema tree (for SQL), and rounded assertion cards (`#EBF9F2` pass, `#FEF2F2` fail, `#FAF8F5` pending).
    - *Right Embedded Dark IDE*: Traditional low-glare `#16181D` rounded-2xl editor (`JetBrains Mono`, `#1C1F26` tab bar, dark `Run Query`/`Run Tests` trigger, `#111318` recessed result grid/console), anchored by a white `rounded-2xl` telemetry footer with `INTEGRITY`, `RRWEB ACTIVE`, and tactile arena-accented **`SUBMIT STAGE [Cmd+Enter]`** button.
    - *AI vs Real Forensics*: Peach `#FFF1EB` prompt header with `12.0s` timer bar, dark `#16181D` `rounded-[24px]` tap-to-pin image frame, and tactile dual bottom buttons (`REAL [1]` Mint vs `SYNTHETIC AI [2]` Coral).
- **8-Second Matchmaking Queue Overlay:** White `rounded-[24px]` card (`Searching +/-150 Elo...`). At `00:08.0`, auto-locks a disclosed `Verified Ghost` without stalling.
- **Disconnect Grace (`15s`):** Soft crimson alert banner preserving local editor buffer in `sessionStorage`.

### 2.3 Settlement, Calibration Slip & Verification (`/v/[match_id]`)
- **Overlay Spec:** `rounded-[24px]` white Calibration Slip with arena-colored top notch bar, tabular Elo display, emerald/crimson delta readout, Lavender `#F3F0FF` Verified Ghost disclosure, Integrity status card (`#EBF9F2` or `#FEF2F2`), and rounded emerald stage-split bars.
- **Actions:** Tactile `rounded-xl border-b-[3px]` **`Rematch`** primary button, **`Copy Rank Card`** secondary button, and **`Verify Receipt`** link (`skillduel.xyz/v/[match_id]`).
- **Disclosure Note:** If `@zekko/pq-sdk` hybrid `ML-DSA-65` preview is enabled, retain explicit audit-pending preview disclosure (`Ed25519` authoritative).

### 2.4 B2B Verified Talent Radar (`/b2b/radar`) & Settings (`/settings`)
- **Shell & Radii:** Daylight Cloud `#FAF8F5` ground, `rounded-[20px]` white cards/table frame, `rounded-xl border-b-[2px]` tactile buttons, Lavender/Mint/Coral pastel chips.
- **Privacy Guarantee:** Only candidates with `TALENT_PROFILES.open_to_intros = true` render. Identities remain pseudonymous (`Candidate #9F4A`) until the candidate accepts a double-opt-in **Scout Intro** containing upfront compensation band.
- **Compact Action & Drawer Alignment:** Row action button switches to compact `Scout Intro` when the right `390px` drawer is open at `1280px` (zero horizontal clipping). The dark `#16181D` Skill Reel theater header aligns cleanly with `reel?.arenaSlug ?? selectedCandidate.arenaSlug` and clears immediately on row switches.
- **Zero-Charge LOI Modal:** Local `SetupIntent` mock disclosing `$0.00` charged today.

---

## 3. Component & Accessibility Floor
| Requirement | Concrete Enforcement Rule |
| :--- | :--- |
| **Semantic HTML Controls** | Actions use `<button>`, navigation uses `<a href>`, dialogs use `<dialog>`. Zero clickable `<div>` or `<span>`. |
| **WCAG 2.1 Contrast** | Normal text `>= 4.5:1`. Mint `#10B981` and Coral `#FF5A2C` buttons use dark ink (`#06130E` / `#111214`); Cobalt `#2563EB` uses white ink (`#FFFFFF`). |
| **Keyboard & Focus** | Visible `:focus-visible` ring on every control. `Cmd+Enter` submits stages; `1`/`2` hotkeys trigger Real/AI verdicts; `Escape` closes drawers. |
| **Zero Layout Shift (CLS = 0)** | All timers, Elo counters, and latency readouts use `font-variant-numeric: tabular-nums` (`JetBrains Mono`). |
| **Mobile & Zoom** | Clean down to `375px` width with zero horizontal overflow; inputs `>=16px` on mobile to prevent iOS Safari zoom. |
| **Telemetry Privacy Scope** | `rrweb` attaches exclusively to `#skillduel-arena-root` with sensitive inputs masked. |
