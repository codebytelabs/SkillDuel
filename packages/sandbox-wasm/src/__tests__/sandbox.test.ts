import { afterAll, describe, expect, it } from "vitest";
import { canonicalHash } from "@skillduel/shared/hash";
import {
  buildBugHuntWorkerSource,
  createLazyPyodideLoader,
  disposeSqlSandboxes,
  handleSandboxWorkerMessage,
  runBugHuntInSandbox,
  runBugHuntInWorker,
  runSqlInSandbox,
  SANDBOX_TIMEOUT_MS,
  warmSqlSchema,
  type MinimalWorkerLike,
} from "../index.js";

const SQL_PUZZLES = [
  {
    slug: "sql-top-spenders",
    schemaSql:
      "CREATE TABLE customers (id INT PRIMARY KEY, name TEXT NOT NULL, tier TEXT NOT NULL);\nCREATE TABLE orders (id INT PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id), amount_cents INT NOT NULL, status TEXT NOT NULL);",
    seedSql:
      "INSERT INTO customers (id, name, tier) VALUES (1, 'Ada', 'pro'), (2, 'Linus', 'free'), (3, 'Grace', 'pro'), (4, 'Alan', 'pro');\nINSERT INTO orders (id, customer_id, amount_cents, status) VALUES (1, 1, 12000, 'paid'), (2, 1, 8000, 'paid'), (3, 2, 5000, 'paid'), (4, 3, 9000, 'refunded'), (5, 3, 4000, 'paid'), (6, 4, 15000, 'paid');",
    starterSql:
      "SELECT c.name, SUM(o.amount_cents)::int AS total_cents\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\n-- filter paid orders\nGROUP BY c.id, c.name\nORDER BY total_cents DESC, c.name ASC\nLIMIT 3;",
    referenceSql:
      "SELECT c.name, SUM(o.amount_cents)::int AS total_cents\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nWHERE o.status = 'paid'\nGROUP BY c.id, c.name\nORDER BY total_cents DESC, c.name ASC\nLIMIT 3;",
    expectedRows: [
      { name: "Ada", total_cents: 20000 },
      { name: "Alan", total_cents: 15000 },
      { name: "Linus", total_cents: 5000 },
    ],
  },
  {
    slug: "sql-consecutive-days",
    schemaSql: "CREATE TABLE events (user_id INT NOT NULL, event_day DATE NOT NULL);",
    seedSql:
      "INSERT INTO events (user_id, event_day) VALUES (1, '2026-12-01'), (1, '2026-12-02'), (1, '2026-12-03'), (2, '2026-12-01'), (2, '2026-12-03'), (3, '2026-12-01'), (3, '2026-12-02');",
    starterSql:
      "SELECT DISTINCT e1.user_id\nFROM events e1\nORDER BY e1.user_id ASC;",
    referenceSql:
      "SELECT DISTINCT e1.user_id\nFROM events e1\nJOIN events e2 ON e2.user_id = e1.user_id AND e2.event_day = e1.event_day + INTERVAL '1 day'\nORDER BY e1.user_id ASC;",
    expectedRows: [{ user_id: 1 }, { user_id: 3 }],
  },
  {
    slug: "sql-latest-price",
    schemaSql:
      "CREATE TABLE prices (symbol TEXT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL, price_cents INT NOT NULL);",
    seedSql:
      "INSERT INTO prices (symbol, recorded_at, price_cents) VALUES ('ACME', '2026-12-01T10:00:00Z', 100), ('ACME', '2026-12-01T12:00:00Z', 115), ('BOLT', '2026-12-01T09:00:00Z', 250), ('BOLT', '2026-12-01T11:00:00Z', 240), ('CORE', '2026-12-01T08:00:00Z', 500);",
    starterSql: "SELECT symbol, price_cents FROM prices ORDER BY symbol ASC;",
    referenceSql:
      "SELECT DISTINCT ON (symbol) symbol, price_cents\nFROM prices\nORDER BY symbol ASC, recorded_at DESC;",
    expectedRows: [
      { symbol: "ACME", price_cents: 115 },
      { symbol: "BOLT", price_cents: 240 },
      { symbol: "CORE", price_cents: 500 },
    ],
  },
  {
    slug: "sql-accounts-no-invoices",
    schemaSql:
      "CREATE TABLE accounts (id INT PRIMARY KEY, org_name TEXT NOT NULL);\nCREATE TABLE invoices (id INT PRIMARY KEY, account_id INT NOT NULL REFERENCES accounts(id), amount_cents INT NOT NULL);",
    seedSql:
      "INSERT INTO accounts (id, org_name) VALUES (1, 'North'), (2, 'South'), (3, 'West');\nINSERT INTO invoices (id, account_id, amount_cents) VALUES (10, 1, 3000), (11, 1, 4500), (12, 3, 2000);",
    starterSql: "SELECT a.id, a.org_name FROM accounts a ORDER BY a.id ASC;",
    referenceSql:
      "SELECT a.id, a.org_name\nFROM accounts a\nLEFT JOIN invoices i ON i.account_id = a.id\nWHERE i.id IS NULL\nORDER BY a.id ASC;",
    expectedRows: [{ id: 2, org_name: "South" }],
  },
  {
    slug: "sql-dept-top-earner",
    schemaSql:
      "CREATE TABLE employees (id INT PRIMARY KEY, name TEXT NOT NULL, dept TEXT NOT NULL, salary INT NOT NULL);",
    seedSql:
      "INSERT INTO employees (id, name, dept, salary) VALUES (1, 'Maya', 'eng', 180), (2, 'Devon', 'eng', 210), (3, 'Sora', 'eng', 195), (4, 'Liam', 'data', 160), (5, 'Nora', 'data', 175);",
    starterSql:
      "SELECT dept, name, salary FROM (\n  SELECT dept, name, salary, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn\n  FROM employees\n) ranked ORDER BY dept ASC;",
    referenceSql:
      "SELECT dept, name, salary\nFROM (\n  SELECT dept, name, salary, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC, id ASC) AS rn\n  FROM employees\n) ranked\nWHERE rn = 1\nORDER BY dept ASC;",
    expectedRows: [
      { dept: "data", name: "Nora", salary: 175 },
      { dept: "eng", name: "Devon", salary: 210 },
    ],
  },
] as const;

