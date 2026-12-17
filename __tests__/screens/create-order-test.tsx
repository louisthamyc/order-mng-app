import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import CreateOrderScreen from "../../app/create-order";
import { ordersApi } from "../../services/orders";
import { usersApi } from "../../services/users";
import { useAuth } from "../../utils/auth-context";
import { mockAuth } from "../../test-utils/auth";
import { makeApiError } from "../../test-utils/api-error";
import { deferred, renderWithProviders } from "../../test-utils/render";

jest.mock("../../utils/auth-context");

const workers = [
  { name: "Aisha Rahman", id: "USR-1001" },
  { name: "Daniel Lee", id: "USR-1002" },
  { name: "Maya Chen", id: "USR-1003" },
];

beforeEach(() => {
  jest.mocked(useAuth).mockReturnValue(mockAuth({ userId: "USR-0001" }));
  jest.spyOn(usersApi, "listWorkers").mockResolvedValue(workers);
});

async function fillClientDetails() {
  await fireEvent.changeText(screen.getByLabelText("Client name"), " Jane Doe ");
  await fireEvent.changeText(
    screen.getByLabelText("Client address"),
    "12 Jalan Ampang, KL",
  );
  await fireEvent.changeText(
    screen.getByLabelText("Client phone number"),
    "012-345 6789",
  );
}

async function pickAssignee(label = "Maya Chen, USR-1003") {
  await fireEvent.press(screen.getByRole("button", { name: "Select assignee" }));
  await fireEvent.press(await screen.findByRole("button", { name: label }));
}

const submit = () =>
  fireEvent.press(screen.getByRole("button", { name: "Create order" }));

const errorBanner = () => screen.getByRole("alert");

