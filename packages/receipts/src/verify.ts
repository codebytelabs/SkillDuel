import { createHash, createPublicKey, timingSafeEqual, verify } from "node:crypto";
import {
  canonicalHash,
  canonicalJson,
  type MatchProofReceipt,
  type SignatureAlg,
} from "@skillduel/shared";
import { ML_DSA_PREVIEW_DISCLOSURE } from "./keys.js";
import type { CanonicalReceiptPayload } from "./signer.js";

export interface VerifyReceiptResult {
  valid: boolean;
  reason?: string;
  algorithm: SignatureAlg | string;
  authoritativeAlgorithm: "Ed25519";
  keyId?: string;
  pqPreviewDisclosure?: string;
}

const COMPARED_FIELDS = [
  "match_id",
  "arena",
  "expected_hash",
  "solve_ms",
  "elo_delta",
  "integrity_score",
] as const;

function safeHexEqual(a: string, b: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(a) || !/^[a-f0-9]{64}$/.test(b)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

function deriveKeyId(spkiDer: Buffer): string {
  return createHash("sha256").update(spkiDer).digest("hex").slice(0, 16);
}

export function verifyMatchReceipt(
  receipt: MatchProofReceipt,
  payload: CanonicalReceiptPayload,
  publicKeySpkiBase64: string
): VerifyReceiptResult {
  const algorithm = receipt?.signature_alg ?? "unknown";

  if (!receipt || typeof receipt !== "object") {
    return {
      valid: false,
      reason: "Receipt object is missing or malformed.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  if (!payload || typeof payload !== "object") {
    return {
      valid: false,
      reason: "Canonical receipt payload is missing or malformed.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  if (
    receipt.signature_alg !== "Ed25519" &&
    receipt.signature_alg !== "Ed25519+ML-DSA-65-preview"
  ) {
    return {
      valid: false,
      reason: `Unsupported signature algorithm: "${String(receipt.signature_alg)}".`,
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  if (receipt.signature_alg === "Ed25519+ML-DSA-65-preview") {
    if (receipt.pq_preview_disclosure !== ML_DSA_PREVIEW_DISCLOSURE) {
      return {
        valid: false,
        reason: "Missing or altered mandatory ML-DSA-65 Developer Preview disclosure.",
        algorithm,
        authoritativeAlgorithm: "Ed25519",
      };
    }
  }

  for (const field of COMPARED_FIELDS) {
    if (receipt[field] !== payload[field]) {
      return {
        valid: false,
        reason: `Payload mismatch on field "${field}".`,
        algorithm,
        authoritativeAlgorithm: "Ed25519",
      };
    }
  }

  const canonicalString = canonicalJson(payload);
  const recomputedHash = canonicalHash(canonicalString);
  if (!safeHexEqual(recomputedHash, receipt.receipt_hash)) {
    return {
      valid: false,
      reason: "Receipt hash mismatch: canonical payload was modified after signing.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  if (!publicKeySpkiBase64 || typeof publicKeySpkiBase64 !== "string") {
    return {
      valid: false,
      reason: "Public key (SPKI base64) is required for verification.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  let spkiDer: Buffer;
  let publicKey;
  try {
    spkiDer = Buffer.from(publicKeySpkiBase64.trim(), "base64");
    publicKey = createPublicKey({
      key: spkiDer,
      format: "der",
      type: "spki",
    });
  } catch {
    return {
      valid: false,
      reason: "Invalid Ed25519 SPKI public key encoding.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  if (publicKey.asymmetricKeyType !== "ed25519") {
    return {
      valid: false,
      reason: `Expected Ed25519 public key, received "${publicKey.asymmetricKeyType ?? "unknown"}".`,
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  let signatureBuffer: Buffer;
  try {
    signatureBuffer = Buffer.from(receipt.signature_b64, "base64");
  } catch {
    return {
      valid: false,
      reason: "Invalid base64 signature encoding.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  if (signatureBuffer.byteLength !== 64) {
    return {
      valid: false,
      reason: `Invalid Ed25519 signature length: expected 64 bytes, got ${signatureBuffer.byteLength}.`,
      algorithm,
      authoritativeAlgorithm: "Ed25519",
    };
  }

  const ok = verify(
    null,
    Buffer.from(canonicalString, "utf8"),
    publicKey,
    signatureBuffer
  );

  if (!ok) {
    return {
      valid: false,
      reason: "Ed25519 signature verification failed.",
      algorithm,
      authoritativeAlgorithm: "Ed25519",
      keyId: deriveKeyId(spkiDer),
    };
  }

  return {
    valid: true,
    algorithm: receipt.signature_alg,
    authoritativeAlgorithm: "Ed25519",
    keyId: deriveKeyId(spkiDer),
    pqPreviewDisclosure:
      receipt.signature_alg === "Ed25519+ML-DSA-65-preview"
        ? ML_DSA_PREVIEW_DISCLOSURE
        : undefined,
  };
}
