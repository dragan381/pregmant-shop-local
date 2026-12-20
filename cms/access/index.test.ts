import type { PayloadRequest } from "payload";
import { describe, expect, it } from "vitest";
import { adminOrSelf, anyone, isAdmin, isAdminUser, isStaff, isStaffUser, nobody, publishedOnly } from "./index";

type AccessArgs = Parameters<typeof isAdmin>[0];
const asArgs = (user: { id: number; role: string } | null): AccessArgs => ({ req: { user } as unknown as PayloadRequest });

const admin = { id: 1, role: "admin" };
const editor = { id: 2, role: "editor" };
const unknownRole = { id: 3, role: "guest" };

describe("role predicates (requirements §3.1)", () => {
  it("knows Administrators and staff", () => {
    expect(isAdminUser(admin)).toBe(true);
    expect(isAdminUser(editor)).toBe(false);
    expect(isStaffUser(admin)).toBe(true);
    expect(isStaffUser(editor)).toBe(true);
    expect(isStaffUser(unknownRole)).toBe(false);
    expect(isStaffUser(null)).toBe(false);
    expect(isStaffUser(undefined)).toBe(false);
  });
});

describe("access functions", () => {
  it("gives anyone and nobody their fixed answers", () => {
    expect(anyone(asArgs(null))).toBe(true);
    expect(nobody(asArgs(admin))).toBe(false);
  });

  it("limits isAdmin and isStaff by role", () => {
    expect(isAdmin(asArgs(admin))).toBe(true);
    expect(isAdmin(asArgs(editor))).toBe(false);
    expect(isStaff(asArgs(editor))).toBe(true);
    expect(isStaff(asArgs(null))).toBe(false);
    expect(isStaff(asArgs(unknownRole))).toBe(false);
  });

  it("shows anonymous visitors only published products (FR-109)", () => {
    expect(publishedOnly(asArgs(null))).toEqual({ status: { equals: "objavljen" } });
    expect(publishedOnly(asArgs(unknownRole))).toEqual({ status: { equals: "objavljen" } });
    expect(publishedOnly(asArgs(editor))).toBe(true);
  });

  it("lets an Editor reach only their own account (M6)", () => {
    expect(adminOrSelf(asArgs(admin))).toBe(true);
    expect(adminOrSelf(asArgs(editor))).toEqual({ id: { equals: 2 } });
    expect(adminOrSelf(asArgs(null))).toBe(false);
  });
});
