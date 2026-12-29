import { render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import RootLayout from "../../app/_layout";
import TabLayout from "../../app/(tabs)/_layout";
import { useAuth } from "../../utils/auth-context";
import { mockAuth } from "../../test-utils/auth";

jest.mock("../../utils/auth-context", () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: { children: unknown }) => children,
}));

jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));

jest.mock("expo-router", () => {
  const { Text } = jest.requireActual("react-native");
  const Navigator = ({ children }: { children: ReactNode }) => children;
  const parts = {
    Screen: ({ name }: { name: string }) => <Text>{name}</Text>,
    Protected: ({ guard, children }: { guard: boolean; children: ReactNode }) =>
      guard ? children : null,
  };
  return {
    Stack: Object.assign(Navigator.bind(null), parts),
    Tabs: Object.assign(Navigator.bind(null), parts),
  };
});

function signInAs(role: string | null) {
  jest.mocked(useAuth).mockReturnValue(mockAuth({ role }));
}

const routes = (names: string[]) =>
  names.filter((name) => screen.queryByText(name) !== null);

const tabs = ["index", "orders", "statistics", "profile"];
const stack = ["(tabs)", "create-order", "order/[orderId]"];

describe("role access", () => {
  it("gives admins every tab and the create-order screen", async () => {
    signInAs("admin");
    await render(<TabLayout />);
    expect(routes(tabs)).toEqual(tabs);

    await render(<RootLayout />);
    expect(routes(stack)).toEqual(stack);
  });

  it.each(["worker", null])(
    "limits the %s role to orders and profile",
    async (role) => {
      signInAs(role);
      await render(<TabLayout />);
      expect(routes(tabs)).toEqual(["orders", "profile"]);

      await render(<RootLayout />);
      expect(routes(stack)).toEqual(["(tabs)", "order/[orderId]"]);
    },
  );
});
