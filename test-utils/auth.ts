import { useAuth } from "../utils/auth-context";

type AuthValue = ReturnType<typeof useAuth>;

export function mockAuth(overrides: Partial<AuthValue> = {}): AuthValue {
  return {
    isSignedIn: true,
    isAuthReady: true,
    userId: "USR-0001",
    role: null,
    signIn: jest.fn().mockResolvedValue(undefined),
    signOut: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