const BUG_HUNT_PUZZLES = [
  {
    slug: "bug-window-rate-limit",
    entryFn: "countRecent",
    buggyCode:
      "function countRecent(timestamps, now, windowMs) {\n  return timestamps.filter((ts) => ts > now - windowMs && ts < now).length;\n}",
    referenceCode:
      "function countRecent(timestamps, now, windowMs) {\n  return timestamps.filter((ts) => ts >= now - windowMs && ts <= now).length;\n}",
    testCases: [
      { name: "includes exact boundary", args: [[1000, 1500, 2000], 2000, 1000], expected: 3 },
      { name: "excludes expired", args: [[999, 1000, 1800], 2000, 1000], expected: 2 },
      { name: "excludes future", args: [[1500, 2001], 2000, 1000], expected: 1 },
    ],
  },
  {
    slug: "bug-cart-qty-merge",
    entryFn: "sumQuantities",
    buggyCode:
      "function sumQuantities(items) {\n  const out = {};\n  for (const item of items) {\n    out[item.sku] = item.qty;\n  }\n  return out;\n}",
    referenceCode:
      "function sumQuantities(items) {\n  const out = {};\n  for (const item of items) {\n    out[item.sku] = (out[item.sku] || 0) + item.qty;\n  }\n  return out;\n}",
    testCases: [
      {
        name: "sums duplicate SKUs",
        args: [[{ sku: "A", qty: 2 }, { sku: "B", qty: 1 }, { sku: "A", qty: 3 }]],
        expected: { A: 5, B: 1 },
      },
      { name: "handles empty list", args: [[]], expected: {} },
    ],
  },
  {
    slug: "bug-merge-intervals",
    entryFn: "mergeIntervals",
    buggyCode:
      "function mergeIntervals(intervals) {\n  if (intervals.length === 0) return [];\n  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);\n  const merged = [sorted[0].slice()];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] < last[1]) {\n      last[1] = sorted[i][1];\n    } else {\n      merged.push(sorted[i].slice());\n    }\n  }\n  return merged;\n}",
    referenceCode:
      "function mergeIntervals(intervals) {\n  if (intervals.length === 0) return [];\n  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);\n  const merged = [sorted[0].slice()];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      merged.push(sorted[i].slice());\n    }\n  }\n  return merged;\n}",
    testCases: [
      {
        name: "merges nested and touching",
        args: [[[1, 6], [2, 4], [6, 8], [10, 12]]],
        expected: [[1, 8], [10, 12]],
      },
      {
        name: "sorts input first",
        args: [[[5, 7], [1, 3], [2, 6]]],
        expected: [[1, 7]],
      },
    ],
  },
  {
    slug: "bug-lru-eviction",
    entryFn: "runLru",
    buggyCode:
      'function runLru(capacity, ops) {\n  const map = new Map();\n  const results = [];\n  for (const [op, k, v] of ops) {\n    if (op === "get") {\n      results.push(map.has(k) ? map.get(k) : -1);\n    } else {\n      if (map.has(k)) map.delete(k);\n      map.set(k, v);\n      if (map.size > capacity) {\n        const oldest = map.keys().next().value;\n        map.delete(oldest);\n      }\n    }\n  }\n  return results;\n}',
    referenceCode:
      'function runLru(capacity, ops) {\n  const map = new Map();\n  const results = [];\n  for (const [op, k, v] of ops) {\n    if (op === "get") {\n      if (!map.has(k)) {\n        results.push(-1);\n      } else {\n        const val = map.get(k);\n        map.delete(k);\n        map.set(k, val);\n        results.push(val);\n      }\n    } else {\n      if (map.has(k)) map.delete(k);\n      map.set(k, v);\n      if (map.size > capacity) {\n        const oldest = map.keys().next().value;\n        map.delete(oldest);\n      }\n    }\n  }\n  return results;\n}',
    testCases: [
      {
        name: "evicts true LRU key",
        args: [
          2,
          [
            ["put", "a", 1],
            ["put", "b", 2],
            ["get", "a"],
            ["put", "c", 3],
            ["get", "b"],
            ["get", "a"],
          ],
        ],
        expected: [1, -1, 1],
      },
      {
        name: "updates existing value",
        args: [2, [["put", "a", 1], ["put", "a", 9], ["get", "a"]]],
        expected: [9],
      },
    ],
  },
  {
    slug: "bug-retry-backoff",
    entryFn: "backoffDelays",
    buggyCode:
      "function backoffDelays(baseMs, attempts, maxMs) {\n  const delays = [];\n  for (let i = 0; i < attempts; i++) {\n    delays.push(Math.min(baseMs * (i + 1), maxMs));\n  }\n  return delays;\n}",
    referenceCode:
      "function backoffDelays(baseMs, attempts, maxMs) {\n  const delays = [];\n  for (let i = 0; i < attempts; i++) {\n    delays.push(Math.min(baseMs * Math.pow(2, i), maxMs));\n  }\n  return delays;\n}",
    testCases: [
      { name: "doubles and caps", args: [100, 5, 1000], expected: [100, 200, 400, 800, 1000] },
      { name: "single attempt", args: [250, 1, 500], expected: [250] },
    ],
  },
] as const;

