# SkillDuel: Master Product & Technical Architecture Paper

**Version:** 1.0 (Build-Ready Master Specification)
**Date:** December 23, 2026
**Author / Studio:** Vishnu M · Codebyte Labs (`codebytelabs.com`)
**Target Repository:** `/Users/vishnuvardhanmedara/SkillDuel`
**Category:** Consumer Competitive Gaming (B2C) + Verified Talent & Recruiting Network (B2B)
**Core Thesis:** *"Chess.com and GeoGuessr for real-world skills: 3-minute live 1v1 Elo battles that consumers play for fun and share daily, powering the verified human-skill layer that replaces AI-broken resumes."*

---

## 1. Executive Vision & Product Description

**SkillDuel** is a real-time multiplayer competitive arena where anyone can jump into fast, 3-minute head-to-head battles across practical modern skills, earn a dynamically updated **Elo / OpenSkill rating** (Bronze to Champion), and share a verifiable **Rank Card** across X, LinkedIn, Reddit, and GitHub.

On the **front door (B2C)**, SkillDuel feels like a crisp, addictive daily brain-sport combining the ranked 1v1 thrill of **Chess.com**, the visual deduction rush of **GeoGuessr**, and the daily streak momentum of **Wordle / Duolingo**. Zero corporate exam vibe, zero 90-minute LeetCode homework, zero friction to enter your first match in under 10 seconds.

On the **back door (B2B)**, SkillDuel solves the biggest hiring crisis of 2026: **generative AI destroyed written resumes and static take-home coding tests**. Because Elo ratings on SkillDuel are earned across dozens of live, time-pressured, replay-recorded head-to-head duels with cryptographic match receipts, top-5% players who flip on a single **"Open to Scout Intros"** toggle become an un-fakeable, inbound talent pool that companies pay to recruit from and sponsor branded skill arenas around.

### One-Sentence Product Positioning
- **For Consumers (B2C):** Play 3-minute live 1v1 skill battles, climb global Elo divisions, challenge friends, and prove what you can actually do under pressure.
- **For Employers & Brands (B2B):** Stop sifting through 5,000 AI-generated resumes; scout opt-in Champion-tier players with replay-verified Elo proof or sponsor live weekend arenas.

---

## 2. The Problem

SkillDuel attacks a rare **two-sided structural market failure** created simultaneously by the 2025 to 2026 generative AI wave.

### 2.1 The B2B Hiring & Signal Collapse (Verified 2026 Crisis)
1. **Resumes are dead signal:** Automated apply bots and LLMs let every applicant output a keyword-perfect CV in 10 seconds. Recruiters drown in 10x application volume with near-zero signal differentiation.
2. **Legacy coding & skill tests are broken:** Industry data in 2026 shows up to **~48% of software engineering candidates** are flagged or suspected of AI-assisted cheating during remote technical assessments, and **over 60% of candidates using real-time AI copilots bypass traditional static tests (HackerRank, Codility, LeetCode-style prompts) undetected** [Rework 2026].
3. **Interview fatigue hurts elite talent:** Skilled engineers, analysts, designers, and operators hate spending 6 hours on unpaid take-home projects or robotic proctored exams just to get ghosted.
4. **Legacy marketplaces are stagnating:** Public FY2025 Form 10-K filings confirm slow growth and compressed multiples across legacy work/learning platforms: **Upwork (`UPWK`)** grew just `2.4%` YoY (`$787.8M` rev, `~0.7x` EV/Rev), **Fiverr (`FVRR`)** grew `10.1%` (`$430.9M` rev), and **Coursera (`COUR`)** grew `9.0%` (`$757.5M` rev). Static credentials and static gig profiles lost trust.

### 2.2 The B2C Passive-Scrolling & Status Gap
1. **Learning apps feel like chores:** Traditional upskilling platforms have brutal 30-day churn because watching videos or answering static quizzes carries zero social adrenaline, zero real-time rivalry, and zero public status.
2. **Competitive games waste real-world status:** Tens of millions of ambitious people play Chess.com (`10M` DAU), GeoGuessr (`100M+` accounts), and Wordle every day because 3-minute ranked games with shareable Elo ratings trigger deep intrinsic motivation. Yet a 1900 Chess Elo or Champion GeoGuessr badge does not unlock a `$180k` job offer, freelance clients, or professional reputation.
3. **No neutral, fun arena exists for modern skills:** Competitive programming (`Codeforces`, `CodinGame`) caters exclusively to algorithm hobbyists using archaic UIs. No modern consumer-grade multiplayer Elo arena spans **Debugging, SQL/Data, AI-vs-Real Forensics, System Architecture, Financial Modeling, and Market Prediction**.

---

## 3. The Solution

SkillDuel fuses **consumer competitive gaming** with **verifiable human-skill attestation** through five core design pillars:

