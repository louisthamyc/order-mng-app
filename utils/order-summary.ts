import type { Order } from "../services/orders";
import {
  CANCELLED_STATUSES,
  amountInSen,
  isCancelled,
  isRevenueOrder,
  localDayKey,
  normalize,
  parseOrderTime,
} from "./order-rules";

const CLOSED_STATUSES = ["delivered", "completed", ...CANCELLED_STATUSES];
const HIGH_PRIORITIES = ["high", "urgent"];

export type OrderSummary = {
  totalOrders: number;
  ordersToday: number;
  /** Ringgit total of today's non-cancelled MYR orders (see `isRevenueOrder`). */
  revenueToday: number;
  /** How many of today's orders count toward `revenueToday`. */
  revenueOrdersToday: number;
  attentionOrders: Order[];
  pendingCount: number;
  highPriorityCount: number;
  unassignedCount: number;
  readyToShip: number;
  completedToday: number;
  recentOrders: Order[];
};

export function summarizeOrders(
  orders: Order[],
  now: Date = new Date(),
  recentLimit = 5,
): OrderSummary {
  const todayKey = localDayKey(now.getTime());
  const isToday = (value: string | null | undefined) =>
    localDayKey(parseOrderTime(value)) === todayKey;

  const todaysOrders = orders.filter((order) => isToday(order.created_at));
  const revenueOrders = todaysOrders.filter(isRevenueOrder);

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
    .sort(
      (a, b) =>
        (parseOrderTime(b.created_at) || 0) - (parseOrderTime(a.created_at) || 0),
    )
    .slice(0, recentLimit);

  return {
    totalOrders: orders.length,
    ordersToday: todaysOrders.length,
    revenueToday:
      revenueOrders.reduce((sum, order) => sum + amountInSen(order), 0) / 100,
    revenueOrdersToday: revenueOrders.length,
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
        !isCancelled(order) &&
        isToday(order.completed_at || order.updated_at),
    ).length,
    recentOrders,
  };
}
