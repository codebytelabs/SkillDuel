import { PGlite } from "@electric-sql/pglite";
import {
  canonicalHashBrowserSafe,
  clampTimeoutMs,
  normalizeSqlRows,
  type SqlRunInput,
  type SqlRunResult,
} from "./worker-protocol.js";

interface CachedSqlDb {
  key: string;
  db: PGlite;
}

const schemaCache = new Map<string, Promise<CachedSqlDb>>();

function makeSchemaCacheKey(schemaSql: string, seedSql: string): string {
  return `${schemaSql.trim()}\0${seedSql.trim()}`;
}

async function createSeededPGlite(
  key: string,
  schemaSql: string,
  seedSql: string
): Promise<CachedSqlDb> {
  let db: PGlite;
  if (typeof window === "undefined" && typeof process !== "undefined" && process.versions?.node) {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const { createRequire } = await import("node:module");
    const cwd = process.cwd();
    const candidates = [
      path.join(cwd, "src/app/api/sandbox/sql/pglite"),
      path.join(cwd, "apps/web/src/app/api/sandbox/sql/pglite"),
      path.join(cwd, "node_modules/@electric-sql/pglite/dist"),
      path.join(cwd, "../../node_modules/@electric-sql/pglite/dist"),
      path.join(cwd, "../../packages/sandbox-wasm/node_modules/@electric-sql/pglite/dist"),
      path.join(cwd, "packages/sandbox-wasm/node_modules/@electric-sql/pglite/dist"),
      path.join(cwd, "../packages/sandbox-wasm/node_modules/@electric-sql/pglite/dist"),
    ];
    try {
      const req = createRequire(import.meta.url);
      const entryPath = req.resolve("@electric-sql/pglite");
      candidates.push(path.dirname(entryPath));
    } catch {
      // Fall back to cwd-relative candidate paths.
    }
    const distDir = candidates.find(
      (dir) =>
        fs.existsSync(path.join(dir, "pglite.wasm")) &&
        fs.existsSync(path.join(dir, "pglite.data"))
    );
    if (distDir) {
      const wasmBytes = fs.readFileSync(path.join(distDir, "pglite.wasm"));
      const dataBytes = fs.readFileSync(path.join(distDir, "pglite.data"));
      const wasmModule = await WebAssembly.compile(wasmBytes);
      const fsBundle = new Blob([dataBytes]);
      db = new PGlite({ wasmModule, fsBundle });
    } else {
      db = new PGlite();
    }
  } else {
    db = new PGlite();
  }
  await db.waitReady;
  if (schemaSql.trim().length > 0) {
    await db.exec(schemaSql);
  }
  if (seedSql.trim().length > 0) {
    await db.exec(seedSql);
  }
  return { key, db };
}

async function getOrInitDb(
  schemaSql: string,
  seedSql: string
): Promise<{ entry: CachedSqlDb; coldStart: boolean }> {
  const key = makeSchemaCacheKey(schemaSql, seedSql);
  const existing = schemaCache.get(key);
  if (existing) {
    return { entry: await existing, coldStart: false };
  }
  const initPromise = createSeededPGlite(key, schemaSql, seedSql);
  schemaCache.set(key, initPromise);
  try {
    const entry = await initPromise;
    return { entry, coldStart: true };
  } catch (err) {
    schemaCache.delete(key);
    throw err;
  }
}

export async function warmSqlSchema(input: {
  schemaSql: string;
  seedSql: string;
}): Promise<{ ok: boolean; initMs: number; error?: string }> {
  const start = performance.now();
  try {
    await getOrInitDb(input.schemaSql, input.seedSql);
    return { ok: true, initMs: performance.now() - start };
  } catch (err) {
    return {
      ok: false,
      initMs: performance.now() - start,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function evictSchemaCache(key: string): Promise<void> {
  const pending = schemaCache.get(key);
  schemaCache.delete(key);
  if (!pending) return;
  try {
    const entry = await pending;
    await entry.db.close();
  } catch {
    // Best-effort cleanup of terminated or failed PGlite instance.
  }
}

export async function disposeSqlSandboxes(): Promise<void> {
  const entries = Array.from(schemaCache.entries());
  schemaCache.clear();
  await Promise.allSettled(
    entries.map(async ([, promise]) => {
      const entry = await promise;
      await entry.db.close();
    })
  );
}

function stripTrailingSemicolon(sql: string): string {
  return sql.trim().replace(/;+\s*$/, "").trim();
}

export async function runSqlInSandbox(input: SqlRunInput): Promise<SqlRunResult> {
  const timeoutMs = clampTimeoutMs(input.timeoutMs);
  const cleanedQuery = stripTrailingSemicolon(input.query);

  if (cleanedQuery.length === 0) {
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      outputHash: null,
      execMs: 0,
      coldStart: false,
      errorCode: "EMPTY_QUERY",
      error: "SQL query must not be empty.",
    };
  }

  let entry: CachedSqlDb;
  let coldStart = false;
  try {
    const init = await getOrInitDb(input.schemaSql, input.seedSql);
    entry = init.entry;
    coldStart = init.coldStart;
  } catch (err) {
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      outputHash: null,
      execMs: 0,
      coldStart: true,
      errorCode: "EXECUTION_ERROR",
      error: err instanceof Error ? err.message : String(err),
    };
  }

  const execStart = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  const queryPromise = (async () => {
    // Enforce read-only execution so cached puzzle tables cannot be mutated.
    await entry.db.exec("BEGIN READ ONLY");
    try {
      await entry.db.exec(`SET LOCAL statement_timeout = ${timeoutMs}`);
      const result = await entry.db.query<Record<string, unknown>>(cleanedQuery);
      return result;
    } finally {
      try {
        await entry.db.exec("ROLLBACK");
      } catch {
        // Ignore rollback errors if connection aborted or timed out.
      }
    }
  })();

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(new Error(`TIMEOUT: SQL query exceeded ${timeoutMs}ms watchdog.`));
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([queryPromise, timeoutPromise]);
    const execMs = performance.now() - execStart;
    const columns = result.fields.map((field) => field.name.trim());
    const rows = normalizeSqlRows(result.rows, {
      sortRows: input.sortRows ?? false,
    });
    const outputHash = await canonicalHashBrowserSafe(rows);

    return {
      ok: true,
      columns,
      rows,
      rowCount: rows.length,
      outputHash,
      execMs,
      coldStart,
    };
  } catch (err) {
    const execMs = performance.now() - execStart;
    const message = err instanceof Error ? err.message : String(err);
    const isTimeout =
      timedOut ||
      /statement timeout|canceling statement due to statement timeout|TIMEOUT:/i.test(
        message
      );

    if (isTimeout) {
      await evictSchemaCache(entry.key);
    }

    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      outputHash: null,
      execMs,
      coldStart,
      errorCode: isTimeout ? "TIMEOUT" : "EXECUTION_ERROR",
      error: message,
    };
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}
