import dotenv from "dotenv";
import path from "node:path";
import {
  canonicalHash,
  computeDivision,
  DEFAULT_MU,
  DEFAULT_SIGMA,
  LocalStorageProvider,
  type PuzzlePayload,
  type VerifiedGhost,
} from "@skillduel/shared";
import { closeDb, db } from "./client.js";
import {
  arenaRatings,
  arenas,
  b2bOrgs,
  matches,
  matchParticipants,
  puzzles,
  talentProfiles,
  users,
} from "./schema.js";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

// Deterministic UUIDs so repeated seed runs are 100% idempotent.
const IDS = {
  users: {
    player: "10000000-0000-4000-8000-000000000001",
    champion: "10000000-0000-4000-8000-000000000002",
    privateUser: "10000000-0000-4000-8000-000000000003",
    recruiter: "10000000-0000-4000-8000-000000000004",
  },
  orgs: {
    acme: "20000000-0000-4000-8000-000000000001",
  },
  puzzles: {
    bug1: "30000000-0000-4000-8000-000000000001",
    bug2: "30000000-0000-4000-8000-000000000002",
    bug3: "30000000-0000-4000-8000-000000000003",
    bug4: "30000000-0000-4000-8000-000000000004",
    bug5: "30000000-0000-4000-8000-000000000005",
    sql1: "30000000-0000-4000-8000-000000000011",
    sql2: "30000000-0000-4000-8000-000000000012",
    sql3: "30000000-0000-4000-8000-000000000013",
    sql4: "30000000-0000-4000-8000-000000000014",
    sql5: "30000000-0000-4000-8000-000000000015",
    for1: "30000000-0000-4000-8000-000000000021",
    for2: "30000000-0000-4000-8000-000000000022",
    for3: "30000000-0000-4000-8000-000000000023",
    for4: "30000000-0000-4000-8000-000000000024",
    for5: "30000000-0000-4000-8000-000000000025",
  },
  ghostMatches: [
    "40000000-0000-4000-8000-000000000001",
    "40000000-0000-4000-8000-000000000002",
    "40000000-0000-4000-8000-000000000003",
    "40000000-0000-4000-8000-000000000004",
    "40000000-0000-4000-8000-000000000005",
    "40000000-0000-4000-8000-000000000006",
  ],
} as const;

interface SeedPuzzle {
  id: string;
  arenaSlug: "bug-hunt" | "sql-speedrun" | "ai-vs-real";
  slug: string;
  title: string;
  difficultyBand: number;
  stageOrder: number;
  promptMarkdown: string;
  payloadEncrypted: PuzzlePayload;
  expectedHash: string;
}

function makeBugPuzzle(input: Omit<SeedPuzzle, "arenaSlug" | "expectedHash"> & { payloadEncrypted: Extract<PuzzlePayload, { kind: "bug-hunt" }> }): SeedPuzzle {
  return {
    ...input,
    arenaSlug: "bug-hunt",
    expectedHash: canonicalHash(input.payloadEncrypted.test_cases.map((tc) => tc.expected)),
  };
}

function makeSqlPuzzle(input: Omit<SeedPuzzle, "arenaSlug" | "expectedHash"> & { payloadEncrypted: Extract<PuzzlePayload, { kind: "sql-speedrun" }> }): SeedPuzzle {
  return {
    ...input,
    arenaSlug: "sql-speedrun",
    expectedHash: canonicalHash(input.payloadEncrypted.expected_rows),
  };
}

function makeForensicsPuzzle(input: Omit<SeedPuzzle, "arenaSlug" | "expectedHash"> & { payloadEncrypted: Extract<PuzzlePayload, { kind: "ai-vs-real" }> }): SeedPuzzle {
  return {
    ...input,
    arenaSlug: "ai-vs-real",
    expectedHash: canonicalHash({ label: input.payloadEncrypted.label }),
  };
}

