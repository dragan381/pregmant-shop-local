import type { Access, FieldAccess, Payload } from "payload";
import { confirmedUser } from "../auth/secondFactor";

/**
 * Role rules for every collection and global (ADR-004 NFR-011, ADR-005, requirements §3.1).
 * Visitors are anonymous; the Editor (shop owner) manages the catalogue and site content; the
 * Administrator (developer) also manages users. Every collection names its rules explicitly, so no
 * Payload default ("any logged-in user") ever applies by accident.
 */

export const ROLES = ["admin", "editor"] as const;
export type Role = (typeof ROLES)[number];

/** The slice of a Payload user these rules read; `null` or `undefined` is an anonymous visitor. */
type MaybeUser = { id: number | string; role?: string | null } | null | undefined;

export function isAdminUser(user: MaybeUser): boolean {
  return user?.role === "admin";
}

/** Editors and Administrators: everyone who may use the admin. */
export function isStaffUser(user: MaybeUser): boolean {
  return user?.role === "admin" || user?.role === "editor";
}

export const anyone: Access = () => true;
export const nobody: Access = () => false;
export const isAdmin: Access = ({ req }) => isAdminUser(confirmedUser(req));
export const isStaff: Access = ({ req }) => isStaffUser(confirmedUser(req));

export const isAdminField: FieldAccess = ({ req }) => isAdminUser(confirmedUser(req));
export const nobodyField: FieldAccess = () => false;

/** FR-109: visitors see only published products; staff also see drafts ("Nacrt"). */
export const publishedOnly: Access = ({ req }) =>
  isStaffUser(confirmedUser(req)) ? true : { status: { equals: "objavljen" } };

/** M6: the Administrator sees and changes every account; an Editor only their own. */
export const adminOrSelf: Access = ({ req }) => {
  const user = confirmedUser(req);
  if (isAdminUser(user)) return true;
  if (user) return { id: { equals: user.id } };
  return false;
};

/**
 * Reading one's own account stays open while the code is still owed: Payload's admin loads the
 * logged-in user with read access before it can show "Potvrda prijave", and `/api/users/me` needs it.
 */
export const adminOrSelfRead: Access = (args) => {
  const access = adminOrSelf(args);
  if (access !== false || !args.req.user) return access;
  return { id: { equals: args.req.user.id } };
};

/**
 * Payload adds its own document-lock collection after the config is built, with "any admin user"
 * access, so a session that still owes its code could lock or unlock catalogue documents (Phase 7.4
 * review MINOR 3). Called from `onInit`; Payload reads access rules at request time. A hot reload
 * under `npm run dev` may rebuild the config without `onInit`; builds are not affected.
 */
export function restrictBuiltInCollections(payload: Pick<Payload, "collections">): void {
  const locks = payload.collections["payload-locked-documents"]?.config;
  if (!locks) return;
  Object.assign(locks.access, { create: isStaff, read: isStaff, update: isStaff, delete: isStaff });
}
