import { notifyManager } from "@tanstack/react-query";
import { clearTestQueryClients } from "./test-utils/render";

notifyManager.setScheduler(queueMicrotask);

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

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("@react-native-vector-icons/lucide", () => ({
  Lucide: () => null,
}));

jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);

afterEach(() => {
  clearTestQueryClients();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});