const SEED_PUZZLES: SeedPuzzle[] = [
  // Bug Hunt (5 JavaScript debugging puzzles)
  makeBugPuzzle({
    id: IDS.puzzles.bug1,
    slug: "bug-window-rate-limit",
    title: "Sliding Window Rate Limit",
    difficultyBand: 1,
    stageOrder: 1,
    promptMarkdown: "Fix `countRecent(timestamps, now, windowMs)` so timestamps strictly older than `now - windowMs` are excluded and exact boundary timestamps count as inside the window.",
    payloadEncrypted: {
      kind: "bug-hunt",
      language: "javascript",
      entry_fn: "countRecent",
      buggy_code: `function countRecent(timestamps, now, windowMs) {\n  return timestamps.filter((ts) => ts > now - windowMs && ts < now).length;\n}`,
      reference_solution: `function countRecent(timestamps, now, windowMs) {\n  return timestamps.filter((ts) => ts >= now - windowMs && ts <= now).length;\n}`,
      test_cases: [
        { name: "includes exact boundary", args: [[1000, 1500, 2000], 2000, 1000], expected: 3 },
        { name: "excludes expired", args: [[999, 1000, 1800], 2000, 1000], expected: 2 },
        { name: "excludes future", args: [[1500, 2001], 2000, 1000], expected: 1 },
      ],
    },
  }),
  makeBugPuzzle({
    id: IDS.puzzles.bug2,
    slug: "bug-cart-qty-merge",
    title: "Cart Quantity Aggregation",
    difficultyBand: 1,
    stageOrder: 2,
    promptMarkdown: "Fix `sumQuantities(items)` so duplicate SKUs accumulate their quantities instead of overwriting the previous count.",
    payloadEncrypted: {
      kind: "bug-hunt",
      language: "javascript",
      entry_fn: "sumQuantities",
      buggy_code: `function sumQuantities(items) {\n  const out = {};\n  for (const item of items) {\n    out[item.sku] = item.qty;\n  }\n  return out;\n}`,
      reference_solution: `function sumQuantities(items) {\n  const out = {};\n  for (const item of items) {\n    out[item.sku] = (out[item.sku] || 0) + item.qty;\n  }\n  return out;\n}`,
      test_cases: [
        {
          name: "sums duplicate SKUs",
          args: [[{ sku: "A", qty: 2 }, { sku: "B", qty: 1 }, { sku: "A", qty: 3 }]],
          expected: { A: 5, B: 1 },
        },
        {
          name: "handles empty list",
          args: [[]],
          expected: {},
        },
      ],
    },
  }),
  makeBugPuzzle({
    id: IDS.puzzles.bug3,
    slug: "bug-merge-intervals",
    title: "Merge Overlapping Windows",
    difficultyBand: 2,
    stageOrder: 3,
    promptMarkdown: "Fix `mergeIntervals(intervals)` so unsorted, touching, and nested intervals merge cleanly without dropping the wider end bound.",
    payloadEncrypted: {
      kind: "bug-hunt",
      language: "javascript",
      entry_fn: "mergeIntervals",
      buggy_code: `function mergeIntervals(intervals) {\n  if (intervals.length === 0) return [];\n  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);\n  const merged = [sorted[0].slice()];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] < last[1]) {\n      last[1] = sorted[i][1];\n    } else {\n      merged.push(sorted[i].slice());\n    }\n  }\n  return merged;\n}`,
      reference_solution: `function mergeIntervals(intervals) {\n  if (intervals.length === 0) return [];\n  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);\n  const merged = [sorted[0].slice()];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      merged.push(sorted[i].slice());\n    }\n  }\n  return merged;\n}`,
      test_cases: [
        { name: "merges nested and touching", args: [[[1, 6], [2, 4], [6, 8], [10, 12]]], expected: [[1, 8], [10, 12]] },
        { name: "sorts input first", args: [[[5, 7], [1, 3], [2, 6]]], expected: [[1, 7]] },
      ],
    },
  }),
  makeBugPuzzle({
    id: IDS.puzzles.bug4,
    slug: "bug-lru-eviction",
    title: "LRU Cache Recency Refresh",
    difficultyBand: 3,
    stageOrder: 4,
    promptMarkdown: "Fix `runLru(capacity, ops)` so `get` operations refresh key recency before `put` evicts the least recently used entry.",
    payloadEncrypted: {
      kind: "bug-hunt",
      language: "javascript",
      entry_fn: "runLru",
      buggy_code: `function runLru(capacity, ops) {\n  const map = new Map();\n  const results = [];\n  for (const [op, k, v] of ops) {\n    if (op === "get") {\n      results.push(map.has(k) ? map.get(k) : -1);\n    } else {\n      if (map.has(k)) map.delete(k);\n      map.set(k, v);\n      if (map.size > capacity) {\n        const oldest = map.keys().next().value;\n        map.delete(oldest);\n      }\n    }\n  }\n  return results;\n}`,
      reference_solution: `function runLru(capacity, ops) {\n  const map = new Map();\n  const results = [];\n  for (const [op, k, v] of ops) {\n    if (op === "get") {\n      if (!map.has(k)) {\n        results.push(-1);\n      } else {\n        const val = map.get(k);\n        map.delete(k);\n        map.set(k, val);\n        results.push(val);\n      }\n    } else {\n      if (map.has(k)) map.delete(k);\n      map.set(k, v);\n      if (map.size > capacity) {\n        const oldest = map.keys().next().value;\n        map.delete(oldest);\n      }\n    }\n  }\n  return results;\n}`,
      test_cases: [
        {
          name: "evicts true LRU key",
          args: [2, [["put", "a", 1], ["put", "b", 2], ["get", "a"], ["put", "c", 3], ["get", "b"], ["get", "a"]]],
          expected: [1, -1, 1],
        },
        {
          name: "updates existing value",
          args: [2, [["put", "a", 1], ["put", "a", 9], ["get", "a"]]],
          expected: [9],
        },
      ],
    },
  }),
  makeBugPuzzle({
    id: IDS.puzzles.bug5,
    slug: "bug-retry-backoff",
    title: "Capped Exponential Backoff",
    difficultyBand: 2,
    stageOrder: 5,
    promptMarkdown: "Fix `backoffDelays(baseMs, attempts, maxMs)` so delays double each attempt (`baseMs * 2 ** i`) and never exceed `maxMs`.",
    payloadEncrypted: {
      kind: "bug-hunt",
      language: "javascript",
      entry_fn: "backoffDelays",
      buggy_code: `function backoffDelays(baseMs, attempts, maxMs) {\n  const delays = [];\n  for (let i = 0; i < attempts; i++) {\n    delays.push(Math.min(baseMs * (i + 1), maxMs));\n  }\n  return delays;\n}`,
      reference_solution: `function backoffDelays(baseMs, attempts, maxMs) {\n  const delays = [];\n  for (let i = 0; i < attempts; i++) {\n    delays.push(Math.min(baseMs * Math.pow(2, i), maxMs));\n  }\n  return delays;\n}`,
      test_cases: [
        { name: "doubles and caps", args: [100, 5, 1000], expected: [100, 200, 400, 800, 1000] },
        { name: "single attempt", args: [250, 1, 500], expected: [250] },
      ],
    },
  }),

  // SQL Speedrun (5 PostgreSQL / PGlite puzzles)
  makeSqlPuzzle({
    id: IDS.puzzles.sql1,
    slug: "sql-top-spenders",
    title: "Top 3 Paid Customers",
    difficultyBand: 1,
    stageOrder: 1,
    promptMarkdown: "Return the top 3 customers by total `paid` order amount (`name`, `total_cents` as integer). Break ties by `name` ascending.",
    payloadEncrypted: {
      kind: "sql-speedrun",
      schema_sql: `CREATE TABLE customers (id INT PRIMARY KEY, name TEXT NOT NULL, tier TEXT NOT NULL);\nCREATE TABLE orders (id INT PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id), amount_cents INT NOT NULL, status TEXT NOT NULL);`,
      seed_sql: `INSERT INTO customers (id, name, tier) VALUES (1, 'Ada', 'pro'), (2, 'Linus', 'free'), (3, 'Grace', 'pro'), (4, 'Alan', 'pro');\nINSERT INTO orders (id, customer_id, amount_cents, status) VALUES (1, 1, 12000, 'paid'), (2, 1, 8000, 'paid'), (3, 2, 5000, 'paid'), (4, 3, 9000, 'refunded'), (5, 3, 4000, 'paid'), (6, 4, 15000, 'paid');`,
      starter_sql: `SELECT c.name, SUM(o.amount_cents)::int AS total_cents\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\n-- filter paid orders\nGROUP BY c.id, c.name\nORDER BY total_cents DESC, c.name ASC\nLIMIT 3;`,
      reference_sql: `SELECT c.name, SUM(o.amount_cents)::int AS total_cents\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nWHERE o.status = 'paid'\nGROUP BY c.id, c.name\nORDER BY total_cents DESC, c.name ASC\nLIMIT 3;`,
      expected_columns: ["name", "total_cents"],
      expected_rows: [
        { name: "Ada", total_cents: 20000 },
        { name: "Alan", total_cents: 15000 },
        { name: "Linus", total_cents: 5000 },
      ],
    },
  }),
  makeSqlPuzzle({
    id: IDS.puzzles.sql2,
    slug: "sql-consecutive-days",
    title: "Consecutive Active Days",
    difficultyBand: 3,
    stageOrder: 2,
    promptMarkdown: "Return distinct `user_id` values who logged events on at least two consecutive calendar days, ordered by `user_id` ascending.",
    payloadEncrypted: {
      kind: "sql-speedrun",
      schema_sql: `CREATE TABLE events (user_id INT NOT NULL, event_day DATE NOT NULL);`,
      seed_sql: `INSERT INTO events (user_id, event_day) VALUES (1, '2026-12-01'), (1, '2026-12-02'), (1, '2026-12-03'), (2, '2026-12-01'), (2, '2026-12-03'), (3, '2026-12-01'), (3, '2026-12-02');`,
      starter_sql: `SELECT DISTINCT e1.user_id\nFROM events e1\n-- join next day\nORDER BY e1.user_id ASC;`,
      reference_sql: `SELECT DISTINCT e1.user_id\nFROM events e1\nJOIN events e2 ON e2.user_id = e1.user_id AND e2.event_day = e1.event_day + INTERVAL '1 day'\nORDER BY e1.user_id ASC;`,
      expected_columns: ["user_id"],
      expected_rows: [{ user_id: 1 }, { user_id: 3 }],
    },
  }),
  makeSqlPuzzle({
    id: IDS.puzzles.sql3,
    slug: "sql-latest-price",
    title: "Latest Quote Per Symbol",
    difficultyBand: 2,
    stageOrder: 3,
    promptMarkdown: "Return each `symbol` with its most recent `price_cents` based on `recorded_at`, ordered by `symbol` ascending.",
    payloadEncrypted: {
      kind: "sql-speedrun",
      schema_sql: `CREATE TABLE prices (symbol TEXT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL, price_cents INT NOT NULL);`,
      seed_sql: `INSERT INTO prices (symbol, recorded_at, price_cents) VALUES ('ACME', '2026-12-01T10:00:00Z', 100), ('ACME', '2026-12-01T12:00:00Z', 115), ('BOLT', '2026-12-01T09:00:00Z', 250), ('BOLT', '2026-12-01T11:00:00Z', 240), ('CORE', '2026-12-01T08:00:00Z', 500);`,
      starter_sql: `SELECT symbol, price_cents\nFROM prices\nORDER BY symbol ASC;`,
      reference_sql: `SELECT DISTINCT ON (symbol) symbol, price_cents\nFROM prices\nORDER BY symbol ASC, recorded_at DESC;`,
      expected_columns: ["symbol", "price_cents"],
      expected_rows: [
        { symbol: "ACME", price_cents: 115 },
        { symbol: "BOLT", price_cents: 240 },
        { symbol: "CORE", price_cents: 500 },
      ],
    },
  }),
  makeSqlPuzzle({
    id: IDS.puzzles.sql4,
    slug: "sql-accounts-no-invoices",
    title: "Accounts Missing Invoices",
    difficultyBand: 1,
    stageOrder: 4,
    promptMarkdown: "Find every account (`id`, `org_name`) with zero matching rows in `invoices`, ordered by `id` ascending.",
    payloadEncrypted: {
      kind: "sql-speedrun",
      schema_sql: `CREATE TABLE accounts (id INT PRIMARY KEY, org_name TEXT NOT NULL);\nCREATE TABLE invoices (id INT PRIMARY KEY, account_id INT NOT NULL REFERENCES accounts(id), amount_cents INT NOT NULL);`,
      seed_sql: `INSERT INTO accounts (id, org_name) VALUES (1, 'North'), (2, 'South'), (3, 'West');\nINSERT INTO invoices (id, account_id, amount_cents) VALUES (10, 1, 3000), (11, 1, 4500), (12, 3, 2000);`,
      starter_sql: `SELECT a.id, a.org_name\nFROM accounts a\nORDER BY a.id ASC;`,
      reference_sql: `SELECT a.id, a.org_name\nFROM accounts a\nLEFT JOIN invoices i ON i.account_id = a.id\nWHERE i.id IS NULL\nORDER BY a.id ASC;`,
      expected_columns: ["id", "org_name"],
      expected_rows: [{ id: 2, org_name: "South" }],
    },
  }),
  makeSqlPuzzle({
    id: IDS.puzzles.sql5,
    slug: "sql-dept-top-earner",
    title: "Department Top Salary",
    difficultyBand: 2,
    stageOrder: 5,
    promptMarkdown: "Return the highest-paid employee per department (`dept`, `name`, `salary`), ordered by `dept` ascending.",
    payloadEncrypted: {
      kind: "sql-speedrun",
      schema_sql: `CREATE TABLE employees (id INT PRIMARY KEY, name TEXT NOT NULL, dept TEXT NOT NULL, salary INT NOT NULL);`,
      seed_sql: `INSERT INTO employees (id, name, dept, salary) VALUES (1, 'Maya', 'eng', 180), (2, 'Devon', 'eng', 210), (3, 'Sora', 'eng', 195), (4, 'Liam', 'data', 160), (5, 'Nora', 'data', 175);`,
      starter_sql: `SELECT dept, name, salary\nFROM (\n  SELECT dept, name, salary, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn\n  FROM employees\n) ranked\nORDER BY dept ASC;`,
      reference_sql: `SELECT dept, name, salary\nFROM (\n  SELECT dept, name, salary, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC, id ASC) AS rn\n  FROM employees\n) ranked\nWHERE rn = 1\nORDER BY dept ASC;`,
      expected_columns: ["dept", "name", "salary"],
      expected_rows: [
        { dept: "data", name: "Nora", salary: 175 },
        { dept: "eng", name: "Devon", salary: 210 },
      ],
    },
  }),

  // AI vs Real Forensics (5 mobile-first media verification cases)
  makeForensicsPuzzle({
    id: IDS.puzzles.for1,
    slug: "forensics-case-01",
    title: "Server Rack Specular Grid",
    difficultyBand: 1,
    stageOrder: 1,
    promptMarkdown: "Inspect light reflections and bezel typography. Is this frame real camera capture or synthetic AI generation?",
    payloadEncrypted: {
      kind: "ai-vs-real",
      media_url: "/assets/forensics/case-01.svg",
      media_type: "image",
      label: "synthetic",
      artifact_hint: "Asymmetric rack screw spacing and warped monospace chassis label.",
      artifact_region: { x: 0.62, y: 0.34, radius: 0.14 },
      round_time_ms: 12_000,
    },
  }),
  makeForensicsPuzzle({
    id: IDS.puzzles.for2,
    slug: "forensics-case-02",
    title: "Concrete Stair Shadow Study",
    difficultyBand: 1,
    stageOrder: 2,
    promptMarkdown: "Verify shadow convergence angles and handrail joins. Classify as Real or Synthetic AI.",
    payloadEncrypted: {
      kind: "ai-vs-real",
      media_url: "/assets/forensics/case-02.svg",
      media_type: "image",
      label: "real",
      artifact_hint: "Consistent single sun vector and crisp riser edge alignment.",
      artifact_region: { x: 0.45, y: 0.58, radius: 0.16 },
      round_time_ms: 12_000,
    },
  }),
  makeForensicsPuzzle({
    id: IDS.puzzles.for3,
    slug: "forensics-case-03",
    title: "Transit Waveform Spectrogram",
    difficultyBand: 2,
    stageOrder: 3,
    promptMarkdown: "Check high-frequency cutoff and breath noise floor. Classify the audio capture.",
    payloadEncrypted: {
      kind: "ai-vs-real",
      media_url: "/assets/forensics/case-03.svg",
      media_type: "audio",
      label: "synthetic",
      artifact_hint: "Hard 16kHz spectral brick-wall with zero room-tone floor between syllables.",
      artifact_region: { x: 0.71, y: 0.28, radius: 0.15 },
      round_time_ms: 12_000,
    },
  }),
  makeForensicsPuzzle({
    id: IDS.puzzles.for4,
    slug: "forensics-case-04",
    title: "Engineer Commit Timeline Claim",
    difficultyBand: 2,
    stageOrder: 4,
    promptMarkdown: "Audit commit cadence, PR review timestamps, and diff scope. Real human history or synthetic profile?",
    payloadEncrypted: {
      kind: "ai-vs-real",
      media_url: "/assets/forensics/case-04.svg",
      media_type: "profile",
      label: "synthetic",
      artifact_hint: "Identical 3600s spacing across 18 consecutive commits with zero typo fixes.",
      artifact_region: { x: 0.52, y: 0.44, radius: 0.15 },
      round_time_ms: 12_000,
    },
  }),
  makeForensicsPuzzle({
    id: IDS.puzzles.for5,
    slug: "forensics-case-05",
    title: "Hardware Dial Macro Plate",
    difficultyBand: 3,
    stageOrder: 5,
    promptMarkdown: "Check knurling pitch, tick ruler regularity, and anodized edge wear. Real photograph or synthetic render?",
    payloadEncrypted: {
      kind: "ai-vs-real",
      media_url: "/assets/forensics/case-05.svg",
      media_type: "image",
      label: "real",
      artifact_hint: "Uniform engraved tick pitch with natural micro-dust near dial collar.",
      artifact_region: { x: 0.38, y: 0.51, radius: 0.14 },
      round_time_ms: 12_000,
    },
  }),
];

