# utils

## Overview
Code shared by the routes in `app/` and the components in `components/` that is not tied to one screen. It covers:

- authentication session state (`auth-context.tsx`), with token persistence in Expo SecureStore (`token-store.ts`)
- an unused AsyncStorage helper for profile fields (`app-storage.ts`)
- the app colour palette (`colors.ts`)
- the pure function that builds the dashboard summary from orders (`order-summary.ts`)

This directory has no subdirectories. Related contracts:

- [`../services/README.md`](../services/README.md): API client and the `Order` type
- [`../app/README.md`](../app/README.md): routes that mount `AuthProvider` and use these helpers
- [`../components/README.md`](../components/README.md): shared UI that uses `palette`
- [`../test-utils/README.md`](../test-utils/README.md): `mockAuth`, which mocks `useAuth()`

## Interface
- `auth-context.tsx`
  - `AuthProvider({ children })` [auth-context.tsx:AuthProvider]: React context provider. `app/_layout.tsx` mounts it.
  - `useAuth(): AuthContextValue` [auth-context.tsx:useAuth]: returns `{ isSignedIn, isAuthReady, userId, signIn, signOut }`.
    - `signIn(token: string, expiresAt: number, userId: string): Promise<void>`. `expiresAt` is a Unix time in **seconds**.
    - `signOut(): Promise<void>`.
  - The `AuthContextValue` type is not exported.
- `token-store.ts` (Expo SecureStore wrappers) [token-store.ts]
  - `saveAccessToken(token: string | null | undefined)`
  - `getAccessToken()`
  - `clearAccessToken()`
  - `saveUserId(userId)`
  - `getUserId()`
  - `setTokenExpTime(expiresAt: number)`
  - `getTokenExpTime()`: returns the stored string or `null`.
  - `app/_layout.tsx` passes `getAccessToken` to `setAccessTokenProvider`, so the API client reads the token from SecureStore at startup.
- `app-storage.ts`: `appStorage` [app-storage.ts:appStorage], an object of async getters and setters: `getName`/`setName`, `getEmail`/`setEmail`, `getRole`/`setRole`. Nothing in the repository imports it. Its header comment says `utils/storage.ts`, which is out of date.
- `colors.ts`: default export `palette` [colors.ts:palette], a flat object that maps colour names to hex strings. Use it for every colour in the UI. Don't hardcode colours.
- `order-summary.ts` [order-summary.ts]
  - `summarizeOrders(orders: Order[], now = new Date(), recentLimit = 5): OrderSummary`
  - the `OrderSummary` type, with these fields: `totalOrders`, `ordersToday`, `revenueToday`, `revenueCurrency`, `attentionOrders`, `pendingCount`, `highPriorityCount`, `unassignedCount`, `readyToShip`, `completedToday`, `recentOrders`.
  - The dashboard (`app/(tabs)/index.tsx`) uses it.

## Invariants
- `useAuth()` throws `"useAuth must be used within AuthProvider."` if it is called outside the provider [auth-context.tsx:useAuth].
- `isAuthReady` starts as `false`. It becomes `true` only after the stored session has been restored or rejected, whether the read succeeds or fails [auth-context.tsx:AuthProvider useEffect `.finally`].
- When the app starts, a stored session is restored only if all of these hold [auth-context.tsx:isValidSession]:
  - the token is not empty
  - the user ID is not empty
  - the expiry is a finite number
  - `expiresAt * 1000 > Date.now()`

  Otherwise the stored credentials are deleted.
- `signIn` throws if any of these is true, and in that case it writes nothing [auth-context.tsx:signIn]:
  - the token is empty or not a string
  - `expiresAt` is not finite or has already passed (it is in seconds)
  - the user ID is empty
- If a SecureStore write fails during `signIn`, every stored credential is cleared and the error is thrown again. In-memory state is not changed [auth-context.tsx:signIn try/catch].
- When signed in, a timer calls `signOut` when the token expires. Each `setTimeout` delay is capped at `2_147_000_000` ms, to stay under the platform timer limit [auth-context.tsx:checkExpiration].
- `token-store.clearAccessToken` always deletes the token, its expiry and the user ID together. `saveAccessToken` with an empty or missing token clears all three and does not store anything [token-store.ts:clearAccessToken, saveAccessToken].
- SecureStore keys: `access-token`, `access-token-exp` and `user-id` [token-store.ts:ACCESS_TOKEN_KEY, ACCESS_TOKEN_EXP_KEY, USER_ID_KEY]. AsyncStorage keys: `user_name`, `user_email` and `user_role` [app-storage.ts:appStorage].
- `summarizeOrders` is pure. It does not mutate its input, and `recentOrders` is built from a sorted copy. It follows these rules [order-summary.ts:summarizeOrders]:
  - **Closed and open:** the closed statuses are `delivered`, `completed`, `cancelled` and `canceled`. Status and priority are trimmed and lowercased before comparison. Every other status counts as open.
  - **Attention:** `attentionOrders` holds the open orders that are `pending`, have priority `high` or `urgent`, or have an empty `assignee_id`.
  - **Ready to ship:** `readyToShip` counts orders whose status is `processing`.
  - **Completed today:** `completedToday` counts closed orders that were not cancelled and whose `completed_at`, or `updated_at` if that is missing, falls on the same local day as `now`.
  - **Revenue currency:** `revenueCurrency` is the currency of the first order created today. If there is none, it is the currency of the first order. If there are no orders, it is `"MYR"`.
  - **Missing values:** a missing or invalid date is never "today". A non-numeric `total_amount` counts as 0.

## Side Effects
- **SecureStore reads and writes:** `token-store.ts` calls `SecureStore.setItemAsync`, `getItemAsync` and `deleteItemAsync` [token-store.ts].
- **AsyncStorage reads and writes:** `app-storage.ts` calls `AsyncStorage.setItem` and `getItem` [app-storage.ts:appStorage].
- **API client token:** `AuthProvider` changes the token source of the API client in `../services/api/client.ts` [auth-context.tsx:signIn, signOut, AuthProvider useEffect].
  - `signIn` calls `setAccessToken(token)`, which replaces the SecureStore-backed provider with one that returns the in-memory token.
  - `signOut` calls `clearAccessToken()`, and so does a stored session that is rejected at startup. The provider then returns `null`.
  - Restoring a valid session at startup does not call `setAccessToken`. The client keeps the `getAccessToken` provider that `app/_layout.tsx` set.
- **Expiry timer:** `AuthProvider` starts a `setTimeout` while signed in and clears it when the component unmounts or its dependencies change [auth-context.tsx:checkExpiration].
- `colors.ts` and `order-summary.ts`: none.

## Verification
- Run: `npm test`
- Also: `npx expo lint`, `npx tsc --noEmit`
