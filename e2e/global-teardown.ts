import { withLocalPayload } from "./localPayload";
import { TEST_PAGE_PREFIX } from "./users";

/** Removes the per-browser test pages of the global setup, so they never linger in the dev admin. */
export default async function globalTeardown(): Promise<void> {
  await withLocalPayload("to remove the E2E test pages", async (payload) => {
    await payload.delete({
      collection: "pages",
      where: { slug: { like: TEST_PAGE_PREFIX } },
      overrideAccess: true,
    });
  });
}
