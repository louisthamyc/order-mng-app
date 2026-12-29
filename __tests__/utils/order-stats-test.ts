import type { Order } from "../../services/orders";
import { makeOrder } from "../../test-utils/fixtures";
import { summarizeThisMonth } from "../../utils/order-stats";

const now = new Date(2026, 11, 12, 10, 0);
const at = (y: number, m: number, d: number, h: number, min = 0) =>
  new Date(y, m, d, h, min).toISOString();
const asNull = null as unknown as string;

const revenueOn = (stats: ReturnType<typeof summarizeThisMonth>, key: string) =>
  stats.days.find((day) => day.key === key)?.revenueSen;

describe("summarizeThisMonth", () => {
  it("builds an empty day for each day of the month when there are no orders", () => {
    const stats = summarizeThisMonth([], now);

    expect(stats.days).toHaveLength(31);
    expect(stats.days[0].key).toBe("2026-12-01");
    expect(stats.days[30].key).toBe("2026-12-31");
    expect(stats.days.filter((day) => day.isToday).map((day) => day.key)).toEqual(
      ["2026-12-12"],
    );
    expect(stats.days.every((day) => day.revenueSen === 0)).toBe(true);
    expect(stats.days[0].date).toEqual(new Date(2026, 11, 1));
    expect(stats.revenueSen).toBe(0);
    expect(stats.ordersPlaced).toBe(0);
    expect(stats.breakdown).toEqual([]);
  });

  it("starts at local midnight on the 1st of the month", () => {
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at: at(2026, 11, 1, 0, 0), total_amount: 1 }),
        makeOrder({ created_at: at(2026, 10, 30, 23, 59), total_amount: 2 }),
      ],
      now,
    );

    expect(stats.ordersPlaced).toBe(1);
    expect(revenueOn(stats, "2026-12-01")).toBe(100);
    expect(stats.revenueSen).toBe(100);
  });

  it("ends the window at local midnight at the start of tomorrow", () => {
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at: at(2026, 11, 12, 23, 59), total_amount: 1 }),
        makeOrder({ created_at: at(2026, 11, 13, 0, 0), total_amount: 2 }),
      ],
      now,
    );

    expect(stats.ordersPlaced).toBe(1);
    expect(revenueOn(stats, "2026-12-12")).toBe(100);
    expect(stats.revenueSen).toBe(100);
  });

  it("reads the PostgreSQL timestamp format", () => {
    const instant = new Date(2026, 11, 10, 12);
    const pad = (n: number) => String(n).padStart(2, "0");
    const created =
      `${instant.getUTCFullYear()}-${pad(instant.getUTCMonth() + 1)}-${pad(instant.getUTCDate())} ` +
      `${pad(instant.getUTCHours())}:${pad(instant.getUTCMinutes())}:${pad(instant.getUTCSeconds())}.000000+00`;

    const stats = summarizeThisMonth(
      [makeOrder({ created_at: created, total_amount: 5 })],
      now,
    );

    expect(revenueOn(stats, "2026-12-10")).toBe(500);
    expect(stats.ordersPlaced).toBe(1);
  });

  it("leaves out orders with unreadable dates everywhere", () => {
    const stats = summarizeThisMonth(
      [makeOrder({ created_at: "" }), makeOrder({ created_at: "garbage" })],
      now,
    );

    expect(stats.ordersPlaced).toBe(0);
    expect(stats.revenueSen).toBe(0);
    expect(stats.breakdown).toEqual([]);
  });

  it("adds amounts in whole sen", () => {
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at: at(2026, 11, 11, 9), total_amount: 0.1 }),
        makeOrder({ created_at: at(2026, 11, 11, 10), total_amount: 0.2 }),
        makeOrder({ created_at: at(2026, 11, 12, 9), total_amount: 1.05 }),
      ],
      now,
    );

    expect(revenueOn(stats, "2026-12-11")).toBe(30);
    expect(
      stats.days.find((day) => day.key === "2026-12-11")?.orderCount,
    ).toBe(2);
    expect(stats.revenueSen).toBe(
      stats.days.reduce((sum, day) => sum + day.revenueSen, 0),
    );
    expect(stats.revenueSen).toBe(135);
  });

  it("counts cancelled and non-MYR orders but leaves them out of revenue", () => {
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at: at(2026, 11, 12, 9), status: "Cancelled", total_amount: 30 }),
        makeOrder({ created_at: at(2026, 11, 12, 9), currency: "USD", total_amount: 40 }),
        makeOrder({ created_at: at(2026, 11, 12, 9), currency: "", total_amount: 7 }),
      ],
      now,
    );

    expect(stats.ordersPlaced).toBe(3);
    expect(stats.revenueSen).toBe(700);
    expect(stats.breakdown).toEqual([
      { label: "Processing", count: 2 },
      { label: "Cancelled", count: 1 },
    ]);
  });

  it("counts failed orders but leaves them out of revenue", () => {
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at: at(2026, 11, 12, 9), status: "failed", total_amount: 30 }),
        makeOrder({ created_at: at(2026, 11, 12, 9), total_amount: 7 }),
      ],
      now,
    );

    expect(stats.ordersPlaced).toBe(2);
    expect(stats.revenueSen).toBe(700);
    expect(stats.days[11].orderCount).toBe(1);
  });

  it("reports orders but no revenue when every order is cancelled", () => {
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at: at(2026, 11, 8, 9), status: "Cancelled" }),
        makeOrder({ created_at: at(2026, 11, 9, 9), status: "canceled" }),
        makeOrder({ created_at: at(2026, 11, 12, 9), status: "Cancelled" }),
      ],
      now,
    );

    expect(stats.revenueSen).toBe(0);
    expect(stats.ordersPlaced).toBe(3);
    expect(stats.breakdown).toEqual([{ label: "Cancelled", count: 3 }]);
  });

  it("merges cancelled spellings and empty statuses into one row each", () => {
    const created_at = at(2026, 11, 12, 9);
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at, status: "Cancelled" }),
        makeOrder({ created_at, status: "canceled" }),
        makeOrder({ created_at, status: " CANCELLED " }),
        makeOrder({ created_at, status: asNull }),
        makeOrder({ created_at, status: "" }),
        makeOrder({ created_at, status: "  " }),
      ],
      now,
    );

    expect(stats.breakdown).toEqual([
      { label: "Cancelled", count: 3 },
      { label: "Unknown", count: 3 },
    ]);
  });

  it("sorts the breakdown by count, then by label", () => {
    const created_at = at(2026, 11, 12, 9);
    const stats = summarizeThisMonth(
      [
        makeOrder({ created_at, status: "Pending" }),
        makeOrder({ created_at, status: "Processing" }),
        makeOrder({ created_at, status: "Delivered" }),
        makeOrder({ created_at, status: "Processing" }),
        makeOrder({ created_at, status: "Delivered" }),
      ],
      now,
    );

    expect(stats.breakdown.map((row) => row.label)).toEqual([
      "Delivered",
      "Processing",
      "Pending",
    ]);
  });

  it("covers every day of a shorter month", () => {
    const stats = summarizeThisMonth([], new Date(2026, 1, 2, 10));

    expect(stats.days).toHaveLength(28);
    expect(stats.days[0].key).toBe("2026-02-01");
    expect(stats.days[27].key).toBe("2026-02-28");
  });

  it("does not modify its input", () => {
    const orders = Object.freeze([
      Object.freeze(makeOrder({ created_at: at(2026, 11, 12, 9) })),
      Object.freeze(makeOrder({ created_at: at(2026, 11, 3, 9) })),
    ]);

    expect(() => summarizeThisMonth(orders as unknown as Order[], now)).not.toThrow();
  });
});
