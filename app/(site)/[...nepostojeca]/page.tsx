import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { notFoundDescription, notFoundTitle } from "@/lib/messages/sr";

// The metadata of `not-found.tsx` is not used when the 404 comes from this route, so it is repeated.
export const metadata: Metadata = { title: notFoundTitle, description: notFoundDescription };

/**
 * Any address no other route matches gets the Serbian not-found page of `(site)` (FR-064, NFR-020)
 * instead of Next's English default: there is no `app/layout.tsx` (ADR-002), so Next has no root
 * `not-found` for unmatched URLs, and `global-not-found` stays unused (OQ-8). Every specific route,
 * and from Phase 7 `/admin` and `/api`, wins over this catch-all.
 */
export default function UnmatchedAddress(): never {
  notFound();
}
