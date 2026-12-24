import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Encryption at rest for small secrets such as the TOTP key (ADR-008.9, Phase 7.4 D5): AES-256-GCM
 * with a key derived from the Payload secret by HKDF, one key per purpose, so the same master
 * secret never encrypts two kinds of data with one key. Changing `PAYLOAD_SECRET` makes stored
 * values unreadable; the runbook says to re-enrol the second factor then (`seed -- totp`).
 */

const VERSION = "v1";

/** A 32-byte key for one purpose (the HKDF `info`), derived from the master secret. */
export function deriveKey(masterSecret: string, purpose: string): Buffer {
  if (!masterSecret) throw new Error("A master secret is required to derive a key.");
  return Buffer.from(hkdfSync("sha256", masterSecret, "pregmat", purpose, 32));
}

/** `v1.<iv>.<tag>.<ciphertext>`, each part base64url; a fresh 96-bit IV for every value. */
export function encryptSecret(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data].map((part) => (typeof part === "string" ? part : part.toString("base64url"))).join(".");
}

/** Throws when the value was changed, was made with another key or is not in the format above. */
export function decryptSecret(stored: string, key: Buffer): string {
  const [version, iv, tag, data, ...rest] = stored.split(".");
  if (version !== VERSION || !iv || !tag || data === undefined || rest.length > 0) {
    throw new Error("Unknown encrypted secret format.");
  }
  const ivBytes = Buffer.from(iv, "base64url");
  const tagBytes = Buffer.from(tag, "base64url");
  if (ivBytes.length !== 12 || tagBytes.length !== 16) throw new Error("Unknown encrypted secret format.");
  const decipher = createDecipheriv("aes-256-gcm", key, ivBytes, { authTagLength: 16 });
  decipher.setAuthTag(tagBytes);
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