describe("CreateOrderScreen", () => {
  describe("validation", () => {
    it("asks for client details and an assignee when they're missing", async () => {
      const create = jest.spyOn(ordersApi, "create");
      await renderWithProviders(<CreateOrderScreen />);

      await submit();

      expect(errorBanner()).toHaveTextContent(
        "Add the client details and select an assignee to continue.",
      );
      expect(create).not.toHaveBeenCalled();
    });

    it("still asks for an assignee when only client details are filled in", async () => {
      await renderWithProviders(<CreateOrderScreen />);

      await fillClientDetails();
      await fireEvent.changeText(screen.getByLabelText("Total amount"), "10");
      await submit();

      expect(errorBanner()).toHaveTextContent(
        "Add the client details and select an assignee to continue.",
      );
    });

    it.each([
      ["empty", ""],
      ["zero", "0"],
      ["just a dot", "."],
    ])("rejects an order total that is %s", async (_case, amount) => {
      await renderWithProviders(<CreateOrderScreen />);

      await fillClientDetails();
      await pickAssignee();
      await fireEvent.changeText(screen.getByLabelText("Total amount"), amount);
      await submit();

      expect(errorBanner()).toHaveTextContent(
        "Enter an order total greater than zero.",
      );
    });

    it("blocks submission when the signed-in user has no ID", async () => {
      jest.mocked(useAuth).mockReturnValue(mockAuth({ userId: null }));
      const create = jest.spyOn(ordersApi, "create");
      await renderWithProviders(<CreateOrderScreen />);

      await fillClientDetails();
      await pickAssignee();
      await fireEvent.changeText(screen.getByLabelText("Total amount"), "10");
      await submit();

      expect(errorBanner()).toHaveTextContent(
        "Your account is missing an assignor ID. Sign in again to continue.",
      );
      expect(create).not.toHaveBeenCalled();
    });
  });

  describe("interactions", () => {
    it("keeps only digits and one decimal point in the amount", async () => {
      await renderWithProviders(<CreateOrderScreen />);
      const amount = screen.getByLabelText("Total amount");

      await fireEvent.changeText(amount, "RM12a.3.4");

      expect(amount).toHaveDisplayValue("12.34");
    });

    it("strips the country code and leading zero from the phone number", async () => {
      await renderWithProviders(<CreateOrderScreen />);
      const phone = screen.getByLabelText("Client phone number");

      await fireEvent.changeText(phone, "+60 12 345 6789");

      expect(phone).toHaveDisplayValue("123456789");
    });

    it("opens the assignee list, selects someone and closes the list", async () => {
      await renderWithProviders(<CreateOrderScreen />);
      const trigger = screen.getByRole("button", { name: "Select assignee" });

      expect(screen.queryByText("Daniel Lee")).toBeNull();
      await fireEvent.press(trigger);
      expect(trigger).toBeExpanded();

      await fireEvent.press(
        await screen.findByRole("button", { name: "Daniel Lee, USR-1002" }),
      );

      expect(trigger).toBeCollapsed();
      expect(screen.getByText("Daniel Lee")).toBeOnTheScreen();
      expect(screen.queryByText("USR-1002")).toBeNull();
    });

    it("shows a loading message while workers are being fetched", async () => {
      const request = deferred<typeof workers>();
      jest.spyOn(usersApi, "listWorkers").mockReturnValue(request.promise);
      await renderWithProviders(<CreateOrderScreen />);

      await fireEvent.press(
        screen.getByRole("button", { name: "Select assignee" }),
      );
      expect(screen.getByText("Loading workers...")).toBeOnTheScreen();

      request.resolve(workers);
      expect(
        await screen.findByRole("button", { name: "Maya Chen, USR-1003" }),
      ).toBeOnTheScreen();
      expect(screen.queryByText("Loading workers...")).toBeNull();
    });

    it("shows an empty message when there are no workers", async () => {
      jest.spyOn(usersApi, "listWorkers").mockResolvedValue([]);
      await renderWithProviders(<CreateOrderScreen />);

      await fireEvent.press(
        screen.getByRole("button", { name: "Select assignee" }),
      );

      expect(await screen.findByText("No workers available")).toBeOnTheScreen();
    });

    it("shows the error and retries loading workers", async () => {
      const list = jest
        .spyOn(usersApi, "listWorkers")
        .mockRejectedValueOnce(makeApiError(500, { message: "Workers down." }));
      await renderWithProviders(<CreateOrderScreen />);

      await fireEvent.press(
        screen.getByRole("button", { name: "Select assignee" }),
      );
      await fireEvent.press(
        await screen.findByRole("button", { name: "Retry loading workers" }),
      );

      expect(
        await screen.findByRole("button", { name: "Maya Chen, USR-1003" }),
      ).toBeOnTheScreen();
      expect(list).toHaveBeenCalledTimes(2);
    });

    it("selects one priority at a time, starting at Normal", async () => {
      await renderWithProviders(<CreateOrderScreen />);

      expect(screen.getByRole("button", { name: "Normal" })).toBeSelected();

      await fireEvent.press(screen.getByRole("button", { name: "Urgent" }));

      expect(screen.getByRole("button", { name: "Urgent" })).toBeSelected();
      expect(screen.getByRole("button", { name: "Normal" })).not.toBeSelected();
    });

    it("goes back when the close button is tapped", async () => {
      await renderWithProviders(<CreateOrderScreen />);

      await fireEvent.press(
        screen.getByRole("button", { name: "Go back to orders" }),
      );

      expect(router.back).toHaveBeenCalledTimes(1);
    });
  });

  describe("submission", () => {
    it("sends the order and returns to the Orders tab", async () => {
      const create = jest.spyOn(ordersApi, "create").mockResolvedValue({});
      await renderWithProviders(<CreateOrderScreen />);

      await fillClientDetails();
      await pickAssignee();
      await fireEvent.changeText(screen.getByLabelText("Total amount"), "12.5");
      await fireEvent.press(screen.getByRole("button", { name: "High" }));
      await fireEvent.changeText(screen.getByLabelText("Notes"), " Leave at door ");
      await submit();

      await waitFor(() =>
        expect(router.replace).toHaveBeenCalledWith("/(tabs)/orders"),
      );
      expect(create).toHaveBeenCalledWith(
        {
          client_name: "Jane Doe",
          client_address: "12 Jalan Ampang, KL",
          client_phone: "60123456789",
          assignor_id: "USR-0001",
          assignee_id: "USR-1003",
          status: "Processing",
          priority: "High",
          total_amount: 12.5,
          currency: "MYR",
          notes: "Leave at door",
        },
        expect.anything(),
      );
      expect(screen.queryByRole("alert")).toBeNull();
    });

    it("shows a loading button while the order is being created", async () => {
      const request = deferred<unknown>();
      jest.spyOn(ordersApi, "create").mockReturnValue(request.promise);
      await renderWithProviders(<CreateOrderScreen />);

      await fillClientDetails();
      await pickAssignee();
      await fireEvent.changeText(screen.getByLabelText("Total amount"), "10");
      await submit();

      expect(
        await screen.findByRole("button", { name: "Creating order..." }),
      ).toBeDisabled();

      request.resolve({});
      await waitFor(() => expect(router.replace).toHaveBeenCalled());
    });

    it("shows the API's error message and stays on the screen", async () => {
      jest
        .spyOn(ordersApi, "create")
        .mockRejectedValue(makeApiError(422, { detail: "Assignee is inactive." }));
      await renderWithProviders(<CreateOrderScreen />);

      await fillClientDetails();
      await pickAssignee();
      await fireEvent.changeText(screen.getByLabelText("Total amount"), "10");
      await submit();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Assignee is inactive.",
      );
      expect(router.replace).not.toHaveBeenCalled();
    });
  });
});
