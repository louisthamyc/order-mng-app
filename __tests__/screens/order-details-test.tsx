import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import OrderDetailsScreen from "../../app/order/[orderId]";
import { ordersApi } from "../../services/orders";
import type { Order } from "../../services/orders";
import { makeOrder } from "../../test-utils/fixtures";
import { deferred, renderWithProviders } from "../../test-utils/render";

const order = makeOrder({
  order_id: "ORD-A",
  client_name: "Aisha Rahman",
  client_phone: "60111111111",
  client_address: "12 Jalan Ampang, KL",
  status: "Processing",
  notes: "Leave at the door",
});

function openOrder(orderId: string, orders: Order[] = [order]) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ orderId });
  return jest.spyOn(ordersApi, "list").mockResolvedValue(orders);
}

describe("OrderDetailsScreen", () => {
  it("shows a loading state, then the order's details", async () => {
    const request = deferred<Order[]>();
    jest.mocked(useLocalSearchParams).mockReturnValue({ orderId: "ORD-A" });
    jest.spyOn(ordersApi, "list").mockReturnValue(request.promise);
    await renderWithProviders(<OrderDetailsScreen />);

    expect(screen.getByText("Loading order…")).toBeOnTheScreen();

    request.resolve([order]);
    expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
    expect(screen.getByText("ORD-A")).toBeOnTheScreen();
    expect(screen.getByText("+60111111111")).toBeOnTheScreen();
    expect(screen.getByText("12 Jalan Ampang, KL")).toBeOnTheScreen();
    expect(screen.getByText("Leave at the door")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Processing" })).toBeSelected();
  });

  it("shows a not-found state for an unknown order", async () => {
    openOrder("ORD-MISSING");
    await renderWithProviders(<OrderDetailsScreen />);

    expect(await screen.findByText("Order not found")).toBeOnTheScreen();
  });

  it("shows an error state and retries", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ orderId: "ORD-A" });
    const list = jest
      .spyOn(ordersApi, "list")
      .mockRejectedValueOnce(new Error("Network request failed"))
      .mockResolvedValueOnce([order]);
    await renderWithProviders(<OrderDetailsScreen />);

    expect(await screen.findByText("Couldn’t load order")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Aisha Rahman")).toBeOnTheScreen();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("goes back from the back button", async () => {
    openOrder("ORD-A");
    await renderWithProviders(<OrderDetailsScreen />);
    await screen.findByText("Aisha Rahman");

    await fireEvent.press(
      screen.getByRole("button", { name: "Go back to orders" }),
    );

    expect(router.back).toHaveBeenCalled();
  });

  describe("updating the status", () => {
    it("disables the update button until a different status is picked", async () => {
      openOrder("ORD-A");
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      expect(screen.getByRole("button", { name: "Update status" })).toBeDisabled();

      await fireEvent.press(screen.getByRole("radio", { name: "Processing" }));
      expect(screen.getByRole("button", { name: "Update status" })).toBeDisabled();

      await fireEvent.press(screen.getByRole("radio", { name: "Shipped" }));
      expect(screen.getByRole("radio", { name: "Shipped" })).toBeSelected();
      expect(screen.getByRole("button", { name: "Update status" })).toBeEnabled();
    });

    it("calls the placeholder update and shows a not-connected notice", async () => {
      openOrder("ORD-A");
      const update = jest.spyOn(ordersApi, "updateStatus");
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(screen.getByRole("radio", { name: "Shipped" }));
      await fireEvent.press(screen.getByRole("button", { name: "Update status" }));

      await waitFor(() =>
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Status update to “Shipped” isn’t connected to the API yet. Nothing was saved.",
        ),
      );
      expect(update).toHaveBeenCalledWith(
        { orderId: "ORD-A", status: "Shipped" },
        expect.anything(),
      );
    });

    it("shows an error message when the update fails", async () => {
      openOrder("ORD-A");
      jest
        .spyOn(ordersApi, "updateStatus")
        .mockRejectedValue(new Error("Server unavailable"));
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(screen.getByRole("radio", { name: "Cancelled" }));
      await fireEvent.press(screen.getByRole("button", { name: "Update status" }));

      expect(await screen.findByText("Server unavailable")).toBeOnTheScreen();
    });
  });
});
