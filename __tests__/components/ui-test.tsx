import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Card, Header, Pill, Screen, SectionHeading } from "../../components/ui";

describe("ui components", () => {
  it("Header shows eyebrow, title and right-hand content", async () => {
    await render(
      <Header eyebrow="ACCOUNT" title="Profile" right={<Text>Extra</Text>} />,
    );

    expect(screen.getByText("ACCOUNT")).toBeOnTheScreen();
    expect(screen.getByText("Profile")).toBeOnTheScreen();
    expect(screen.getByText("Extra")).toBeOnTheScreen();
  });

  it("SectionHeading calls onAction when its action is tapped", async () => {
    const onAction = jest.fn();
    await render(
      <SectionHeading title="Recent" action="View all" onAction={onAction} />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "View all" }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("SectionHeading has no button without an action", async () => {
    await render(<SectionHeading title="Recent" />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Screen, Card and Pill render their content", async () => {
    await render(
      <Screen>
        <Card>
          <Pill label="Processing" tone="blue" />
        </Card>
      </Screen>,
    );

    expect(screen.getByText("Processing")).toBeOnTheScreen();
  });
});
