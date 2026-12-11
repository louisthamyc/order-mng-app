import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";

const activeClients = new Set<QueryClient>();

/**
 * A fresh QueryClient per test: no retries, no shared cache between tests.
 * `gcTime: Infinity` stops React Query scheduling its garbage-collection
 * timers (5 minutes by default for queries *and* mutations). Those timers
 * otherwise keep the Jest worker alive after the tests finish.
 */
export function createTestQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, staleTime: 0 },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  activeClients.add(client);
  return client;
}

/** Empties every QueryClient made by this file. Called after each test. */
export function clearTestQueryClients() {
  for (const client of activeClients) client.clear();
  activeClients.clear();
}

/** Renders a component inside the providers screens expect (React Query). */
export function renderWithProviders(
  ui: ReactElement,
  queryClient: QueryClient = createTestQueryClient(),
) {
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

/** A promise you resolve or reject by hand, for holding a request in flight. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
