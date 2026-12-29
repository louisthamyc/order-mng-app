import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import OrdersScreen from "../../app/(tabs)/orders";
import { apiClient } from "../../services/api/client";
import { ordersApi } from "../../services/orders";
import type { Order } from "../../services/orders";
import { useAuth } from "../../utils/auth-context";
import { mockAuth } from "../../test-utils/auth";
import { makeOrder } from "../../test-utils/fixtures";
import { deferred, renderWithProviders } from "../../test-utils/render";

jest.mock("../../utils/auth-context");

function signInAs(role: string) {
  jest.mocked(useAuth).mockReturnValue(mockAuth({ role }));
}

beforeEach(() => signInAs("admin"));

const orders = [
  makeOrder({ order_id: "ORD-A", client_name: "Aisha Rahman", status: "Pending", client_phone: "60111111111" }),
  makeOrder({ order_id: "ORD-B", client_name: "Daniel Lee", status: "Cancelled", client_phone: "60122222222" }),
  makeOrder({ order_id: "ORD-C", client_name: "Maya Chen", status: "delivered", client_phone: "60133333333" }),
];

function mockList(result: Order[] | Error) {
  const spy = jest.spyOn(ordersApi, "list");
  return result instanceof Error
    ? spy.mockRejectedValue(result)
    : spy.mockResolvedValue(result);
}

