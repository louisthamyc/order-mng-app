import { fireEvent, render, screen } from "@testing-library/react-native";
import { PrimaryButton } from "../../components/button";

describe("PrimaryButton", () => {
  it("shows its label and calls onPress when tapped", async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Save" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Save" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows the loading label, marks itself busy and ignores taps while loading", async () => {
    const onPress = jest.fn();
    await render(
      <PrimaryButton
        label="Save"
        loading
        loadingLabel="Saving..."
        onPress={onPress}
      />,
    );

    const button = screen.getByRole("button", { name: "Saving..." });
    expect(screen.queryByText("Save")).toBeNull();
    expect(button).toBeBusy();
    expect(button).toBeDisabled();

    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("ignores taps when disabled", async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Save" disabled onPress={onPress} />);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();

    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
