import { describe, expect, it } from "vitest";
import { UNKNOWN_CLIENT, clientIp, clientKey, hashClientKey } from "./clientKey";

describe("clientIp (NFR-050)", () => {
  const headers = (entries: Record<string, string>) => new Headers(entries);

  it("reads only the trusted header", () => {
    expect(clientIp(headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" }), "x-real-ip")).toBe("203.0.113.7");
  });

  it("takes the last entry, which the nearest proxy wrote, not a forged leftmost one", () => {
    expect(clientIp(headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.7" }), "x-forwarded-for")).toBe("203.0.113.7");
  });

  it("strips a port and IPv6 brackets", () => {
    expect(clientIp(headers({ "x-real-ip": "203.0.113.7:5123" }), "x-real-ip")).toBe("203.0.113.7");
    expect(clientIp(headers({ "x-real-ip": "[2001:db8::1]:443" }), "x-real-ip")).toBe("2001:db8::1");
  });

  it("returns the shared unknown bucket without a header or a configured name", () => {
    expect(clientIp(headers({}), "x-real-ip")).toBe(UNKNOWN_CLIENT);
    expect(clientIp(headers({ "x-real-ip": "203.0.113.7" }), undefined)).toBe(UNKNOWN_CLIENT);
  });
});

describe("clientKey (ADR-008.10)", () => {
  it("keeps an IPv4 address", () => {
    expect(clientKey("203.0.113.7")).toBe("203.0.113.7");
  });

  it("groups two addresses of one IPv6 /64 and separates another /64", () => {
    expect(clientKey("2001:db8:1:2::1")).toBe(clientKey("2001:db8:1:2:ffff::9"));
    expect(clientKey("2001:db8:1:2::1")).toBe("2001:db8:1:2::/64");
    expect(clientKey("2001:db8:1:3::1")).not.toBe(clientKey("2001:db8:1:2::1"));
  });

  it("normalises letter case, leading zeros and the :: form", () => {
    expect(clientKey("2001:0DB8:0001:0002:0000:0000:0000:0001")).toBe("2001:db8:1:2::/64");
    expect(clientKey("::1")).toBe("0:0:0:0::/64");
    expect(clientKey("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("treats an IPv4-mapped IPv6 address as its IPv4 address", () => {
    expect(clientKey("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(clientKey("::ffff:cb00:7107")).toBe("203.0.113.7");
  });

  it("puts anything that is not an address in the unknown bucket", () => {
    expect(clientKey("not-an-ip")).toBe(UNKNOWN_CLIENT);
    expect(clientKey(UNKNOWN_CLIENT)).toBe(UNKNOWN_CLIENT);
  });
});

describe("hashClientKey (NFR-014)", () => {
  it("is stable per secret and never contains the address", () => {
    const hash = hashClientKey("203.0.113.7", "secret-a");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashClientKey("203.0.113.7", "secret-a"));
    expect(hash).not.toBe(hashClientKey("203.0.113.7", "secret-b"));
    expect(hash).not.toContain("203");
  });
});
