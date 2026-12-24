import {
  ValidationError,
  type CollectionBeforeOperationHook,
  type CollectionBeforeValidateHook,
  type CollectionConfig,
} from "payload";
import { adminOrSelf, adminOrSelfRead, isAdmin, isAdminField, isStaffUser, nobodyField } from "../access";
import { confirmedUser, verifyCodeEndpoint } from "../auth/secondFactor";
import { ADMIN_GROUPS } from "../fields/shared";
import { limitAuthAttempts } from "../hooks/loginLimit";

/** NFR-010. */
export const MIN_PASSWORD_LENGTH = 12;
export const PASSWORD_TOO_SHORT = `Lozinka mora imati najmanje ${MIN_PASSWORD_LENGTH} znakova.`;

function assertPasswordLength(password: unknown, req: Parameters<CollectionBeforeValidateHook>[0]["req"]): void {
  if (typeof password === "string" && password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError({ collection: "users", errors: [{ path: "password", message: PASSWORD_TOO_SHORT }] }, req.t);
  }
}

/** NFR-010: rejects a new or changed password under 12 characters (Payload has no length rule). */
const checkPasswordLength: CollectionBeforeValidateHook = ({ data, req }) => {
  assertPasswordLength(data?.password, req);
  return data;
};

/**
 * NFR-010 for "Zaboravljena lozinka": the reset operation passes the stored user, not the new
 * password, to `beforeValidate`, so the length is checked on the operation's own input (review MAJOR 3).
 */
const checkResetPasswordLength: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === "resetPassword") {
    const { data } = args as { data?: { password?: unknown } };
    assertPasswordLength(data?.password, req);
  }
  return args;
};

/**
 * The very first account is always an Administrator (F14): `/admin/create-first-user` and
 * `seed admin` both create it, and the role field cannot be set without an Administrator session.
 * Later accounts keep the role an Administrator chose (default Editor).
 */
const firstUserIsAdmin: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== "create" || data === undefined) return data;
  const { totalDocs } = await req.payload.count({ collection: "users", req, overrideAccess: true });
  return totalDocs === 0 ? { ...data, role: "admin" } : data;
};

/**
 * Admin accounts (FR-073, FR-112, NFR-010; M6). The Administrator manages every account; an Editor
 * sees and edits only their own (password, name) and never the role, and the collection is hidden
 * from Editors in the admin navigation (FR-080).
 */
export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Korisnik", plural: "Korisnici" },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    // NFR-039, spike S9: Payload sets no Secure flag by default. Secure wherever the site runs on
    // HTTPS (preview, production); plain-http local and CI runs could not keep the cookie otherwise.
    cookies: { secure: (process.env.SITE_URL ?? "").trim().startsWith("https://"), sameSite: "Lax" },
  },
  admin: {
    group: ADMIN_GROUPS.administration,
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role"],
    hidden: ({ user }) => user?.role !== "admin",
    hideAPIURL: true,
  },
  access: {
    // NFR-055: an account that still owes its code cannot open the admin; Payload then shows the
    // "unauthorized" route, which is the "Potvrda prijave" page (payload.config.ts).
    admin: ({ req }) => isStaffUser(confirmedUser(req)),
    read: adminOrSelfRead,
    update: adminOrSelf,
    create: isAdmin,
    delete: isAdmin,
    // Payload's default lets any logged-in user lift a lockout (NFR-010); only the Administrator may.
    unlock: isAdmin,
  },
  endpoints: [verifyCodeEndpoint],
  hooks: {
    beforeOperation: [limitAuthAttempts, checkResetPasswordLength],
    beforeValidate: [checkPasswordLength, firstUserIsAdmin],
  },
  fields: [
    {
      name: "name",
      type: "text",
      label: "Ime i prezime",
      maxLength: 100,
      admin: { description: "Opciono. Kako se korisnik prikazuje u administraciji." },
    },
    {
      name: "role",
      type: "select",
      label: "Uloga",
      required: true,
      defaultValue: "editor",
      saveToJWT: true,
      options: [
        { value: "editor", label: "Urednik" },
        { value: "admin", label: "Administrator" },
      ],
      access: { create: isAdminField, update: isAdminField },
      admin: { description: "Urednik uređuje katalog i sadržaj sajta; administrator i korisnike." },
    },
    {
      // NFR-055, ADR-008.9: AES-256-GCM, key derived from PAYLOAD_SECRET (cms/auth/secondFactor.ts).
      // `hidden` keeps it out of every API response and `req.user`; only `seed -- totp` writes it.
      name: "totpSecret",
      type: "text",
      hidden: true,
      access: { create: nobodyField, read: nobodyField, update: nobodyField },
    },
    {
      name: "totpEnabled",
      type: "checkbox",
      label: "Drugi faktor uključen",
      defaultValue: false,
      access: { create: nobodyField, update: nobodyField },
      admin: {
        position: "sidebar",
        readOnly: true,
        description:
          "Pri svakoj prijavi traži se i kod iz aplikacije za autentifikaciju. Obavezno za administratore; uključuje ga developer komandom „npm run seed -- totp <email>”.",
        condition: (_data, _siblingData, { user }) => user?.role === "admin",
      },
    },
  ],
};
