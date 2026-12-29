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
  key: string;
  date: Date;
  revenueSen: number;
  orderCount: number;
  isToday: boolean;
};
export type StatusCount = { label: string; count: number };
export type MonthStats = {
  days: DayRevenue[];
  revenueSen: number;
  ordersPlaced: number;
  breakdown: StatusCount[];
};

export function summarizeThisMonth(
  orders: Order[],
  now: Date = new Date(),
): MonthStats {
  const year = now.getFullYear();
  const month = now.getMonth();
  const length = new Date(year, month + 1, 0).getDate();
  const days: DayRevenue[] = [];
  for (let dayOfMonth = 1; dayOfMonth <= length; dayOfMonth++) {
    const date = new Date(year, month, dayOfMonth);
    days.push({
      key: localDayKey(date.getTime()),
      date,
      revenueSen: 0,
      orderCount: 0,
      isToday: dayOfMonth === now.getDate(),
    });
  }
  const dayByKey = new Map(
    days.slice(0, now.getDate()).map((day) => [day.key, day]),
  );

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

    if (isRevenueOrder(order)) {
      day.revenueSen += amountInSen(order);
      day.orderCount += 1;
    }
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