const DEMO_USERS = [
  {
    id: IDS.users.player,
    handle: "player_local",
    email: "player@local.dev",
    name: "Local Player",
    planTier: "free",
    role: "player",
    elo: 1240,
    mu: 27.4,
    sigma: 5.2,
    verifiedMatches: 9,
  },
  {
    id: IDS.users.champion,
    handle: "champion_9f4a",
    email: "champion@local.dev",
    name: "Alex Rivera",
    planTier: "pro",
    role: "player",
    elo: 1842,
    mu: 36.8,
    sigma: 3.1,
    verifiedMatches: 42,
  },
  {
    id: IDS.users.privateUser,
    handle: "private_4b2c",
    email: "private@local.dev",
    name: "Sam Patel",
    planTier: "pro",
    role: "player",
    elo: 1815,
    mu: 36.1,
    sigma: 3.3,
    verifiedMatches: 31,
  },
  {
    id: IDS.users.recruiter,
    handle: "recruiter_acme",
    email: "recruiter@local.dev",
    name: "Jordan Lee",
    planTier: "b2b_starter",
    role: "recruiter",
    elo: 1000,
    mu: DEFAULT_MU,
    sigma: DEFAULT_SIGMA,
    verifiedMatches: 0,
  },
] as const;

const GHOST_SEEDS: Array<{
  matchId: string;
  userId: string;
  arenaSlug: "bug-hunt" | "sql-speedrun" | "ai-vs-real";
  displayElo: number;
  solveMs: number;
  stageSplitsMs: number[];
  integrityScore: number;
  puzzleIds: string[];
}> = [
  {
    matchId: IDS.ghostMatches[0],
    userId: IDS.users.player,
    arenaSlug: "bug-hunt",
    displayElo: 1050,
    solveMs: 148200,
    stageSplitsMs: [49100, 52400, 46700],
    integrityScore: 0.94,
    puzzleIds: [IDS.puzzles.bug1, IDS.puzzles.bug2, IDS.puzzles.bug3],
  },
  {
    matchId: IDS.ghostMatches[1],
    userId: IDS.users.player,
    arenaSlug: "sql-speedrun",
    displayElo: 1220,
    solveMs: 132500,
    stageSplitsMs: [38500, 51200, 42800],
    integrityScore: 0.95,
    puzzleIds: [IDS.puzzles.sql1, IDS.puzzles.sql3, IDS.puzzles.sql4],
  },
  {
    matchId: IDS.ghostMatches[2],
    userId: IDS.users.player,
    arenaSlug: "ai-vs-real",
    displayElo: 1380,
    solveMs: 54000,
    stageSplitsMs: [11000, 10800, 10900, 11100, 10200],
    integrityScore: 0.97,
    puzzleIds: [IDS.puzzles.for1, IDS.puzzles.for2, IDS.puzzles.for3, IDS.puzzles.for4, IDS.puzzles.for5],
  },
  {
    matchId: IDS.ghostMatches[3],
    userId: IDS.users.privateUser,
    arenaSlug: "bug-hunt",
    displayElo: 1520,
    solveMs: 106400,
    stageSplitsMs: [30200, 39800, 36400],
    integrityScore: 0.98,
    puzzleIds: [IDS.puzzles.bug1, IDS.puzzles.bug3, IDS.puzzles.bug4],
  },
  {
    matchId: IDS.ghostMatches[4],
    userId: IDS.users.privateUser,
    arenaSlug: "sql-speedrun",
    displayElo: 1690,
    solveMs: 92800,
    stageSplitsMs: [24600, 38100, 30100],
    integrityScore: 0.98,
    puzzleIds: [IDS.puzzles.sql1, IDS.puzzles.sql2, IDS.puzzles.sql5],
  },
  {
    matchId: IDS.ghostMatches[5],
    userId: IDS.users.champion,
    arenaSlug: "sql-speedrun",
    displayElo: 1842,
    solveMs: 74900,
    stageSplitsMs: [19800, 29600, 25500],
    integrityScore: 0.99,
    puzzleIds: [IDS.puzzles.sql1, IDS.puzzles.sql2, IDS.puzzles.sql5],
  },
];

