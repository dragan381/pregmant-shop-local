import { afterEach, describe, expect, it, vi } from "vitest";
import { assertLocalDatabase } from "./localDatabase";

const REMOTE = "postgres://user:not-a-secret@db.example-host.test:5432/pregmat"; // gitleaks:allow (fake)

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("assertLocalDatabase (review MAJOR 4)", () => {
  it.each(["localhost", "127.0.0.1", "[::1]"])("accepts a database on %s", (host) => {
    vi.stubEnv("CI", "");
    expect(() => assertLocalDatabase(`postgres://u:p@${host}:5433/pregmat_int`, "test")).not.toThrow();
  });

  it("refuses a remote database outside CI without printing its address", () => {
    vi.stubEnv("CI", "");
    expect(() => assertLocalDatabase(REMOTE, "to wipe it")).toThrow(/refusing to wipe it/);
    try {
      assertLocalDatabase(REMOTE, "to wipe it");
    } catch (error) {
      expect(String(error)).not.toContain("example-host");
      expect(String(error)).not.toContain("not-a-secret");
    }
  });

  it("refuses a value that is not a URL", () => {
    vi.stubEnv("CI", "");
    expect(() => assertLocalDatabase("not a url", "test")).toThrow(/not a valid URL/);
  });

  it("trusts CI, whose database is a throwaway service container", () => {
    vi.stubEnv("CI", "true");
    expect(() => assertLocalDatabase(REMOTE, "test")).not.toThrow();
  });
});