describe("OrdersScreen", () => {
  describe("screen states", () => {
    it("shows a loading state while orders are being fetched", async () => {
      const request = deferred<Order[]>();
      jest.spyOn(ordersApi, "list").mockReturnValue(request.promise);
      await renderWithProviders(<OrdersScreen />);

      expect(screen.getByText("Loading orders…")).toBeOnTheScreen();

      request.resolve(orders);
      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.queryByText("Loading orders…")).toBeNull();
    });

    it("shows an empty state when there are no orders", async () => {
      mockList([]);
      await renderWithProviders(<OrdersScreen />);

      expect(await screen.findByText("No orders available")).toBeOnTheScreen();
      expect(
        screen.getByText("Orders will appear here when they’re available."),
      ).toBeOnTheScreen();
      expect(screen.getByText("0 orders")).toBeOnTheScreen();
    });

    it("shows an error state and retries when Try again is tapped", async () => {
      const list = jest
        .spyOn(ordersApi, "list")
        .mockRejectedValueOnce(new Error("Network request failed"))
        .mockResolvedValueOnce(orders);
      await renderWithProviders(<OrdersScreen />);

      expect(await screen.findByText("Couldn’t load orders")).toBeOnTheScreen();
      expect(screen.getByText("Network request failed")).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

      expect(await screen.findByText("Daniel Lee")).toBeOnTheScreen();
      expect(screen.queryByText("Couldn’t load orders")).toBeNull();
      expect(list).toHaveBeenCalledTimes(2);
    });

    it("lists every order with a count", async () => {
      mockList(orders);
      await renderWithProviders(<OrdersScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.getByText("Daniel Lee")).toBeOnTheScreen();
      expect(screen.getByText("Maya Chen")).toBeOnTheScreen();
      expect(screen.getByText("3 orders")).toBeOnTheScreen();
      expect(screen.getByText("3 shown")).toBeOnTheScreen();
    });

    it("accepts an API response wrapped in { orders }", async () => {
      const get = jest
        .spyOn(apiClient, "get")
        .mockResolvedValue({ data: { orders: [orders[0]] } });
      await renderWithProviders(<OrdersScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(get).toHaveBeenCalledWith("/orders", expect.anything());
    });
  });

  describe("filtering and search", () => {
    it("filters by status, case-insensitively", async () => {
      mockList(orders);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(screen.getByRole("button", { name: "Delivered" }));

      expect(screen.getByRole("button", { name: "Delivered" })).toBeSelected();
      expect(screen.getByText("Delivered orders")).toBeOnTheScreen();
      expect(screen.getByText("Maya Chen")).toBeOnTheScreen();
      expect(screen.queryByText("Aisha Rahman")).toBeNull();
      expect(screen.getByText("1 shown")).toBeOnTheScreen();
    });

    it("does not crash when filtering an order with no status", async () => {
      const noStatus = makeOrder({
        order_id: "ORD-D",
        client_name: "Nur Aziz",
        status: null as unknown as string,
      });
      mockList([...orders, noStatus]);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("Nur Aziz");

      await fireEvent.press(screen.getByRole("button", { name: "Pending" }));

      expect(screen.getByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.queryByText("Nur Aziz")).toBeNull();
      expect(screen.getByText("1 shown")).toBeOnTheScreen();
    });

    it("searches by client name, order ID or phone", async () => {
      mockList(orders);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("Aisha Rahman");
      const search = screen.getByLabelText("Search orders");

      await fireEvent.changeText(search, "  daniel ");
      expect(screen.getByText("Daniel Lee")).toBeOnTheScreen();
      expect(screen.queryByText("Aisha Rahman")).toBeNull();

      await fireEvent.changeText(search, "ord-c");
      expect(screen.getByText("Maya Chen")).toBeOnTheScreen();
      expect(screen.queryByText("Daniel Lee")).toBeNull();

      await fireEvent.changeText(search, "0111");
      expect(screen.getByText("Aisha Rahman")).toBeOnTheScreen();
    });

    it("shows a no-match state when filter and search exclude everything", async () => {
      mockList(orders);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(screen.getByRole("button", { name: "Processing" }));

      expect(screen.getByText("No matching orders")).toBeOnTheScreen();
      expect(
        screen.getByText("Try another status or search term."),
      ).toBeOnTheScreen();
    });
  });

  describe("as a worker", () => {
    beforeEach(() => signInAs("worker"));

    it("lists only assigned orders, without a create button", async () => {
      const listAll = jest.spyOn(ordersApi, "list");
      const listAssigned = jest
        .spyOn(ordersApi, "listAssigned")
        .mockResolvedValue([orders[0]]);
      await renderWithProviders(<OrdersScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(screen.getByText("ASSIGNED TO YOU")).toBeOnTheScreen();
      expect(
        screen.queryByRole("button", { name: "Create order" }),
      ).toBeNull();
      expect(listAssigned).toHaveBeenCalled();
      expect(listAll).not.toHaveBeenCalled();
    });

    it("requests the assigned-orders endpoint", async () => {
      const get = jest
        .spyOn(apiClient, "get")
        .mockResolvedValue({ data: { orders: [orders[0]] } });
      await renderWithProviders(<OrdersScreen />);

      expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
      expect(get).toHaveBeenCalledWith("/orders/assigned", expect.anything());
    });

    it("says when nothing is assigned", async () => {
      jest.spyOn(ordersApi, "listAssigned").mockResolvedValue([]);
      await renderWithProviders(<OrdersScreen />);

      expect(
        await screen.findByText("No orders assigned to you"),
      ).toBeOnTheScreen();
    });
  });

  describe("actions and navigation", () => {
    it("refetches when Refresh is tapped", async () => {
      const list = mockList(orders);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(screen.getByRole("button", { name: "Refresh orders" }));

      await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
      await waitFor(() =>
        expect(screen.queryByText("Loading orders…")).toBeNull(),
      );
      expect(screen.getByText("Aisha Rahman")).toBeOnTheScreen();
    });

    it("opens the order details when an order card is tapped", async () => {
      mockList(orders);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(
        screen.getByRole("button", { name: "Open order for Aisha Rahman" }),
      );

      expect(router.push).toHaveBeenCalledWith({
        pathname: "/order/[orderId]",
        params: { orderId: "ORD-A" },
      });
    });

    it("opens the create-order screen from the floating button", async () => {
      mockList([]);
      await renderWithProviders(<OrdersScreen />);
      await screen.findByText("No orders available");

      await fireEvent.press(screen.getByRole("button", { name: "Create order" }));

      expect(router.push).toHaveBeenCalledWith("/create-order");
    });
  });
});
