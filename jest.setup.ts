import { notifyManager } from "@tanstack/react-query";
import { clearTestQueryClients } from "./test-utils/render";

// Global mocks shared by every test file.

// React Query pushes state to components on a setTimeout(0) by default, which
// can land after RNTL's act() has finished and log "not wrapped in act(...)".
// A microtask runs before act() returns, so updates stay inside it.
notifyManager.setScheduler(queueMicrotask);

// Expo Router: every screen gets the same router object, so tests can import
// `router` from "expo-router" and assert on push / replace / back calls.
jest.mock("expo-router", () => {
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
    dismiss: jest.fn(),
    canGoBack: jest.fn(() => true),
    setParams: jest.fn(),
  };
  return {
    router,
    useRouter: () => router,
    useLocalSearchParams: jest.fn(() => ({})),
    useSegments: jest.fn(() => []),
    Link: ({ children }: { children: unknown }) => children,
  };
});

// Icon fonts are native assets. Render nothing in tests.
jest.mock("@react-native-vector-icons/lucide", () => ({
  Lucide: () => null,
}));

jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default,
);

afterEach(() => {
  clearTestQueryClients();
  // Undo jest.spyOn() on API methods, and reset call history on module mocks.
  jest.restoreAllMocks();
  jest.clearAllMocks();
});
