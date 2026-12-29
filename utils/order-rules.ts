import type { Order } from "../services/orders";

export const CANCELLED_STATUSES: readonly string[] = ["cancelled", "canceled"];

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

export function localDayKey(time: number): string {
  if (Number.isNaN(time)) return "";
  const date = new Date(time);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export const currentDayKey = () => localDayKey(Date.now());

export function dayStartFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const isCancelled = (order: Order) =>
  CANCELLED_STATUSES.includes(normalize(order.status));

export const isMyr = (order: Order) =>
  ["myr", ""].includes(normalize(order.currency));

export const isFailed = (order: Order) => normalize(order.status) === "failed";

export const isRevenueOrder = (order: Order) =>
  !isCancelled(order) && !isFailed(order) && isMyr(order);

export const amountInSen = (order: Order) => {
  const sen = (Number(order.total_amount) || 0) * 100;
  return Math.max(0, Math.round(Number(sen.toFixed(6))));
};

export function statusLabel(status?: string | null): string {
  const value = normalize(status);
  if (!value) return "Unknown";
  return `${value.charAt(0).toLocaleUpperCase()}${value.slice(1)}`;
}
