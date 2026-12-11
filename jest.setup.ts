// Global mocks shared by every test file.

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
  // Undo jest.spyOn() on API methods, and reset call history on module mocks.
  jest.restoreAllMocks();
  jest.clearAllMocks();
});
