# Domain Docs

How engineering skills and coding agents should consume SkillDuel's domain documentation before writing code.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root.
- **`docs/adr/`**: read every ADR touching the module you are changing.
- **`docs/SKILLDUEL_MASTER_PAPER.md`**: canonical product, agent, and architecture specification.

## File structure (Single-Context Repo)

```text
/
├── AGENTS.md
├── GLOSSARY.md
├── GATES.md
├── docs/
│   ├── SKILLDUEL_MASTER_PAPER.md
│   ├── skillduel_comps_2027.xlsx
│   ├── agents/
│   └── adr/
│       ├── 0001-browser-wasm-first-sandboxing.md
│       ├── 0002-colyseus-realtime-and-openskill.md
│       └── 0003-anti-cheat-telemetry-and-signed-receipts.md
└── .scratch/
    └── v1-mvp/
```

## Rules

- Use exact terms from `GLOSSARY.md` across code symbols, schemas, tests, and tickets.
- Never silently override an ADR. If a new requirement contradicts an ADR, flag it explicitly and propose a superseding ADR.
