import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { queryClient } from "../../services/api/query-client";
import { authApi } from "../../services/auth";
import { makeApiError } from "../../test-utils/api-error";
import { deferred } from "../../test-utils/render";
import { AuthProvider, useAuth } from "../../utils/auth-context";
import * as tokenStore from "../../utils/token-store";

jest.mock("../../utils/token-store");

const profile = {
  id: "USR-1",
  name: "Aisha Rahman",
  phone_number: "60111111111",
  role: "admin",
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);
const futureExp = () => Math.floor(Date.now() / 1000) + 3600;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(tokenStore.getAccessToken).mockResolvedValue(null);
  jest.mocked(tokenStore.getTokenExpTime).mockResolvedValue(null);
  jest.mocked(tokenStore.getUserId).mockResolvedValue(null);
});

describe("AuthProvider profile", () => {
  it("fetches the profile after sign-in and stores it locally", async () => {
    const fetchProfile = jest
      .spyOn(authApi, "profile")
      .mockResolvedValue(profile);
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthReady).toBe(true));

    await act(() => result.current.signIn("token", futureExp(), "USR-1"));

    expect(fetchProfile).toHaveBeenCalledWith(
      { id: "USR-1" },
      expect.anything(),
    );
    expect(result.current.role).toBe("admin");
    expect(await AsyncStorage.getItem("user_name")).toBe("Aisha Rahman");
    expect(await AsyncStorage.getItem("user_phone")).toBe("60111111111");
    expect(await AsyncStorage.getItem("user_role")).toBe("admin");
  });

  it("still signs in when the profile request fails", async () => {
    jest.spyOn(authApi, "profile").mockRejectedValue(makeApiError(500, {}));
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthReady).toBe(true));

    await act(() => result.current.signIn("token", futureExp(), "USR-1"));

    expect(result.current.isSignedIn).toBe(true);
    expect(result.current.role).toBeNull();
  });

  it("restores the stored role without another request", async () => {
    await AsyncStorage.setItem("user_role", "worker");
    jest.mocked(tokenStore.getAccessToken).mockResolvedValue("token");
    jest
      .mocked(tokenStore.getTokenExpTime)
      .mockResolvedValue(String(futureExp()));
    jest.mocked(tokenStore.getUserId).mockResolvedValue("USR-1");
    const fetchProfile = jest.spyOn(authApi, "profile");

    const { result } = await renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.role).toBe("worker"));
    expect(fetchProfile).not.toHaveBeenCalled();
  });

  it("stays signed out until the role is known", async () => {
    const request = deferred<typeof profile>();
    jest.spyOn(authApi, "profile").mockReturnValue(request.promise);
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthReady).toBe(true));

    let signingIn: Promise<void> = Promise.resolve();
    await act(async () => {
      signingIn = result.current.signIn("token", futureExp(), "USR-1");
    });
    expect(result.current.isSignedIn).toBe(false);

    await act(async () => {
      request.resolve(profile);
      await signingIn;
    });
    expect(result.current.isSignedIn).toBe(true);
    expect(result.current.role).toBe("admin");
  });

  it("does not reuse a previous user's role or cached orders", async () => {
    await AsyncStorage.setItem("user_role", "admin");
    queryClient.setQueryData(["orders", "assigned"], []);
    jest.spyOn(authApi, "profile").mockRejectedValue(makeApiError(500, {}));
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthReady).toBe(true));

    await act(() => result.current.signIn("token", futureExp(), "USR-2"));

    expect(result.current.role).toBeNull();
    expect(queryClient.getQueryData(["orders", "assigned"])).toBeUndefined();
    queryClient.clear();
  });

  it("clears the stored profile on sign-out", async () => {
    jest.spyOn(authApi, "profile").mockResolvedValue(profile);
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthReady).toBe(true));
    await act(() => result.current.signIn("token", futureExp(), "USR-1"));

    await act(() => result.current.signOut());

    expect(result.current.role).toBeNull();
    expect(await AsyncStorage.getItem("user_name")).toBeNull();
    expect(await AsyncStorage.getItem("user_role")).toBeNull();
  });
});