afterAll(async () => {
  await disposeSqlSandboxes();
});

describe("@skillduel/sandbox-wasm PGlite SQL runner", () => {
  for (const puzzle of SQL_PUZZLES) {
    it(`executes seeded puzzle ${puzzle.slug} in <50ms warm`, async () => {
      const warmed = await warmSqlSchema({
        schemaSql: puzzle.schemaSql,
        seedSql: puzzle.seedSql,
      });
      expect(warmed.ok).toBe(true);

      const res = await runSqlInSandbox({
        schemaSql: puzzle.schemaSql,
        seedSql: puzzle.seedSql,
        query: puzzle.referenceSql,
      });

      expect(res.ok).toBe(true);
      expect(res.coldStart).toBe(false);
      expect(res.execMs).toBeLessThan(50);
      expect(res.rows).toEqual(puzzle.expectedRows);
      expect(res.outputHash).toBe(canonicalHash(puzzle.expectedRows));

      const starterRes = await runSqlInSandbox({
        schemaSql: puzzle.schemaSql,
        seedSql: puzzle.seedSql,
        query: puzzle.starterSql,
      });
      expect(starterRes.outputHash).not.toBe(canonicalHash(puzzle.expectedRows));
    }, 15_000);
  }

  it("blocks destructive SQL writes against cached tables", async () => {
    const puzzle = SQL_PUZZLES[0];
    const dropRes = await runSqlInSandbox({
      schemaSql: puzzle.schemaSql,
      seedSql: puzzle.seedSql,
      query: "DROP TABLE orders;",
    });
    expect(dropRes.ok).toBe(false);

    const checkRes = await runSqlInSandbox({
      schemaSql: puzzle.schemaSql,
      seedSql: puzzle.seedSql,
      query: puzzle.referenceSql,
    });
    expect(checkRes.ok).toBe(true);
    expect(checkRes.outputHash).toBe(canonicalHash(puzzle.expectedRows));
  });

  it("rejects empty SQL queries cleanly", async () => {
    const res = await runSqlInSandbox({
      schemaSql: "CREATE TABLE t (id INT);",
      seedSql: "",
      query: "   ;  ",
    });
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe("EMPTY_QUERY");
  });
});