1. **3-Minute Micro-Duel Format:** Every duel lasts 90 to 180 seconds. Fast enough to play on a coffee break, high-tempo enough that alt-tabbing to paste context into ChatGPT causes an automatic clock loss.
2. **Zero-Cold-Start Matchmaking (Live 1v1 + Daily Global + Ghost Replays):** On Day 1, if no live human within `+/-150` Elo matches within 8 seconds, the player seamlessly duels a **calibrated Ghost Recording** (a real recorded run from a human player of matching Elo) or enters the **Daily Global Arena** (same 3 puzzles for everyone worldwide, Wordle-style). Nobody ever stares at an empty matchmaking spinner.
3. **Zero-Cost In-Browser WASM Execution (`$0.0001/match`):** Instead of burning `$0.05/match` spinning up cloud Docker containers for every free B2C player, SkillDuel runs real PostgreSQL (`PGlite`), analytical SQL (`DuckDB-Wasm`), Python (`Pyodide`), and JS/TS sandboxes **directly inside the user's browser WASM worker**, while verifying deterministic outputs and replay hashes server-side. Heavy cloud microVMs (`E2B`) activate only for proctored Champion finals and sponsored B2B tournaments.
4. **Anti-Cheat Telemetry & Cryptographic Match Receipts:** Every duel records lightweight DOM/interaction event streams (`rrweb`), focus/blur transitions, paste-burst anomalies, and timing distributions. Clean matches receive a server-signed **Match Proof Receipt** (Ed25519 + optional post-quantum ML-DSA via Codebyte Labs' `@zekko/pq-sdk`).
5. **Opt-In Reverse Recruiting & Sponsored Arenas:** Players keep profiles pseudonymous by default. Reaching **Gold, Master, or Champion** unlocks an optional **"Open to Verified Scout Intros"** toggle. Companies browse anonymized live Elo + replay highlights and pay to unlock introductions or sponsor weekend `$5k`-prize branded arenas.

---

## 4. Market Demand, Timing & Potential

### 4.1 Why Now (Late 2026 / Early 2027 Inflection)
- **Gamified daily habit platforms print high-multiple cash:** **Duolingo (`DUOL`)** hit **`$1.038B` FY2025 revenue** (`+38.7%` YoY, `72.2%` gross margin, `$369.7M` FCF, `~$7.8B` market cap). **Roblox (`RBLX`)** hit **`$4.89B` FY2025 revenue** (`+35.8%` YoY, `$1.36B` FCF). **Chess.com** scaled to **250M+ members, 10M DAU, ~2M paying subscribers, and `$150M to $200M/yr`** (~88% subscriptions). **GeoGuessr** reached **100M+ registered accounts** (`~$15M to $30M+/yr` est.).
- **Verified human-expert networks hit `$20B` valuations:** **Mercor** surged to **`$2B` gross annualized run rate** and raised a **`$750M` Series D at a `$20B` valuation** in 2026 (Nvidia, Salesforce, Benchmark, General Catalyst) purely by identifying and supplying verified human domain experts.
- **Brutal Monte Carlo & Swarm Validation (Dec 23, 2026):** Across 7 original B2C+B2B candidates tested in a **10,000-trial Monte Carlo simulation** and a **150-agent × 5-round adversarial MiroFish-style swarm (300 runs)**, SkillDuel ranked **#1 overall** (`73.7` mean score, **`64.9%` #1 win rate**, `67.0%` Q1 2027 VC fundability, `39.2` Swarm Index, `45.5%` B2C adoption, `45.8%` VC YES, **`+0.13` net crowd sentiment**).

### 4.2 Dual-Engine Revenue Model & Bottom-Up Unit Economics

| Stream | Tier / Product | Price | Target Buyer | Margin Profile |
| :--- | :--- | :--- | :--- | :--- |
| **B2C Free** | Daily Challenge + 3 Ranked Duels/day + Shareable Rank Card | `$0` | Global students, devs, analysts, creators | Acquisition funnel (`$0.0001/match` WASM) |
| **B2C Pro** | Unlimited Ranked Duels, AI Replay Coach, Mistake Breakdown, Private Friend/College Rooms | **`$9/mo`** (or `$79/yr`) | Competitive learners & job seekers | `~88%` gross margin |
| **B2B Scout** | Verified Talent Radar (search opt-in Gold/Master/Champion Elo, watch 30s replay reels, 25 intro credits/mo) | **`$499/mo`** Starter / **`$1,499/mo`** Growth | Tech startups, scaleups, AI labs, quant/finance firms | `~92%` gross margin |
| **B2B Arenas** | Branded Weekend Skill Tournaments (custom company bug/architecture pack + leaderboard + hiring booth) | **`$2,500 to $10,000`** per event | Engineering brands, dev-tool companies, AI labs | `~85%` gross margin |

#### Exact Path to `$5k` MRR, `$1M` ARR, and `$100M+` ARR Ceiling
- **Path to `$5k` MRR (`$5,000/mo`):** Either **300 B2C Pro users (`$2,700`) + 5 B2B Scout teams @ `$499/mo` (`$2,495`) = `$5,195/mo`**, OR **556 B2C Pro subscribers** alone (`556 × $9 = $5,004/mo`).
- **Path to `$1M` ARR (`$83,334/mo`):** **4,000 B2C Pro subscribers (`$36,000/mo`) + 45 B2B Scout teams @ `$900/mo` blended (`$40,500/mo`) + 2 Sponsored Arenas/mo @ `$3,500` (`$7,000/mo`) = `$83,500/mo` (`$1.002M` ARR)**.
- **Path to `$100M+` ARR (`$1B+` Public Multiple Equivalent):** 350,000 B2C Pro subscribers (`$37.8M` ARR, ~17% of Chess.com's paid base) + 4,500 B2B Scout & Enterprise Assessment accounts @ `$1,200/mo` (`$64.8M` ARR) = **`$102.6M` ARR**. At the public gamified-platform multiple band (`Duolingo ~7.5x`, `Roblox ~9.5x` EV/Rev), `$100M` ARR supports a **`$750M to $1.0B+` Enterprise Value**.

---

## 5. How SkillDuel Works (End-to-End Journeys)

### 5.1 B2C Player Journey (Zero Friction, Under 10 Seconds to First Match)
1. **Instant Guest Entry:** User lands on `skillduel.xyz` (or clicks a friend's shared Rank Card on X/Reddit/LinkedIn). Zero forced signup wall. One tap on **"Play Today's 3-Min Duel"** or **"1v1 Ranked"** starts immediately.
2. **Arena Selection:** Choose from launch tracks (V1 launches with **3 killer arenas** to concentrate matchmaking liquidity: *Bug Hunt*, *SQL Speedrun*, and *AI vs Real Media Forensics*).
3. **3-Minute Live Duel:**
   - Countdown `3-2-1-GO`. Split progress header shows opponent's live milestone pips (e.g., *"Opponent solved Stage 1 of 3"*) for instant Chess/GeoGuessr adrenaline without leaking their answer.
   - Player interacts directly with a live visual/sandbox workspace (click the root-cause line in a crashing production trace, write a Postgres query against `PGlite`, or flag synthetic artifacts across 6 rapid media clips).
4. **Settlement & Elo Reveal:** Server verifies deterministic result + anti-cheat integrity score in `<300ms`, recalculates Bayesian **OpenSkill (`mu`, `sigma`)** mapped to an intuitive **Elo display rating (e.g., `1420 -> 1456, +36`)**, and animates division progress (`Bronze -> Silver -> Gold -> Master -> Champion`).
5. **Viral Share Artifact:** One click generates a crisp **Satori PNG Rank Card** + duel replay link (*"Beat my 1456 Elo on Today's Bug Hunt #42"*) engineered for X, LinkedIn, Discord, and Reddit sharing.
6. **Post-Match Replay Coach:** Optional 15-second visual diff showing *"Where you lost 18 seconds vs your opponent"* (Pro upsell hook).

### 5.2 Day-1 Cold-Start Elimination ("Ghost Engine")
New multiplayer apps normally die when two players cannot find each other at 3 AM. SkillDuel solves this structurally:
- **Mode A (Daily Global Duel):** Every player plays the exact same 3 curated scenarios today. Instant percentile rank against everyone worldwide (Wordle mechanic).
- **Mode B (Live 1v1 + Seamless Ghost Fallback):** Matchmaker searches live WebSocket queues for `8 seconds`. If no human opponent within `+/-150` rating is online, it pairs the player against a **Ghost Match** (a real recorded human timeline from our database at the exact same Elo band, transparently tagged as `Verified Ghost` after the match). Elo updates smoothly using calibrated puzzle difficulty + ghost benchmark.

### 5.3 B2B Recruiter & Sponsor Journey
1. **Browse Verified Leaderboards:** Hiring managers filter by Arena (`SQL Speedrun`, `Bug Hunt`, `System Design`), minimum verified Elo (`>=1700 Master`), minimum clean matches (`>=15`), location/remote preference, and `"Open to Intros"`.
2. **Watch 30-Second Skill Reels:** Instead of reading an AI-written PDF resume, recruiters scrub a sped-up `rrweb` replay of how the candidate actually diagnosed a production Postgres deadlock in 112 seconds, plus their cryptographic Match Proof Receipts.
3. **Double-Opt-In Intro:** Recruiter sends a structured role + salary-band invite (using 1 credit). Candidate sees transparent comp upfront and clicks Accept/Decline.
4. **Sponsored Weekend Arenas:** Companies submit a realistic anonymized engineering/data challenge; SkillDuel's **Challenge Authoring Agent** turns it into a calibrated 3-minute weekend tournament with `$2k to $5k` prizes, drawing thousands of targeted participants organically.

---

## 6. Features & Functionalities

### 6.1 Six Flagship Arenas (Phased Rollout)

| Phase | Arena | 3-Minute Gameplay Mechanic | Execution Runtime | B2C Appeal | B2B Buyer |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **V1 (Wk 1-3)** | **Bug Hunt** | Fix 3 escalating broken web/API/backend snippets with live failing tests | Browser JS/TS Worker + `Pyodide` WASM | Huge dev/CS viral hook | Tech startups, dev tools |
| **V1 (Wk 1-3)** | **SQL & Data Speedrun** | Query real messy e-com/fintech tables to answer 3 timed business questions | **`PGlite` (Postgres WASM)** + `DuckDB-Wasm` | Data/eng/student staple | Data teams, fintech, analytics |
| **V1 (Wk 1-3)** | **AI vs Real Forensics** | Rapid-fire 12-second rounds: spot AI-generated images, audio clips, deepfake profiles, or hallucinated claims | Pure edge CDN media + deterministic click targets | **Massive universal B2C viral appeal** (anyone can play!) | Trust/safety, media, marketing, fraud teams |
| **V2 (Mo 2)** | **System Architecture Crisis** | Live outage simulator: pick bottleneck fixes & topology changes on an interactive node graph under traffic spikes | Deterministic graph/queue simulator in browser | Senior engineers & cloud fans | Cloud/infra/SRE hiring |
| **V2 (Mo 3)** | **Finance & Spreadsheet Sprint** | Fix broken DCF/unit-economics formulas & spot accounting traps in a live web grid | Client formula engine (`HyperFormula` / JS) | Finance students, analysts, founders | PE/VC, fintech, FP&A teams |
| **V3 (Mo 4+)** | **Live Market & Product Calls** | 3-minute rapid macro/chart regime reading or product-metrics root-cause diagnosis | Historical anonymized replay datasets | Traders, PMs, indie founders | Quant, growth, product teams |

### 6.2 Core Platform Features
- **Ranked Ladders & Seasonal Resets:** 90-day seasons (`Season 1`, `Season 2`) with decay protection, division badges (`Bronze`, `Silver`, `Gold`, `Platinum`, `Master`, `Champion`), and country/university/company sub-leaderboards.
- **Private Friend & College Rooms:** 1-click invite link (`skillduel.xyz/room/x9k2`) for 2 to 32 players (classroom, Discord server, or team offsite bracket).
- **Skill Profile & Embeddable Badge:** Public URL (`skillduel.xyz/u/vishnu`) + live SVG badge embeddable in GitHub READMEs, portfolios, and LinkedIn (`Elo 1840 · Top 1.8% Bug Hunt · 42 Verified Matches`).
- **Cryptographic Proof Receipts:** Every ranked match outputs a downloadable JSON receipt signed server-side (`Ed25519`, with optional `ML-DSA-65` hybrid verification reusing Codebyte Labs' `@zekko/pq-sdk` disclosure-compliant preview).
- **Proctored Champion Verification (B2B Gate):** Players aiming for the **"Verified Proctored"** hiring checkmark complete one 10-minute webcam/screen-recorded Championship Gauntlet (running inside an isolated `E2B` microVM) to defeat second-monitor cheating for top-tier recruiting guarantees.

---

## 7. Why It Is Exciting, Anticipated & Frontier-LLM-Proof

1. **Frontier LLMs make SkillDuel MORE valuable, not obsolete:** Every time OpenAI, Anthropic, or Google ships a smarter model, resumes and static take-home tests become *even less trustworthy*, driving more B2B recruiting budget toward live, replay-verified Elo platforms.
2. **Human-vs-Human status cannot be replicated by a single-player chatbot:** Chess engines beat humans 25 years ago (`Deep Blue`, `Stockfish`), yet **Chess.com grew to 250M+ users and `$150M to $200M/yr`** *after* AI mastered chess. People do not stop competing because AI exists; they want a fair, anti-cheat ladder against other humans.
3. **Built-in viral sharing loop (zero cold-calling):** Just like Wordle grids and GeoGuessr Duel clips, every finished 3-minute match outputs a visually sharp Rank Card and "Challenge my score" link engineered for X, Reddit, Hacker News, Discord, and LinkedIn.
4. **Compounds Codebyte Labs' exact unfair assets:**
   - Evolves `JobsAutopilot.co`'s career/eval mission (*"resumes are broken -> prove real skill"*).
   - Reuses `Humanizer.Ninja`'s AI-pattern detection insights inside the **AI vs Real Forensics** arena.
   - Reuses `Zekko`'s cryptographic signing rigor for tamper-evident Match Proof Receipts (keeping mandatory Zekko audit-pending disclosures strictly intact).
   - Leverages Vishnu's 17-year SQL/Postgres/infra depth for authentic, high-craft Bug Hunt and SQL Speedrun puzzles.

---

## 8. Technical Architecture & Mermaid Blueprints

### 8.1 High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Browser & Mobile Client (Next.js 15 + Tailwind v4)"]
        UI["Arena UI & Match HUD"]
        WASM["Local WASM Sandboxes (PGlite / DuckDB-Wasm / Pyodide / JS Worker)"]
        REC["Telemetry Recorder (rrweb + Cadence/Focus Probes)"]
        UI --> WASM
        UI --> REC
    end

    subgraph Realtime["Real-Time Multiplayer Layer"]
        COL["Colyseus Game Server (WebSocket Rooms & Timers)"]
        MM["Matchmaker & Ghost Fallback Queue (Redis / Valkey)"]
        COL <--> MM
    end

    subgraph Core["Verification, Rating & Trust Core"]
        VER["Deterministic Verifier & Hash Checker"]
        ELO["OpenSkill Rating Engine (Weng-Lin mu/sigma)"]
        AC["Anti-Cheat Scoring Engine"]
        SIGN["Proof Receipt Signer (Ed25519 / optional ML-DSA)"]
        CARD["Rank Card Renderer (Vercel Satori OG PNG)"]
        E2B["E2B Firecracker MicroVMs (Champion Finals Only)"]
    end

    subgraph Agents["Autonomous Content & Intelligence Agents"]
        AUTH["Challenge Authoring Agent"]
        CAL["Adversarial Calibrator & Promptfoo Gate"]
        COACH["Post-Match Replay Coach Agent"]
        SCOUT["B2B Talent Radar & Matching Agent"]
    end

    subgraph Data["Data & Platform Storage"]
        PG[("PostgreSQL (Users, Matches, Elo, B2B Orgs)")]
        OBJ[("Cloudflare R2 / S3 (rrweb Replays, Media, Receipts)")]
        AUTHN["Better Auth (OAuth, Orgs, B2B SSO)"]
        PAY["Billing (Stripe / Dodo Payments)"]
    end

    UI <-->|"WSS Low-Latency State"| COL
    REC -->|"Signed Event Chunks"| AC
    COL --> VER
    VER --> E2B
    VER --> AC
    AC --> ELO
    ELO --> SIGN
    ELO --> PG
    SIGN --> OBJ
    ELO --> CARD
    AUTH --> CAL
    CAL --> PG
    OBJ --> COACH
    PG --> SCOUT
    UI --> AUTHN
    UI --> PAY
```

### 8.2 Real-Time 3-Minute 1v1 Duel & Anti-Cheat Settlement Sequence

```mermaid
sequenceDiagram
    participant P1 as Player 1 (Browser + WASM)
    participant MM as Matchmaker (Redis + Colyseus)
    participant P2 as Player 2 (Live Human or Ghost)
    participant VER as Deterministic Verifier
    participant AC as Anti-Cheat Engine
    participant DB as Postgres + OpenSkill + Signer

    P1->>MM: Join Queue (Arena=SQL, Rating=1420)
    alt Live Opponent Found within 8s
        MM->>P1: Room Token + Seeded Puzzle Bundle (Encrypted)
        MM->>P2: Room Token + Same Puzzle Bundle
    else No Live Match within 8s
        MM->>P1: Room Token + Calibrated Ghost Timeline (Elo ~1420)
    end

    Note over P1,P2: 180-Second Authoritative Server Clock Starts
    loop Every Stage (1 to 3)
        P1->>P1: Run SQL in local PGlite WASM (<30ms)
        P1->>MM: Submit Solution + Stage Timing + rrweb Chunk
        MM->>VER: Validate Output Hash vs Canonical Expected Set
        VER-->>MM: Pass/Fail + Execution Score
        MM-->>P2: Broadcast Opponent Stage Pip (No Solution Leak)
    end

    Note over MM,DB: Match Ends (All Stages Solved or Clock = 0)
    MM->>AC: Analyze Focus Loss, Paste Bursts, Cadence, Replay Integrity
    AC-->>MM: Integrity Score (0.0 to 1.0) + Flags
    alt Integrity >= 0.80
        MM->>DB: Update OpenSkill (mu, sigma) -> New Elo + Division
        DB->>DB: Sign Match Proof Receipt (Ed25519) + Archive Replay to R2
        DB-->>P1: Final Score, Elo Delta, Satori Rank Card URL
    else Integrity < 0.80 (Suspected AI Copy-Paste)
        MM->>DB: Flag Match Unrated / Shadow-Queue for Review
        DB-->>P1: Match Recorded (Unrated - Integrity Review Triggered)
    end
```

### 8.3 Autonomous Multi-Agent Challenge Factory & Anti-Leak Pipeline

```mermaid
flowchart LR
    SEED["Real-World Seed Patterns (Postmortems, SQL Cases, Synthetic Media)"] --> GEN["Challenge Authoring Agent"]
    GEN --> DET["Deterministic Sandbox Runner (PGlite / Pyodide / Unit Tests)"]
    DET -->|"Fails Determinism"| GEN
    DET -->|"Passes 100% Tests"| ADV["Adversarial Calibrator (Promptfoo + Frontier LLM Time-Attack)"]
    ADV -->|"Solved by LLM in <15s via Copy-Paste"| REJ["Reject / Increase Visual & Interactive Friction"]
    REJ --> GEN
    ADV -->|"Human-Solvable in 60-150s & Copy-Paste Resistant"| REV["Human/Curator Spot Check & Difficulty Tagging"]
    REV --> LIVE["Live Puzzle Vault (Rotated Weekly + Leak-Monitored)"]
    LIVE --> LEAK["Bot-Leak Monitor (Flags Abnormal Solve-Time Collapse)"]
    LEAK -->|"Retire Compromised Puzzle"| LIVE
```

### 8.4 Core Database Schema (PostgreSQL + Redis)

```mermaid
erDiagram
    USERS ||--o{ ARENA_RATINGS : has
    USERS ||--o{ MATCH_PARTICIPANTS : plays
    USERS ||--o| TALENT_PROFILES : enables
    ARENAS ||--o{ PUZZLES : contains
    ARENAS ||--o{ ARENA_RATINGS : tracks
    ARENAS ||--o{ MATCHES : hosts
    MATCHES ||--|{ MATCH_PARTICIPANTS : includes
    MATCHES ||--o| MATCH_RECEIPTS : generates
    B2B_ORGS ||--o{ SCOUT_INTROS : sends
    TALENT_PROFILES ||--o{ SCOUT_INTROS : receives

    USERS {
        uuid id PK
        string handle UK
        string email UK
        string plan_tier
        timestamp created_at
    }
    ARENAS {
        string slug PK
        string title
        string runtime_type
        int duration_sec
        boolean active
    }
    PUZZLES {
        uuid id PK
        string arena_slug FK
        int difficulty_band
        jsonb payload_encrypted
        string expected_hash
        boolean retired
    }
    ARENA_RATINGS {
        uuid user_id PK,FK
        string arena_slug PK,FK
        float mu
        float sigma
        int display_elo
        string division
        int verified_matches
    }
    MATCHES {
        uuid id PK
        string arena_slug FK
        string mode
        timestamp started_at
        timestamp ended_at
        string status
    }
    MATCH_PARTICIPANTS {
        uuid match_id PK,FK
        uuid user_id PK,FK
        boolean is_ghost
        int raw_score
        int solve_ms
        float integrity_score
        string replay_r2_key
    }
    MATCH_RECEIPTS {
        uuid match_id PK,FK
        string receipt_hash
        string signature_alg
        text signature_b64
        timestamp signed_at
    }
    TALENT_PROFILES {
        uuid user_id PK,FK
        boolean open_to_intros
        string min_comp_band
        string preferred_roles
        boolean proctored_verified
    }
    B2B_ORGS {
        uuid id PK
        string name
        string plan_tier
        int intro_credits
    }
    SCOUT_INTROS {
        uuid id PK
        uuid org_id FK
        uuid candidate_user_id FK
        string status
        jsonb offer_summary
    }
```

---

## 9. Core Modules & Autonomous Agents Specification

### 9.1 Core Platform Modules

| Module | Responsibility | Key Invariants & Latency Budget |
| :--- | :--- | :--- |
| **Matchmaker & Ghost Fallback (`apps/realtime/matchmaker`)** | Redis sorted-set queue grouped by `(arena, rating_band)`. Pairs live players within `+/-150` Elo in `<8s`; seamlessly injects a calibrated human Ghost Timeline if timeout hits. | Zero empty-room stalls; never pairs the same two users twice within 30 minutes; server-authoritative match start timestamp. |
| **Colyseus Arena Room (`apps/realtime/rooms`)** | Manages live WebSocket room state, 180-second authoritative countdown, encrypted stage delivery, live opponent milestone pips, and disconnect grace (`15s` reconnect window). | `<50ms` state sync; server never broadcasts raw solution strings to opponent clients. |
| **Browser WASM Sandbox Runner (`packages/sandbox-wasm`)** | Executes SQL (`PGlite` / `DuckDB-Wasm`), Python (`Pyodide`), and JS/TS inside isolated Web Workers with zero network access and hard `2,000ms` execution watchdogs. | Zero server compute cost for 98% of matches; deterministic seeded datasets; memory capped at `128 MB` per worker. |
| **Deterministic Verifier & Receipt Signer (`services/verifier`)** | Re-validates submitted answers / query outputs / patch diffs against canonical expected hashes on the server, invokes `E2B` microVMs only for proctored Champion finals, and signs Match Proof Receipts (`Ed25519` + optional `@zekko/pq-sdk` ML-DSA preview). | Client scores are **never trusted**; 100% deterministic server re-verification before any Elo mutation. |
| **OpenSkill Rating Engine (`packages/rating`)** | Computes Bayesian Weng-Lin skill updates (`mu`, `sigma`) via `openskill.js`, maps to consumer-friendly Elo (`1000` start, `Bronze` to `Champion`), and applies seasonal soft-resets. | Monotonic rating consistency; unrated matches (`integrity < 0.80`) never distort opponent or global ratings. |
| **Anti-Cheat Telemetry Analyzer (`services/anticheat`)** | Ingests `rrweb` DOM deltas + focus/blur counts + clipboard paste velocity + inter-keystroke variance to compute an `integrity_score (0.0 to 1.0)`. | Hard rule: zero false bans on first flag; suspicious runs drop to `unrated` + shadow-queue review; repeated flags trigger proctored verification gate. |
| **Viral Rank Card Renderer (`apps/web/api/og`)** | Generates dynamic `1200x630` and `1080x1080` PNG Rank Cards via `vercel/satori` displaying Elo, percentile, arena badge, and verification QR/hash. | `<200ms` edge-cached PNG render; immutable per-match share URL. |

### 9.2 Autonomous AI Agents (Offline & Async: Never Blocking Live Match Latency)

| Agent | Role & Trigger | Tools / OSS Engine | Strict Invariant |
| :--- | :--- | :--- | :--- |
| **1. Challenge Authoring Agent** | Weekly cron or B2B sponsor brief -> drafts fresh 3-stage Bug Hunt, SQL Speedrun, Architecture, and AI-vs-Real puzzles from real anonymized incident archetypes. | TypeScript agent workflow + JSON Schema strict outputs | Never publishes directly to live vault; every draft must enter the Calibrator Gate. |
| **2. Adversarial Calibrator Agent** | Runs every draft puzzle through (a) deterministic unit tests in `PGlite`/`Pyodide` and (b) a **copy-paste LLM time-attack** via `Promptfoo` to verify whether naive copy-pasting into GPT/Claude solves it too fast. | **`promptfoo/promptfoo`** + local WASM test runner | Rejects any puzzle that fails determinism OR can be trivially solved via raw text paste in `<20s`. |
| **3. Bot-Leak & Cheat-Pattern Agent** | Nightly batch scan over match telemetry detecting sudden puzzle solve-time collapse (indicating leaked answers on Reddit/Discord) and multi-account Elo boosting rings. | DuckDB / SQL anomaly queries + statistical Z-score checks | Auto-retires leaked puzzles (`retired = true`) and flags collusion graphs for review. |
| **4. Post-Match Replay Coach Agent** | Triggered on demand by B2C Pro players -> analyzes their `rrweb` timeline + wrong attempts vs top-10% winning timelines to produce a crisp 3-bullet time-saved breakdown. | Structured timeline diff + fast LLM summary | Grounded strictly in recorded stage timestamps and diffs (zero invented mistakes). |
| **5. B2B Talent Matching Agent** | Matches an employer's technical job rubric against opt-in `TALENT_PROFILES` + verified arena Elo + replay metrics to surface the top 10 verified candidates with replay timestamps. | SQL vector/filter ranking + deterministic Elo thresholds | Never fabricates candidate skills (directly inherits `JobsAutopilot.co` `0.0%` fabrication rule). |

---

## 10. Open-Source Building Blocks Matrix (Verified Dec 23, 2026)

Every building block below was verified for active maintenance and commercial-friendly licensing (`MIT`, `Apache-2.0`, or `MPL-2.0`, with zero restrictive GPL/AGPL lock-in in the core stack).

| Module / Agent | Chosen Open-Source Project | GitHub Repo | Verified Stars (Dec 2026) | License | Why Chosen Over Alternatives |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Multiplayer Room Server** | **Colyseus** | [`colyseus/colyseus`](https://github.com/colyseus/colyseus) | `7,704` | `MIT` | Pure TypeScript matches Next.js monorepo; sub-50ms WebSocket state sync; fastest solo V1 velocity. |
| **Scale-Up Game Backend** *(Phase 2)* | **Nakama** | [`heroiclabs/nakama`](https://github.com/heroiclabs/nakama) | `13,931` | `Apache-2.0` | Go server with built-in tournaments, guilds, wallets, and matchmaking when scaling past 50k+ concurrent players. |
| **Bayesian Skill Rating** | **OpenSkill.js** | [`philihp/openskill.js`](https://github.com/philihp/openskill.js) | `263` | `MIT` | Patent-free Weng-Lin rating (superior to basic Elo for uncertainty `sigma`, 1v1, and future team arenas); pushed Dec 2026. |
| **In-Browser Postgres Arena** | **PGlite** | [`electric-sql/pglite`](https://github.com/electric-sql/pglite) | `16,477` | `Apache-2.0` | Real PostgreSQL compiled to WASM inside browser Web Workers; `$0` cloud compute per SQL match; pushed Dec 23, 2026. |
| **In-Browser Analytics SQL** | **DuckDB-Wasm** | [`duckdb/duckdb-wasm`](https://github.com/duckdb/duckdb-wasm) | Mature OSS | `MIT` | Sub-20ms Parquet/CSV analytical queries in-browser for Finance & Data Speedrun arenas. |
| **In-Browser Python Arena** | **Pyodide** | [`pyodide/pyodide`](https://github.com/pyodide/pyodide) | Mature OSS | `MPL-2.0` | Runs Python debugging & data puzzles client-side with zero server container cost. |
| **Proctored Heavy Sandboxes** | **E2B** | [`e2b-dev/E2B`](https://github.com/e2b-dev/E2B) | `15,341` | `Apache-2.0` | Firecracker microVMs reserved strictly for Champion proctored finals and B2B custom backend arenas; pushed Dec 22, 2026. |
| **Replay & Anti-Cheat Capture** | **rrweb** | [`rrweb-io/rrweb`](https://github.com/rrweb-io/rrweb) | `20,573` | `MIT` | Lightweight DOM event stream powering both anti-cheat review and 30-second B2B recruiter Skill Reels; pushed Dec 22, 2026. |
| **Auth, Orgs & B2B SSO** | **Better Auth** | [`better-auth/better-auth`](https://github.com/better-auth/better-auth) | `31,187` | `MIT` | Self-hosted TypeScript auth with OAuth, organizations, RBAC, and Stripe plugins; zero per-MAU vendor tax; pushed Dec 23, 2026. |
| **Challenge Calibration & Evals** | **Promptfoo** | [`promptfoo/promptfoo`](https://github.com/promptfoo/promptfoo) | `28,761` | `MIT` | Automates adversarial LLM copy-paste resistance testing before any puzzle enters the live vault; pushed Dec 23, 2026. |
| **Viral Rank Card PNGs** | **Vercel Satori** | [`vercel/satori`](https://github.com/vercel/satori) | `14,317` | `MPL-2.0` | Converts JSX/CSS into crisp OG Rank Cards on the edge in `<200ms`; pushed Dec 18, 2026. |
| **Proof Signing** | **WebCrypto Ed25519** (+ optional `@zekko/pq-sdk`) | Native WebCrypto / [`codebytelabs/Zekko`](https://github.com/codebytelabs/Zekko) | Native / Internal | `MIT OR Apache-2.0` | Production Match Proof Receipts use standard Ed25519; optional hybrid ML-DSA-65 preview clearly carries Zekko's mandatory audit-pending disclosure. |

---

## 11. Anti-Cheat Threat Model, Unit Cost Economics & Legal Guardrails

### 11.1 Four-Layer Anti-Cheat Architecture (Why AI Copilots Cannot Easily Ruin SkillDuel)
1. **Clock & Interaction Design (Primary Defense):** 90 to 180 second interactive rounds using live clickable logs, visual media forensics, broken interactive UIs, and multi-table `PGlite` schemas. A human who reads a visual trace and clicks the bug in 22 seconds beats a cheater trying to screenshot, upload to an LLM, wait 14 seconds for tokens, and type the fix.
2. **Behavioral Telemetry (`rrweb` + Event Probes):** Detects sudden tab-blur followed by 150-char single-frame paste bursts, unnatural zero-hesitation keystroke uniformity, and DevTools tampering.
3. **Statistical Rating Integrity:** Sudden 400-Elo jump accompanied by abnormal solve-time curves automatically triggers shadow-unrated review instead of corrupting leaderboards.
4. **Proctored Champion Gate (For B2B Hiring):** B2C casual/ranked play stays zero-friction (no creepy webcam spyware for casual gamers!). Only players opting into **"Verified Proctored"** B2B recruiter intros complete a single 10-minute proctored Championship Gauntlet.

### 11.2 Infrastructure Unit Cost Economics (WASM-First Advantage)

| Component | Traditional Cloud VM Platform (e.g., HackerRank/Docker) | SkillDuel WASM-First Architecture |
| :--- | :--- | :--- |
| **Compute per 3-Min Match** | `~$0.03 to $0.08` (container spin-up + idle buffer) | **`~$0.0001`** (client WASM + lightweight Colyseus WS state) |
| **Cost for 100,000 Free B2C Matches/mo** | `$3,000 to $8,000/mo` (kills solo founder before revenue) | **`<$50/mo`** (1 Colyseus node + Neon Postgres + Cloudflare R2) |
| **Proctored B2B Finals (`E2B` MicroVM)** | Included in `$499+` B2B plan | `~$0.04/session` (funded 100% by B2B Scout/Sponsor revenue) |

### 11.3 Legal, Compliance & Founder Guardrails
- **Zero Gambling / Cash-Wagering Risk:** Players **never** wager cash against each other in V1/V2. B2C revenue is strictly flat SaaS subscription (`$9/mo` Pro), and sponsored tournaments are skill-based promotional prizes funded by B2B sponsors (not entry-fee gambling pools).
- **Privacy & Data Minimization:** `rrweb` records only the sandbox arena DOM container (never external tabs or private inputs); replays auto-purge after 90 days unless pinned by an opted-in `TALENT_PROFILE`.
- **Mandatory Codebyte Labs Truth Disclosures:** If `@zekko/pq-sdk` hybrid ML-DSA signing is exposed as an experimental badge option, preserve the mandatory notice: *Developer Preview only; independent third-party cryptographic audit pending; not FIPS-validated.*
- **Singapore EP & Delaware C-Corp Sequencing:** Validate V1 free + zero-charge Stripe `SetupIntent` B2B LOIs first; confirm Singapore Employment Pass terms before capturing live commercial payouts; incorporate as a **Delaware C-Corp** upon fellowship acceptance (SPC, EF "The Bridge" SF, Iterative SF, Collide Catalyst, or YC S27).

---

## 12. 30-Day Validation & V1 Build Roadmap

See actionable tracer-bullet tickets under [`.scratch/v1-mvp/issues/`](file:///Users/vishnuvardhanmedara/SkillDuel/.scratch/v1-mvp/issues/01-matchmaking-and-ghost-engine.md).

| Week | Milestone | Concrete Ship Deliverable | Numeric Pass / Kill Gate |
| :--- | :--- | :--- | :--- |
| **Week 1 (Dec 24 to Dec 30)** | **Viral Smoke Test (No Full Auth Needed)** | Ship playable **Daily 3-Min Challenge** with 2 arenas (*AI vs Real Forensics* + *SQL/Bug Hunt* in `PGlite` WASM) + Satori Shareable Rank Card. Launch on Show HN, r/webdev, r/programming, r/ClaudeAI, X. | **PASS:** `>=2,000` completed duels, `>=15%` Rank Card share/copy rate, `>=150` waitlist emails for Ranked 1v1. **KILL/PIVOT:** `<300` duels in 7 days. |
| **Week 2 (Dec 31 to Jan 6)** | **Live 1v1 + Ghost Engine + Elo Ladder** | Wire `Colyseus` rooms, `openskill.js` Elo divisions, 8-second Ghost Fallback, `rrweb` telemetry, and `Better Auth` profiles. | **PASS:** `>=25%` Day-3 return rate among registered players; `<2%` matchmaking timeout rate. |
| **Week 3 (Jan 7 to Jan 13)** | **Fellowship Applications + B2B Scout Test** | Submit **SPC (Jan 10)**, **EF "The Bridge" SF (Jan 10)**, and **Iterative SF (Jan 11)** with live DAU, retention, and viral share metrics. Add **"Open to Scout Intros"** toggle + static B2B Scout landing page (`$499/mo` card-verified LOI). | **PASS:** `>=20%` of Gold+ players opt into Scout Intros AND `>=5` startups/recruiters sign `$499/mo` LOI or request a sponsored weekend arena. |
| **Week 4 (Jan 14 to Jan 22)** | **First Sponsored Weekend Arena + Collide Catalyst** | Run inaugural *"Codebyte Weekend Bug Hunt"* (200+ participants), launch `$9/mo` B2C Pro waitlist/billing (EP-compliant), and submit **Collide Catalyst Winter 2027 (Jan 22)**. | **PASS:** `>=500` weekly active duelists, `>=5%` Pro conversion intent, live B2B sponsor pipeline. |

---

## 13. Sources & Verification Ledger

- **Duolingo (`DUOL`) FY2025 Form 10-K:** Revenue `$1.038B` (+38.7% YoY), Gross Margin `72.2%`, FCF `$369.7M`, Market Cap `~$7.8B` (late 2026) via SEC 10-K / TradingView / GNG Research.
- **Roblox (`RBLX`), Upwork (`UPWK`), Fiverr (`FVRR`), Coursera (`COUR`) FY2025 Form 10-K:** Verified in [skillduel_comps_2027.xlsx](file:///Users/vishnuvardhanmedara/SkillDuel/docs/skillduel_comps_2027.xlsx).
- **Chess.com & GeoGuessr (2026 Benchmarks):** Chess.com `250M+` registered, `10M` DAU, `~2M` paid subs, `$150M to $200M/yr` est. (`~88%` subs); GeoGuessr `100M+` accounts, `$15M to $30M+/yr` est. `[Industry estimates, private companies]`.
- **Mercor & 2026 AI Recruiting Crisis:** Mercor `$2B` gross annualized run rate and `$750M` Series D at `$20B` valuation (2026); ~48% remote engineering candidates suspected/flagged for AI cheating and >60% undetected bypass on static tests [Rework / Futurum / Dealroom 2026].
- **Open-Source Repo Audit (GitHub API verified Dec 23, 2026):** `colyseus/colyseus` (`7,704`★, MIT), `heroiclabs/nakama` (`13,931`★, Apache-2.0), `electric-sql/pglite` (`16,477`★, Apache-2.0), `philihp/openskill.js` (`263`★, MIT), `rrweb-io/rrweb` (`20,573`★, MIT), `better-auth/better-auth` (`31,187`★, MIT), `promptfoo/promptfoo` (`28,761`★, MIT), `vercel/satori` (`14,317`★, MPL-2.0), `e2b-dev/E2B` (`15,341`★, Apache-2.0).
