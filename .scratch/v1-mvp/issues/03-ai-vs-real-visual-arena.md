# Ticket 03: AI vs Real Forensics Arena (Mass-Appeal B2C Viral Wedge)

- **Status:** open
- **Type:** task
- **Blocked by:** none

## Goal
Ship the universal, non-coder-friendly **AI vs Real Forensics** Arena where anyone can play rapid 12-second rounds spotting synthetic images, voice clips, fake profiles, and AI-hallucinated text claims.

## Deliverables
- Edge-cached CDN asset pack (Cloudflare R2) with 60 curated, verified ground-truth Real vs AI media and claim items.
- High-tempo interactive UI: tap the exact artifact region or Real/AI verdict within 12 seconds per round (10 rounds = 120s Duel).
- Daily Global Challenge mode (identical 10-item set worldwide per UTC day, Wordle-style streak counter).

## Acceptance Criteria
- First playable Duel starts in `<10 seconds` from landing page without forced account creation.
- Mobile-responsive single-thumb UX works smoothly on iOS Safari and Android Chrome.
- Zero external spoilers: ground-truth answer keys never ship in client page HTML or network responses before submission.
