import { createHmac } from "node:crypto";
import { isIPv4, isIPv6 } from "node:net";

/**
 * Client identity for the per-IP limits (ADR-008.10, NFR-050): the login limit now, the order limit
 * in Phase 10. Only the header the hosting edge overwrites (`TRUSTED_IP_HEADER`) is read, and only
 * its last entry (the one the nearest proxy wrote), never the leftmost `X-Forwarded-For` entry a
 * client can forge. The stored value is an HMAC, never the address itself (NFR-014).
 */

/** Requests without a readable address share one bucket, so they are still limited together. */
export const UNKNOWN_CLIENT = "unknown";

/** The client address from the trusted header, or `UNKNOWN_CLIENT`. */
export function clientIp(headers: Headers, trustedHeader: string | undefined): string {
  if (!trustedHeader) return UNKNOWN_CLIENT;
  const value = headers.get(trustedHeader);
  if (!value) return UNKNOWN_CLIENT;
  const last = value.split(",").at(-1)?.trim() ?? "";
  return stripPort(last) || UNKNOWN_CLIENT;
}

/** `1.2.3.4:5678` → `1.2.3.4`; `[2001:db8::1]:443` → `2001:db8::1`. */
function stripPort(address: string): string {
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(address);
  if (bracketed) return bracketed[1]!;
  const ipv4WithPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(address);
  return ipv4WithPort ? ipv4WithPort[1]! : address;
}

/**
 * The limit key of an address: IPv4 as is; IPv6 cut to its /64 prefix (one home or mobile
 * connection usually owns a whole /64); an IPv4-mapped IPv6 address counts as its IPv4 address.
 */
export function clientKey(ip: string): string {
  const address = ip.trim().toLowerCase().replace(/%.*$/, "");
  if (isIPv4(address)) return address;
  if (!isIPv6(address)) return UNKNOWN_CLIENT;

  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(address);
  if (mapped && isIPv4(mapped[1]!)) return mapped[1]!;

  const groups = expandIPv6(address);
  // ::ffff:cb00:7107, the hex spelling of a mapped IPv4 address.
  if (groups.slice(0, 5).every((group) => group === "0") && groups[5] === "ffff") {
    const [high, low] = [parseInt(groups[6]!, 16), parseInt(groups[7]!, 16)];
    return [high >> 8, high & 255, low >> 8, low & 255].join(".");
  }
  return `${groups.slice(0, 4).join(":")}::/64`;
}

/** Eight hextets without leading zeros. Embedded IPv4 tails are converted to two hextets. */
function expandIPv6(address: string): string[] {
  let text = address;
  const ipv4Tail = /(\d{1,3}(?:\.\d{1,3}){3})$/.exec(text);
  if (ipv4Tail) {
    const [a, b, c, d] = ipv4Tail[1]!.split(".").map(Number) as [number, number, number, number];
    text = text.slice(0, -ipv4Tail[1]!.length) + `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head = "", tail] = text.split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = tail ? tail.split(":") : [];
  const missing = tail === undefined ? 0 : 8 - headGroups.length - tailGroups.length;
  return [...headGroups, ...Array<string>(missing).fill("0"), ...tailGroups].map((group) =>
    parseInt(group || "0", 16).toString(16),
  );
}

/** HMAC-SHA256 of the limit key; the secret makes the stored hashes useless without it. */
export function hashClientKey(key: string, secret: string): string {
  return createHmac("sha256", secret).update(key).digest("hex");
}
