import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { AuthField } from "../../components/auth-layout";

function ControlledField(
  props: Partial<React.ComponentProps<typeof AuthField>>,
) {
  const [value, setValue] = useState("");
  return (
    <AuthField
      label="Password"
      placeholder="Enter your password"
      value={value}
      onChangeText={setValue}
      {...props}
    />
  );
}

describe("AuthField", () => {
  it("passes typed text to onChangeText", async () => {
    const onChangeText = jest.fn();
    await render(
      <AuthField
        label="Email"
        placeholder="you@example.com"
        value=""
        onChangeText={onChangeText}
      />,
    );

    await fireEvent.changeText(screen.getByLabelText("Email"), "a@b.co");

    expect(onChangeText).toHaveBeenCalledWith("a@b.co");
  });

  it("shows the error message when one is given", async () => {
    await render(<ControlledField error="Enter your password." />);

    expect(screen.getByText("Enter your password.")).toBeOnTheScreen();
  });

  it("shows a prefix when one is given", async () => {
    await render(<ControlledField label="Phone" prefix="+60" />);

    expect(screen.getByText("+60")).toBeOnTheScreen();
  });

  it("hides a secure value and toggles visibility with Show / Hide", async () => {
    await render(<ControlledField secureTextEntry />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveProp("secureTextEntry", true);

    await fireEvent.press(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveProp(
      "secureTextEntry",
      false,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Hide password" }));
    expect(screen.getByLabelText("Password")).toHaveProp(
      "secureTextEntry",
      true,
    );
  });

  it("has no Show / Hide toggle for normal fields", async () => {
    await render(<ControlledField label="Name" />);

    expect(screen.queryByRole("button", { name: "Show password" })).toBeNull();
  });
});
