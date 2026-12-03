import { apiClient } from "./api/client";
import { useApiMutation, useApiQuery } from "./api/hooks";
import type { AxiosInstance } from "axios";

type SigninRequest = { email: string; password: string };
type SignupRequest = {
  name: string;
  email: string;
  password: string;
  role: string;
  phone_number: string;
};
type User = { id: string; email: string };
type SigninResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};
type ProfileRequest = { id: string };
type ProfileResponse = {
  id: string;
  name: string;
  phone_number: string;
  role: string;
};

export const authApi = {
  async signin(
    req: SigninRequest,
    api: AxiosInstance = apiClient,
  ): Promise<SigninResponse> {
    const response = await api.post("/auth/signin", req);
    return response.data;
  },

  async signup(
    req: SignupRequest,
    api: AxiosInstance = apiClient,
  ): Promise<unknown> {
    const response = await api.post("/auth/signup", req);
    return response.data;
  },

  async profile(
    req: ProfileRequest,
    api: AxiosInstance = apiClient,
  ): Promise<ProfileResponse> {
    const response = await api.post("/auth/profile", req);
    return response.data;
  },
};

export function useSignin() {
  return useApiMutation<SigninResponse, SigninRequest>({
    mutationFn: (req, api) => authApi.signin(req, api),
    invalidateKeys: [["auth"]],
  });
}

export function useSignup() {
  return useApiMutation<unknown, SignupRequest>({
    mutationFn: (req, api) => authApi.signup(req, api),
    invalidateKeys: [["auth"]],
  });
}

export function useProfile(userId: string | null) {
  return useApiQuery<
    ProfileResponse,
    readonly ["auth", "profile", string | null]
  >({
    queryKey: ["auth", "profile", userId] as const,
    queryFn: ({ api }) => {
      if (!userId)
        throw new Error("A user ID is required to load the profile.");
      return authApi.profile({ id: userId }, api);
    },
    enabled: Boolean(userId),
  });
}
