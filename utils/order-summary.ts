import type { Order } from "../services/orders";

const CLOSED_STATUSES = ["delivered", "completed", "cancelled", "canceled"];
const HIGH_PRIORITIES = ["high", "urgent"];

export type OrderSummary = {
  totalOrders: number;
  ordersToday: number;
  revenueToday: number;
  revenueCurrency: string;
  attentionOrders: Order[];
  pendingCount: number;
  highPriorityCount: number;
  unassignedCount: number;
  readyToShip: number;
  completedToday: number;
  recentOrders: Order[];
};

const normalize = (value: string | null | undefined) =>
  (value || "").trim().toLocaleLowerCase();

function toTime(value: string | null | undefined) {
  if (!value) return Number.NaN;
  return new Date(value).getTime();
}

function isSameDay(value: string | null | undefined, day: Date) {
  const time = toTime(value);
  if (Number.isNaN(time)) return false;
  const date = new Date(time);
  return (
    date.getFullYear() === day.getFullYear() &&
    date.getMonth() === day.getMonth() &&
    date.getDate() === day.getDate()
  );
}

export function summarizeOrders(
  orders: Order[],
  now: Date = new Date(),
  recentLimit = 5,
): OrderSummary {
  const todaysOrders = orders.filter((order) =>
    isSameDay(order.created_at, now),
  );

  const isOpen = (order: Order) =>
    !CLOSED_STATUSES.includes(normalize(order.status));
  const isPending = (order: Order) => normalize(order.status) === "pending";
  const isHighPriority = (order: Order) =>
    HIGH_PRIORITIES.includes(normalize(order.priority));
  const isUnassigned = (order: Order) => !order.assignee_id?.trim();

  const openOrders = orders.filter(isOpen);
  const attentionOrders = openOrders.filter(
    (order) => isPending(order) || isHighPriority(order) || isUnassigned(order),
  );

  const recentOrders = [...orders]
    .sort((a, b) => (toTime(b.created_at) || 0) - (toTime(a.created_at) || 0))
    .slice(0, recentLimit);

  return {
    totalOrders: orders.length,
    ordersToday: todaysOrders.length,
    revenueToday: todaysOrders.reduce(
      (sum, order) => sum + (Number(order.total_amount) || 0),
      0,
    ),
    revenueCurrency: todaysOrders[0]?.currency || orders[0]?.currency || "MYR",
    attentionOrders,
    pendingCount: openOrders.filter(isPending).length,
    highPriorityCount: openOrders.filter(isHighPriority).length,
    unassignedCount: openOrders.filter(isUnassigned).length,
    readyToShip: orders.filter(
      (order) => normalize(order.status) === "processing",
    ).length,
    completedToday: orders.filter(
      (order) =>
        !isOpen(order) &&
        !["cancelled", "canceled"].includes(normalize(order.status)) &&
        isSameDay(order.completed_at || order.updated_at, now),
    ).length,
    recentOrders,
  };
}
