import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export interface StorageProvider {
  put(key: string, body: string | Uint8Array, contentType?: string): Promise<{ key: string; bytes: number }>;
  get(key: string): Promise<Buffer | null>;
  getJson<T = unknown>(key: string): Promise<T | null>;
  exists(key: string): Promise<boolean>;
  delete(key: string): Promise<void>;
  list(prefix?: string): Promise<string[]>;
}

function normalizeKey(key: string): string {
  const cleaned = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..") || cleaned.includes("\0")) {
    throw new Error(`Invalid storage key: "${key}"`);
  }
  return cleaned;
}

export class LocalStorageProvider implements StorageProvider {
  public readonly rootDir: string;

  constructor(rootDir?: string) {
    const fallbackDir = process.env.VERCEL ? "/tmp/skillduel-r2" : ".local-r2";
    const resolved = rootDir ?? process.env.LOCAL_R2_DIR ?? fallbackDir;
    this.rootDir = path.resolve(resolved);
  }

  private resolvePath(key: string): string {
    const safeKey = normalizeKey(key);
    const fullPath = path.resolve(this.rootDir, safeKey);
    const rel = path.relative(this.rootDir, fullPath);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      throw new Error(`Storage path escapes root directory: "${key}"`);
    }
    return fullPath;
  }

  async put(
    key: string,
    body: string | Uint8Array,
    _contentType?: string
  ): Promise<{ key: string; bytes: number }> {
    const safeKey = normalizeKey(key);
    const fullPath = this.resolvePath(safeKey);
    await mkdir(path.dirname(fullPath), { recursive: true });
    const data = typeof body === "string" ? Buffer.from(body, "utf8") : Buffer.from(body);
    await writeFile(fullPath, data);
    return { key: safeKey, bytes: data.byteLength };
  }

  async get(key: string): Promise<Buffer | null> {
    const fullPath = this.resolvePath(key);
    try {
      return await readFile(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }
      throw error;
    }
  }

  async getJson<T = unknown>(key: string): Promise<T | null> {
    const buf = await this.get(key);
    if (!buf) return null;
    return JSON.parse(buf.toString("utf8")) as T;
  }

  async exists(key: string): Promise<boolean> {
    const fullPath = this.resolvePath(key);
    try {
      await stat(fullPath);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return false;
      }
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    const fullPath = this.resolvePath(key);
    await rm(fullPath, { force: true });
  }

  async list(prefix = ""): Promise<string[]> {
    const normalizedPrefix = prefix ? normalizeKey(prefix) : "";
    const results: string[] = [];

    const walk = async (dir: string): Promise<void> => {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return;
        }
        throw error;
      }
      for (const entry of entries) {
        const entryPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(entryPath);
        } else {
          const relKey = path.relative(this.rootDir, entryPath).split(path.sep).join("/");
          if (!normalizedPrefix || relKey.startsWith(normalizedPrefix)) {
            results.push(relKey);
          }
        }
      }
    };

    await walk(this.rootDir);
    return results.sort();
  }
}

export function createStorageProvider(options?: { driver?: string; localDir?: string }): StorageProvider {
  const driver = options?.driver ?? process.env.STORAGE_DRIVER ?? "local";
  if (driver === "local") {
    return new LocalStorageProvider(options?.localDir ?? process.env.LOCAL_R2_DIR);
  }
  throw new Error(
    `STORAGE_DRIVER="${driver}" is not configured for local V1 MVP. Set STORAGE_DRIVER=local.`
  );
}
