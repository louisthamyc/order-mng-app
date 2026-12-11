# test-utils

## Overview
Shared helpers for the Jest + `@testing-library/react-native` (RNTL 14) suite in `__tests__/`. These files are not tests themselves. They provide a provider-wrapped render, a per-test React Query client, a hand-resolved promise for loading states, an `Order` fixture builder, a full `useAuth()` mock value, and an `AxiosError` builder. The folder holds no `*-test.tsx` files, so Jest finds no tests here. `jest.setup.ts` imports `clearTestQueryClients` from `render.tsx` and calls it in its global `afterEach`.

Related contracts: [`../services/README.md`](../services/README.md) (source of the `Order` type and the `ordersApi` / `authApi` objects that tests spy on) and [`../utils/README.md`](../utils/README.md) (source of `useAuth`).

## Interface
- `[render.tsx:createTestQueryClient]` `createTestQueryClient(): QueryClient` returns a new client with `queries: { retry: false, gcTime: Infinity, staleTime: 0 }` and `mutations: { retry: false, gcTime: Infinity }`, and registers it in the module-level `activeClients` set.
- `[render.tsx:clearTestQueryClients]` `clearTestQueryClients(): void` calls `client.clear()` on every registered client, then empties the set.
- `[render.tsx:renderWithProviders]` `renderWithProviders(ui: ReactElement, queryClient = createTestQueryClient())` wraps `ui` in `QueryClientProvider` and returns RNTL's `render(...)` result. RNTL 14's `render` is async, so callers write `await renderWithProviders(...)`. Pass your own client to inspect or seed the cache.
- `[render.tsx:deferred]` `deferred<T>(): { promise, resolve, reject }` returns a promise you settle by hand, used to hold a mocked request in flight.
- `[fixtures.ts:makeOrder]` `makeOrder(overrides: Partial<Order> = {}): Order` builds an `Order` (type from `../services/orders`) with defaults: `order_id` `ORD-0001`, `ORD-0002`, ...; `status: "Processing"`; `priority: "Normal"`; `total_amount: 100`; `currency: "MYR"`; `created_at` / `updated_at` set to the current ISO time; `completed_at` and `assign_at` `null`. `overrides` are spread last.
- `[auth.ts:mockAuth]` `mockAuth(overrides: Partial<AuthValue> = {}): AuthValue` (`AuthValue = ReturnType<typeof useAuth>` from `../utils/auth-context`) returns `{ isSignedIn: true, isAuthReady: true, userId: "USR-0001", signIn, signOut, ...overrides }`, where `signIn` and `signOut` are `jest.fn().mockResolvedValue(undefined)`. Use it with `jest.mock("../../utils/auth-context")` and `jest.mocked(useAuth).mockReturnValue(mockAuth({...}))`.
- `[api-error.ts:makeApiError]` `makeApiError(status: number, data: Record<string, unknown>): AxiosError` builds an `AxiosError` with code `"ERR_BAD_REQUEST"`, message `Request failed with status code ${status}`, and a `response` whose `data` is `data` and whose `status` / `statusText` match `status`. Use it as the rejection value of a `jest.spyOn(ordersApi | authApi, ...)` mock.
- No subdirectories.

## Invariants
- `[render.tsx:createTestQueryClient]` Test clients must keep `gcTime: Infinity` for queries and mutations. A finite `gcTime` schedules garbage-collection timers that keep the Jest worker alive ("worker failed to exit").
- `[render.tsx:createTestQueryClient]` `retry: false` must stay, so error-state tests fail on the first rejection rather than waiting for retries.
- `[render.tsx:activeClients]` Every client must come from `createTestQueryClient()` so that `clearTestQueryClients()` (run in `jest.setup.ts` `afterEach`) can clear it. A `new QueryClient()` made directly in a test is never cleared, and its cache can leak between tests.
- `[render.tsx:renderWithProviders]` Each call without a `queryClient` argument gets a fresh client, so tests do not share a cache.
- `[fixtures.ts:nextId]` The `order_id` counter is module-level and only increments. IDs are unique within a test file, but their exact values depend on how many orders earlier tests built. Pass `order_id` in `overrides` when a test asserts on it.
- `[auth.ts:mockAuth]` The returned object must stay a complete `useAuth()` value. When the `useAuth()` return type gains a field, add a default here, or TypeScript will reject the return value.
- `[auth.ts:mockAuth]` `mockAuth` calls `jest.fn()`, so it can only run inside the Jest environment.

## Side Effects
- `[render.tsx:createTestQueryClient]` Adds each new client to the module-level `activeClients` set.
- `[render.tsx:clearTestQueryClients]` Clears every registered client's cache and empties `activeClients`.
- `[render.tsx:renderWithProviders]` Mounts a React tree through RNTL's `render`.
- `[fixtures.ts:nextId]` Each `makeOrder` call increments the module-level `nextId` counter.
- `[auth.ts:mockAuth]` Creates new `jest.fn()` mocks for `signIn` and `signOut` on each call.
- No network, disk, or storage access. `[api-error.ts:makeApiError]` only builds an error object and does not send a request.

## Verification
- Run: `npm test`
