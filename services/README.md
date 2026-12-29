# services

## Overview
The server-data layer of the app. Each domain file exposes a plain `*Api` object (one async method per endpoint, each taking an optional `AxiosInstance` so tests and hooks can inject one) plus React Query hooks built on the shared wrappers in [`./api`](./api/README.md). Screens get server data only through these hooks; they do not call Axios directly.

## Interface
- `auth.ts`
  - `authApi.signin(req: { email, password }, api = apiClient): Promise<SigninResponse>` - `POST /auth/signin`; response `{ user: { id, email }, accessToken, refreshToken, expiresAt }`. [auth.ts:authApi.signin]
  - `authApi.signup(req: { name, email, password, role, phone_number }, api = apiClient): Promise<unknown>` - `POST /auth/signup`. [auth.ts:authApi.signup]
  - `authApi.profile(req: { id }, api = apiClient): Promise<ProfileResponse>` - `POST /auth/profile`; response `{ id, name, phone_number, role }`. [auth.ts:authApi.profile]
  - `useSignin()` / `useSignup()` - mutations wrapping `authApi.signin` / `authApi.signup`; both invalidate `["auth"]` on success. [auth.ts:useSignin, useSignup]
  - `useProfile(userId: string | null)` - query with key `["auth", "profile", userId]`, enabled only when `userId` is truthy. [auth.ts:useProfile]
  - Request/response types (`SigninRequest`, `SignupRequest`, `User`, `SigninResponse`, `ProfileRequest`, `ProfileResponse`) are module-private, not exported. [auth.ts]
- `orders.ts`
  - Exported types: `Order` (`order_id`, `created_at`, `completed_at | null`, `client_name`, `client_address`, `client_phone`, `assignor_id`, `assignee_id`, `status`, `assign_at | null`, `priority`, `total_amount: number`, `currency`, `notes`, `updated_at`), `OrderResponse = Order[] | { orders: Order[] }`, and `CreateOrderInput` (a `Pick` of `Order` without ids/timestamps). [orders.ts:Order, OrderResponse, CreateOrderInput]
  - `ordersApi.list(api = apiClient, signal?): Promise<Order[]>` - `GET /orders`. [orders.ts:ordersApi.list]
  - `ordersApi.updateStatus({ orderId, status }, api = apiClient)` - `PATCH /orders/:orderId/status` with body `{ order_id, status }` (status lowercased). [orders.ts:ordersApi.updateStatus]
  - `ordersApi.create(order: CreateOrderInput, api = apiClient): Promise<unknown>` - `POST /orders`. [orders.ts:ordersApi.create]
  - `useOrders()` - query with key `["orders", "list"]`, forwards the abort `signal`. [orders.ts:useOrders]
  - `useVisibleOrders(isAdmin)` - `ordersApi.list` under `["orders", "list"]` for admins, `ordersApi.listAssigned` under `["orders", "assigned"]` otherwise. [orders.ts:useVisibleOrders]
  - `ORDER_STATUSES` (admin choices) and `WORKER_ORDER_STATUSES` (`Delivered`, `Failed`); `OrderStatus` covers both. [orders.ts]
  - `useUpdateOrderStatus()` - mutation wrapping `ordersApi.updateStatus`; invalidates `["orders"]` on success. [orders.ts:useUpdateOrderStatus]
  - `useCreateOrder()` - mutation wrapping `ordersApi.create`; invalidates `["orders"]` on success. [orders.ts:useCreateOrder]
  - `ordersApi.listAssigned`, `getStatus`, `patchAssignedStatus` - `GET /orders/assigned`, `GET /orders/:orderId/status` and `PATCH /orders/assigned/:orderId/status` (body `{ status }`). Hooks: `useOrderStatus(orderId)` (unused by the UI), `usePatchAssignedOrderStatus()` (worker status updates, invalidates `["orders"]`). [orders.ts]
- `users.ts`
  - `usersApi.listWorkers(api = apiClient, signal?): Promise<Worker[]>` - `GET /users/workers`; accepts a bare array or `{ workers: [...] }`. [users.ts:usersApi.listWorkers]
  - `useWorkers()` - query with key `["users", "workers"]`; fills the assignee dropdown on the create-order screen. [users.ts:useWorkers]
- Subdirectories
  - [`./api/README.md`](./api/README.md) - Axios client and token provider, `useApiQuery` / `useApiMutation`, app `QueryClient`, `getApiErrorMessage`.

## Invariants
- `ordersApi.list` always resolves to `Order[]`: it accepts either a bare array or `{ orders: [...] }` from the server. [orders.ts:ordersApi.list]
- `useProfile` does not fetch while `userId` is falsy; if its query function runs without an id it throws `Error("A user ID is required to load the profile.")`. [auth.ts:useProfile]
- Query keys are namespaced by domain: auth under `["auth", ...]`, orders under `["orders", ...]`. Mutations rely on prefix invalidation (`["auth"]`, `["orders"]`), so new queries in a domain must keep that prefix to be refreshed. [auth.ts:useSignin, orders.ts:useCreateOrder]
- `*Api` methods default to `apiClient` but must accept an injected `AxiosInstance`; hooks pass the instance supplied by `useApiQuery` / `useApiMutation`. Tests mock this layer with `jest.spyOn(authApi | ordersApi, ...)`. [auth.ts:authApi, orders.ts:ordersApi]
- The profile lookup is a `POST` with body `{ id }`, not a `GET`. [auth.ts:authApi.profile]
- Tokens are not stored here: `useSignin` returns the `SigninResponse`, and the caller (`utils/auth-context`) persists the token and calls `setAccessToken`.

## Side Effects
- Network calls through the shared `apiClient`: `POST /auth/signin`, `POST /auth/signup`, `POST /auth/profile`, `GET /orders`, `POST /orders`. Each request carries the bearer token when the provider returns one. [auth.ts:authApi, orders.ts:ordersApi]
- Successful `useSignin` / `useSignup` invalidate all `["auth"]` queries; successful `useCreateOrder` invalidates all `["orders"]` queries, causing refetches. [auth.ts, orders.ts]

## Verification
- Run: `npm test`
- Also: `npx expo lint`, `npx tsc --noEmit`
