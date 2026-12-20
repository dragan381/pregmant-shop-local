import type { Access, FieldAccess } from "payload";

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
export const isAdmin: Access = ({ req }) => isAdminUser(req.user);
export const isStaff: Access = ({ req }) => isStaffUser(req.user);

export const isAdminField: FieldAccess = ({ req }) => isAdminUser(req.user);
export const nobodyField: FieldAccess = () => false;

/** FR-109: visitors see only published products; staff also see drafts ("Nacrt"). */
export const publishedOnly: Access = ({ req }) =>
  isStaffUser(req.user) ? true : { status: { equals: "objavljen" } };

/** M6: the Administrator sees every account; an Editor only their own. */
export const adminOrSelf: Access = ({ req }) => {
  if (isAdminUser(req.user)) return true;
  if (req.user) return { id: { equals: req.user.id } };
  return false;
};
