import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  apiClient,
  clearAccessToken,
  setAccessToken,
} from "../services/api/client";
import { queryClient } from "../services/api/query-client";
import { authApi } from "../services/auth";
import { appStorage } from "./app-storage";
import {
  clearAccessToken as removeStoredAccessToken,
  getAccessToken,
  getTokenExpTime,
  getUserId,
  saveAccessToken,
  setTokenExpTime,
  saveUserId,
} from "./token-store";

type AuthContextValue = {
  isSignedIn: boolean;
  isAuthReady: boolean;
  userId: string | null;
  role: string | null;
  signIn: (token: string, expiresAt: number, userId: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [tokenExpiresAt, setTokenExpiresAt] = useState<number | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  const loadProfile = useCallback(async (id: string) => {
    try {
      const profile = await authApi.profile({ id }, apiClient);
      await appStorage.saveProfile(profile);
      setRole(profile.role ?? null);
    } catch {
      setRole((await appStorage.getRole()) || null);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    Promise.all([getAccessToken(), getTokenExpTime(), getUserId()])
      .then(async ([token, storedExpiration, storedUserId]) => {
        const expiresAt = Number(storedExpiration);
        const isValidSession =
          Boolean(token) &&
          Boolean(storedUserId) &&
          Number.isFinite(expiresAt) &&
          expiresAt * 1000 > Date.now();

        if (isValidSession) {
          if (!isMounted) return;
          const storedRole = await appStorage.getRole();
          if (storedRole) setRole(storedRole);
          else if (storedUserId) await loadProfile(storedUserId);
          if (!isMounted) return;
          setTokenExpiresAt(expiresAt);
          setUserId(storedUserId);
          setIsSignedIn(true);
          return;
        }

        await removeStoredAccessToken();
        if (isMounted) {
          clearAccessToken();
          setTokenExpiresAt(null);
          setUserId(null);
          setIsSignedIn(false);
        }
      })
      .catch(async () => {
        await removeStoredAccessToken();
        if (isMounted) {
          clearAccessToken();
          setTokenExpiresAt(null);
          setUserId(null);
          setIsSignedIn(false);
        }
      })
      .finally(() => {
        if (isMounted) setIsAuthReady(true);
      });

    return () => {
      isMounted = false;
    };
  }, [loadProfile]);

  async function signIn(
    token: string,
    expiresAt: number,
    signedInUserId: string,
  ) {
    if (typeof token !== "string" || token.length === 0) {
      throw new Error("The sign-in response did not include an access token.");
    }
    if (!Number.isFinite(expiresAt) || expiresAt * 1000 <= Date.now()) {
      throw new Error("The sign-in response included an expired token.");
    }
    if (typeof signedInUserId !== "string" || signedInUserId.length === 0) {
      throw new Error("The sign-in response did not include a user ID.");
    }

    await appStorage.clearProfile();
    queryClient.clear();

    try {
      await saveAccessToken(token);
      await setTokenExpTime(expiresAt);
      await saveUserId(signedInUserId);
    } catch (error) {
      await removeStoredAccessToken();
      throw error;
    }
    setAccessToken(token);
    await loadProfile(signedInUserId);
    setTokenExpiresAt(expiresAt);
    setUserId(signedInUserId);
    setIsSignedIn(true);
  }

  const signOut = useCallback(async () => {
    await removeStoredAccessToken();
    await appStorage.clearProfile();
    clearAccessToken();
    setTokenExpiresAt(null);
    setUserId(null);
    setRole(null);
    setIsSignedIn(false);
    queryClient.clear();
  }, []);

  useEffect(() => {
    if (!isSignedIn || tokenExpiresAt === null) return;

    let timer: ReturnType<typeof setTimeout>;
    const checkExpiration = () => {
      const remainingMs = tokenExpiresAt * 1000 - Date.now();
      if (remainingMs <= 0) {
        void signOut();
        return;
      }
      timer = setTimeout(checkExpiration, Math.min(remainingMs, 2_147_000_000));
    };

    checkExpiration();
    return () => clearTimeout(timer);
  }, [isSignedIn, signOut, tokenExpiresAt]);

  return (
    <AuthContext.Provider
      value={{ isSignedIn, isAuthReady, userId, role, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
