import { makeOrder } from "../../test-utils/fixtures";
import {
  amountInSen,
  dayStartFromKey,
  isCancelled,
  isMyr,
  isRevenueOrder,
  localDayKey,
  parseOrderTime,
  statusLabel,
} from "../../utils/order-rules";

const asNull = null as unknown as string;

describe("parseOrderTime", () => {
  it("reads the PostgreSQL text format, cutting the fraction to ms", () => {
    expect(parseOrderTime("2026-12-03 08:25:27.137722+00")).toBe(
      Date.UTC(2026, 11, 3, 8, 25, 27, 137),
    );
  });

  it("reads ISO with T and Z", () => {
    expect(parseOrderTime("2026-12-03T08:25:27.137Z")).toBe(
      Date.UTC(2026, 11, 3, 8, 25, 27, 137),
    );
  });

  it("reads the +08:00 and +0800 offset forms", () => {
    const expected = Date.UTC(2026, 11, 3, 8, 25, 27);
    expect(parseOrderTime("2026-12-03 16:25:27+08:00")).toBe(expected);
    expect(parseOrderTime("2026-12-03 16:25:27+0800")).toBe(expected);
  });

  it("pads a short fraction", () => {
    expect(parseOrderTime("2026-12-03 08:25:27.1+00")).toBe(
      Date.UTC(2026, 11, 3, 8, 25, 27, 100),
    );
  });

  it("defaults missing seconds to 0", () => {
    expect(parseOrderTime("2026-12-03 08:25+00")).toBe(
      Date.UTC(2026, 11, 3, 8, 25),
    );
  });

  it("reads a value with no zone as local time", () => {
    expect(parseOrderTime("2026-12-03T08:25:27")).toBe(
      new Date(2026, 11, 3, 8, 25, 27).getTime(),
    );
  });

  it("falls back to the engine for other readable formats", () => {
    expect(parseOrderTime("Thu, 03 Dec 2026 08:25:27 GMT")).toBe(
      Date.UTC(2026, 11, 3, 8, 25, 27),
    );
  });

  it("returns NaN for missing or unreadable values", () => {
    expect(parseOrderTime("")).toBeNaN();
    expect(parseOrderTime(null)).toBeNaN();
    expect(parseOrderTime(undefined)).toBeNaN();
    expect(parseOrderTime("not a date")).toBeNaN();
  });
});

describe("day keys", () => {
  it("keys an instant by its local date and turns a key back into midnight", () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe(
      "2026-01-05",
    );
    expect(localDayKey(Number.NaN)).toBe("");
    expect(dayStartFromKey("2026-01-05")).toEqual(new Date(2026, 0, 5));
  });
});

describe("order checks", () => {
  it("recognises cancelled spellings, MYR currencies and revenue orders", () => {
    for (const status of ["Cancelled", " canceled ", "CANCELLED"]) {
      expect(isCancelled(makeOrder({ status }))).toBe(true);
    }
    expect(isCancelled(makeOrder({ status: "Processing" }))).toBe(false);

    for (const currency of ["MYR", " myr ", "", asNull]) {
      expect(isMyr(makeOrder({ currency }))).toBe(true);
    }
    expect(isMyr(makeOrder({ currency: "USD" }))).toBe(false);

    expect(
      isRevenueOrder(makeOrder({ status: "Processing", currency: "MYR" })),
    ).toBe(true);
    expect(
      isRevenueOrder(makeOrder({ status: "Cancelled", currency: "MYR" })),
    ).toBe(false);
    expect(
      isRevenueOrder(makeOrder({ status: " FAILED ", currency: "MYR" })),
    ).toBe(false);
    expect(
      isRevenueOrder(makeOrder({ status: "Processing", currency: "USD" })),
    ).toBe(false);
  });
});

describe("amountInSen", () => {
  it("rounds to whole sen and clamps bad or negative amounts to 0", () => {
    expect(amountInSen(makeOrder({ total_amount: 0.30000000000000004 }))).toBe(30);
    expect(
      amountInSen(makeOrder({ total_amount: "12.345" as unknown as number })),
    ).toBe(1235);
    expect(amountInSen(makeOrder({ total_amount: Number.NaN }))).toBe(0);
    expect(amountInSen(makeOrder({ total_amount: -50 }))).toBe(0);
  });
});

describe("statusLabel", () => {
  it("capitalises the normalised status, or says Unknown", () => {
    expect(statusLabel(" processing ")).toBe("Processing");
    expect(statusLabel("")).toBe("Unknown");
    expect(statusLabel(null)).toBe("Unknown");
    expect(statusLabel("  ")).toBe("Unknown");
  });
});
