---
name: venture-idea-forge
description: >
  End-to-end startup idea discovery, brutal competitor auditing, frontier-LLM kill testing,
  Monte Carlo + MiroFish-style multi-agent swarm simulation, and VC-grade product + technical spec
  generation. Use when hunting for genuinely original, out-of-the-box, B2C+B2B fundable startup
  ideas that cannot be wiped out by the next frontier AI checkpoint.
triggers:
  - /venture-idea-forge
  - /idea-forge
  - find fundable startup ideas
  - simulate startup ideas
  - brutal startup filter
---

# Venture Idea Forge (Research -> Think -> Sim -> Filter -> Pitch)

A repeatable 7-stage pipeline for discovering **genuinely original, high-conviction, B2C + B2B fundable startup ideas**, killing thin AI wrappers and crowded traps early, stress-testing survivors with stochastic Monte Carlo + multi-agent swarm simulations, and turning the winner into a build-ready Master Product & Technical Paper.

---

## Stage 1: Founder Context & Constraint Lock (Fast, Cheap, Zero Hallucination)
1. **Index First (`/graphify`):** Read `graphify-out/GRAPH_REPORT.md` (if present), `PRODUCT.md`, and live portfolio truth before opening raw code files.
2. **Extract Unfair Assets & Hard Constraints:**
   - Unfair assets: shipped products, eval harnesses, domain scars, engineering depth, distribution channels.
   - Hard constraints: solo MVP window (e.g., 2 to 6 weeks), distribution style (written/async vs outbound sales), legal/visa/incorporation limits, banned categories (e.g., no hardware, no regulated custody, no CISO-only enterprise slogs, no skill-sized plugins).
3. **Anti-Pattern Firewall (Reject Immediately):**
   - Thin LLM text/chat wrappers wiped out by the next GPT/Claude/Gemini checkpoint.
   - Features or coding-agent hooks that belong as a free OSS skill, not a standalone company.
   - Categories already owned by `$1B+` unicorns or Big Tech native features.

---

## Stage 2: Macro Shift & VC Wishlist Scan (`/deep-research-agent` + `/agent-reach`)
1. **Pull Live VC Requests for Startups (RFS):** Query the latest YC RFS, a16z Big Ideas, Sequoia, South Park Commons, Iterative, Antler, and EF theses with exact dates and program deadlines.
2. **Scan Breaking Structural Shocks (Last 90 Days + Next 12 Months):** Look for broken trust systems (e.g., AI killing resumes and static tests), new protocols, consumer habit shifts, and platform exits/shutdowns that leave fresh whitespace.
3. **Avoid the B2B-Only Echo Chamber:** Explicitly require **B2C + B2B dual-engine candidates** (consumer viral front door + high-margin B2B monetization back door) rather than defaulting to compliance checkers or dev utilities.

---

## Stage 3: First-Principles Divergent Ideation (Frontier-LLM-Proof Moats)
Generate 6 to 8 truly out-of-the-box candidates anchored ONLY in moats that smarter foundation models **cannot** replace:
1. **Human-vs-Human Competitive Networks & Status Ladders** (live 1v1 Elo arenas, anti-cheat leaderboards).
2. **Private Crowdsourced Give-to-Get Datasets** (local quotes, invoices, verified receipts invisible to public web crawlers).
3. **Pooled Real-World Buying Power & Live Reverse Auctions** (verified buyer deposits forcing supplier competition).
4. **Live Physical-World Ground Truth & Verified Multi-Party Coordination.**

Explain every candidate in **zero-jargon plain English** (`1. Idea / a. What it does / b. Why VCs want it + brutal flaw / c. Applications`) before doing heavy specs.

---

## Stage 4: Brutal Live Competitor Verification (Zero "No Competitors" Illusions)
Before simulating or praising ANY idea, run dedicated web + GitHub API (`agent-reach github search`) audits to expose:
- **Funded Unicorns & Seed Rounds:** Name exact funding amounts, valuations, and dates (e.g., `Resolve AI $1.5B`, `Traversal $1B`, `Simile $2B`, `Aaru $1B`, `Trustap $15.5M`, `Mercor $20B`).
- **Graveyard Warnings:** Identify recently shut-down startups in the exact category (e.g., `Sitch`, `Spotify Live`, `Fakespot`, `Twitch Watch Parties`) and diagnose *why* they died.
- **Massive Free OSS Substitutes:** Check GitHub star counts (`1k+` to `145k+` star OSS tools that kill commercial feature wedges).
- **Binary Kill Gates (Apply Before Scoring or Building):**
  1. **Kill Gate 1 (Distribution):** Named written/async or viral distribution loop with a realistic first-100 user path.
  2. **Kill Gate 2 (AI-Defensibility):** Moat survives the next frontier LLM checkpoint (network, private dataset, real-world coordination, or competitive ladder, never raw text generation).
  3. **Kill Gate 3 (Customer Math):** Plausible customer counts to `$5k` MRR and `$1M` ARR without requiring a Fortune 500 enterprise sales team on Day 1.
  4. **Kill Gate 4 (Founder Edge & Constraints):** Compounds founder assets and respects visa, custody, hardware, and solo-MVP constraints. Fail any gate = immediate cut.
