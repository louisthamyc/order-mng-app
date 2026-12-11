import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import SignInScreen from "../../app/(auth)/index";
import { authApi } from "../../services/auth";
import { useAuth } from "../../utils/auth-context";
import { mockAuth } from "../../test-utils/auth";
import { makeApiError } from "../../test-utils/api-error";
import { deferred, renderWithProviders } from "../../test-utils/render";

jest.mock("../../utils/auth-context");

const signinResponse = {
  user: { id: "USR-0001", email: "worker@store.com" },
  accessToken: "access-token",
  refreshToken: "refresh-token",
  expiresAt: 4_102_444_800,
};

let auth: ReturnType<typeof mockAuth>;

beforeEach(() => {
  auth = mockAuth({ isSignedIn: false, userId: null });
  jest.mocked(useAuth).mockReturnValue(auth);
});

async function fillForm(email: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText("Email address"), email);
  await fireEvent.changeText(screen.getByLabelText("Password"), password);
}

const submit = () =>
  fireEvent.press(screen.getByRole("button", { name: "Sign in" }));

describe("SignInScreen", () => {
  describe("validation", () => {
    it("shows errors for an empty form and does not call the API", async () => {
      const signin = jest.spyOn(authApi, "signin");
      await renderWithProviders(<SignInScreen />);

      await submit();

      expect(screen.getByText("Enter a valid email address.")).toBeOnTheScreen();
      expect(screen.getByText("Enter your password.")).toBeOnTheScreen();
      expect(signin).not.toHaveBeenCalled();
    });

    it("rejects a malformed email", async () => {
      await renderWithProviders(<SignInScreen />);

      await fillForm("not-an-email", "secret");
      await submit();

      expect(screen.getByText("Enter a valid email address.")).toBeOnTheScreen();
      expect(screen.queryByText("Enter your password.")).toBeNull();
    });

    it("clears a field's error as soon as the user types in it", async () => {
      await renderWithProviders(<SignInScreen />);
      await submit();

      await fireEvent.changeText(screen.getByLabelText("Email address"), "a");

      expect(screen.queryByText("Enter a valid email address.")).toBeNull();
      expect(screen.getByText("Enter your password.")).toBeOnTheScreen();
    });
  });

  describe("submission", () => {
    it("signs in with valid details, stores the session and goes to the tabs", async () => {
      const signin = jest
        .spyOn(authApi, "signin")
        .mockResolvedValue(signinResponse);
      await renderWithProviders(<SignInScreen />);

      await fillForm("worker@store.com", "secret");
      await submit();

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(tabs)"));
      expect(signin).toHaveBeenCalledWith(
        { email: "worker@store.com", password: "secret" },
        expect.anything(),
      );
      expect(auth.signIn).toHaveBeenCalledWith(
        "access-token",
        4_102_444_800,
        "USR-0001",
      );
    });

    it("trims surrounding whitespace from the email before sending it", async () => {
      const signin = jest
        .spyOn(authApi, "signin")
        .mockResolvedValue(signinResponse);
      await renderWithProviders(<SignInScreen />);

      await fillForm("  worker@store.com ", "secret");
      await submit();

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(tabs)"));
      expect(signin).toHaveBeenCalledWith(
        { email: "worker@store.com", password: "secret" },
        expect.anything(),
      );
    });

    it("shows a loading button while the request is in flight", async () => {
      const request = deferred<typeof signinResponse>();
      jest.spyOn(authApi, "signin").mockReturnValue(request.promise);
      await renderWithProviders(<SignInScreen />);

      await fillForm("worker@store.com", "secret");
      await submit();

      const button = await screen.findByRole("button", { name: "Signing in..." });
      expect(button).toBeDisabled();

      request.resolve(signinResponse);
      await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(tabs)"));
    });

    it("shows the API's error message and stays on the screen", async () => {
      jest
        .spyOn(authApi, "signin")
        .mockRejectedValue(makeApiError(401, { message: "Wrong password." }));
      await renderWithProviders(<SignInScreen />);

      await fillForm("worker@store.com", "wrong");
      await submit();

      expect(await screen.findByText("Wrong password.")).toBeOnTheScreen();
      expect(auth.signIn).not.toHaveBeenCalled();
      expect(router.replace).not.toHaveBeenCalled();
    });

    it("shows a notice when the session can't be saved", async () => {
      jest.spyOn(authApi, "signin").mockResolvedValue(signinResponse);
      jest
        .mocked(auth.signIn)
        .mockRejectedValue(new Error("The sign-in response included an expired token."));
      await renderWithProviders(<SignInScreen />);

      await fillForm("worker@store.com", "secret");
      await submit();

      expect(
        await screen.findByText("The sign-in response included an expired token."),
      ).toBeOnTheScreen();
      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe("other actions", () => {
    it("shows a notice for Forgot password", async () => {
      await renderWithProviders(<SignInScreen />);

      await fireEvent.press(screen.getByRole("button", { name: "Forgot password?" }));

      expect(screen.getByText("not available")).toBeOnTheScreen();
    });

    it("goes to sign-up from the footer link", async () => {
      await renderWithProviders(<SignInScreen />);

      await fireEvent.press(screen.getByText("Create an account"));

      expect(router.replace).toHaveBeenCalledWith("/sign-up");
    });
  });
});
