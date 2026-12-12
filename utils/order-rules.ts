import type { Order } from "../services/orders";

/** Status spellings that mean an order was cancelled. */
export const CANCELLED_STATUSES: readonly string[] = ["cancelled", "canceled"];

/** Trims and lowercases a value. `null` and `undefined` become `""`. */
export const normalize = (value?: string | null) =>
  (value || "").trim().toLocaleLowerCase();

const TIMESTAMP =
  /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?(\.\d+)?(Z|[+-]\d{2}(?::?\d{2})?)?$/;

function isoZone(zone: string | undefined) {
  if (!zone || zone === "Z") return zone || "";
  const sign = zone[0];
  const digits = zone.slice(1).replace(":", "");
  return `${sign}${digits.slice(0, 2)}:${digits.slice(2, 4) || "00"}`;
}

/**
 * Parses an order timestamp into epoch ms, or `NaN` when it is missing or
 * unreadable. PostgreSQL text timestamps (`2026-12-03 08:25:27.137722+00`) and
 * ISO timestamps are rewritten to standard ISO first, so every engine reads
 * them the same way. Anything else is passed to `Date.parse` unchanged.
 */
export function parseOrderTime(value?: string | null): number {
  if (!value) return Number.NaN;
  const match = TIMESTAMP.exec(value.trim());
  if (!match) return Date.parse(value);
  const [, date, hoursMinutes, seconds, fraction, zone] = match;
  const ms = fraction ? `.${fraction.slice(1, 4).padEnd(3, "0")}` : "";
  return Date.parse(
    `${date}T${hoursMinutes}${seconds || ":00"}${ms}${isoZone(zone)}`,
  );
}

const pad2 = (value: number) => String(value).padStart(2, "0");

/** The local calendar date of an instant as `"YYYY-MM-DD"`, or `""` for `NaN`. */
export function localDayKey(time: number): string {
  if (Number.isNaN(time)) return "";
  const date = new Date(time);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Today's local day key, read from the clock. Screens call it on every render
 * and memoise on the result, so their "today" moves on the first render after
 * midnight and summaries are not recomputed in between.
 */
export const currentDayKey = () => localDayKey(Date.now());

/** Local midnight of a `"YYYY-MM-DD"` day key. */
export function dayStartFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const isCancelled = (order: Order) =>
  CANCELLED_STATUSES.includes(normalize(order.status));

/** True for MYR orders and orders with no currency. */
export const isMyr = (order: Order) =>
  ["myr", ""].includes(normalize(order.currency));

/** The single revenue rule: non-cancelled MYR orders. */
export const isRevenueOrder = (order: Order) =>
  !isCancelled(order) && isMyr(order);

/**
 * `total_amount` in whole sen. Non-numeric values count as 0 and negative
 * amounts are clamped to 0. (`total_amount` may arrive as a string.)
 * The product is cut to 6 decimals before rounding, so binary float error
 * (12.345 × 100 = 1234.4999…) still rounds half up to 1235.
 */
export const amountInSen = (order: Order) => {
  const sen = (Number(order.total_amount) || 0) * 100;
  return Math.max(0, Math.round(Number(sen.toFixed(6))));
};

/** The normalised status with its first letter capitalised, or "Unknown". */
export function statusLabel(status?: string | null): string {
  const value = normalize(status);
  if (!value) return "Unknown";
  return `${value.charAt(0).toLocaleUpperCase()}${value.slice(1)}`;
}
