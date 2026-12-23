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
    globalForDb.__skillduelSql = postgres(getDatabaseUrl(), {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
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
