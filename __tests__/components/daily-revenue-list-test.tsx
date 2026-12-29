import { render, screen } from "@testing-library/react-native";
import { DailyRevenueList } from "../../components/daily-revenue-list";
import { formatOrderAmount } from "../../components/order-card";
import type { DayRevenue } from "../../utils/order-stats";

const shortDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function makeDays(revenue: number[], todayIndex = revenue.length - 1) {
  return revenue.map((revenueSen, index): DayRevenue => ({
    key: `2026-12-${String(1 + index).padStart(2, "0")}`,
    date: new Date(2026, 11, 1 + index),
    revenueSen,
    orderCount: revenueSen > 0 ? index + 1 : 0,
    isToday: index === todayIndex,
  }));
}

describe("DailyRevenueList", () => {
  it("lists only days with sales, newest first, with amounts and order counts", async () => {
    const days = makeDays([1000, 0, 2500]);
    await render(<DailyRevenueList days={days} />);

    expect(
      screen.getAllByLabelText(/ order/).map((row) => row.props.accessibilityLabel),
    ).toEqual([
      `Today, ${shortDate.format(days[2].date)}, ${formatOrderAmount(25, "MYR")}, 3 orders · Best day`,
      `${shortDate.format(days[0].date)}, ${formatOrderAmount(10, "MYR")}, 1 order`,
    ]);
    expect(screen.queryByTestId("revenue-day-2026-12-02")).toBeNull();
  });

  it("sizes each bar against the best day", async () => {
    await render(<DailyRevenueList days={makeDays([500, 2000])} />);

    expect(screen.getByTestId("revenue-day-fill-2026-12-01")).toHaveStyle({
      width: "25%",
    });
    expect(screen.getByTestId("revenue-day-fill-2026-12-02")).toHaveStyle({
      width: "100%",
    });
  });

  it("marks only one best day when two tie", async () => {
    await render(<DailyRevenueList days={makeDays([900, 900])} />);

    expect(screen.getAllByText(/Best day/)).toHaveLength(1);
  });

  it("says when there are no sales", async () => {
    await render(<DailyRevenueList days={makeDays([0, 0])} />);

    expect(screen.getByText("No sales yet this month.")).toBeOnTheScreen();
  });
});
