# (tabs) route group

## Overview
Expo Router bottom-tab navigator for signed-in users. It is mounted by the root layout inside `Stack.Protected guard={isSignedIn}`. Admins have four tabs: Dashboard (`index`), Orders, Order stats (`statistics`) and Profile. `index` and `statistics` sit inside `Tabs.Protected guard={isAdminRole(role)}`, so workers have only Orders and Profile. Server data comes only from React Query hooks in [../../services/README.md](../../services/README.md); shared UI comes from [../../components/README.md](../../components/README.md).

## Interface
- `[_layout.tsx:TabLayout]` (default export): `Tabs` with `headerShown: false`, `tabBarHideOnKeyboard: true`, and a tab bar height of `64 + insets.bottom` (`useSafeAreaInsets`). Screens in order: `index` ("Dashboard"), `orders` ("Orders"), `statistics` ("Order stats", accessibility label "Order statistics"), `profile` ("Profile"). Icons are PNGs from `assets/navigation/*.png`, tinted through the module-private `TabIcon`.
- `[index.tsx:DashboardScreen]` (default export, route `/`): reads `useOrders()` and derives figures with `summarizeOrders(orders, dayStartFromKey(todayKey))` (`utils/order-summary`), memoised on `[orders, todayKey]` where `todayKey = currentDayKey()`: total orders, today's orders, and "Revenue today" (`formatOrderAmount(revenueToday, "MYR")`). Revenue leaves out cancelled, failed and non-MYR orders, and its hint "From N orders" counts `revenueOrdersToday`; a "Needs attention" count (pending, high priority, unassigned), recent orders as `OrderCard`s, and "Today at a glance" (ready to ship, completed today). "Review orders" and "View all" call `router.push("/orders")`. In the error state, tapping the card ("Retry loading orders") calls `refetch()`.
- `[orders.tsx:OrdersScreen]` (default export, route `/orders`): reads `useVisibleOrders(isAdmin)`; workers see only assigned orders and no "Create order" button. Status filter chips come from `[orders.tsx:filters]` = `"All" | "Pending" | "Processing" | "Delivered"`. A search box ("Search orders") matches `order_id`, `client_name` and `client_phone`. It has a "Refresh orders" button (`refetch()`), loading, error-with-retry and empty states, and a floating "Create order" button that calls `router.push("/create-order")`.
- `[profile.tsx:ProfileScreen]` (default export, route `/profile`): reads `useProfile(userId)` (`services/auth`) with `userId` from `useAuth()`. Shows the name and initials, a static `menuItems` list (no handlers, admins only), and "Sign out", which calls `signOut()` and then `router.replace("/")`.
- `[statistics.tsx:StatisticsScreen]` (default export, route `/statistics`): figures for the current local calendar month. It reads `useOrders()`, and `summarizeThisMonth(orders, dayStartFromKey(todayKey))` (`utils/order-stats`), memoised on `[orders, todayKey]`, gives MYR revenue, per-day revenue for `DailyRevenueList` (`components/daily-revenue-list`), orders placed and a status breakdown. The header and the "Orders placed" caption show the month, e.g. "December 2026". States, first match wins:
  - **Pending:** revenue and "Orders placed" show `"…"`; the chart and breakdown show spinners; no daily sales.
  - **Error:** revenue, "Orders placed" and the breakdown show `"–"`; the chart area is a button ("Retry loading orders") showing the error message and "Tap to try again", which calls `refetch()`.
  - **Empty month** (`ordersPlaced === 0`): RM 0.00 with a "No data" badge and "No order data available yet."; chart placeholder "Order trends will appear here."; "Orders placed" 0; breakdown empty message.
  - **Data:** revenue total, a "Sales by date" list of each day with revenue, "Orders placed", and the breakdown: a stacked proportion bar (one segment per status, `flex` = count) above one row per status (count desc, then label). Each row shows a colour dot, the label, a rounded percentage of `ordersPlaced` and the count. Dot and segment colours come from `[statistics.tsx:STATUS_COLORS]` via `statusColor(label)` (Pending orange, Processing blue, Delivered light green, Cancelled red; any other status uses `palette.iconMuted`).

## Invariants
- Dashboard, Orders and Statistics read `data` only when `Array.isArray(data)` is true and otherwise use `[]` (`[index.tsx:DashboardScreen]`, `[orders.tsx:OrdersScreen]`, `[statistics.tsx:StatisticsScreen]`).
- Dashboard and Statistics show `"…"` while pending and `"–"` on error instead of numbers (`placeholder`, `hasData = !isPending && !isError`). Neither shows old figures next to an error.
- Dashboard and Statistics read the clock only through `currentDayKey()` and pass local midnight of that day as `now`, so both recompute "today" on their first render after midnight and agree on today's revenue.
- Orders shows the loading state when either `isPending` or `isFetching` is true, so the list is hidden during a manual refresh (`[orders.tsx:OrdersScreen]`).
- Status filtering compares case-insensitively (`toLocaleLowerCase`). An order with a missing status matches only "All". Search uses the trimmed, lower-cased query (`[orders.tsx:visibleOrders]`).
- `OrderCard` items are keyed by `order.order_id`. Pressing one calls `router.push({ pathname: "/order/[orderId]", params: { orderId } })` (the details screen in `app/order/`).
- Colours come from `palette` (`utils/colors`).
- Note: `[profile.tsx:ProfileScreen]` passes an `async` arrow directly to the Sign out `onPress`. This differs from the project convention of `() => void handler()`.

## Side Effects
- Network: `GET /orders` (Dashboard, Orders and Statistics share the same query for admins), `GET /orders/assigned` (Orders, for workers), and `POST /auth/profile` through `useProfile(userId)` (Profile).
- Auth state: `[profile.tsx:signOut]` clears the stored session through `utils/auth-context` (see [../../utils/README.md](../../utils/README.md)).
- Navigation: `router.push("/orders")`, `router.push("/create-order")`, `router.replace("/")`.
- Statistics triggers `GET /orders` through `useOrders` when the cache is stale.

## Verification
- Run: `npm test` (screen tests: `__tests__/screens/dashboard-test.tsx`, `orders-test.tsx`, `profile-test.tsx`, `statistics-test.tsx`; Jest excludes `/app/` from test discovery)
- Also: `npx expo lint`, `npx tsc --noEmit`
