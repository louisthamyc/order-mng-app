import { useAuth } from "../utils/auth-context";

type AuthValue = ReturnType<typeof useAuth>;

/**
 * Returns a fully populated auth context value. Use it with
 * `jest.mock("<path>/utils/auth-context")` and
 * `jest.mocked(useAuth).mockReturnValue(mockAuth({...}))`.
 */
export function mockAuth(overrides: Partial<AuthValue> = {}): AuthValue {
  return {
    isSignedIn: true,
    isAuthReady: true,
    userId: "USR-0001",
    signIn: jest.fn().mockResolvedValue(undefined),
    signOut: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
