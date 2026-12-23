import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function loadEnvLocal() {
  const envPath = path.join(repoRoot, ".env.local");
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function checkRedisPing(redisUrl) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(redisUrl);
    const host = parsed.hostname || "localhost";
    const port = Number(parsed.port || 6379);
    const socket = net.createConnection({ host, port });
    let buffer = "";

    const timeout = setTimeout(() => {
      socket.destroy();
      reject(new Error(`Redis PING timed out at ${host}:${port}`));
    }, 3000);

    socket.on("connect", () => {
      if (parsed.password) {
        const pass = decodeURIComponent(parsed.password);
        socket.write(`*2\r\n$4\r\nAUTH\r\n$${Buffer.byteLength(pass)}\r\n${pass}\r\n`);
      }
      socket.write("*1\r\n$4\r\nPING\r\n");
    });

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      if (buffer.includes("+PONG")) {
        clearTimeout(timeout);
        socket.end();
        resolve(`${host}:${port}`);
      } else if (buffer.includes("-ERR") || buffer.includes("-WRONGPASS")) {
        clearTimeout(timeout);
        socket.destroy();
        reject(new Error(`Redis error response: ${buffer.trim()}`));
      }
    });

    socket.on("error", (err) => {
      clearTimeout(timeout);
      reject(new Error(`Redis unreachable at ${host}:${port}: ${err.message}`));
    });
  });
}

function ensurePostgresDatabase(databaseUrl) {
  const parsed = new URL(databaseUrl);
  const dbName = parsed.pathname.replace(/^\//, "");
  if (!dbName || !/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid database name in DATABASE_URL: "${dbName}"`);
  }
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = "/postgres";

  const code = `
    import postgres from "postgres";
    (async () => {
      const admin = postgres(process.env.ADMIN_URL, { max: 1, connect_timeout: 5 });
      const dbName = process.env.TARGET_DB;
      const exists = await admin\`SELECT 1 FROM pg_database WHERE datname = \${dbName}\`;
      if (exists.length === 0) {
        await admin.unsafe(\`CREATE DATABASE "\${dbName}"\`);
        console.log("Created database:", dbName);
      } else {
        console.log("Database already exists:", dbName);
      }
      await admin.end({ timeout: 3 });
    })().catch((err) => { console.error(err); process.exit(1); });
  `;

  execFileSync("pnpm", ["--filter", "@skillduel/db", "exec", "tsx", "-e", code], {
    cwd: repoRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      ADMIN_URL: adminUrl.toString(),
      TARGET_DB: dbName,
    },
  });
}

function verifySeedCounts() {
  const code = `
    import postgres from "postgres";
    (async () => {
      const sql = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 5 });
      const [arenas] = await sql\`SELECT count(*)::int AS c FROM arenas\`;
      const [puzzles] = await sql\`SELECT count(*)::int AS c FROM puzzles\`;
      const [ghosts] = await sql\`SELECT count(*)::int AS c FROM match_participants WHERE is_ghost = true\`;
      const [users] = await sql\`SELECT count(*)::int AS c FROM users\`;
      const [orgs] = await sql\`SELECT count(*)::int AS c FROM b2b_orgs\`;
      console.log(\`Verified counts -> arenas=\${arenas.c} puzzles=\${puzzles.c} ghosts=\${ghosts.c} users=\${users.c} b2b_orgs=\${orgs.c}\`);
      await sql.end({ timeout: 3 });
      if (arenas.c !== 3 || puzzles.c !== 15 || ghosts.c !== 6 || users.c < 4 || orgs.c < 1) {
        process.exit(1);
      }
    })().catch((err) => { console.error(err); process.exit(1); });
  `;

  execFileSync("pnpm", ["--filter", "@skillduel/db", "exec", "tsx", "-e", code], {
    cwd: repoRoot,
    stdio: "inherit",
    env: process.env,
  });
}

async function main() {
  loadEnvLocal();
  const databaseUrl = process.env.DATABASE_URL ?? "postgresql://localhost:5432/skillduel_dev";
  const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";

  console.log("1/4 Checking Redis PING...");
  const redisEndpoint = await checkRedisPing(redisUrl);
  console.log(`Redis PONG from ${redisEndpoint}`);

  console.log("2/4 Ensuring local Postgres database...");
  ensurePostgresDatabase(databaseUrl);

  console.log("3/4 Pushing Drizzle schema...");
  execFileSync("pnpm", ["--filter", "@skillduel/db", "push"], {
    cwd: repoRoot,
    stdio: "inherit",
    env: process.env,
  });

  console.log("4/4 Running idempotent seed and verifying counts...");
  execFileSync("pnpm", ["--filter", "@skillduel/db", "seed"], {
    cwd: repoRoot,
    stdio: "inherit",
    env: process.env,
  });
  verifySeedCounts();
  console.log("Local SkillDuel bootstrap complete.");
}

main().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});
