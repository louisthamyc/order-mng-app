import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import ProfileScreen from "../../app/(tabs)/profile";
import { authApi } from "../../services/auth";
import { useAuth } from "../../utils/auth-context";
import { mockAuth } from "../../test-utils/auth";
import { makeApiError } from "../../test-utils/api-error";
import { deferred, renderWithProviders } from "../../test-utils/render";

jest.mock("../../utils/auth-context");

const profile = {
  id: "USR-0001",
  name: "Aisha binti Rahman",
  phone_number: "60123456789",
  role: "admin",
};

let auth: ReturnType<typeof mockAuth>;

beforeEach(() => {
  auth = mockAuth({ userId: "USR-0001" });
  jest.mocked(useAuth).mockReturnValue(auth);
});

describe("ProfileScreen", () => {
  it("shows a loading state, then the profile", async () => {
    const request = deferred<typeof profile>();
    const getProfile = jest
      .spyOn(authApi, "profile")
      .mockReturnValue(request.promise);
    await renderWithProviders(<ProfileScreen />);

    expect(screen.getByText("Loading profile…")).toBeOnTheScreen();

    request.resolve(profile);

    expect(await screen.findByText("Aisha binti Rahman")).toBeOnTheScreen();
    expect(screen.getByText("AB")).toBeOnTheScreen();
    expect(screen.getByText("60123456789")).toBeOnTheScreen();
    expect(screen.getByText("ADMIN")).toBeOnTheScreen();
    expect(getProfile).toHaveBeenCalledWith({ id: "USR-0001" }, expect.anything());
  });

  it("shows the API's error message when the profile fails to load", async () => {
    jest
      .spyOn(authApi, "profile")
      .mockRejectedValue(makeApiError(500, { message: "Profile service is down." }));
    await renderWithProviders(<ProfileScreen />);

    expect(await screen.findByText("Profile service is down.")).toBeOnTheScreen();
    expect(screen.getByText("Profile unavailable")).toBeOnTheScreen();
    expect(screen.getByText("—")).toBeOnTheScreen();
  });

  it("does not request a profile without a user ID", async () => {
    jest.mocked(useAuth).mockReturnValue(mockAuth({ userId: null }));
    const getProfile = jest.spyOn(authApi, "profile");
    await renderWithProviders(<ProfileScreen />);

    expect(screen.getByText("Profile unavailable")).toBeOnTheScreen();
    expect(screen.getByText("Phone number unavailable")).toBeOnTheScreen();
    expect(getProfile).not.toHaveBeenCalled();
  });

  it.each([
    ["admin", true],
    ["worker", false],
  ])("shows store settings to the %s role: %s", async (role, visible) => {
    jest.mocked(useAuth).mockReturnValue(mockAuth({ role }));
    jest.spyOn(authApi, "profile").mockResolvedValue(profile);
    await renderWithProviders(<ProfileScreen />);
    await screen.findByText("Aisha binti Rahman");

    expect(screen.queryByText("STORE SETTINGS") !== null).toBe(visible);
  });

  it("signs out and returns to sign-in", async () => {
    jest.spyOn(authApi, "profile").mockResolvedValue(profile);
    await renderWithProviders(<ProfileScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });
});