describe("@skillduel/sandbox-wasm Bug Hunt sandbox", () => {
  for (const puzzle of BUG_HUNT_PUZZLES) {
    it(`runs ${puzzle.slug} buggy vs reference solution`, async () => {
      const expectedHash = canonicalHash(puzzle.testCases.map((tc) => tc.expected));

      const buggyRes = await runBugHuntInSandbox({
        code: puzzle.buggyCode,
        entryFn: puzzle.entryFn,
        testCases: [...puzzle.testCases],
      });
      expect(buggyRes.allPassed).toBe(false);
      expect(buggyRes.outputHash).not.toBe(expectedHash);

      const refRes = await runBugHuntInSandbox({
        code: puzzle.referenceCode,
        entryFn: puzzle.entryFn,
        testCases: [...puzzle.testCases],
      });
      expect(refRes.ok).toBe(true);
      expect(refRes.allPassed).toBe(true);
      expect(refRes.passedCount).toBe(puzzle.testCases.length);
      expect(refRes.outputHash).toBe(expectedHash);
    });
  }

  it("terminates infinite loops at the 2,000ms watchdog", async () => {
    const start = performance.now();
    const res = await runBugHuntInSandbox({
      code: "function spin() { while (true) {} }",
      entryFn: "spin",
      testCases: [{ name: "infinite loop", args: [], expected: 1 }],
      timeoutMs: SANDBOX_TIMEOUT_MS,
    });
    const elapsed = performance.now() - start;

    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe("TIMEOUT");
    expect(elapsed).toBeGreaterThanOrEqual(1_850);
    expect(elapsed).toBeLessThan(3_500);
  }, 6_000);

  it.each([
    ["fetch", 'function probe() { return fetch("https://example.com"); }'],
    ["XMLHttpRequest", "function probe() { return new XMLHttpRequest(); }"],
    ["WebSocket", 'function probe() { return new WebSocket("wss://example.com"); }'],
    ["importScripts", 'function probe() { return importScripts("https://example.com/a.js"); }'],
  ])("blocks %s network access inside sandbox", async (_name, code) => {
    const res = await runBugHuntInSandbox({
      code,
      entryFn: "probe",
      testCases: [{ name: "blocked network", args: [], expected: null }],
    });
    expect(res.ok).toBe(false);
    expect(res.allPassed).toBe(false);
    expect(res.errorCode).toBe("NETWORK_DISABLED");
    expect(res.error).toMatch(/NETWORK_DISABLED/);
  });

  it("blocks dynamic code generation escapes (eval / Function)", async () => {
    const res = await runBugHuntInSandbox({
      code: 'function escape() { return new Function("return 1")(); }',
      entryFn: "escape",
      testCases: [{ name: "no Function ctor", args: [], expected: 1 }],
    });
    expect(res.ok).toBe(false);
    expect(res.allPassed).toBe(false);
  });

  it("terminates mock worker on timeout via runBugHuntInWorker", async () => {
    let terminated = false;
    const worker: MinimalWorkerLike = {
      onmessage: null,
      onerror: null,
      postMessage() {
        // Deliberately never replies to simulate hung worker.
      },
      terminate() {
        terminated = true;
      },
    };
    const res = await runBugHuntInWorker(
      {
        code: "function noop() { return 1; }",
        entryFn: "noop",
        testCases: [{ name: "hang", args: [], expected: 1 }],
        timeoutMs: 60,
      },
      () => worker
    );
    expect(terminated).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe("TIMEOUT");
    expect(buildBugHuntWorkerSource()).toContain("NETWORK_DISABLED");
  });
});

describe("@skillduel/sandbox-wasm worker protocol & Pyodide hook", () => {
  it("dispatches worker protocol messages and keeps Pyodide lazy", async () => {
    const statusMsg = await handleSandboxWorkerMessage({
      id: "msg-1",
      type: "pyodide-status",
    });
    expect(statusMsg.type).toBe("pyodide-status");
    if (statusMsg.type === "pyodide-status") {
      expect(statusMsg.status.loaded).toBe(false);
    }

    const loader = createLazyPyodideLoader({
      loadModule: async () => ({
        loadPyodide: async () => ({
          runPythonAsync: async <T,>(code: string) => (`ran:${code}`) as T,
          globals: { get: () => undefined, set: () => {} },
        }),
      }),
    });
    expect(loader.getStatus().loaded).toBe(false);
    const out = await loader.runPython<string>("print(1)");
    expect(out).toBe("ran:print(1)");
    expect(loader.getStatus().loaded).toBe(true);
  });
});
