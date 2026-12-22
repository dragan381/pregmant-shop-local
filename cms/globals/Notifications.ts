import type { GlobalConfig } from "payload";
import { isStaff } from "../access";
import { ADMIN_GROUPS } from "../fields/shared";

/**
 * Where order notifications go (FR-097, FR-132). Readable only by staff: the address is not public.
 * The Telegram fields arrive with Phase 12's migration.
 */
export const Notifications: GlobalConfig = {
  slug: "notifications",
  label: "Obaveštenja",
  admin: { group: ADMIN_GROUPS.settings, hideAPIURL: true },
  access: { read: isStaff, update: isStaff },
  fields: [
    {
      name: "orderEmail",
      type: "email",
      label: "Email za nove zahteve",
      admin: { description: "Na ovu adresu stižu obaveštenja o novim zahtevima za porudžbinu." },
    },
  ],
};
