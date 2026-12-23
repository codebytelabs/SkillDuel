import dotenv from "dotenv";
import path from "node:path";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const globalForDb = globalThis as unknown as {
  __skillduelSql?: ReturnType<typeof postgres>;
  __skillduelDb?: PostgresJsDatabase<typeof schema>;
};

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL ?? "postgresql://localhost:5432/skillduel_dev";
}

export function getSqlClient(): ReturnType<typeof postgres> {
  if (!globalForDb.__skillduelSql) {
    const url = getDatabaseUrl();
    const isLocal = /localhost|127\.0\.0\.1|::1/i.test(url);
    const isPooled = /:6543\b|pooler\.supabase\.com/i.test(url);
    const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
    globalForDb.__skillduelSql = postgres(url, {
      max: isServerless ? 8 : 10,
      idle_timeout: isServerless ? 5 : 20,
      max_lifetime: isServerless ? 60 : undefined,
      connect_timeout: 5,
      prepare: !isPooled,
      fetch_types: !isPooled,
      ssl: isLocal ? undefined : "require",
    });
  }
  return globalForDb.__skillduelSql;
}

export function getDb(): PostgresJsDatabase<typeof schema> {
  if (!globalForDb.__skillduelDb) {
    globalForDb.__skillduelDb = drizzle(getSqlClient(), { schema });
  }
  return globalForDb.__skillduelDb;
}

export const db = getDb();

export async function closeDb(): Promise<void> {
  if (globalForDb.__skillduelSql) {
    await globalForDb.__skillduelSql.end({ timeout: 5 });
    globalForDb.__skillduelSql = undefined;
    globalForDb.__skillduelDb = undefined;
  }
}
