import crypto from "node:crypto";

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

export async function hashLocalPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES).toString("hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, KEY_LENGTH, (err, buf) => {
      if (err) reject(err);
      else resolve(buf);
    });
  });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyLocalPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  let expectedBuf: Buffer;
  try {
    expectedBuf = Buffer.from(expectedHex, "hex");
  } catch {
    return false;
  }
  if (expectedBuf.byteLength !== KEY_LENGTH) {
    return false;
  }
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, KEY_LENGTH, (err, buf) => {
      if (err) reject(err);
      else resolve(buf);
    });
  });
  return crypto.timingSafeEqual(derived, expectedBuf);
}
