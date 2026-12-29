# utils

## Overview
Code shared by the routes in `app/` and the components in `components/` that is not tied to one screen. It covers:

- authentication session state (`auth-context.tsx`), with token persistence in Expo SecureStore (`token-store.ts`)
- an unused AsyncStorage helper for profile fields (`app-storage.ts`)
- the app colour palette (`colors.ts`)
- the admin role check, `isAdminRole` (`role.ts`)
- the pure order rules both order screens share: timestamp parsing, local day keys, the cancelled/failed/MYR/revenue checks, sen amounts, status labels (`order-rules.ts`)
- the pure function that builds the dashboard summary from orders (`order-summary.ts`)
- the pure function that builds the Statistics tab's current-month figures (`order-stats.ts`)

This directory has no subdirectories. Related contracts:

- [`../services/README.md`](../services/README.md): API client and the `Order` type
- [`../app/README.md`](../app/README.md): routes that mount `AuthProvider` and use these helpers
- [`../components/README.md`](../components/README.md): shared UI that uses `palette`
- [`../test-utils/README.md`](../test-utils/README.md): `mockAuth`, which mocks `useAuth()`

## Interface
- `auth-context.tsx`
  - `AuthProvider({ children })` [auth-context.tsx:AuthProvider]: React context provider. `app/_layout.tsx` mounts it.
  - `useAuth(): AuthContextValue` [auth-context.tsx:useAuth]: returns `{ isSignedIn, isAuthReady, userId, role, signIn, signOut }`.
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
  - the `OrderSummary` type, with these fields: `totalOrders`, `ordersToday`, `revenueToday` (ringgit), `revenueOrdersToday`, `attentionOrders`, `pendingCount`, `highPriorityCount`, `unassignedCount`, `readyToShip`, `completedToday`, `recentOrders`.
  - The dashboard (`app/(tabs)/index.tsx`) uses it.
- `order-rules.ts` [order-rules.ts] (pure, imports only the `Order` type)
  - `CANCELLED_STATUSES: readonly string[]` = `["cancelled", "canceled"]`
  - `normalize(value?: string | null): string`: trim and lowercase; `null`/`undefined` → `""`.
  - `parseOrderTime(value?: string | null): number`: epoch ms or `NaN`. PostgreSQL text (`2026-12-03 08:25:27.137722+00`) and ISO forms (`T` or space, optional seconds and fraction, `Z`/`±HH`/`±HHMM`/`±HH:MM` or no zone) are rewritten to standard ISO before `Date.parse`; the fraction is cut or padded to ms, missing seconds become `:00`, no zone means local time. Anything else goes to `Date.parse` unchanged.
  - `localDayKey(time: number): string`: local `"YYYY-MM-DD"`, or `""` for `NaN`.
  - `currentDayKey(): string`: `localDayKey(Date.now())`. Screens call it on each render and memoise on the result.
  - `dayStartFromKey(key: string): Date`: local midnight of a day key.
  - `isCancelled(order)`, `isMyr(order)` (normalised currency `myr` or empty), `isFailed(order)`, `isRevenueOrder(order)` (not cancelled, not failed, and MYR).
  - `amountInSen(order): number`: `total_amount` in whole sen.
  - `statusLabel(status?: string | null): string`: normalised status with its first letter capitalised, or `"Unknown"`.
