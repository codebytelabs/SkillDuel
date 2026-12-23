import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  type KeyObject,
} from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const RECEIPT_KEY_STORAGE_KEY = "keys/ed25519.json";

export const ML_DSA_PREVIEW_DISCLOSURE =
  "Developer Preview only; independent third-party cryptographic audit pending; not FIPS-validated.";

// RFC 8410 ASN.1 DER prefix for Ed25519 PKCS#8 private key wrapping a 32-byte seed.
const ED25519_PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");

export interface SigningKeyPair {
  algorithm: "Ed25519";
  privateKey: KeyObject;
  publicKey: KeyObject;
  publicKeySpkiBase64: string;
  privateKeyPkcs8Base64: string;
  keyId: string;
}

interface PersistedKeyFile {
  algorithm: "Ed25519";
  privateKeyPkcs8Base64: string;
  publicKeySpkiBase64: string;
  keyId: string;
  createdAt: string;
}

const keyCache = new Map<string, SigningKeyPair>();

export function resolveLocalR2Dir(overrideDir?: string): string {
  if (overrideDir) return path.resolve(overrideDir);
  if (process.env.LOCAL_R2_DIR) return path.resolve(process.env.LOCAL_R2_DIR);
  if (process.env.VERCEL) return path.resolve("/tmp/skillduel-r2");

  const cwdLocal = path.resolve(process.cwd(), ".local-r2");
  if (existsSync(cwdLocal)) return cwdLocal;

  const workspaceLocal = path.resolve(process.cwd(), "../../.local-r2");
  if (existsSync(workspaceLocal)) return workspaceLocal;

  return cwdLocal;
}

function computeKeyId(publicKeySpkiDer: Buffer): string {
  return createHash("sha256").update(publicKeySpkiDer).digest("hex").slice(0, 16);
}

function buildKeyPairFromPrivateKey(privateKey: KeyObject): SigningKeyPair {
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new Error(`Expected Ed25519 private key, received "${privateKey.asymmetricKeyType ?? "unknown"}"`);
  }
  const publicKey = createPublicKey(privateKey);
  const privateKeyDer = privateKey.export({ format: "der", type: "pkcs8" });
  const publicKeyDer = publicKey.export({ format: "der", type: "spki" });

  return {
    algorithm: "Ed25519",
    privateKey,
    publicKey,
    publicKeySpkiBase64: publicKeyDer.toString("base64"),
    privateKeyPkcs8Base64: privateKeyDer.toString("base64"),
    keyId: computeKeyId(publicKeyDer),
  };
}

function parsePrivateKeyInput(rawInput: string): KeyObject {
  const trimmed = rawInput.trim();
  if (trimmed.includes("BEGIN PRIVATE KEY")) {
    return createPrivateKey({ key: trimmed, format: "pem", type: "pkcs8" });
  }

  const decoded = Buffer.from(trimmed, "base64");
  if (decoded.byteLength === 32) {
    const pkcs8 = Buffer.concat([ED25519_PKCS8_PREFIX, decoded]);
    return createPrivateKey({ key: pkcs8, format: "der", type: "pkcs8" });
  }

  return createPrivateKey({ key: decoded, format: "der", type: "pkcs8" });
}

export function getSigningKeyPair(options?: {
  localR2Dir?: string;
  privateKeyBase64?: string;
}): SigningKeyPair {
  const envRaw = options?.privateKeyBase64 ?? process.env.RECEIPT_ED25519_PRIVATE_KEY;
  if (envRaw && envRaw.trim().length > 0) {
    const cacheKey = `env:${createHash("sha256").update(envRaw.trim()).digest("hex")}`;
    const cached = keyCache.get(cacheKey);
    if (cached) return cached;

    const derived = buildKeyPairFromPrivateKey(parsePrivateKeyInput(envRaw));
    keyCache.set(cacheKey, derived);
    return derived;
  }

  const rootDir = resolveLocalR2Dir(options?.localR2Dir);
  const keyFilePath = path.join(rootDir, RECEIPT_KEY_STORAGE_KEY);
  const cacheKey = `file:${keyFilePath}`;
  const cached = keyCache.get(cacheKey);
  if (cached) return cached;

  if (existsSync(keyFilePath)) {
    const persisted = JSON.parse(readFileSync(keyFilePath, "utf8")) as PersistedKeyFile;
    const loaded = buildKeyPairFromPrivateKey(parsePrivateKeyInput(persisted.privateKeyPkcs8Base64));
    keyCache.set(cacheKey, loaded);
    return loaded;
  }

  const generated = generateKeyPairSync("ed25519");
  const pair = buildKeyPairFromPrivateKey(generated.privateKey);
  const record: PersistedKeyFile = {
    algorithm: "Ed25519",
    privateKeyPkcs8Base64: pair.privateKeyPkcs8Base64,
    publicKeySpkiBase64: pair.publicKeySpkiBase64,
    keyId: pair.keyId,
    createdAt: new Date().toISOString(),
  };

  mkdirSync(path.dirname(keyFilePath), { recursive: true });
  try {
    writeFileSync(keyFilePath, `${JSON.stringify(record, null, 2)}\n`, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    keyCache.set(cacheKey, pair);
    return pair;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      const persisted = JSON.parse(readFileSync(keyFilePath, "utf8")) as PersistedKeyFile;
      const loaded = buildKeyPairFromPrivateKey(parsePrivateKeyInput(persisted.privateKeyPkcs8Base64));
      keyCache.set(cacheKey, loaded);
      return loaded;
    }
    throw error;
  }
}

export function getPublicKeySpkiBase64(options?: {
  localR2Dir?: string;
  privateKeyBase64?: string;
}): string {
  return getSigningKeyPair(options).publicKeySpkiBase64;
}

export function clearKeyCache(): void {
  keyCache.clear();
}
