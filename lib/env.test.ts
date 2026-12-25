import { afterEach, describe, expect, it, vi } from "vitest";
import { EnvValidationError, parseServerEnv } from "./env";

const deployedBase = {
  NODE_ENV: "production",
  PAYLOAD_SECRET: "fake-payload-secret-32-characters", // gitleaks:allow (fake fixture)
  SITE_URL: "https://preview.example.test",
  DATABASE_URI: "postgres://db.example.test:5432/app",
  IP_HASH_SECRET: "fake-ip-hash-secret-32-characters", // gitleaks:allow (fake fixture)
  TRUSTED_IP_HEADER: "X-Real-IP",
  S3_BUCKET: "pregmat-preview",
  S3_ENDPOINT: "https://account.r2.example.test",
  S3_REGION: "auto",
  S3_ACCESS_KEY_ID: "fake-key-id",
  S3_SECRET_ACCESS_KEY: "fake-secret-key", // gitleaks:allow (fake fixture)
};

/** Phase 7.3: required on every running server. */
const limiterVars = { IP_HASH_SECRET: "fake-value", TRUSTED_IP_HEADER: "x-forwarded-for" };

function variablesOf(source: Record<string, string | undefined>): string[] {
  try {
    parseServerEnv(source);
  } catch (error) {
    if (error instanceof EnvValidationError) return error.variables;
    throw error;
  }
  return [];
}

