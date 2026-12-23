import {
  computeDivision,
  DEFAULT_DISPLAY_ELO,
  type ArenaSlug,
  type PuzzlePayload,
  type RuntimeType,
} from "@skillduel/shared/domain";
import {
  arenas,
  arenaRatings,
  db,
  matchParticipants,
  matches,
  puzzles,
  users,
} from "@skillduel/db";
import type {
  ClientArenaMeta,
  ClientStagePuzzle,
  GhostOpponentMeta,
} from "./types";

function parseSchemaTables(
  schemaSql: string
): Array<{ table: string; columns: Array<{ name: string; type: string }> }> {
  const results: Array<{ table: string; columns: Array<{ name: string; type: string }> }> = [];
  const tableRegex = /CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]*?)\);/gi;
  let match: RegExpExecArray | null;
  while ((match = tableRegex.exec(schemaSql)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const cols = body
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((colDef) => {
        const tokens = colDef.split(/\s+/);
        return {
          name: tokens[0] ?? "",
          type: tokens.slice(1).join(" "),
        };
      })
      .filter((col) => col.name.length > 0);
    results.push({ table: tableName, columns: cols });
  }
  return results;
}

// Strictly strips secret verification fields (expected_hash, reference_sql,
// reference_solution, label, artifact_hint, artifact_region) before client send.
function toClientStage(row: {
  id: string;
  slug: string;
  title: string;
  stageOrder: number;
  difficultyBand: number;
  promptMarkdown: string;
  payloadEncrypted: PuzzlePayload;
}): ClientStagePuzzle {
  const payload = row.payloadEncrypted;

  if (payload.kind === "sql-speedrun") {
    return {
      kind: "sql-speedrun",
      id: row.id,
      slug: row.slug,
      title: row.title,
      stageOrder: row.stageOrder,
      difficultyBand: row.difficultyBand,
      promptMarkdown: row.promptMarkdown,
      schemaSql: payload.schema_sql,
      starterSql: payload.starter_sql,
      expectedColumns: payload.expected_columns,
      tableColumns: parseSchemaTables(payload.schema_sql),
    };
  }

  if (payload.kind === "bug-hunt") {
    return {
      kind: "bug-hunt",
      id: row.id,
      slug: row.slug,
      title: row.title,
      stageOrder: row.stageOrder,
      difficultyBand: row.difficultyBand,
      promptMarkdown: row.promptMarkdown,
      entryFn: payload.entry_fn,
      buggyCode: payload.buggy_code,
      testCases: payload.test_cases.map((tc) => ({
        name: tc.name,
        args: tc.args,
        expected: tc.expected,
      })),
    };
  }

  const safeMediaUrl =
    payload.media_url.startsWith("/assets/forensics/photo-")
      ? payload.media_url
      : row.stageOrder % 2 === 0
        ? "/assets/forensics/photo-cafe-ai.png"
        : "/assets/forensics/photo-tokyo-real.png";

  return {
    kind: "ai-vs-real",
    id: row.id,
    slug: row.slug,
    title: row.title,
    stageOrder: row.stageOrder,
    difficultyBand: row.difficultyBand,
    promptMarkdown: row.promptMarkdown,
    mediaUrl: safeMediaUrl,
    mediaType: payload.media_type,
    roundTimeMs: payload.round_time_ms,
  };
}

// Local stripped fallback payloads used only when Postgres is temporarily offline.
const FALLBACK_ARENAS: Record<ArenaSlug, Omit<ClientArenaMeta, "isDaily">> = {
  "bug-hunt": {
    slug: "bug-hunt",
    title: "Bug Hunt",
    runtimeType: "js-worker",
    durationSec: 180,
    stageCount: 3,
  },
  "sql-speedrun": {
    slug: "sql-speedrun",
    title: "SQL Speedrun",
    runtimeType: "pglite-wasm",
    durationSec: 180,
    stageCount: 3,
  },
  "ai-vs-real": {
    slug: "ai-vs-real",
    title: "AI vs Real",
    runtimeType: "forensics-media",
    durationSec: 120,
    stageCount: 10, // 12s/round · 120s total
  },
};

