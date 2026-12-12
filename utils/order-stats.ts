import type { Order } from "../services/orders";
import {
  amountInSen,
  isCancelled,
  isRevenueOrder,
  localDayKey,
  normalize,
  parseOrderTime,
  statusLabel,
} from "./order-rules";

export type DayRevenue = {
  /** Local calendar date, `"YYYY-MM-DD"`. */
  key: string;
  /** Local midnight of that day. */
  date: Date;
  revenueSen: number;
  isToday: boolean;
};
export type StatusCount = { label: string; count: number };
export type WeekStats = {
  /** Always 7, oldest first. */
  days: DayRevenue[];
  /** Whole sen; equals the sum of `days[].revenueSen`. */
  revenueSen: number;
  /** Every order whose day is in the window, cancelled ones included. */
  ordersPlaced: number;
  /** Count descending, then label in code-unit order. */
  breakdown: StatusCount[];
};

const WINDOW_DAYS = 7;

/**
 * Figures for the 7 local calendar days ending today: local midnight 6 days
 * ago up to, but not including, local midnight at the start of tomorrow.
 * Revenue counts non-cancelled MYR orders only (`isRevenueOrder`).
 */
export function summarizeLast7Days(
  orders: Order[],
  now: Date = new Date(),
): WeekStats {
  const days: DayRevenue[] = [];
  for (let k = WINDOW_DAYS - 1; k >= 0; k--) {
    // The Date constructor handles month/year rollover and clock changes.
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k);
    days.push({
      key: localDayKey(date.getTime()),
      date,
      revenueSen: 0,
      isToday: k === 0,
    });
  }
  const dayByKey = new Map(days.map((day) => [day.key, day]));

  let ordersPlaced = 0;
  const counts = new Map<string, number>();
  for (const order of orders) {
    const day = dayByKey.get(localDayKey(parseOrderTime(order.created_at)));
    if (!day) continue;

    ordersPlaced += 1;
    const status = isCancelled(order)
      ? "cancelled"
      : normalize(order.status) || "unknown";
    counts.set(status, (counts.get(status) ?? 0) + 1);

    if (isRevenueOrder(order)) day.revenueSen += amountInSen(order);
  }

  const breakdown = [...counts].map(([status, count]) => ({
    label: statusLabel(status),
    count,
  }));
  breakdown.sort(
    (a, b) =>
      b.count - a.count ||
      (a.label < b.label ? -1 : a.label > b.label ? 1 : 0),
  );

  return {
    days,
    revenueSen: days.reduce((sum, day) => sum + day.revenueSen, 0),
    ordersPlaced,
    breakdown,
  };
}