describe("parseServerEnv", () => {
  it("requires the whole S3 setting once S3_BUCKET is set (Phase 7b)", () => {
    expect(variablesOf({ ...limiterVars, APP_ENV: "local", S3_BUCKET: "media" })).toEqual([
      "S3_ACCESS_KEY_ID",
      "S3_ENDPOINT",
      "S3_REGION",
      "S3_SECRET_ACCESS_KEY",
    ]);
    expect(variablesOf({ ...deployedBase, APP_ENV: "preview", S3_REGION: undefined })).toEqual(["S3_REGION"]);
  });

  it("requires SMTP_PORT and EMAIL_FROM with SMTP_HOST on a deployed environment (Phase 7b)", () => {
    expect(variablesOf({ ...deployedBase, APP_ENV: "preview", SMTP_HOST: "smtp.example.test" })).toEqual([
      "EMAIL_FROM",
      "SMTP_PORT",
    ]);
    const complete = { ...deployedBase, APP_ENV: "production", SMTP_HOST: "smtp.example.test", SMTP_PORT: "587", EMAIL_FROM: "a@example.test" };
    expect(variablesOf(complete)).toEqual([]);
    // Locally Mailpit needs only the host and port; Payload falls back to its own sender.
    expect(variablesOf({ ...limiterVars, APP_ENV: "local", SMTP_HOST: "localhost" })).toEqual([]);
  });

  it("accepts an empty environment (local build and CI need no secrets before Phase 7)", () => {
    const env = parseServerEnv({});
    expect(env.APP_ENV).toBeUndefined();
    expect(env.DATABASE_URI).toBeUndefined();
  });

  it("treats empty strings as unset", () => {
    const env = parseServerEnv({ APP_ENV: "", SITE_URL: "", SMTP_PORT: "" });
    expect(env.APP_ENV).toBeUndefined();
    expect(env.SITE_URL).toBeUndefined();
    expect(env.SMTP_PORT).toBeUndefined();
  });

  it("parses typed values", () => {
    const env = parseServerEnv({ APP_ENV: "local", SMTP_PORT: "1025", IP_HASH_SECRET: "x", TRUSTED_IP_HEADER: " X-Forwarded-For " });
    expect(env.APP_ENV).toBe("local");
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.TRUSTED_IP_HEADER).toBe("x-forwarded-for");
  });

  it.each(["preview", "production"])("requires the core variables when APP_ENV=%s", (appEnv) => {
    expect(variablesOf({ APP_ENV: appEnv, NODE_ENV: "production" })).toEqual([
      "DATABASE_URI",
      "IP_HASH_SECRET",
      "PAYLOAD_SECRET",
      "S3_BUCKET",
      "SITE_URL",
      "TRUSTED_IP_HEADER",
    ]);
    expect(parseServerEnv({ APP_ENV: appEnv, ...deployedBase }).APP_ENV).toBe(appEnv);
  });

  it.each(["preview", "production"])("refuses APP_ENV=%s outside a production build", (appEnv) => {
    expect(variablesOf({ ...deployedBase, APP_ENV: appEnv, NODE_ENV: "development" })).toEqual(["NODE_ENV"]);
    expect(variablesOf({ ...deployedBase, APP_ENV: appEnv, NODE_ENV: undefined })).toEqual(["NODE_ENV"]);
  });

  it("requires a PAYLOAD_SECRET of at least 32 characters wherever it is set (NFR-012)", () => {
    expect(variablesOf({ ...limiterVars, APP_ENV: "local", PAYLOAD_SECRET: "x".repeat(31) })).toEqual(["PAYLOAD_SECRET"]);
    expect(parseServerEnv({ ...limiterVars, APP_ENV: "local", PAYLOAD_SECRET: "x".repeat(32) }).PAYLOAD_SECRET).toHaveLength(32);
    expect(parseServerEnv({ ...limiterVars, APP_ENV: "local" }).PAYLOAD_SECRET).toBeUndefined();
  });

  it.each([
    ["APP_ENV=local", { APP_ENV: "local" }],
    ["APP_ENV=ci", { APP_ENV: "ci" }],
    ["next dev", { NODE_ENV: "development" }],
  ])("requires the login-limit variables on %s (Phase 7.3, NFR-050)", (_label, source) => {
    expect(variablesOf(source)).toEqual(["IP_HASH_SECRET", "TRUSTED_IP_HEADER"]);
    expect(variablesOf({ ...source, ...limiterVars })).toEqual([]);
  });

  it.each(["preview", "production"])("requires an https SITE_URL and a 32-character IP_HASH_SECRET on %s", (appEnv) => {
    expect(variablesOf({ ...deployedBase, APP_ENV: appEnv, SITE_URL: "http://preview.example.test" })).toEqual(["SITE_URL"]);
    expect(variablesOf({ ...deployedBase, APP_ENV: appEnv, IP_HASH_SECRET: "x".repeat(31) })).toEqual(["IP_HASH_SECRET"]);
    expect(variablesOf({ ...limiterVars, APP_ENV: "local", SITE_URL: "http://localhost:3000" })).toEqual([]);
  });

  it("does not require them for unit tests and the build (no APP_ENV, NODE_ENV test)", () => {
    expect(variablesOf({ NODE_ENV: "test" })).toEqual([]);
  });

  it("rejects a pre-launch password under 16 characters and accepts an unset one (FR-105)", () => {
    expect(variablesOf({ ...deployedBase, APP_ENV: "preview", PRELAUNCH_PASSWORD: "x".repeat(15) })).toEqual([
      "PRELAUNCH_PASSWORD",
    ]);
    // Unset while protection is active: the app starts and proxy.ts (Phase 7b) answers 401 to everything.
    expect(parseServerEnv({ ...deployedBase, APP_ENV: "preview" }).PRELAUNCH_PASSWORD).toBeUndefined();
  });

  it("refuses a production server without APP_ENV (fail closed) but not a dev server", () => {
    expect(variablesOf({ ...limiterVars, NODE_ENV: "production" })).toEqual(["APP_ENV"]);
    expect(parseServerEnv({ ...limiterVars, NODE_ENV: "production", APP_ENV: "local" }).APP_ENV).toBe("local");
    expect(parseServerEnv({ ...limiterVars, NODE_ENV: "development" }).APP_ENV).toBeUndefined();
  });

  it("accepts only http and https URLs", () => {
    expect(variablesOf({ SITE_URL: "javascript:alert(1)", S3_ENDPOINT: "ftp://files.example.test" })).toEqual([
      "S3_ENDPOINT",
      "SITE_URL",
    ]);
    expect(parseServerEnv({ SITE_URL: "http://localhost:3000" }).SITE_URL).toBe("http://localhost:3000");
  });

  it("rejects unknown APP_ENV values, bad URLs, ports and short pre-launch passwords", () => {
    expect(
      variablesOf({ APP_ENV: "staging", SITE_URL: "not a url", SMTP_PORT: "99999", PRELAUNCH_PASSWORD: "short" }),
    ).toEqual(["APP_ENV", "PRELAUNCH_PASSWORD", "SITE_URL", "SMTP_PORT"]);
  });

  it("forbids the test-orders bypass token on production but allows it on preview", () => {
    expect(variablesOf({ APP_ENV: "production", ...deployedBase, TEST_ORDERS_TOKEN: "x" })).toEqual([
      "TEST_ORDERS_TOKEN",
    ]);
    expect(parseServerEnv({ APP_ENV: "preview", ...deployedBase, TEST_ORDERS_TOKEN: "x" }).TEST_ORDERS_TOKEN).toBe("x");
  });

  it("names variables in the error but never their values", () => {
    const secret = "postgres://user:super-secret@db/app"; // gitleaks:allow (fake fixture)
    try {
      parseServerEnv({ APP_ENV: "production", DATABASE_URI: secret, PRELAUNCH_PASSWORD: "tooShortSecret" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const message = (error as Error).message;
      expect(message).toContain("PRELAUNCH_PASSWORD");
      expect(message).not.toContain("super-secret");
      expect(message).not.toContain("tooShortSecret");
    }
  });
});

describe("getServerEnv and assertServerEnvOrExit", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  async function freshEnvModule() {
    vi.resetModules();
    return import("./env");
  }

  it("reads process.env once and caches the result", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("IP_HASH_SECRET", limiterVars.IP_HASH_SECRET);
    vi.stubEnv("TRUSTED_IP_HEADER", limiterVars.TRUSTED_IP_HEADER);
    const { getServerEnv, resetServerEnvCache } = await freshEnvModule();
    expect(getServerEnv().APP_ENV).toBe("local");
    vi.stubEnv("APP_ENV", "ci");
    expect(getServerEnv().APP_ENV).toBe("local");
    resetServerEnvCache();
    expect(getServerEnv().APP_ENV).toBe("ci");
  });

  it("exits with code 1 and logs only variable names when the environment is invalid", async () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYLOAD_SECRET", "fake-payload-secret-32-characters"); // gitleaks:allow (fake fixture)
    vi.stubEnv("DATABASE_URI", "postgres://user:very-secret@db/app"); // gitleaks:allow (fake fixture)
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("IP_HASH_SECRET", "");
    vi.stubEnv("TRUSTED_IP_HEADER", "");
    const exit = vi.spyOn(process, "exit").mockImplementation(() => undefined as never);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { assertServerEnvOrExit } = await freshEnvModule();

    assertServerEnvOrExit();

    expect(exit).toHaveBeenCalledWith(1);
    const output = log.mock.calls.flat().join(" ");
    expect(output).toContain("IP_HASH_SECRET");
    expect(output).not.toContain("very-secret");
  });

  it("does nothing when the environment is valid", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("IP_HASH_SECRET", limiterVars.IP_HASH_SECRET);
    vi.stubEnv("TRUSTED_IP_HEADER", limiterVars.TRUSTED_IP_HEADER);
    const exit = vi.spyOn(process, "exit").mockImplementation(() => undefined as never);
    const { assertServerEnvOrExit } = await freshEnvModule();

    assertServerEnvOrExit();

    expect(exit).not.toHaveBeenCalled();
  });
});
