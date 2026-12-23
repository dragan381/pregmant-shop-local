import type { CollectionConfig } from "payload";
import { nobody } from "../access";

/**
 * Internal switches written by scripts and the order pipeline (plan §3, M4, NFR-041): `go_live_at`
 * (Phase 10 `seed lock`) and `global_limit_hit_at`. No REST access and not in the admin; only the
 * Local API with `overrideAccess`. Created in Phase 7.3 so the migration order stays fixed.
 */
export const SystemFlags: CollectionConfig = {
  slug: "system_flags",
  labels: { singular: "Sistemska oznaka", plural: "Sistemske oznake" },
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  lockDocuments: false,
  disableDuplicate: true,
  fields: [
    { name: "key", type: "text", required: true, unique: true },
    { name: "value", type: "text" },
  ],
};
