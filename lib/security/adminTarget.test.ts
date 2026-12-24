import { describe, expect, it } from "vitest";
import { adminTarget } from "./adminTarget";

describe("adminTarget (Phase 7.4, no open redirect)", () => {
  it("follows the admin page Payload passes, query included", () => {
    expect(adminTarget("/admin/collections/users", "/admin")).toBe("/admin/collections/users");
    expect(adminTarget("/admin/collections/products?page=2", "/admin")).toBe("/admin/collections/products?page=2");
    expect(adminTarget("/admin", "/admin")).toBe("/admin");
    expect(adminTarget(["/admin/account", "/x"], "/admin")).toBe("/admin/account");
  });

  it.each([
    undefined,
    "",
    "https://evil.example/admin",
    "//evil.example/admin",
    "/\\evil.example",
    "javascript:alert(1)",
    "/kontakt",
    "/administrator",
    "/admin/../kontakt",
    "/admin/%2e%2e/kontakt",
    "/admin/x y",
  ])("opens the dashboard for %j", (value) => {
    expect(adminTarget(value, "/admin")).toBe("/admin");
  });
});
