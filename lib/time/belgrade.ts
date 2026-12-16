/**
 * NFR-033: every business date (order-number year, banner end date, displayed timestamps) is
 * taken in Europe/Belgrade, whatever time zone the server runs in (hosts usually run UTC).
 */

export const SHOP_TIME_ZONE = "Europe/Belgrade";

interface BelgradeParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
}

const partsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: SHOP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function belgradeParts(instant: Date): BelgradeParts {
  const parts = Object.fromEntries(partsFormatter.formatToParts(instant).map((part) => [part.type, part.value]));
  return { year: parts.year, month: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute };
}

/** The calendar date in Belgrade as "YYYY-MM-DD"; such strings compare correctly as text. */
export function belgradeToday(now: Date): string {
  const { year, month, day } = belgradeParts(now);
  return `${year}-${month}-${day}`;
}

/** The year of an order number (BR-005): a request at 00:30 on 1 January in Belgrade is the new year. */
export function belgradeYear(now: Date): number {
  return Number(belgradeParts(now).year);
}

/** "14.12.2026." */
export function formatBelgradeDate(instant: Date): string {
  const { year, month, day } = belgradeParts(instant);
  return `${day}.${month}.${year}.`;
}

/** "14.12.2026. 09:05" */
export function formatBelgradeDateTime(instant: Date): string {
  const { hour, minute } = belgradeParts(instant);
  return `${formatBelgradeDate(instant)} ${hour}:${minute}`;
}
