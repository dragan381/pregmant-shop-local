import { describe, expect, it } from "vitest";
import { belgradeToday, belgradeYear, formatBelgradeDate, formatBelgradeDateTime } from "./belgrade";

// Belgrade is UTC+1 in winter (CET) and UTC+2 in summer (CEST).
describe("Belgrade business dates (NFR-033)", () => {
  it("starts the new year at midnight in Belgrade, not in UTC", () => {
    expect(belgradeYear(new Date("2026-12-31T22:59:59Z"))).toBe(2026); // 23:59:59 in Belgrade
    expect(belgradeYear(new Date("2026-12-31T23:00:00Z"))).toBe(2027); // 00:00 on 1 January
    expect(belgradeYear(new Date("2027-01-01T00:30:00Z"))).toBe(2027);
  });

  it("changes the date at midnight in Belgrade in winter", () => {
    expect(belgradeToday(new Date("2026-12-14T22:59:59Z"))).toBe("2026-12-14");
    expect(belgradeToday(new Date("2026-12-14T23:00:00Z"))).toBe("2026-12-15");
  });

  it("changes the date at midnight in Belgrade in summer", () => {
    expect(belgradeToday(new Date("2026-06-30T21:59:59Z"))).toBe("2026-06-30");
    expect(belgradeToday(new Date("2026-06-30T22:00:00Z"))).toBe("2026-07-01");
  });

  it("gives dates that compare correctly as text (banner end date, BR-010)", () => {
    const endDate = "2026-12-31";
    expect(belgradeToday(new Date("2026-12-31T22:59:59Z")) <= endDate).toBe(true);
    expect(belgradeToday(new Date("2026-12-31T23:00:00Z")) <= endDate).toBe(false);
  });

  it("formats dates and times in the Serbian style", () => {
    expect(formatBelgradeDate(new Date("2026-12-31T23:30:00Z"))).toBe("01.01.2027.");
    expect(formatBelgradeDateTime(new Date("2026-12-14T08:05:00Z"))).toBe("14.12.2026. 09:05");
    expect(formatBelgradeDateTime(new Date("2026-12-14T23:05:00Z"))).toBe("15.12.2026. 00:05");
  });
});
