import { sign } from "node:crypto";
import { z } from "zod";
import { getSqlClient } from "@skillduel/db";
import {
  ArenaSlugSchema,
  INTEGRITY_THRESHOLD,
  LocalStorageProvider,
  MatchProofReceiptSchema,
  canonicalHash,
  canonicalJson,
  type ArenaSlug,
  type MatchProofReceipt,
  type SignatureAlg,
} from "@skillduel/shared";
import {
  ML_DSA_PREVIEW_DISCLOSURE,
  getSigningKeyPair,
  resolveLocalR2Dir,
} from "./keys.js";

export const ReceiptPayloadInputSchema = z.object({
  match_id: z.string().uuid(),
  arena: ArenaSlugSchema,
  expected_hash: z.string().regex(/^[a-f0-9]{64}$/),
  solve_ms: z.number().int().nonnegative(),
  elo_delta: z.number().int(),
  integrity_score: z.number().min(0).max(1),
  issued_at: z.string().datetime().optional(),
  rated: z.boolean().optional(),
  stage_splits_ms: z.array(z.number().int().nonnegative()).optional(),
});

export type ReceiptPayloadInput = z.input<typeof ReceiptPayloadInputSchema>;

export interface CanonicalReceiptPayload {
  match_id: string;
  arena: ArenaSlug;
  expected_hash: string;
  solve_ms: number;
  elo_delta: number;
  integrity_score: number;
  issued_at: string;
  rated: boolean;
  stage_splits_ms?: number[];
}

export interface SignMatchReceiptOptions {
  enableMlDsaPreview?: boolean;
  persistDb?: boolean;
  persistStorage?: boolean;
  localR2Dir?: string;
  privateKeyBase64?: string;
}

export interface StoredReceiptEnvelope {
  receipt: MatchProofReceipt;
  payload: CanonicalReceiptPayload;
}

export interface SignedMatchReceiptResult {
  receipt: MatchProofReceipt;
  payload: CanonicalReceiptPayload;
  storageKey: string | null;
}

function normalizeIntegrity(score: number): number {
  return Number(score.toFixed(4));
}

export function buildCanonicalReceiptPayload(
  input: ReceiptPayloadInput
): CanonicalReceiptPayload {
  const parsed = ReceiptPayloadInputSchema.parse(input);
  const integrityScore = normalizeIntegrity(parsed.integrity_score);
  const payload: CanonicalReceiptPayload = {
    match_id: parsed.match_id,
    arena: parsed.arena,
    expected_hash: parsed.expected_hash,
    solve_ms: parsed.solve_ms,
    elo_delta: parsed.elo_delta,
    integrity_score: integrityScore,
    issued_at: parsed.issued_at ?? new Date().toISOString(),
    rated: parsed.rated ?? integrityScore >= INTEGRITY_THRESHOLD,
  };

  if (parsed.stage_splits_ms !== undefined) {
    payload.stage_splits_ms = [...parsed.stage_splits_ms];
  }

  return payload;
}

export async function signMatchReceipt(
  input: ReceiptPayloadInput,
  options?: SignMatchReceiptOptions
): Promise<SignedMatchReceiptResult> {
  const payload = buildCanonicalReceiptPayload(input);
  const canonicalString = canonicalJson(payload);
  const receiptHash = canonicalHash(canonicalString);

  const keyPair = getSigningKeyPair({
    localR2Dir: options?.localR2Dir,
    privateKeyBase64: options?.privateKeyBase64,
  });

  // Pure Ed25519 signature (RFC 8032), byte-compatible with WebCrypto SubtleCrypto Ed25519.
  const signatureBytes = sign(
    null,
    Buffer.from(canonicalString, "utf8"),
    keyPair.privateKey
  );
  const signatureB64 = signatureBytes.toString("base64");

  const enableMlDsaPreview = Boolean(options?.enableMlDsaPreview);
  const signatureAlg: SignatureAlg = enableMlDsaPreview
    ? "Ed25519+ML-DSA-65-preview"
    : "Ed25519";

  const receipt = MatchProofReceiptSchema.parse({
    match_id: payload.match_id,
    arena: payload.arena,
    expected_hash: payload.expected_hash,
    solve_ms: payload.solve_ms,
    elo_delta: payload.elo_delta,
    integrity_score: payload.integrity_score,
    stage_splits_ms: payload.stage_splits_ms,
    rated: payload.rated,
    signature_alg: signatureAlg,
    receipt_hash: receiptHash,
    signature_b64: signatureB64,
    public_key_b64: keyPair.publicKeySpkiBase64,
    pq_preview_disclosure: enableMlDsaPreview ? ML_DSA_PREVIEW_DISCLOSURE : undefined,
    signed_at: payload.issued_at,
  });

  const persistDb = options?.persistDb ?? true;
  if (persistDb) {
    const sql = getSqlClient();
    const receiptJson = { receipt, payload };
    const publicKeyB64 = receipt.public_key_b64 ?? keyPair.publicKeySpkiBase64;
    await sql`
      INSERT INTO match_receipts (
        match_id,
        receipt_hash,
        receipt_json,
        signature_alg,
        signature_b64,
        public_key_b64,
        signed_at
      )
      VALUES (
        ${receipt.match_id}::uuid,
        ${receipt.receipt_hash},
        ${JSON.stringify(receiptJson)}::jsonb,
        ${receipt.signature_alg},
        ${receipt.signature_b64},
        ${publicKeyB64},
        ${receipt.signed_at}::timestamptz
      )
      ON CONFLICT (match_id) DO UPDATE SET
        receipt_hash = EXCLUDED.receipt_hash,
        receipt_json = EXCLUDED.receipt_json,
        signature_alg = EXCLUDED.signature_alg,
        signature_b64 = EXCLUDED.signature_b64,
        public_key_b64 = EXCLUDED.public_key_b64,
        signed_at = EXCLUDED.signed_at
    `;
  }

  let storageKey: string | null = null;
  const persistStorage = options?.persistStorage ?? true;
  if (persistStorage) {
    const storage = new LocalStorageProvider(resolveLocalR2Dir(options?.localR2Dir));
    const envelope: StoredReceiptEnvelope = { receipt, payload };
    const result = await storage.put(
      `receipts/${receipt.match_id}.json`,
      `${JSON.stringify(envelope, null, 2)}\n`,
      "application/json"
    );
    storageKey = result.key;
  }

  return {
    receipt,
    payload,
    storageKey,
  };
}
