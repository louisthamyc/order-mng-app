import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import OrderDetailsScreen from "../../app/order/[orderId]";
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
    it.each(["admin", "worker"])(
      "does not let the %s role change a delivered order",
      async (role) => {
        signInAs(role);
        const delivered = [{ ...order, status: "delivered" }];
        openOrder("ORD-A", delivered);
        jest.spyOn(ordersApi, "listAssigned").mockResolvedValue(delivered);
        await renderWithProviders(<OrderDetailsScreen />);
        await screen.findByText("Aisha Rahman");

        expect(
          screen.getByText(
            "This order has been delivered, so its status can’t be changed.",
          ),
        ).toBeOnTheScreen();
        expect(screen.queryByRole("radio")).toBeNull();
        expect(
          screen.queryByRole("button", { name: "Update status" }),
        ).toBeNull();
      },
    );

    it("offers workers only Delivered and Failed", async () => {
      signInAs("worker");
      jest.spyOn(ordersApi, "listAssigned").mockResolvedValue([order]);
      openOrder("ORD-A");
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      expect(
        screen.getAllByRole("radio").map((radio) => radio.props.accessibilityLabel),
      ).toEqual(["Delivered", "Failed"]);
      expect(
        screen.getByRole("button", { name: "Update status" }),
      ).toBeDisabled();
    });

    it("lets workers mark an order as failed", async () => {
      signInAs("worker");
      jest.spyOn(ordersApi, "listAssigned").mockResolvedValue([order]);
      openOrder("ORD-A");
      const patch = jest
        .spyOn(apiClient, "patch")
        .mockResolvedValue({ data: {} });
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(screen.getByRole("radio", { name: "Failed" }));
      await fireEvent.press(
        screen.getByRole("button", { name: "Update status" }),
      );

      await waitFor(() =>
        expect(patch).toHaveBeenCalledWith("/orders/assigned/ORD-A/status", {
          status: "failed",
        }),
      );
      await screen.findByText("Status updated to “Failed”.");
    });

    it("disables the update button until a different status is picked", async () => {
      openOrder("ORD-A");
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      expect(
        await screen.findByRole("button", { name: "Update status" }),
      ).toBeDisabled();

      await fireEvent.press(screen.getByRole("radio", { name: "Processing" }));
      expect(
        screen.getByRole("button", { name: "Update status" }),
      ).toBeDisabled();

      await fireEvent.press(screen.getByRole("radio", { name: "Pending" }));
      expect(screen.getByRole("radio", { name: "Pending" })).toBeSelected();
      expect(
        screen.getByRole("button", { name: "Update status" }),
      ).toBeEnabled();
    });

    it("sends the new status and confirms it", async () => {
      openOrder("ORD-A");
      const update = jest
        .spyOn(ordersApi, "updateStatus")
        .mockResolvedValue({});
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(
        await screen.findByRole("radio", { name: "Pending" }),
      );
      await fireEvent.press(
        screen.getByRole("button", { name: "Update status" }),
      );

      await waitFor(() =>
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Status updated to “Pending”.",
        ),
      );
      expect(update).toHaveBeenCalledWith(
        { orderId: "ORD-A", status: "Pending" },
        expect.anything(),
      );
    });

    it("sends the PATCH request with the order id and a lowercase status", async () => {
      openOrder("ORD-A");
      const patch = jest
        .spyOn(apiClient, "patch")
        .mockResolvedValue({ data: {} });
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(
        await screen.findByRole("radio", { name: "Pending" }),
      );
      await fireEvent.press(
        screen.getByRole("button", { name: "Update status" }),
      );

      await waitFor(() =>
        expect(patch).toHaveBeenCalledWith("/orders/ORD-A/status", {
          order_id: "ORD-A",
          status: "pending",
        }),
      );
      await screen.findByText("Status updated to “Pending”.");
    });

    it("lets workers update through the assigned-orders endpoint", async () => {
      signInAs("worker");
      const listAll = openOrder("ORD-A");
      jest.spyOn(ordersApi, "listAssigned").mockResolvedValue([order]);
      const patch = jest
        .spyOn(apiClient, "patch")
        .mockResolvedValue({ data: {} });
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");
      expect(listAll).not.toHaveBeenCalled();

      await fireEvent.press(
        await screen.findByRole("radio", { name: "Delivered" }),
      );
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Update status" }),
        ).toBeEnabled(),
      );
      await fireEvent.press(
        screen.getByRole("button", { name: "Update status" }),
      );

      await waitFor(() =>
        expect(patch).toHaveBeenCalledWith("/orders/assigned/ORD-A/status", {
          status: "delivered",
        }),
      );
      await screen.findByText("Status updated to “Delivered”.");
    });

    it("shows an error message when the update fails", async () => {
      openOrder("ORD-A");
      jest
        .spyOn(ordersApi, "updateStatus")
        .mockRejectedValue(new Error("Server unavailable"));
      await renderWithProviders(<OrderDetailsScreen />);
      await screen.findByText("Aisha Rahman");

      await fireEvent.press(
        await screen.findByRole("radio", { name: "Cancelled" }),
      );
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Update status" }),
        ).toBeEnabled(),
      );
      await fireEvent.press(
        screen.getByRole("button", { name: "Update status" }),
      );

      expect(await screen.findByText("Server unavailable")).toBeOnTheScreen();
    });
  });
});
