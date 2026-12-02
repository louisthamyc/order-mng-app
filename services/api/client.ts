import { create } from "axios";

type AccessTokenProvider = () => Promise<string | null>;

const DEFAULT_TIMEOUT_MS = 15_000;
const configuredTimeout = Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS);
const timeout =
  Number.isFinite(configuredTimeout) && configuredTimeout > 0
    ? configuredTimeout
    : DEFAULT_TIMEOUT_MS;

const baseURL = process.env.EXPO_PUBLIC_API_URL?.trim();

export const apiClient = create({
  ...(baseURL ? { baseURL } : {}),
  timeout,
  headers: {
    Accept: "application/json",
  },
});

let accessTokenProvider: AccessTokenProvider = async () => null;

export function setAccessToken(token: string | null | undefined) {
  accessTokenProvider = async () => token || null;
}

export function setAccessTokenProvider(provider: AccessTokenProvider) {
  if (typeof provider !== "function") {
    throw new TypeError("The access token provider must be a function.");
  }

  accessTokenProvider = provider;
}

export function clearAccessToken() {
  accessTokenProvider = async () => null;
}

apiClient.interceptors.request.use(async (config) => {
  if (!config.baseURL && !/^https?:\/\//i.test(config.url || "")) {
    throw new Error("Set EXPO_PUBLIC_API_URL before making API requests.");
  }

  const token = await accessTokenProvider();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  return config;
});
