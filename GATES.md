# Gates: SkillDuel Master Product, Technical Architecture, Comps & Repo Setup

OWNS: AGENTS.md, GLOSSARY.md, docs/**, .scratch/**, scripts/**

Scope: Deliver a complete, build-ready SkillDuel master product and technical paper, institutional comps workbook, Matt Pocock repo scaffold (glossary, ADRs, local tracker specs/tickets), and reusable venture-ideation skill draft with verified evidence.

- [x] G0: gate ledger passes unlazy linter cleanly
  CHECK: node /Users/vishnuvardhanmedara/.agents/skills/unlazy/scripts/gate-lint.mjs GATES.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c223ef653f13f95bbde9a56a69044bcb1bdc91e13f5147f69b5e0cf398ba23bb; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/Users/vishnuvardhanmedara/SkillDuel; path=a995db10400a/119 entries

- [x] G1: master product and technical paper covers all required product, architecture, agent, mermaid, and OSS sections without em-dashes
  CHECK: node scripts/verify-repo.mjs paper
  EXPECT: PAPER VERIFICATION PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=37e52dfff278c8768b7a6afd35b2c5af3bf04e5b0c928047a740434f8921653a; exit=0; EXPECT=matched; output-sha256=aaac7e1a939b4be844fc5b22e0ae18d45b7a533374ef43c8bce6780f1796c80d; output-bytes=81; shell=/bin/sh; cwd=/Users/vishnuvardhanmedara/SkillDuel; path=a995db10400a/119 entries

- [x] G2: Matt Pocock repo layout (AGENTS.md, GLOSSARY.md, 3 ADRs, local tracker, V1 spec, 5 tickets) is complete and internally consistent
  CHECK: node scripts/verify-repo.mjs scaffold
  EXPECT: SCAFFOLD VERIFICATION PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=99612b93b590b8dcb2e48a3fbfd59d3512d048f7705260342eef638026150b63; exit=0; EXPECT=matched; output-sha256=f375f4281a94732c99663d4ea5a24d34da4c594d24da50df4ea119989a702af1; output-bytes=49; shell=/bin/sh; cwd=/Users/vishnuvardhanmedara/SkillDuel; path=a995db10400a/119 entries

- [x] G3: reusable research-think-sim-filter-pitch skill draft exists in SkillDuel and CodebyteLabs docs with valid skill frontmatter
  CHECK: node scripts/verify-repo.mjs skill-draft
  EXPECT: SKILL DRAFT VERIFICATION PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d20b53805be45bd234ed5133e8885f4b43f18a74bfed858b9c44c5725210c487; exit=0; EXPECT=matched; output-sha256=80c70a9d66f8023bd06284274403ac884a2d1d6cd67779079387e31338c1b3ca; output-bytes=71; shell=/bin/sh; cwd=/Users/vishnuvardhanmedara/SkillDuel; path=a995db10400a/119 entries

- [x] G4: SkillDuel institutional comps workbook has 100% live Excel formulas, source comments on every hardcoded input, and zero formula errors
  CHECK: /Users/vishnuvardhanmedara/.local/bin/uv run --with openpyxl python3 scripts/verify-comps.py
  EXPECT: COMPS VERIFICATION PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2a6ec0f5b10941ec8fdde72e7e2e5837b9c18cf81dc8d91fd0cb60b30f7d898c; exit=0; EXPECT=matched; output-sha256=faa89e9cb0008c26d021e44a5d4271c9fc7f73caa02e2292a345ccf54a86d593; output-bytes=111; shell=/bin/sh; cwd=/Users/vishnuvardhanmedara/SkillDuel; path=a995db10400a/119 entries