const FALLBACK_STAGES: Record<ArenaSlug, ClientStagePuzzle[]> = {
  "sql-speedrun": [
    {
      kind: "sql-speedrun",
      id: "30000000-0000-4000-8000-000000000011",
      slug: "sql-top-spenders",
      title: "Top 3 Paid Customers",
      stageOrder: 1,
      difficultyBand: 1,
      promptMarkdown:
        "Return the top 3 customers by total paid order amount (name, total_cents as integer). Break ties by name ascending.",
      schemaSql:
        "CREATE TABLE customers (id INT PRIMARY KEY, name TEXT NOT NULL, tier TEXT NOT NULL);\nCREATE TABLE orders (id INT PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id), amount_cents INT NOT NULL, status TEXT NOT NULL);",
      starterSql:
        "SELECT c.name, SUM(o.amount_cents)::int AS total_cents\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\n-- filter paid orders\nGROUP BY c.id, c.name\nORDER BY total_cents DESC, c.name ASC\nLIMIT 3;",
      expectedColumns: ["name", "total_cents"],
      tableColumns: parseSchemaTables(
        "CREATE TABLE customers (id INT PRIMARY KEY, name TEXT NOT NULL, tier TEXT NOT NULL);\nCREATE TABLE orders (id INT PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id), amount_cents INT NOT NULL, status TEXT NOT NULL);"
      ),
    },
    {
      kind: "sql-speedrun",
      id: "30000000-0000-4000-8000-000000000013",
      slug: "sql-latest-price",
      title: "Latest Quote Per Symbol",
      stageOrder: 2,
      difficultyBand: 2,
      promptMarkdown:
        "Return each symbol with its most recent price_cents based on recorded_at, ordered by symbol ascending.",
      schemaSql:
        "CREATE TABLE prices (symbol TEXT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL, price_cents INT NOT NULL);",
      starterSql:
        "SELECT symbol, price_cents\nFROM prices\nORDER BY symbol ASC;",
      expectedColumns: ["symbol", "price_cents"],
      tableColumns: parseSchemaTables(
        "CREATE TABLE prices (symbol TEXT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL, price_cents INT NOT NULL);"
      ),
    },
    {
      kind: "sql-speedrun",
      id: "30000000-0000-4000-8000-000000000014",
      slug: "sql-accounts-no-invoices",
      title: "Accounts Missing Invoices",
      stageOrder: 3,
      difficultyBand: 1,
      promptMarkdown:
        "Find every account (id, org_name) with zero matching rows in invoices, ordered by id ascending.",
      schemaSql:
        "CREATE TABLE accounts (id INT PRIMARY KEY, org_name TEXT NOT NULL);\nCREATE TABLE invoices (id INT PRIMARY KEY, account_id INT NOT NULL REFERENCES accounts(id), amount_cents INT NOT NULL);",
      starterSql:
        "SELECT a.id, a.org_name\nFROM accounts a\nORDER BY a.id ASC;",
      expectedColumns: ["id", "org_name"],
      tableColumns: parseSchemaTables(
        "CREATE TABLE accounts (id INT PRIMARY KEY, org_name TEXT NOT NULL);\nCREATE TABLE invoices (id INT PRIMARY KEY, account_id INT NOT NULL REFERENCES accounts(id), amount_cents INT NOT NULL);"
      ),
    },
  ],
  "bug-hunt": [
    {
      kind: "bug-hunt",
      id: "30000000-0000-4000-8000-000000000001",
      slug: "bug-window-rate-limit",
      title: "Sliding Window Rate Limit",
      stageOrder: 1,
      difficultyBand: 1,
      promptMarkdown:
        "Fix countRecent(timestamps, now, windowMs) so timestamps strictly older than now - windowMs are excluded and exact boundary timestamps count as inside the window.",
      entryFn: "countRecent",
      buggyCode:
        "function countRecent(timestamps, now, windowMs) {\n  return timestamps.filter((ts) => ts > now - windowMs && ts < now).length;\n}",
      testCases: [
        { name: "includes exact boundary", args: [[1000, 1500, 2000], 2000, 1000], expected: 3 },
        { name: "excludes expired", args: [[999, 1000, 1800], 2000, 1000], expected: 2 },
        { name: "excludes future", args: [[1500, 2001], 2000, 1000], expected: 1 },
      ],
    },
    {
      kind: "bug-hunt",
      id: "30000000-0000-4000-8000-000000000002",
      slug: "bug-cart-qty-merge",
      title: "Cart Quantity Aggregation",
      stageOrder: 2,
      difficultyBand: 1,
      promptMarkdown:
        "Fix sumQuantities(items) so duplicate SKUs accumulate their quantities instead of overwriting the previous count.",
      entryFn: "sumQuantities",
      buggyCode:
        "function sumQuantities(items) {\n  const out = {};\n  for (const item of items) {\n    out[item.sku] = item.qty;\n  }\n  return out;\n}",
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
      kind: "bug-hunt",
      id: "30000000-0000-4000-8000-000000000003",
      slug: "bug-merge-intervals",
      title: "Merge Overlapping Windows",
      stageOrder: 3,
      difficultyBand: 2,
      promptMarkdown:
        "Fix mergeIntervals(intervals) so unsorted, touching, and nested intervals merge cleanly without dropping the wider end bound.",
      entryFn: "mergeIntervals",
      buggyCode:
        "function mergeIntervals(intervals) {\n  if (intervals.length === 0) return [];\n  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);\n  const merged = [sorted[0].slice()];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] < last[1]) {\n      last[1] = sorted[i][1];\n    } else {\n      merged.push(sorted[i].slice());\n    }\n  }\n  return merged;\n}",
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
  ],
  "ai-vs-real": [
    {
      kind: "ai-vs-real",
      id: "30000000-0000-4000-8000-000000000021",
      slug: "forensics-case-01",
      title: "Urban Street Optics",
      stageOrder: 1,
      difficultyBand: 1,
      promptMarkdown:
        "Inspect light reflections, signage kerning, and shadow alignment. Real capture or synthetic AI?",
      mediaUrl: "/assets/forensics/photo-tokyo-real.png",
      mediaType: "image",
      roundTimeMs: 12_000,
    },
    {
      kind: "ai-vs-real",
      id: "30000000-0000-4000-8000-000000000022",
      slug: "forensics-case-02",
      title: "Cafe Interior Lighting",
      stageOrder: 2,
      difficultyBand: 1,
      promptMarkdown:
        "Audit specular highlights on glassware and repeating textures. Real capture or synthetic AI?",
      mediaUrl: "/assets/forensics/photo-cafe-ai.png",
      mediaType: "image",
      roundTimeMs: 12_000,
    },
    {
      kind: "ai-vs-real",
      id: "30000000-0000-4000-8000-000000000023",
      slug: "forensics-case-03",
      title: "Window Frame Perspective",
      stageOrder: 3,
      difficultyBand: 2,
      promptMarkdown:
        "Trace perspective vanishing lines along the architectural edges. Real capture or synthetic AI?",
      mediaUrl: "/assets/forensics/photo-tokyo-real.png",
      mediaType: "image",
      roundTimeMs: 12_000,
    },
    {
      kind: "ai-vs-real",
      id: "30000000-0000-4000-8000-000000000024",
      slug: "forensics-case-04",
      title: "Tabletop Surface Grain",
      stageOrder: 4,
      difficultyBand: 2,
      promptMarkdown:
        "Check depth-of-field bokeh consistency and edge sharpness. Real capture or synthetic AI?",
      mediaUrl: "/assets/forensics/photo-cafe-ai.png",
      mediaType: "image",
      roundTimeMs: 12_000,
    },
    {
      kind: "ai-vs-real",
      id: "30000000-0000-4000-8000-000000000025",
      slug: "forensics-case-05",
      title: "Evening Signage Contrast",
      stageOrder: 5,
      difficultyBand: 3,
      promptMarkdown:
        "Verify micro-typography stability across lit signage surfaces. Real capture or synthetic AI?",
      mediaUrl: "/assets/forensics/photo-tokyo-real.png",
      mediaType: "image",
      roundTimeMs: 12_000,
    },
  ],
};

function buildGhostDisclosure(ghostElo: number): string {
  return `Matched with Calibrated Ghost Benchmark (${ghostElo} Elo, within +/-150 Elo of your ladder rating).`;
}

const FALLBACK_PLAYER_ELO = 1200;

function calibrateGhostElo(playerElo: number, candidateElo: number): number {
  if (Math.abs(candidateElo - playerElo) <= 120) {
    return candidateElo;
  }
  const adjusted = Math.max(850, playerElo + 35);
  return Math.max(playerElo - 120, Math.min(playerElo + 120, adjusted));
}

const FALLBACK_GHOSTS: Record<ArenaSlug, GhostOpponentMeta> = {
  "bug-hunt": {
    userId: "10000000-0000-4000-8000-000000000001",
    label: "CALIBRATED GHOST",
    displayElo: 1205,
    division: computeDivision(1205),
    isGhost: true,
    disclosure: buildGhostDisclosure(1205),
    solveMs: 148_200,
    stageSplitsMs: [49_100, 52_400, 46_700],
  },
  "sql-speedrun": {
    userId: "10000000-0000-4000-8000-000000000001",
    label: "CALIBRATED GHOST",
    displayElo: 1220,
    division: computeDivision(1220),
    isGhost: true,
    disclosure: buildGhostDisclosure(1220),
    solveMs: 132_500,
    stageSplitsMs: [38_500, 51_200, 42_800],
  },
  "ai-vs-real": {
    userId: "10000000-0000-4000-8000-000000000001",
    label: "CALIBRATED GHOST",
    displayElo: 1235,
    division: computeDivision(1235),
    isGhost: true,
    disclosure: buildGhostDisclosure(1235),
    solveMs: 54_000,
    stageSplitsMs: [11_000, 10_800, 10_900, 11_100, 10_200],
  },
};

export interface LoadedArenaBundle {
  arena: ClientArenaMeta;
  stages: ClientStagePuzzle[];
  ghost: GhostOpponentMeta;
  playerElo: number;
  dbConnected: boolean;
}

export async function loadArenaBundle(
  slug: ArenaSlug,
  isDaily: boolean
): Promise<LoadedArenaBundle> {
  const maxStages = slug === "ai-vs-real" ? 10 : 3;

  try {
    const dbLoad = (async () => {
      const arenaRows = await db.select().from(arenas);
      const allPuzzles = await db.select().from(puzzles);
      const allMatches = await db.select().from(matches);
      const allParticipants = await db.select().from(matchParticipants);
      const allUsers = await db.select().from(users);
      const allRatings = await db.select().from(arenaRatings);
      return [
        arenaRows,
        allPuzzles,
        allMatches,
        allParticipants,
        allUsers,
        allRatings,
      ] as const;
    })();

    const [
      arenaRows,
      allPuzzles,
      allMatches,
      allParticipants,
      allUsers,
      allRatings,
    ] = await Promise.race([
      dbLoad,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Arena bundle DB timeout")), 4_000)
      ),
    ]);

    const arenaRow = arenaRows.find((a) => a.slug === slug);
    const puzzleRows = allPuzzles
      .filter((p) => p.arenaSlug === slug && !p.retired)
      .sort((a, b) => a.stageOrder - b.stageOrder)
      .slice(0, maxStages);

    const playerUser = allUsers.find((u) => u.email === "player@local.dev");
    const playerRating = playerUser
      ? allRatings.find((r) => r.userId === playerUser.id && r.arenaSlug === slug)
      : undefined;
    const playerElo = playerRating?.displayElo ?? DEFAULT_DISPLAY_ELO;

    const arenaMatchIds = new Set(
      allMatches.filter((m) => m.arenaSlug === slug).map((m) => m.id)
    );

    const ghostCandidates = allParticipants
      .filter(
        (g) =>
          arenaMatchIds.has(g.matchId) &&
          g.isGhost &&
          g.solveMs > 0 &&
          Array.isArray(g.stageSplitsMs) &&
          g.stageSplitsMs.length > 0
      )
      .sort(
        (a, b) =>
          Math.abs((a.eloBefore ?? DEFAULT_DISPLAY_ELO) - playerElo) -
          Math.abs((b.eloBefore ?? DEFAULT_DISPLAY_ELO) - playerElo)
      );

    const activeGhost = ghostCandidates[0];

    if (arenaRow && puzzleRows.length > 0) {
      const stages = puzzleRows.map((row) =>
        toClientStage({
          id: row.id,
          slug: row.slug,
          title: row.title,
          stageOrder: row.stageOrder,
          difficultyBand: row.difficultyBand,
          promptMarkdown: row.promptMarkdown,
          payloadEncrypted: row.payloadEncrypted,
        })
      );

      const rawGhostElo =
        activeGhost?.eloBefore ?? FALLBACK_GHOSTS[slug].displayElo;
      const ghostElo = calibrateGhostElo(playerElo, rawGhostElo);
      const ghost: GhostOpponentMeta = activeGhost
        ? {
            userId: activeGhost.userId,
            label: "CALIBRATED GHOST",
            displayElo: ghostElo,
            division: computeDivision(ghostElo),
            isGhost: true,
            disclosure: buildGhostDisclosure(ghostElo),
            solveMs: activeGhost.solveMs,
            stageSplitsMs: activeGhost.stageSplitsMs,
          }
        : {
            ...FALLBACK_GHOSTS[slug],
            displayElo: ghostElo,
            division: computeDivision(ghostElo),
            disclosure: buildGhostDisclosure(ghostElo),
          };

      return {
        arena: {
          slug,
          title: arenaRow.title,
          runtimeType: arenaRow.runtimeType as RuntimeType,
          durationSec: arenaRow.durationSec,
          stageCount: stages.length,
          isDaily,
        },
        stages,
        ghost,
        playerElo,
        dbConnected: true,
      };
    }
  } catch {
    // Fall back to stripped static fixtures when local Postgres is unavailable.
  }

  return {
    arena: {
      ...FALLBACK_ARENAS[slug],
      isDaily,
    },
    stages: FALLBACK_STAGES[slug],
    ghost: FALLBACK_GHOSTS[slug],
    playerElo: FALLBACK_PLAYER_ELO,
    dbConnected: false,
  };
}