- **Pre-Kill Rule:** Immediately drop any candidate owned by a unicorn, Big Tech clone, or regulatory custody barrier before running simulations.

---

## Stage 5: Dual Quantitative Simulation (10,000-Trial Monte Carlo + MiroFish Swarm)
Run a transparent, reproducible Python simulation (never hand-wave scores!) with **honest wide uncertainty bands** (never fake 100% win rates):

### 5A. 10,000-Trial Monte Carlo Venture Model
- Sample 8 stochastic dimensions via triangular/beta distributions calibrated to verified competitor & friction data: `llm_survival`, `comp_headroom`, `b2c_viral`, `b2b_pull`, `cold_start`, `solo_mvp`, `vc_appeal`, `founder_fit`.
- Inject correlated macro VC and frontier-LLM leap shocks on every trial.
- Apply a **multiplicative bottleneck penalty** (`0.72 * weighted_sum + 0.28 * min(cold_start, solo_mvp, llm_survival, comp_headroom)`) so a fatal cold-start or regulatory flaw kills the score honestly.
- Output: `Mean`, `P10 / P50 / P90`, `#1 Win Rate %`, `P(Breakout)`, and `P(VC Fundable)`.

### 5B. MiroFish-Style Multi-Agent Adversarial Swarm (150 Agents x 5 Rounds x 300 Runs)
- Instantiate 6 heterogeneous tribes on a social graph: `B2C Normal Users (40)`, `Reddit/HN Early Adopters (30)`, `B2B Buyers (25)`, `VC Partners (20)`, `Brutal Skeptics (20)`, `Incumbent/Big Tech Agents (15)`.
- Simulate 5 peer-contagion debate rounds including a **Round-3 Frontier-LLM / Incumbent Retaliation Shock** and a **Round-4 Real-World Cold-Start Friction Shock**.
- Output: `Swarm Index`, `B2C Adopt %`, `B2B Adopt %`, `VC Partner YES %`, and `Net Crowd Sentiment`.
- **Optional Deep Pass:** Feed the top 1 to 2 winners into a full local LLM-dialogue MiroFish / `LaunchSim` engine for verbatim persona objection transcripts.

---

## Stage 6: Brutal Founder Critique & Pitch Framing
For each survivor:
1. State the **exact killing risk** up front (cheating, apples-to-oranges variance, cold-start liquidity) and the concrete engineering fix.
2. Answer **"If it is solo-doable, why pitch VCs?"**: clearly separate *solo MVP validation* (proves velocity and pull in 2 to 4 weeks) from *VC capital scaling* (funding network density, multi-category expansion, data moats, and B2B GTM before copycats catch up).
3. Save surviving ideas to the studio Ideas Deck and 1-page VC Interview Cheat Sheet aligned to live fellowship deadlines.

---

## Stage 7: Build-Ready Master Paper, Institutional Comps & Repo Initialization
Once the founder picks the winning idea:
1. Initialize a clean project repo with `/unlazy` (`GATES.md` + linted verification oracles) and Matt Pocock engineering docs (`AGENTS.md`, `GLOSSARY.md`, `docs/adr/`, `.scratch/v1-mvp/`).
2. Write the **Master Product & Technical Paper** covering problem, solution, verified demand, user journeys, features, 4+ Mermaid blueprints (system architecture, realtime sequence, agent pipeline, ER schema), module/agent invariants, and a **verified Open-Source Building Blocks Matrix** (exact GitHub URLs, stars, permissive licenses, unit-cost math).
3. Build an institutional `/comps-analysis` Excel workbook (`.xlsx`) with 100% live Excel formulas, cell comments on every hardcoded SEC Form 10-K input, quartile statistics, private VC benchmarks, and bottom-up unit economics.
4. Run `gate-lint` and `gate-check` until every gate is verified green before handing off.
