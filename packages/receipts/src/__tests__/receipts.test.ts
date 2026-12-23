import { generateKeyPairSync, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getSqlClient } from "@skillduel/db";
import { canonicalHash } from "@skillduel/shared";
import {
  ML_DSA_PREVIEW_DISCLOSURE,
  RECEIPT_KEY_STORAGE_KEY,
  buildCanonicalReceiptPayload,
  clearKeyCache,
  getPublicKeySpkiBase64,
  getSigningKeyPair,
  signMatchReceipt,
  verifyMatchReceipt,
  type StoredReceiptEnvelope,
} from "../index.js";

describe("Ed25519 Match Proof Receipts", () => {
  const testMatchId = randomUUID();
  const previewMatchId = randomUUID();
  const tempR2Dir = mkdtempSync(path.join(os.tmpdir(), "skillduel-receipts-test-"));
  const expectedHash = canonicalHash({ stage: 1, rows: [{ total: 42 }] });

  beforeAll(async () => {
    clearKeyCache();
    const sql = getSqlClient();
    await sql`
      INSERT INTO matches (id, arena_slug, mode, puzzle_ids, status)
      VALUES
        (${testMatchId}::uuid, 'sql-speedrun', 'ranked-1v1', '[]'::jsonb, 'completed'),
        (${previewMatchId}::uuid, 'bug-hunt', 'ranked-1v1', '[]'::jsonb, 'completed')
    `;
  });

  afterAll(async () => {
    const sql = getSqlClient();
    await sql`DELETE FROM matches WHERE id IN (${testMatchId}::uuid, ${previewMatchId}::uuid)`;
    rmSync(tempR2Dir, { recursive: true, force: true });
    clearKeyCache();
    await closeDb();
  });

  it("generates and persists a local Ed25519 keypair once and supports env override", () => {
    const first = getSigningKeyPair({ localR2Dir: tempR2Dir });
    const keyPath = path.join(tempR2Dir, RECEIPT_KEY_STORAGE_KEY);
    expect(existsSync(keyPath)).toBe(true);

    clearKeyCache();
    const reloaded = getSigningKeyPair({ localR2Dir: tempR2Dir });
    expect(reloaded.publicKeySpkiBase64).toBe(first.publicKeySpkiBase64);
    expect(reloaded.keyId).toBe(first.keyId);
    expect(getPublicKeySpkiBase64({ localR2Dir: tempR2Dir })).toBe(
      first.publicKeySpkiBase64
    );

    const envPair = generateKeyPairSync("ed25519");
    const pkcs8Base64 = envPair.privateKey
      .export({ format: "der", type: "pkcs8" })
      .toString("base64");
    const pem = envPair.privateKey.export({ format: "pem", type: "pkcs8" }).toString();
    const expectedSpki = envPair.publicKey
      .export({ format: "der", type: "spki" })
      .toString("base64");

    expect(getPublicKeySpkiBase64({ privateKeyBase64: pkcs8Base64 })).toBe(expectedSpki);
    expect(getPublicKeySpkiBase64({ privateKeyBase64: pem })).toBe(expectedSpki);
  });

  it("builds a deterministic canonical payload", () => {
    const issuedAt = "2026-12-23T12:00:00.000Z";
    const p1 = buildCanonicalReceiptPayload({
      match_id: testMatchId,
      arena: "sql-speedrun",
      expected_hash: expectedHash,
      solve_ms: 74900,
      elo_delta: 34,
      integrity_score: 0.99,
      issued_at: issuedAt,
      stage_splits_ms: [19800, 29600, 25500],
    });
    const p2 = buildCanonicalReceiptPayload({
      issued_at: issuedAt,
      integrity_score: 0.99,
      elo_delta: 34,
      solve_ms: 74900,
      expected_hash: expectedHash,
      arena: "sql-speedrun",
      match_id: testMatchId,
      stage_splits_ms: [19800, 29600, 25500],
    });

    expect(p1).toEqual(p2);
    expect(canonicalHash(p1)).toBe(canonicalHash(p2));
    expect(p1.rated).toBe(true);
  });

  it("signs with Ed25519, persists to Postgres match_receipts and .local-r2, and verifies cleanly", async () => {
    const issuedAt = "2026-12-23T12:05:00.000Z";
    const result = await signMatchReceipt(
      {
        match_id: testMatchId,
        arena: "sql-speedrun",
        expected_hash: expectedHash,
        solve_ms: 74900,
        elo_delta: 34,
        integrity_score: 0.99,
        stage_splits_ms: [19800, 29600, 25500],
        issued_at: issuedAt,
      },
      { localR2Dir: tempR2Dir }
    );

    expect(result.receipt.signature_alg).toBe("Ed25519");
    expect(result.receipt.pq_preview_disclosure).toBeUndefined();
    expect(result.storageKey).toBe(`receipts/${testMatchId}.json`);

    // Assert local-r2 artifact exists and matches signed envelope.
    const artifactPath = path.join(tempR2Dir, "receipts", `${testMatchId}.json`);
    expect(existsSync(artifactPath)).toBe(true);
    const envelope = JSON.parse(readFileSync(artifactPath, "utf8")) as StoredReceiptEnvelope;
    expect(envelope.receipt.receipt_hash).toBe(result.receipt.receipt_hash);
    expect(envelope.payload.match_id).toBe(testMatchId);

    // Assert Postgres row persisted cleanly.
    const sql = getSqlClient();
    const rows = await sql<
      {
        receipt_hash: string;
        signature_alg: string;
        signature_b64: string;
        signed_at: Date | string;
      }[]
    >`
      SELECT receipt_hash, signature_alg, signature_b64, signed_at
      FROM match_receipts
      WHERE match_id = ${testMatchId}::uuid
    `;
    const row = rows[0];
    expect(row).toBeDefined();
    expect(row.receipt_hash).toBe(result.receipt.receipt_hash);
    expect(row.signature_alg).toBe("Ed25519");
    expect(row.signature_b64).toBe(result.receipt.signature_b64);
    expect(new Date(row.signed_at).toISOString()).toBe(issuedAt);

    // Assert verification succeeds with the exact signing public key.
    const pubKey = getPublicKeySpkiBase64({ localR2Dir: tempR2Dir });
    const verification = verifyMatchReceipt(result.receipt, result.payload, pubKey);
    expect(verification.valid).toBe(true);
    expect(verification.algorithm).toBe("Ed25519");
    expect(verification.authoritativeAlgorithm).toBe("Ed25519");
    expect(verification.reason).toBeUndefined();
  });

  it("rejects tampered elo_delta, solve_ms, expected_hash, integrity_score, forged signature, and wrong key", async () => {
    const pubKey = getPublicKeySpkiBase64({ localR2Dir: tempR2Dir });
    const { receipt, payload } = await signMatchReceipt(
      {
        match_id: testMatchId,
        arena: "sql-speedrun",
        expected_hash: expectedHash,
        solve_ms: 74900,
        elo_delta: 34,
        integrity_score: 0.99,
        issued_at: "2026-12-23T12:06:00.000Z",
      },
      { localR2Dir: tempR2Dir, persistDb: false, persistStorage: false }
    );

    // 1. Tampered elo_delta
    expect(
      verifyMatchReceipt(receipt, { ...payload, elo_delta: 99 }, pubKey).valid
    ).toBe(false);

    // 2. Tampered solve_ms
    expect(
      verifyMatchReceipt(receipt, { ...payload, solve_ms: 12000 }, pubKey).valid
    ).toBe(false);

    // 3. Tampered expected_hash
    const flippedHash =
      expectedHash[0] === "0"
        ? `1${expectedHash.slice(1)}`
        : `0${expectedHash.slice(1)}`;
    expect(
      verifyMatchReceipt(receipt, { ...payload, expected_hash: flippedHash }, pubKey).valid
    ).toBe(false);

    // 4. Tampered integrity_score
    expect(
      verifyMatchReceipt(receipt, { ...payload, integrity_score: 0.4 }, pubKey).valid
    ).toBe(false);

    // 5. Recomputed receipt_hash without valid re-signature
    const forgedPayload = { ...payload, elo_delta: 500 };
    const forgedReceipt = {
      ...receipt,
      elo_delta: 500,
      receipt_hash: canonicalHash(forgedPayload),
    };
    expect(verifyMatchReceipt(forgedReceipt, forgedPayload, pubKey).valid).toBe(false);

    // 6. Bit-flipped signature
    const rawSig = Buffer.from(receipt.signature_b64, "base64");
    rawSig[0] = rawSig[0] ^ 0xff;
    expect(
      verifyMatchReceipt(
        { ...receipt, signature_b64: rawSig.toString("base64") },
        payload,
        pubKey
      ).valid
    ).toBe(false);

    // 7. Truncated signature
    expect(
      verifyMatchReceipt(
        { ...receipt, signature_b64: Buffer.alloc(16).toString("base64") },
        payload,
        pubKey
      ).valid
    ).toBe(false);

    // 8. Wrong public key
    const otherKey = generateKeyPairSync("ed25519")
      .publicKey.export({ format: "der", type: "spki" })
      .toString("base64");
    expect(verifyMatchReceipt(receipt, payload, otherKey).valid).toBe(false);
  });

  it("includes verbatim ML-DSA-65 Developer Preview disclosure while keeping Ed25519 authoritative", async () => {
    const pubKey = getPublicKeySpkiBase64({ localR2Dir: tempR2Dir });
    const signed = await signMatchReceipt(
      {
        match_id: previewMatchId,
        arena: "bug-hunt",
        expected_hash: expectedHash,
        solve_ms: 104100,
        elo_delta: 28,
        integrity_score: 0.98,
        stage_splits_ms: [24100, 41800, 38200],
        issued_at: "2026-12-23T12:10:00.000Z",
      },
      { enableMlDsaPreview: true, localR2Dir: tempR2Dir }
    );

    expect(signed.receipt.signature_alg).toBe("Ed25519+ML-DSA-65-preview");
    expect(signed.receipt.pq_preview_disclosure).toBe(ML_DSA_PREVIEW_DISCLOSURE);
    expect(signed.receipt.pq_preview_disclosure).toBe(
      "Developer Preview only; independent third-party cryptographic audit pending; not FIPS-validated."
    );

    const verified = verifyMatchReceipt(signed.receipt, signed.payload, pubKey);
    expect(verified.valid).toBe(true);
    expect(verified.authoritativeAlgorithm).toBe("Ed25519");
    expect(verified.pqPreviewDisclosure).toBe(ML_DSA_PREVIEW_DISCLOSURE);

    // Dropping the mandatory disclosure must fail verification.
    const stripped = verifyMatchReceipt(
      { ...signed.receipt, pq_preview_disclosure: undefined },
      signed.payload,
      pubKey
    );
    expect(stripped.valid).toBe(false);
  });
});
