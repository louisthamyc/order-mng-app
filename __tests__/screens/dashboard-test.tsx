import { fireEvent, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import DashboardScreen from "../../app/(tabs)/index";
import { formatOrderAmount } from "../../components/order-card";
import { ordersApi } from "../../services/orders";
import type { Order } from "../../services/orders";
import { makeOrder } from "../../test-utils/fixtures";
import { deferred, renderWithProviders } from "../../test-utils/render";

describe("DashboardScreen", () => {
  describe("screen states", () => {
    it("shows a spinner and placeholders while loading", async () => {
      const request = deferred<Order[]>();
      jest.spyOn(ordersApi, "list").mockReturnValue(request.promise);
      await renderWithProviders(<DashboardScreen />);

      expect(screen.getByText("Checking your orders…")).toBeOnTheScreen();
      expect(screen.getAllByText("…").length).toBeGreaterThan(0);

      request.resolve([]);
      expect(await screen.findByText("No orders available yet.")).toBeOnTheScreen();
    });

    it("shows an error card and retries when it is tapped", async () => {
      const list = jest
        .spyOn(ordersApi, "list")
        .mockRejectedValueOnce(new Error("Server unavailable"))
        .mockResolvedValueOnce([makeOrder({ client_name: "Aisha Rahman" })]);
      await renderWithProviders(<DashboardScreen />);

      expect(await screen.findByText("Server unavailable")).toBeOnTheScreen();
      expect(screen.getByText("Couldn’t load orders right now.")).toBeOnTheScreen();

      await fireEvent.press(
        screen.getByRole("button", { name: "Retry loading orders" }),
      );

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(list).toHaveBeenCalledTimes(2);
    });

    it("shows empty states when there are no orders", async () => {
      jest.spyOn(ordersApi, "list").mockResolvedValue([]);
      await renderWithProviders(<DashboardScreen />);

      expect(await screen.findByText("No orders available yet.")).toBeOnTheScreen();
      expect(
        screen.getByText("No orders currently need attention."),
      ).toBeOnTheScreen();
      expect(screen.getByText("No orders today yet")).toBeOnTheScreen();
      expect(screen.getByText("0 orders")).toBeOnTheScreen();
    });

    it("summarises today's orders and lists recent ones", async () => {
      jest.spyOn(ordersApi, "list").mockResolvedValue([
        makeOrder({ client_name: "Aisha Rahman", status: "Pending", priority: "High", total_amount: 50 }),
        makeOrder({ client_name: "Daniel Lee", status: "Processing", assignee_id: "", total_amount: 25 }),
        makeOrder({ client_name: "Maya Chen", status: "Delivered", total_amount: 25 }),
      ]);
      await renderWithProviders(<DashboardScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.getByText("Daniel Lee")).toBeOnTheScreen();
      expect(screen.getByText("Maya Chen")).toBeOnTheScreen();

      expect(screen.getByText("3 orders today")).toBeOnTheScreen();
      expect(screen.getByText(formatOrderAmount(100, "MYR"))).toBeOnTheScreen();
      expect(screen.getByText("2 orders")).toBeOnTheScreen();
      expect(
        screen.getByText("1 pending · 1 high priority · 1 unassigned."),
      ).toBeOnTheScreen();
    });
  });

  describe("revenue today", () => {
    it("leaves cancelled orders out of revenue", async () => {
      jest.spyOn(ordersApi, "list").mockResolvedValue([
        makeOrder({ client_name: "Aisha Rahman", status: "Processing", total_amount: 50 }),
        makeOrder({ status: "Processing", total_amount: 20 }),
        makeOrder({ status: "Cancelled", total_amount: 30 }),
      ]);
      await renderWithProviders(<DashboardScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.getByText(formatOrderAmount(70, "MYR"))).toBeOnTheScreen();
      expect(screen.getByText("From 2 orders")).toBeOnTheScreen();
      expect(screen.getByText("3 orders today")).toBeOnTheScreen();
    });

    it("says From 0 orders when today's orders are all cancelled", async () => {
      jest.spyOn(ordersApi, "list").mockResolvedValue([
        makeOrder({ client_name: "Aisha Rahman", status: "Cancelled", total_amount: 30 }),
      ]);
      await renderWithProviders(<DashboardScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.getByText("From 0 orders")).toBeOnTheScreen();
    });
  });

  describe("navigation", () => {
    beforeEach(() => {
      jest.spyOn(ordersApi, "list").mockResolvedValue([]);
    });

    // Wait for the orders query to settle so no update lands after the test.
    async function renderLoaded() {
      await renderWithProviders(<DashboardScreen />);
      await screen.findByText("No orders available yet.");
    }

    it("goes to Orders from Review orders", async () => {
      await renderLoaded();

      await fireEvent.press(screen.getByRole("button", { name: "Review orders" }));

      expect(router.push).toHaveBeenCalledWith("/orders");
    });

    it("goes to Orders from View all", async () => {
      await renderLoaded();

      await fireEvent.press(screen.getByRole("button", { name: "View all" }));

      expect(router.push).toHaveBeenCalledWith("/orders");
    });
  });
});
