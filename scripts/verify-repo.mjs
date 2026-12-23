import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mode = process.argv[2];

function read(rel) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required file: ${rel}`);
  }
  return fs.readFileSync(full, 'utf8');
}

function assertNoEmDash(rel, text) {
  if (text.includes('\u2014')) {
    throw new Error(`Found prohibited em-dash in ${rel}`);
  }
}

if (mode === 'paper') {
  const rel = 'docs/SKILLDUEL_MASTER_PAPER.md';
  const txt = read(rel);
  assertNoEmDash(rel, txt);

  const requiredSections = [
    '## 1. Executive Vision & Product Description',
    '## 2. The Problem',
    '## 3. The Solution',
    '## 4. Market Demand, Timing & Potential',
    '## 5. How SkillDuel Works',
    '## 6. Features & Functionalities',
    '## 7. Why It Is Exciting, Anticipated & Frontier-LLM-Proof',
    '## 8. Technical Architecture & Mermaid Blueprints',
    '## 9. Core Modules & Autonomous Agents Specification',
    '## 10. Open-Source Building Blocks Matrix',
    '## 11. Anti-Cheat Threat Model, Unit Cost Economics & Legal Guardrails',
    '## 12. 30-Day Validation & V1 Build Roadmap',
    '## 13. Sources & Verification Ledger',
  ];
  for (const s of requiredSections) {
    if (!txt.includes(s)) throw new Error(`Missing section in master paper: ${s}`);
  }

  const mermaidCount = (txt.match(/```mermaid/g) || []).length;
  if (mermaidCount < 4) {
    throw new Error(`Expected >=4 mermaid diagrams, found ${mermaidCount}`);
  }

  const requiredOss = [
    'colyseus/colyseus',
    'heroiclabs/nakama',
    'philihp/openskill.js',
    'electric-sql/pglite',
    'rrweb-io/rrweb',
    'better-auth/better-auth',
    'promptfoo/promptfoo',
    'vercel/satori',
    'e2b-dev/E2B',
  ];
  for (const repo of requiredOss) {
    if (!txt.includes(repo)) throw new Error(`Missing verified OSS repo reference: ${repo}`);
  }

  if (txt.length < 18000) {
    throw new Error(`Master paper too short (${txt.length} chars); expected deep build-ready spec (>=18,000 chars)`);
  }

  console.log(`PAPER VERIFICATION PASSED (${txt.length} chars, ${mermaidCount} mermaid diagrams, ${requiredOss.length} verified OSS refs)`);
} else if (mode === 'scaffold') {
  const requiredFiles = [
    'AGENTS.md',
    'GLOSSARY.md',
    'docs/agents/issue-tracker.md',
    'docs/agents/domain.md',
    'docs/adr/0001-browser-wasm-first-sandboxing.md',
    'docs/adr/0002-colyseus-realtime-and-openskill.md',
    'docs/adr/0003-anti-cheat-telemetry-and-signed-receipts.md',
    '.scratch/v1-mvp/spec.md',
    '.scratch/v1-mvp/issues/01-matchmaking-and-ghost-engine.md',
    '.scratch/v1-mvp/issues/02-wasm-arena-bug-hunt-and-sql.md',
    '.scratch/v1-mvp/issues/03-ai-vs-real-visual-arena.md',
    '.scratch/v1-mvp/issues/04-anti-cheat-replay-and-elo-card.md',
    '.scratch/v1-mvp/issues/05-b2b-scout-opt-in-and-billing.md',
  ];
  for (const f of requiredFiles) {
    const t = read(f);
    assertNoEmDash(f, t);
    if (t.trim().length < 250) throw new Error(`File unexpectedly thin: ${f}`);
  }
  const agents = read('AGENTS.md');
  if (!agents.includes('## Agent skills')) {
    throw new Error('AGENTS.md missing Matt Pocock "## Agent skills" block');
  }
  console.log(`SCAFFOLD VERIFICATION PASSED (${requiredFiles.length} files verified)`);
} else if (mode === 'skill-draft') {
  const localRel = 'docs/research-think-sim-pitch-skill.md';
  const deckCopy = '/Users/vishnuvardhanmedara/CodebyteLabs/.docs/venture_idea_forge_SKILL.md';
  const t1 = read(localRel);
  assertNoEmDash(localRel, t1);
  if (!fs.existsSync(deckCopy)) throw new Error(`Missing copy at ${deckCopy}`);
  const t2 = fs.readFileSync(deckCopy, 'utf8');
  assertNoEmDash(deckCopy, t2);
  for (const marker of ['---', 'name: venture-idea-forge', 'Monte Carlo', 'MiroFish', 'Kill Gate']) {
    if (!t1.includes(marker)) throw new Error(`Skill draft missing marker: ${marker}`);
  }
  if (t1 !== t2) throw new Error('Skill draft copies diverged between SkillDuel and CodebyteLabs/.docs');
  console.log(`SKILL DRAFT VERIFICATION PASSED (${t1.length} chars, synced across both repos)`);
} else {
  throw new Error(`Unknown mode: ${mode}`);
}
