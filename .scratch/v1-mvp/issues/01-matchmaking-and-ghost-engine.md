# Ticket 01: Colyseus Matchmaking, 180s Authoritative Room & 8s Ghost Fallback

- **Status:** open
- **Type:** task
- **Blocked by:** none

## Goal
Stand up the `Colyseus` real-time room server, Redis/Valkey matchmaking queue, 180-second authoritative match clock, and seamless 8-second `Verified Ghost` fallback so no player ever stalls in an empty queue.

## Deliverables
- `apps/realtime` TypeScript service using `colyseus/colyseus` + Redis sorted-set queue keyed by `(arena_slug, rating_band)`.
- `DuelRoom` state schema broadcasting stage pips and server remaining milliseconds without exposing opponent answers.
- `GhostSelector` service retrieving recorded human timelines within `+/-150` Display Elo and streaming authentic milestone events.
- Automated integration test simulating (a) 2 live players pairing in `<1s` and (b) 1 solo player pairing with a `Verified Ghost` at `8.0s`.

## Acceptance Criteria
- Room state sync p95 latency `<50ms` locally.
- Disconnect grace window (`15s`) preserves match state on refresh.
- Zero unlabeled fake bots: Ghost matches explicitly return `is_ghost: true` in settlement payload.
