import { describe, expect, it } from "vitest";
import {
  hasPrelaunchAccess,
  isExemptRequest,
  isFirstUserPath,
  isProtectionActive,
  parseBasicCredentials,
  prelaunchUnauthorizedResponse,
  type ProtectionEnv,
} from "./prelaunch";

// FR-105 fail-closed rule (plan §2.4 matrix, US-019).

const CREDENTIALS = { PRELAUNCH_USER: "pregled", PRELAUNCH_PASSWORD: "fake-prelaunch-password-16" }; // gitleaks:allow (test value)

function basic(user: string, password: string): string {
  return `Basic ${Buffer.from(`${user}:${password}`, "utf8").toString("base64")}`;
}

describe("isProtectionActive", () => {
  const cases: Array<[string, ProtectionEnv, boolean]> = [
    ["local", { APP_ENV: "local" }, false],
    ["ci", { APP_ENV: "ci" }, false],
    ["preview", { APP_ENV: "preview", ...CREDENTIALS }, true],
    ["preview with the switch off (cannot be opened)", { APP_ENV: "preview", PRELAUNCH_PROTECTION: "off", ...CREDENTIALS }, true],
    ["production, switch unset", { APP_ENV: "production", ...CREDENTIALS }, true],
    ["production, switch empty", { APP_ENV: "production", PRELAUNCH_PROTECTION: "", ...CREDENTIALS }, true],
    ["production, switch OFF (not exact)", { APP_ENV: "production", PRELAUNCH_PROTECTION: "OFF" }, true],
    ["production, switch false", { APP_ENV: "production", PRELAUNCH_PROTECTION: "false" }, true],
    ["production, switch off (go-live)", { APP_ENV: "production", PRELAUNCH_PROTECTION: "off" }, false],
    ["APP_ENV missing", {}, true],
    ["APP_ENV unknown", { APP_ENV: "staging", PRELAUNCH_PROTECTION: "off" }, true],
    ["credentials missing on preview", { APP_ENV: "preview" }, true],
  ];

  it.each(cases)("%s", (_label, env, active) => {
    expect(isProtectionActive(env)).toBe(active);
  });
});

describe("hasPrelaunchAccess", () => {
  const preview: ProtectionEnv = { APP_ENV: "preview", ...CREDENTIALS };

  it("lets everyone through when the protection is off", () => {
    expect(hasPrelaunchAccess(null, { APP_ENV: "local" })).toBe(true);
  });

  it("accepts the right credentials", () => {
    expect(hasPrelaunchAccess(basic("pregled", "fake-prelaunch-password-16"), preview)).toBe(true);
  });

  it("refuses no header, a wrong password, a wrong user and another scheme", () => {
    expect(hasPrelaunchAccess(null, preview)).toBe(false);
    expect(hasPrelaunchAccess(basic("pregled", "wrong-password-xxxxxxx"), preview)).toBe(false);
    expect(hasPrelaunchAccess(basic("admin", "fake-prelaunch-password-16"), preview)).toBe(false);
    expect(hasPrelaunchAccess("Bearer fake-prelaunch-password-16", preview)).toBe(false);
    expect(hasPrelaunchAccess("Basic !!!", preview)).toBe(false);
  });

  it("refuses a prefix of the password (no length shortcut)", () => {
    expect(hasPrelaunchAccess(basic("pregled", "fake-prelaunch"), preview)).toBe(false);
    expect(hasPrelaunchAccess(basic("pregled", ""), preview)).toBe(false);
  });

  it("lets nobody in when the credentials are not configured", () => {
    expect(hasPrelaunchAccess(basic("", ""), { APP_ENV: "preview" })).toBe(false);
    expect(hasPrelaunchAccess(basic("pregled", "x"), { APP_ENV: "production", PRELAUNCH_USER: "pregled" })).toBe(false);
  });
});

describe("parseBasicCredentials", () => {
  it("splits at the first colon, so a password may contain one", () => {
    expect(parseBasicCredentials(basic("pregled", "a:b:c"))).toEqual({ user: "pregled", password: "a:b:c" });
  });

  it("reads UTF-8 and is case-insensitive about the scheme", () => {
    const header = basic("šef", "lozinka-ćžđ").replace("Basic", "basic");
    expect(parseBasicCredentials(header)).toEqual({ user: "šef", password: "lozinka-ćžđ" });
  });

  it("rejects a value without a colon", () => {
    expect(parseBasicCredentials(`Basic ${Buffer.from("nocolon").toString("base64")}`)).toBeNull();
  });
});

describe("isExemptRequest (FR-143, FR-144)", () => {
  it("exempts only GET and HEAD of /robots.txt and /health", () => {
    expect(isExemptRequest("GET", "/robots.txt")).toBe(true);
    expect(isExemptRequest("HEAD", "/health")).toBe(true);
    expect(isExemptRequest("POST", "/health")).toBe(false);
    expect(isExemptRequest("GET", "/health/")).toBe(false);
    expect(isExemptRequest("GET", "/sitemap.xml")).toBe(false);
    expect(isExemptRequest("GET", "/robots.txt.bak")).toBe(false);
  });
});

describe("prelaunchUnauthorizedResponse", () => {
  it("is a 401 with a Basic challenge, the Serbian notice and the robots header", async () => {
    const response = prelaunchUnauthorizedResponse();
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toMatch(/^Basic realm=/);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toBe("Sajt je u pripremi.");
  });
});

describe("isFirstUserPath (review MAJOR 1: Payload matches case-insensitively and decoded)", () => {
  it.each([
    "/admin/create-first-user",
    "/admin/Create-First-User",
    "/admin/create%2Dfirst-user",
    "/admin//create-first-user",
    "/admin/create-first-user/",
    "/api/users/first-register",
    "/API/Users/FIRST-REGISTER/",
    "/api/users/first%2dregister",
  ])("matches %s", (path) => {
    expect(isFirstUserPath(path)).toBe(true);
  });

  it.each(["/admin", "/admin/login", "/api/users/login", "/admin/create-first-users", "/%E0%A4%A"])("leaves %s alone", (path) => {
    expect(isFirstUserPath(path)).toBe(false);
  });
});
