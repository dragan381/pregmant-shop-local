import { webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";
import { z } from "../zod";
import { newSubmissionId } from "./submissionId";

describe("newSubmissionId (FR-108)", () => {
  it("uses randomUUID where it exists", () => {
    expect(newSubmissionId({ randomUUID: () => "11111111-1111-4111-8111-111111111111", getRandomValues: webcrypto.getRandomValues.bind(webcrypto) })).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
  });

  it("builds a valid v4 UUID from getRandomValues on insecure origins", () => {
    // Only getRandomValues, as on an http:// LAN address.
    const insecure = { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) } as Pick<Crypto, "getRandomValues">;
    const ids = new Set(Array.from({ length: 50 }, () => newSubmissionId(insecure)));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(z.uuid().safeParse(id).success).toBe(true);
  });
});
