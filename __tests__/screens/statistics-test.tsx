import { fireEvent, screen } from "@testing-library/react-native";
import StatisticsScreen from "../../app/(tabs)/statistics";
import { formatOrderAmount } from "../../components/order-card";
import { ordersApi } from "../../services/orders";
import type { Order } from "../../services/orders";
import { makeApiError } from "../../test-utils/api-error";
import { makeOrder } from "../../test-utils/fixtures";
import { deferred, renderWithProviders } from "../../test-utils/render";

const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

// Fixtures sit at local noon, well away from midnight on the real clock.
const today = new Date();
const noonDaysAgo = (days: number) =>
  new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - days,
    12,
  ).toISOString();

const weekOrders = () => [
  makeOrder({ created_at: noonDaysAgo(0), status: "Processing", total_amount: 120 }),
  makeOrder({ created_at: noonDaysAgo(3), status: "Delivered", total_amount: 80 }),
  makeOrder({ created_at: noonDaysAgo(0), status: "Cancelled", total_amount: 30 }),
];

describe("StatisticsScreen", () => {
  it("shows placeholders and a spinner while loading, with no bars", async () => {
    const request = deferred<Order[]>();
    jest.spyOn(ordersApi, "list").mockReturnValue(request.promise);
    await renderWithProviders(<StatisticsScreen />);

    expect(screen.getAllByText("…")).toHaveLength(2);
    expect(screen.queryByTestId(/^revenue-bar-/)).toBeNull();

    request.resolve([]);
    expect(
      await screen.findByText("Order trends will appear here."),
    ).toBeOnTheScreen();
  });

  it("shows an error with a retry button, then the figures after retrying", async () => {
    const list = jest
      .spyOn(ordersApi, "list")
      .mockRejectedValueOnce(makeApiError(500, { message: "Server unavailable" }))
      .mockResolvedValueOnce(weekOrders());
    await renderWithProviders(<StatisticsScreen />);

    const retry = await screen.findByLabelText("Retry loading orders");
    expect(screen.getAllByText("–")).toHaveLength(3);

    await fireEvent.press(retry);

    expect(
      await screen.findByText(formatOrderAmount(200, "MYR")),
    ).toBeOnTheScreen();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["no orders at all", () => []],
    ["only an order from 10 days ago", () => [makeOrder({ created_at: noonDaysAgo(10) })]],
  ])("shows the quiet-week state with %s", async (_name, orders) => {
    jest.spyOn(ordersApi, "list").mockResolvedValue(orders());
    await renderWithProviders(<StatisticsScreen />);

    expect(await screen.findByText("No data")).toBeOnTheScreen();
    expect(screen.getByText("Order trends will appear here.")).toBeOnTheScreen();
    expect(screen.getByText("0")).toBeOnTheScreen();
    expect(screen.getAllByText("No order data available yet.")).toHaveLength(2);
  });

  it("shows revenue, orders placed, the breakdown and the period", async () => {
    jest.spyOn(ordersApi, "list").mockResolvedValue(weekOrders());
    await renderWithProviders(<StatisticsScreen />);

    expect(
      await screen.findByText(formatOrderAmount(200, "MYR")),
    ).toBeOnTheScreen();
    expect(screen.getByText("3")).toBeOnTheScreen();
    expect(
      screen
        .getAllByText(/^(Cancelled|Delivered|Processing)$/)
        .map((node) => node.props.children),
    ).toEqual(["Cancelled", "Delivered", "Processing"]);
    expect(screen.getAllByText("Last 7 days")).toHaveLength(2);
    expect(screen.queryByText("This week")).toBeNull();
    expect(screen.queryByText("No data")).toBeNull();
  });

  it("labels today's bar with Today, its date and today's revenue", async () => {
    jest.spyOn(ordersApi, "list").mockResolvedValue(weekOrders());
    await renderWithProviders(<StatisticsScreen />);

    expect(
      await screen.findByLabelText(
        `Today, ${longDate.format(today)}, ${formatOrderAmount(120, "MYR")}`,
      ),
    ).toBeOnTheScreen();
  });
});