function buildGhostTimeline(seed: (typeof GHOST_SEEDS)[number]): VerifiedGhost {
  const events: VerifiedGhost["events"] = [
    { t_ms: 0, stage: 1, type: "stage_start", progress_pct: 0 },
  ];
  let elapsed = 0;
  const totalStages = seed.stageSplitsMs.length;
  seed.stageSplitsMs.forEach((splitMs, idx) => {
    const stageNum = idx + 1;
    const midpoint = elapsed + Math.round(splitMs * 0.55);
    const startPct = Math.round((idx / totalStages) * 100);
    const endPct = Math.round(((idx + 1) / totalStages) * 100);
    events.push({
      t_ms: midpoint,
      stage: stageNum,
      type: "checkpoint",
      progress_pct: Math.round((startPct + endPct) / 2),
    });
    elapsed += splitMs;
    events.push({
      t_ms: elapsed,
      stage: stageNum,
      type: stageNum === totalStages ? "duel_finish" : "stage_pass",
      progress_pct: endPct,
    });
  });

  return {
    match_id: seed.matchId,
    user_id: seed.userId,
    arena_slug: seed.arenaSlug,
    display_elo: seed.displayElo,
    division: computeDivision(seed.displayElo),
    is_ghost: true,
    disclosure: `Matched with Verified Ghost (${seed.displayElo} Elo) - real recorded human run.`,
    integrity_score: seed.integrityScore,
    solve_ms: seed.solveMs,
    stage_splits_ms: seed.stageSplitsMs,
    events,
  };
}

