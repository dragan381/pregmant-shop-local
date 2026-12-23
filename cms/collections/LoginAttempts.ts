import type { CollectionConfig } from "payload";
import { nobody } from "../access";

/**
 * Admin login attempts per client (NFR-042, NFR-050; plan §3). Written and read only by the login
 * limit through the Local API with `overrideAccess`; no REST access and not in the admin. The
 * address is stored only as an HMAC (`ipHash`), and rows older than 30 days are deleted on every
 * attempt (NFR-014).
 */
export const LoginAttempts: CollectionConfig = {
  slug: "login_attempts",
  labels: { singular: "Pokušaj prijave", plural: "Pokušaji prijave" },
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  // Nothing to edit, so no document locks or copies.
  lockDocuments: false,
  disableDuplicate: true,
  // The compound index serves every query (ipHash with a createdAt range); createdAt alone has
  // Payload's own index for the 30-day cleanup.
  indexes: [{ fields: ["ipHash", "createdAt"] }],
  fields: [{ name: "ipHash", type: "text", required: true }],
};
