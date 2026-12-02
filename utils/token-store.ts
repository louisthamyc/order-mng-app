import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "access-token";
const ACCESS_TOKEN_EXP_KEY = "access-token-exp";
const USER_ID_KEY = "user-id";

export async function saveAccessToken(token: string | null | undefined) {
  if (typeof token !== "string" || token.length === 0) {
    await clearAccessToken();
    return;
  }

  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
}

export async function getAccessToken() {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function clearAccessToken() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(ACCESS_TOKEN_EXP_KEY),
    SecureStore.deleteItemAsync(USER_ID_KEY),
  ]);
}

export async function saveUserId(userId: string) {
  await SecureStore.setItemAsync(USER_ID_KEY, userId);
}

export async function getUserId() {
  return SecureStore.getItemAsync(USER_ID_KEY);
}

export async function setTokenExpTime(expiresAt: number) {
  await SecureStore.setItemAsync(ACCESS_TOKEN_EXP_KEY, String(expiresAt));
}

export async function getTokenExpTime() {
  return SecureStore.getItemAsync(ACCESS_TOKEN_EXP_KEY);
}
