import { describe, expect, it } from "vitest";
import { buildRobots, NOINDEX_FOLLOW, PRELAUNCH_ROBOTS } from "./robots";

describe("buildRobots (FR-102, FR-142)", () => {
  it("forces noindex, nofollow while the protection is on, over the page's own value", () => {
    expect(buildRobots(NOINDEX_FOLLOW, { APP_ENV: "preview" })).toEqual(PRELAUNCH_ROBOTS);
    expect(buildRobots(undefined, { APP_ENV: "production" })).toEqual({ index: false, follow: false });
    expect(buildRobots(undefined, {})).toEqual(PRELAUNCH_ROBOTS);
  });

  it("keeps the page's own value when the protection is off", () => {
    expect(buildRobots(NOINDEX_FOLLOW, { APP_ENV: "local" })).toEqual(NOINDEX_FOLLOW);
    expect(buildRobots(undefined, { APP_ENV: "production", PRELAUNCH_PROTECTION: "off" })).toBeUndefined();
  });
});
