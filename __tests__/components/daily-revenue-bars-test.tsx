import { render, screen } from "@testing-library/react-native";
import {
  DailyRevenueBars,
  MIN_BAR,
  TRACK_HEIGHT,
} from "../../components/daily-revenue-bars";
import { formatOrderAmount } from "../../components/order-card";
import type { DayRevenue } from "../../utils/order-stats";

const shortWeekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** 7 days ending 12 December 2026, with the given revenue in sen. */
function makeDays(revenue: number[]): DayRevenue[] {
  return revenue.map((revenueSen, index) => {
    const date = new Date(2026, 11, 6 + index);
    return {
      key: `2026-12-${String(6 + index).padStart(2, "0")}`,
      date,
      revenueSen,
      isToday: index === 6,
    };
  });
}

const fill = (key: string) => screen.getByTestId(`revenue-bar-fill-${key}`);

describe("DailyRevenueBars", () => {
  it("labels every day with its full date and amount, today first with Today", async () => {
    const days = makeDays([0, 1000, 0, 0, 2500, 0, 12000]);
    await render(<DailyRevenueBars days={days} />);

    for (const day of days) {
      const label = `${longDate.format(day.date)}, ${formatOrderAmount(day.revenueSen / 100, "MYR")}`;
      const bar = screen.getByTestId(`revenue-bar-${day.key}`);
      expect(bar).toHaveProp(
        "accessibilityLabel",
        day.isToday ? `Today, ${label}` : label,
      );
    }
    expect(screen.getAllByLabelText(/^Today, /)).toHaveLength(1);
  });

  it("draws every bar at height 0 when no day has revenue", async () => {
    const days = makeDays([0, 0, 0, 0, 0, 0, 0]);
    await render(<DailyRevenueBars days={days} />);

    for (const day of days) {
      expect(fill(day.key)).toHaveStyle({ height: 0 });
    }
  });

  it("keeps a tiny day visible and fills the track for the busiest day", async () => {
    await render(
      <DailyRevenueBars days={makeDays([1, 100_000, 0, 0, 0, 0, 0])} />,
    );

    expect(fill("2026-12-06")).toHaveStyle({ height: MIN_BAR });
    expect(fill("2026-12-07")).toHaveStyle({ height: TRACK_HEIGHT });
  });

  it("draws a day with no revenue at height 0 next to one with revenue", async () => {
    await render(
      <DailyRevenueBars days={makeDays([0, 0, 0, 0, 0, 500, 0])} />,
    );

    expect(fill("2026-12-10")).toHaveStyle({ height: 0 });
    expect(fill("2026-12-11")).toHaveStyle({ height: TRACK_HEIGHT });
  });

  it("shows each day's short weekday", async () => {
    const days = makeDays([0, 0, 0, 0, 0, 0, 0]);
    await render(<DailyRevenueBars days={days} />);

    for (const day of days) {
      expect(screen.getByText(shortWeekday.format(day.date))).toBeOnTheScreen();
    }
  });
});