- `order-stats.ts` [order-stats.ts]
  - `summarizeThisMonth(orders: Order[], now = new Date()): MonthStats`
  - types `DayRevenue = { key, date, revenueSen, orderCount, isToday }` (`orderCount` counts only orders included in revenue), `StatusCount = { label, count }`, `MonthStats = { days, revenueSen, ordersPlaced, breakdown }`.
  - The Statistics tab (`app/(tabs)/statistics.tsx`) uses it.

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
- SecureStore keys: `access-token`, `access-token-exp` and `user-id` [token-store.ts:ACCESS_TOKEN_KEY, ACCESS_TOKEN_EXP_KEY, USER_ID_KEY]. AsyncStorage keys: `user_name`, `user_email`, `user_role` and `user_phone` [app-storage.ts:appStorage].
- `signIn` first clears the stored profile and the React Query cache; `signOut` clears both too. `isSignedIn` becomes true only after the role is resolved. After `signIn` saves the session, it calls `authApi.profile({ id })` and saves `name`, `phone_number` and `role` with `appStorage.saveProfile`; `role` is exposed by `useAuth()`. If the request fails, sign-in still succeeds and `role` falls back to the stored value (or `null`). On start-up the stored role is restored, and fetched if missing. `signOut` clears the stored profile [auth-context.tsx:signIn, signOut].
- `summarizeOrders` is pure. It does not mutate its input, and `recentOrders` is built from a sorted copy. It follows these rules [order-summary.ts:summarizeOrders]:
  - **Closed and open:** the closed statuses are `delivered`, `completed`, `cancelled` and `canceled`. Status and priority are trimmed and lowercased before comparison. Every other status counts as open.
  - **Attention:** `attentionOrders` holds the open orders that are `pending`, have priority `high` or `urgent`, or have an empty `assignee_id`.
  - **Ready to ship:** `readyToShip` counts orders whose status is `processing`.
  - **Completed today:** `completedToday` counts closed orders that were not cancelled and whose `completed_at`, or `updated_at` if that is missing, falls on the same local day as `now`.
  - **Today:** an order is "today" when `localDayKey(parseOrderTime(created_at))` equals the day key of `now`.
  - **Revenue:** revenue is MYR only (see `isRevenueOrder`). `revenueToday` is the sum of `amountInSen` over today's revenue orders, divided by 100; `revenueOrdersToday` counts them.
  - **Missing values:** a missing or invalid date is never "today". A non-numeric `total_amount` counts as 0, negative amounts count as 0, and cancelled, failed and non-MYR orders are excluded from revenue.
- **Revenue rule** [order-rules.ts:isRevenueOrder]: an order that is neither cancelled nor failed and whose currency is MYR or empty. Cancelled means a normalised status of `cancelled` or `canceled`. It covers every payment and fulfilment status; it is order value, not money received.
- **Sen arithmetic** [order-rules.ts:amountInSen]: amounts are summed as whole sen to avoid float drift. Non-numeric and negative amounts count as 0; the product is cut to 6 decimals before rounding so `12.345` → 1235.
- `summarizeThisMonth` is pure and does not mutate its input [order-stats.ts:summarizeThisMonth]:
  - **Window:** local midnight on the 1st of `now`'s month up to, but not including, local midnight at the start of tomorrow. Days are built with `new Date(y, m, d)`, never by adding 24-hour steps. An order's day is its local calendar date; orders outside the window, in the future or with an unreadable `created_at` are skipped.
  - **Days:** one for every day of the month (28 to 31), oldest first; later days stay empty and only today has `isToday`. `revenueSen` equals the sum of the days.
  - **Orders placed:** every order in the window, cancelled, failed and non-MYR included.
  - **Breakdown:** cancelled spellings merge into "Cancelled"; empty statuses into "Unknown"; other statuses are labelled with `statusLabel`. Sorted by count descending, then label in code-unit order (locale-independent), so the result doesn't depend on row order.

## Side Effects
- **SecureStore reads and writes:** `token-store.ts` calls `SecureStore.setItemAsync`, `getItemAsync` and `deleteItemAsync` [token-store.ts].
- **AsyncStorage reads and writes:** `app-storage.ts` calls `AsyncStorage.setItem` and `getItem` [app-storage.ts:appStorage].
- **API client token:** `AuthProvider` changes the token source of the API client in `../services/api/client.ts` [auth-context.tsx:signIn, signOut, AuthProvider useEffect].
  - `signIn` calls `setAccessToken(token)`, which replaces the SecureStore-backed provider with one that returns the in-memory token.
  - `signOut` calls `clearAccessToken()`, and so does a stored session that is rejected at startup. The provider then returns `null`.
  - Restoring a valid session at startup does not call `setAccessToken`. The client keeps the `getAccessToken` provider that `app/_layout.tsx` set.
- **Expiry timer:** `AuthProvider` starts a `setTimeout` while signed in and clears it when the component unmounts or its dependencies change [auth-context.tsx:checkExpiration].
- `colors.ts`, `order-rules.ts`, `order-summary.ts` and `order-stats.ts`: none (`currentDayKey` reads the clock).

## Verification
- Unit tests: `__tests__/utils/order-rules-test.ts`, `__tests__/utils/order-stats-test.ts`
- Run: `npm test`
- Also: `npx expo lint`, `npx tsc --noEmit`