export async function runSeed(): Promise<void> {
  const storageRoot = path.resolve(
    process.cwd().includes("packages/db") ? "../.." : process.cwd(),
    process.env.LOCAL_R2_DIR ?? ".local-r2"
  );
  const storage = new LocalStorageProvider(storageRoot);

  // 1. Seed 3 Flagship Arenas
  const seedArenas = [
    { slug: "bug-hunt", title: "Bug Hunt", runtimeType: "js-worker", durationSec: 180, active: true },
    { slug: "sql-speedrun", title: "SQL Speedrun", runtimeType: "pglite-wasm", durationSec: 180, active: true },
    { slug: "ai-vs-real", title: "AI vs Real Forensics", runtimeType: "forensics-media", durationSec: 120, active: true },
  ];
  for (const arena of seedArenas) {
    await db
      .insert(arenas)
      .values(arena)
      .onConflictDoUpdate({
        target: arenas.slug,
        set: {
          title: arena.title,
          runtimeType: arena.runtimeType,
          durationSec: arena.durationSec,
          active: arena.active,
        },
      });
  }

  // 2. Seed 15 Verified Puzzles (5 per Arena)
  for (const puzzle of SEED_PUZZLES) {
    await db
      .insert(puzzles)
      .values({
        id: puzzle.id,
        arenaSlug: puzzle.arenaSlug,
        slug: puzzle.slug,
        title: puzzle.title,
        difficultyBand: puzzle.difficultyBand,
        stageOrder: puzzle.stageOrder,
        promptMarkdown: puzzle.promptMarkdown,
        payloadEncrypted: puzzle.payloadEncrypted,
        expectedHash: puzzle.expectedHash,
        retired: false,
      })
      .onConflictDoUpdate({
        target: puzzles.id,
        set: {
          title: puzzle.title,
          difficultyBand: puzzle.difficultyBand,
          stageOrder: puzzle.stageOrder,
          promptMarkdown: puzzle.promptMarkdown,
          payloadEncrypted: puzzle.payloadEncrypted,
          expectedHash: puzzle.expectedHash,
          retired: false,
        },
      });
  }

  // 3. Seed 4 Demo Users + Arena Ratings + Talent Profiles
  for (const u of DEMO_USERS) {
    await db
      .insert(users)
      .values({
        id: u.id,
        handle: u.handle,
        email: u.email,
        name: u.name,
        emailVerified: true,
        planTier: u.planTier,
        role: u.role,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          handle: u.handle,
          email: u.email,
          name: u.name,
          planTier: u.planTier,
          role: u.role,
        },
      });

    for (const arenaSlug of ["bug-hunt", "sql-speedrun", "ai-vs-real"] as const) {
      await db
        .insert(arenaRatings)
        .values({
          userId: u.id,
          arenaSlug,
          mu: u.mu,
          sigma: u.sigma,
          displayElo: u.elo,
          division: computeDivision(u.elo),
          verifiedMatches: u.verifiedMatches,
        })
        .onConflictDoUpdate({
          target: [arenaRatings.userId, arenaRatings.arenaSlug],
          set: {
            mu: u.mu,
            sigma: u.sigma,
            displayElo: u.elo,
            division: computeDivision(u.elo),
            verifiedMatches: u.verifiedMatches,
          },
        });
    }
  }

  await db
    .insert(talentProfiles)
    .values([
      {
        userId: IDS.users.champion,
        openToIntros: true,
        minCompBand: "$180k-$220k",
        preferredRoles: "Staff Backend Engineer, Founding Systems Engineer",
        proctoredVerified: true,
        pseudonym: "Candidate #9F4A",
      },
      {
        userId: IDS.users.privateUser,
        openToIntros: false,
        minCompBand: "$170k-$210k",
        preferredRoles: "Senior Data Platform Engineer",
        proctoredVerified: false,
        pseudonym: "Candidate #4B2C",
      },
    ])
    .onConflictDoNothing();

  // 4. Seed 1 B2B Org (Acme Systems with 25 intro credits)
  await db
    .insert(b2bOrgs)
    .values({
      id: IDS.orgs.acme,
      name: "Acme Systems",
      planTier: "b2b_starter",
      introCredits: 25,
      ownerUserId: IDS.users.recruiter,
    })
    .onConflictDoUpdate({
      target: b2bOrgs.id,
      set: {
        name: "Acme Systems",
        introCredits: 25,
        ownerUserId: IDS.users.recruiter,
      },
    });

  // 5. Seed 6 Calibrated Verified Ghost Timelines (1000-1900 Elo bands)
  for (const ghost of GHOST_SEEDS) {
    const timeline = buildGhostTimeline(ghost);
    const replayKey = `replays/ghost-${ghost.arenaSlug}-${ghost.displayElo}.json`;
    await storage.put(replayKey, JSON.stringify(timeline, null, 2), "application/json");

    await db
      .insert(matches)
      .values({
        id: ghost.matchId,
        arenaSlug: ghost.arenaSlug,
        mode: "ranked-1v1",
        puzzleIds: ghost.puzzleIds,
        startedAt: new Date("2026-12-20T12:00:00.000Z"),
        endedAt: new Date(new Date("2026-12-20T12:00:00.000Z").getTime() + ghost.solveMs),
        status: "completed",
      })
      .onConflictDoUpdate({
        target: matches.id,
        set: {
          arenaSlug: ghost.arenaSlug,
          puzzleIds: ghost.puzzleIds,
          status: "completed",
        },
      });

    await db
      .insert(matchParticipants)
      .values({
        matchId: ghost.matchId,
        userId: ghost.userId,
        isGhost: true,
        rawScore: ghost.stageSplitsMs.length * 100,
        solveMs: ghost.solveMs,
        stageSplitsMs: ghost.stageSplitsMs,
        integrityScore: ghost.integrityScore,
        eloBefore: ghost.displayElo,
        eloAfter: ghost.displayElo,
        eloDelta: 0,
        replayR2Key: replayKey,
        submittedAt: new Date(new Date("2026-12-20T12:00:00.000Z").getTime() + ghost.solveMs),
      })
      .onConflictDoUpdate({
        target: [matchParticipants.matchId, matchParticipants.userId],
        set: {
          isGhost: true,
          solveMs: ghost.solveMs,
          stageSplitsMs: ghost.stageSplitsMs,
          integrityScore: ghost.integrityScore,
          eloBefore: ghost.displayElo,
          eloAfter: ghost.displayElo,
          replayR2Key: replayKey,
        },
      });
  }

  console.log(
    `Seeded SkillDuel local DB: ${seedArenas.length} arenas, ${SEED_PUZZLES.length} puzzles, ${DEMO_USERS.length} users, 1 B2B org, ${GHOST_SEEDS.length} Verified Ghosts.`
  );
}

const isDirectRun = process.argv[1]?.endsWith("seed.ts");
if (isDirectRun) {
  runSeed()
    .then(() => closeDb())
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await closeDb();
      process.exit(1);
    });
}
