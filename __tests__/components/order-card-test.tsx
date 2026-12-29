import { fireEvent, render, screen } from "@testing-library/react-native";
import { OrderCard, formatOrderAmount } from "../../components/order-card";
import { makeOrder } from "../../test-utils/fixtures";

describe("OrderCard", () => {
  it("shows the client, initials, capitalised status and amount", async () => {
    const order = makeOrder({
      client_name: "Aisha Rahman",
      status: "delivered",
      total_amount: 42.5,
      currency: "MYR",
    });
    await render(<OrderCard order={order} />);

    expect(screen.getByText("Aisha Rahman")).toBeOnTheScreen();
    expect(screen.getByText("AR")).toBeOnTheScreen();
    expect(screen.getByText("Delivered")).toBeOnTheScreen();
    expect(screen.getByText(formatOrderAmount(42.5, "MYR"))).toBeOnTheScreen();
  });

  it("falls back when name, status or date are missing", async () => {
    const order = makeOrder({
      client_name: "",
      status: "",
      created_at: "not a date",
    });
    await render(<OrderCard order={order} />);

    expect(screen.getByText("Customer")).toBeOnTheScreen();
    expect(screen.getByText("?")).toBeOnTheScreen();
    expect(screen.getByText("Unknown")).toBeOnTheScreen();
    expect(screen.getByText("Date unavailable")).toBeOnTheScreen();
  });
});

describe("formatOrderAmount", () => {
  it("falls back to a plain string for an unknown currency code", () => {
    expect(formatOrderAmount(5, "NOT-A-CODE")).toBe("NOT-A-CODE 5.00");
  });
});

describe("OrderCard press", () => {
  it("is not pressable without onPress", async () => {
    await render(<OrderCard order={makeOrder()} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("calls onPress when tapped", async () => {
    const onPress = jest.fn();
    await render(
      <OrderCard order={makeOrder({ client_name: "Aisha Rahman" })} onPress={onPress} />,
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "Open order for Aisha Rahman" }),
    );

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
