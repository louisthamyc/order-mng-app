# app (Expo Router routes)

## Overview
File-based routes for the app. Every file here is a screen and `_layout.tsx` files define navigators. Non-route code lives outside `app/`: [../components/README.md](../components/README.md), [../services/README.md](../services/README.md), [../services/api/README.md](../services/api/README.md) and [../utils/README.md](../utils/README.md). This folder holds the root layout, which sets up providers and auth gating, and the signed-in `create-order` screen. Signed-out and tab screens live in the route groups below.

## Interface
- `[_layout.tsx:RootLayout]` (default export): wraps the app in `QueryClientProvider` (`queryClient` from `services/api/query-client`), `StatusBar style="dark"` and `AuthProvider`, then renders `RootNavigator`.
- `[_layout.tsx:RootNavigator]` (module-private): shows an `ActivityIndicator` until `useAuth().isAuthReady` is true. It then renders a header-less `Stack` with:
  - `Stack.Protected guard={isSignedIn}`: `(tabs)`, `order/[orderId]` and, inside a nested `guard={isAdminRole(role)}`, `create-order`
  - `Stack.Protected guard={!isSignedIn}`: `(auth)`
- `[_layout.tsx:setAccessTokenProvider]`: called once at module load with `getAccessToken` (`utils/token-store`), so the Axios client attaches the bearer token.
- `[create-order.tsx:CreateOrderScreen]` (default export, route `/create-order`): form for the client name, address and phone (`+60` prefix), assignee, total amount, currency (fixed `"MYR"`, not editable), priority (`Low | Normal | High | Urgent`, default `Normal`) and notes. On success it calls `useCreateOrder().mutateAsync(order)` and then `router.replace("/(tabs)/orders")`. The close button calls `router.back()`.
- Module-private helpers in `create-order.tsx`: `Field` (labelled `TextInput`), `ChoiceGroup`, `sanitizeAmount` (digits and a single `.`), `sanitizeClientPhone`.
- `[order/[orderId].tsx:OrderDetailsScreen]` (default export, route `/order/[orderId]`): order details, opened by pressing an `OrderCard`. It finds the order in `useVisibleOrders(isAdmin)` by `orderId` (there is no single-order endpoint) and shows loading, error ("Try again") and "Order not found" states. It lists the client, amount, status, contact, assignment and timestamps. The "Update status" card is shown to everyone; for a delivered order it holds only a message that the status can’t be changed. It has a radio chip per `ORDER_STATUSES` for admins, or per `WORKER_ORDER_STATUSES` (Delivered, Failed) for workers, and a button that, by role (`role` from `useAuth()`), calls `useUpdateOrderStatus()` for admins (`PATCH /orders/:orderId/status`) or `usePatchAssignedOrderStatus()` for workers (`PATCH /orders/assigned/:orderId/status`), then shows "Status updated to …" or the API error in an inline alert.
- Child route groups:
  - `(auth)`: [./(auth)/README.md](./(auth)/README.md). Sign-in (`/`) and sign-up (`/sign-up`) for signed-out users.
  - `(tabs)`: [./(tabs)/README.md](./(tabs)/README.md). Dashboard, Orders, Order stats and Profile tabs (workers see only Orders and Profile).

## Invariants
- Routing is gated by `isSignedIn`, and `create-order` also by the admin role, in `[_layout.tsx:RootNavigator]`. New signed-in screens must be added inside the `guard={isSignedIn}` block. No screen renders before `isAuthReady`.
- `create-order` validation `[create-order.tsx:handleSubmit]`, checked in this order: client name, address, phone and assignee must not be blank; then `Number(amount)` must be finite and greater than 0; then `useAuth().userId` must be set (it is used as `assignor_id`). The first failure sets one `formError` (`accessibilityRole="alert"`) and no request is sent.
- The `CreateOrderInput` payload always has `status: "Processing"`, ``client_phone: `60${clientPhone}` `` (`clientPhone` already sanitized by `sanitizeClientPhone`: digits only, one leading `60` and then one leading `0` stripped), an upper-cased trimmed `currency`, and trimmed text fields.
- Assignees come from the hardcoded `[create-order.tsx:mockAssignees]` (`USR-1001`..`USR-1003`). They are not fetched from the API.
- The submit button uses `() => void handleSubmit()` and shows `createOrder.isPending` as its loading state. Unlike the auth screens, `handleSubmit` has no early return while a request is pending.
- Colours come from `palette` (`utils/colors`).

## Side Effects
- Global setup at module load: `setAccessTokenProvider(getAccessToken)` in `_layout.tsx`.
- Network: `GET /orders` or, for workers, `GET /orders/assigned` (details screen, through `useVisibleOrders()`), `POST /orders` through `useCreateOrder()` (`services/orders`). Errors are shown with `getApiErrorMessage(error, "We couldn't create this order. Try again.")`.
- Navigation: `router.replace("/(tabs)/orders")` after a successful create, and `router.back()`.
- Session restore: `AuthProvider` (`utils/auth-context`) reads the stored session before `isAuthReady` becomes true.

## Verification
- Run: `npm test`. Jest excludes `/app/` from test discovery; the screen tests live in `__tests__/screens/` (for example `create-order-test.tsx`). [../test-utils/README.md](../test-utils/README.md) describes the shared test helpers.
- Also: `npx expo lint`, `npx tsc --noEmit`
