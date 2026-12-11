import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import SignUpScreen from "../../app/(auth)/sign-up";
import { authApi } from "../../services/auth";
import { makeApiError } from "../../test-utils/api-error";
import { deferred, renderWithProviders } from "../../test-utils/render";

async function fillValidForm() {
  await fireEvent.changeText(screen.getByLabelText("Full name"), "  Maya Chen ");
  await fireEvent.changeText(screen.getByLabelText("Email"), " maya@store.com ");
  await fireEvent.changeText(screen.getByLabelText("Phone number"), "0123456789");
  await fireEvent.changeText(screen.getByLabelText("Password"), "longenough");
  await fireEvent.press(screen.getByRole("checkbox"));
}

const submit = () =>
  fireEvent.press(screen.getByRole("button", { name: "Create account" }));

describe("SignUpScreen", () => {
  describe("validation", () => {
    it("shows every error for an empty form and does not call the API", async () => {
      const signup = jest.spyOn(authApi, "signup");
      await renderWithProviders(<SignUpScreen />);

      await submit();

      expect(screen.getByText("Enter your full name.")).toBeOnTheScreen();
      expect(screen.getByText("Enter a valid email address.")).toBeOnTheScreen();
      expect(screen.getByText("Enter your phone number.")).toBeOnTheScreen();
      expect(
        screen.getByText("Use at least 8 characters for your password."),
      ).toBeOnTheScreen();
      expect(
        screen.getByText("Please accept the terms to continue."),
      ).toBeOnTheScreen();
      expect(signup).not.toHaveBeenCalled();
    });

    it("rejects a short name and a short password", async () => {
      await renderWithProviders(<SignUpScreen />);
      await fillValidForm();
      await fireEvent.changeText(screen.getByLabelText("Full name"), "M");
      await fireEvent.changeText(screen.getByLabelText("Password"), "short");

      await submit();

      expect(screen.getByText("Enter your full name.")).toBeOnTheScreen();
      expect(
        screen.getByText("Use at least 8 characters for your password."),
      ).toBeOnTheScreen();
      expect(screen.queryByText("Enter a valid email address.")).toBeNull();
    });

    it("clears the terms error when the box is ticked", async () => {
      await renderWithProviders(<SignUpScreen />);
      await submit();

      const checkbox = screen.getByRole("checkbox");
      await fireEvent.press(checkbox);

      expect(checkbox).toBeChecked();
      expect(screen.queryByText("Please accept the terms to continue.")).toBeNull();
    });
  });

  describe("interactions", () => {
    it("strips the country code, leading zero and symbols from the phone number", async () => {
      await renderWithProviders(<SignUpScreen />);
      const phone = screen.getByLabelText("Phone number");

      await fireEvent.changeText(phone, "+60 12-345 6789");
      expect(phone).toHaveDisplayValue("123456789");

      await fireEvent.changeText(phone, "012 345 6789");
      expect(phone).toHaveDisplayValue("123456789");
    });

    it("defaults to Worker and switches role when Admin is tapped", async () => {
      await renderWithProviders(<SignUpScreen />);

      expect(screen.getByRole("radio", { name: "Worker" })).toBeChecked();

      await fireEvent.press(screen.getByRole("radio", { name: "Admin" }));

      expect(screen.getByRole("radio", { name: "Admin" })).toBeChecked();
      expect(screen.getByRole("radio", { name: "Worker" })).not.toBeChecked();
    });
  });

  describe("submission", () => {
    it("sends trimmed details with the +60 phone number and goes to sign-in", async () => {
      const signup = jest.spyOn(authApi, "signup").mockResolvedValue({});
      await renderWithProviders(<SignUpScreen />);

      await fillValidForm();
      await fireEvent.press(screen.getByRole("radio", { name: "Admin" }));
      await submit();

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
      expect(signup).toHaveBeenCalledWith(
        {
          name: "Maya Chen",
          email: "maya@store.com",
          password: "longenough",
          role: "admin",
          phone_number: "60123456789",
        },
        expect.anything(),
      );
    });

    it("shows a loading button while the account is being created", async () => {
      const request = deferred<unknown>();
      jest.spyOn(authApi, "signup").mockReturnValue(request.promise);
      await renderWithProviders(<SignUpScreen />);

      await fillValidForm();
      // onPress returns the submit promise and fireEvent waits for it, so
      // start the press without awaiting until the request is resolved.
      const pressing = submit();

      expect(
        await screen.findByRole("button", { name: "Creating Account" }),
      ).toBeDisabled();

      request.resolve({});
      await pressing;
      expect(router.replace).toHaveBeenCalledWith("/");
    });

    it("shows the API's error message and stays on the screen", async () => {
      jest
        .spyOn(authApi, "signup")
        .mockRejectedValue(makeApiError(409, { error: "Email already in use." }));
      await renderWithProviders(<SignUpScreen />);

      await fillValidForm();
      await submit();

      expect(await screen.findByText("Email already in use.")).toBeOnTheScreen();
      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  it("goes back to sign-in from the footer link", async () => {
    await renderWithProviders(<SignUpScreen />);

    await fireEvent.press(screen.getByText("Sign in"));

    expect(router.replace).toHaveBeenCalledWith("/");
  });
});
