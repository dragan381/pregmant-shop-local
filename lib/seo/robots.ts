import type { Metadata } from "next";
import { getServerEnv } from "@/lib/env";
import { isProtectionActive, type ProtectionEnv } from "@/lib/security/prelaunch";

type Robots = Metadata["robots"];

/** FR-102: a page that must not be indexed but whose links may be followed (filters, search, cart). */
export const NOINDEX_FOLLOW = { index: false, follow: true } as const;

/** FR-142: the one robots value every page carries while the pre-launch protection is on. */
export const PRELAUNCH_ROBOTS = { index: false, follow: false } as const;

/**
 * The robots metadata of a page or layout (Phase 7b). Next merges `robots` key by key from the
 * layout into the page, so a page's `follow: true` would beat the layout's `nofollow`; every
 * `generateMetadata` therefore goes through this function, which forces `noindex, nofollow` while
 * the protection is on and keeps the page's own value otherwise. Read per request, never at build.
 */
export function buildRobots(pageRobots?: Robots, env: ProtectionEnv = getServerEnv()): Robots | undefined {
  return isProtectionActive(env) ? PRELAUNCH_ROBOTS : pageRobots;
}
