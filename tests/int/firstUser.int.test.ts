import type { Payload, RequiredDataFromCollectionSlug } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getTestPayload, resetDatabase, TEST_PASSWORD } from "./helpers";

/** F14: the first account is always an Administrator, later ones default to Editor. */

let payload: Payload;

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
});

describe("first account (F14)", () => {
  it("makes the first account an Administrator and later ones Editors", async () => {
    const first = await payload.create({
      collection: "users",
      data: { email: "prvi@test.pregmat.local", password: TEST_PASSWORD, role: "editor" },
      overrideAccess: true,
    });
    expect(first.role).toBe("admin");

    const second = await payload.create({
      collection: "users",
      // No role given: the default (Editor) applies.
      data: { email: "drugi@test.pregmat.local", password: TEST_PASSWORD } as RequiredDataFromCollectionSlug<"users">,
      overrideAccess: true,
    });
    expect(second.role).toBe("editor");
  });
});
