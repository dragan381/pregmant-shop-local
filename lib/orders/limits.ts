/**
 * One place for the order endpoint limits (ADR-008.5, NFR-034, NFR-041, FR-045). The schema uses
 * the field and line limits from Phase 5; the per-IP, global and body limits are enforced by the
 * real pipeline (Phase 10) and `proxy.ts` (Phase 7.3).
 */
export const ORDER_LIMITS = {
  /** The hidden field a person never fills in (FR-044). */
  honeypotField: "website",
  maxLines: 100,
  nameMax: 100,
  addressMax: 200,
  noteMax: 1000,
  /** RFC 5321 path limit. */
  emailMax: 254,
  companyNameMax: 100,
  /** FR-045: more than 5 orders per IP in 10 minutes are rejected. */
  perIp: { max: 5, windowMs: 10 * 60 * 1000 },
  /** NFR-041: above this many orders in a rolling hour, further orders are flagged "Sumnjiv". */
  globalPerHour: 100,
  /** NFR-041: Server Action bodies outside /admin. */
  maxBodyBytes: 102_400,
} as const;
