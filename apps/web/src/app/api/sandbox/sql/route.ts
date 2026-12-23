import { NextResponse } from "next/server";
import { z } from "zod";
import { getSqlClient } from "@skillduel/db";
import { runSqlInSandbox } from "@skillduel/sandbox-wasm";

export const dynamic = "force-dynamic";

const SqlRequestSchema = z
  .object({
    puzzleId: z.string().uuid().optional(),
    puzzle_id: z.string().uuid().optional(),
    sql: z.string().min(1).max(20_000),
  })
  .refine((value) => Boolean(value.puzzleId || value.puzzle_id), {
    message: "puzzleId is required.",
  })
  .transform((value) => ({
    puzzleId: (value.puzzleId ?? value.puzzle_id) as string,
    sql: value.sql,
  }));

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SqlRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid SQL sandbox request.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const sql = getSqlClient();
  const rows = await sql<
    Array<{ id: string; payload_encrypted: Record<string, unknown> }>
  >`
    SELECT id, payload_encrypted
    FROM puzzles
    WHERE id = ${parsed.data.puzzleId} AND arena_slug = 'sql-speedrun'
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "SQL puzzle not found." }, { status: 404 });
  }

  const payload = rows[0].payload_encrypted;
  const schemaSql =
    typeof payload.schema_sql === "string"
      ? payload.schema_sql
      : typeof payload.schemaSql === "string"
        ? payload.schemaSql
        : typeof payload.setupSql === "string"
          ? payload.setupSql
          : "";
  const seedSql =
    typeof payload.seed_sql === "string"
      ? payload.seed_sql
      : typeof payload.seedSql === "string"
        ? payload.seedSql
        : "";

  if (!schemaSql) {
    return NextResponse.json(
      { error: "Puzzle schema SQL missing." },
      { status: 500 }
    );
  }

  const result = await runSqlInSandbox({
    schemaSql,
    seedSql,
    query: parsed.data.sql,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: result.error,
        timedOut: result.errorCode === "TIMEOUT",
        execMs: result.execMs,
        columns: [],
        rows: [],
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      columns: result.columns,
      rows: result.rows,
      rowCount: result.rows.length,
      execMs: result.execMs,
      outputHash: result.outputHash,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
