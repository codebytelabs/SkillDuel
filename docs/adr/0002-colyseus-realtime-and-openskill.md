# ADR-0002: Colyseus Real-Time Rooms, Ghost Fallback, and OpenSkill Bayesian Rating

- **Status:** Accepted
- **Date:** December 23, 2026

## Context
Multiplayer startups die from two early-stage traps: (1) slow engineering velocity building custom WebSocket room/reconnect protocols from scratch, and (2) empty matchmaking queues at launch where a solo user waits 45 seconds and leaves forever. Additionally, raw chess Elo handles rating uncertainty poorly for brand-new accounts.

## Decision
1. Use **`colyseus/colyseus`** (MIT, TypeScript) for V1 real-time authoritative 180-second Duel rooms, matching the Next.js/TypeScript monorepo and keeping room state sync under `50ms`. Keep **`heroiclabs/nakama`** (Apache-2.0, Go) as the documented Phase 2 horizontal scale path past 50k concurrent players.
2. Implement an **8-Second Ghost Fallback** in the Redis Matchmaker: if no live human opponent within `+/-150` Elo joins within 8 seconds, pair the player seamlessly against a real recorded `Verified Ghost` timeline from the same Elo band (disclosed transparently at match end).
3. Use **`philihp/openskill.js`** (MIT, Weng-Lin Bayesian rating tracking `(mu, sigma)`) mapped to an intuitive `1000`-baseline Display Elo and 6 Divisions (`Bronze` to `Champion`).

## Consequences
- **Positive:** Zero empty-queue churn on Day 1, fast convergence for brand-new players (high initial `sigma`), and zero license royalties (patent-free alternative to TrueSkill).
- **Negative:** Ghost recordings must be seeded carefully across difficulty bands during Week 1 via Daily Global Challenge runs so every Elo band has diverse, authentic human timelines.
