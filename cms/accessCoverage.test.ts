import type { CollectionConfig, GlobalConfig } from "payload";
import { describe, expect, it } from "vitest";
import { collections, globals } from "./schema";

/**
 * Every access rule is named (ADR-004 NFR-011, Phase 7.4 review MAJOR 2): a key left out falls
 * back to Payload's default, "any logged-in user", which would also let a session that still owes
 * its second-factor code through (NFR-055). Adding versions, drafts or auth to a collection makes
 * this test ask for the matching rule.
 */

function requiredCollectionKeys(collection: CollectionConfig): string[] {
  const keys = ["create", "read", "update", "delete"];
  if (collection.versions) keys.push("readVersions");
  if (typeof collection.versions === "object" && collection.versions.drafts) keys.push("readDrafts");
  if (collection.auth) keys.push("admin", "unlock");
  return keys;
}

function requiredGlobalKeys(global: GlobalConfig): string[] {
  const keys = ["read", "update"];
  if (global.versions) keys.push("readVersions");
  if (typeof global.versions === "object" && global.versions.drafts) keys.push("readDrafts");
  return keys;
}

describe("explicit access rules", () => {
  it.each(collections.map((collection) => [collection.slug, collection] as const))("collection %s names every rule", (_slug, collection) => {
    const access = (collection.access ?? {}) as Record<string, unknown>;
    const missing = requiredCollectionKeys(collection).filter((key) => typeof access[key] !== "function");
    expect(missing).toEqual([]);
  });

  it.each(globals.map((global) => [global.slug, global] as const))("global %s names every rule", (_slug, global) => {
    const access = (global.access ?? {}) as Record<string, unknown>;
    const missing = requiredGlobalKeys(global).filter((key) => typeof access[key] !== "function");
    expect(missing).toEqual([]);
  });
});
