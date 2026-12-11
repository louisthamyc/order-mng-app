import { render, screen } from "@testing-library/react-native";
import StatisticsScreen from "../../app/(tabs)/statistics";

describe("StatisticsScreen", () => {
  it("shows its empty states until order stats are wired up", async () => {
    await render(<StatisticsScreen />);

    expect(screen.getByText("Order stats")).toBeOnTheScreen();
    expect(screen.getByText("Order trends will appear here.")).toBeOnTheScreen();
    expect(screen.getAllByText("No order data available")).toHaveLength(4);
    expect(screen.getAllByText("No order data available yet.")).toHaveLength(2);
  });
});
