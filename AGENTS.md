This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Project overview

**Order Manager** is an app for managing store orders. It is still a work in progress. Users sign in or sign up, then use a tab app with these screens: Dashboard, Orders, Statistics and Profile. Orders are created on a separate `create-order` screen.

Roles: only `admin` (`isAdminRole` in `utils/role.ts`) gets the Dashboard and Statistics tabs, the create-order screen, all orders and the profile's store settings. A `worker`, or an unknown role, gets only the Orders and Profile tabs, sees the orders assigned to them and can set their status only to Delivered or Failed.

Stack:
- Expo SDK 58, React 19.3, React Native 0.88.1, TypeScript 6 (strict)
- Expo Router (file-based, `Stack.Protected` auth guards)
- TanStack React Query v5 and Axios
- Expo SecureStore (tokens) and AsyncStorage
- Icons: `@react-native-vector-icons/lucide`

npm is the package manager (`package-lock.json`). The working branch is `master` and the main branch is `main`.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json` (currently **58**).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v58.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

```bash
npx expo install <package>  # ALWAYS use instead of npm add — resolves SDK-compatible versions
npx expo start              # start the dev server (npm start / npm run android|ios|web)
npx expo lint               # lint (npm run lint)
npx tsc --noEmit            # typecheck
npm test                    # run the Jest suite once
npm run test:watch          # Jest in watch mode
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Before declaring any task done, run lint, typecheck and `npm test`.

On Windows with Git Bash, `npx expo install <pkg> -- --dev` can drop the `--dev` flag. If a dev-only package lands in `dependencies`, move it to `devDependencies` by hand and run `npm install`.

## Environment

The API is configured with `.env`, which is git-ignored:

```env
EXPO_PUBLIC_API_URL=https://your-api.example.com/api/   # required before any request
EXPO_PUBLIC_API_TIMEOUT_MS=25000                         # optional, defaults to 15000
```

## Project structure

```text
app/                    Expo Router routes only
  _layout.tsx           Root: QueryClientProvider, AuthProvider, Stack with Protected guards
  (auth)/               index.tsx (sign in), sign-up.tsx (shown when signed out)
  (tabs)/               index.tsx (dashboard), orders, statistics, profile (shown when signed in)
  create-order.tsx      Create-order form (signed in)
components/             Shared UI: button, ui, order-card, auth-layout, daily-revenue-list
services/
  api/client.ts         Axios instance; adds the bearer token through setAccessTokenProvider
  api/hooks.ts          useApiQuery / useApiMutation wrappers (invalidateKeys support)
  api/query-client.ts   App QueryClient
  api/error-message.ts  Turns an API error into a user-facing message
  auth.ts               authApi (signin/signup/profile) and its hooks
  orders.ts             ordersApi (list/create/updateStatus), Order types, ORDER_STATUSES, useOrders / useVisibleOrders / useCreateOrder / useUpdateOrderStatus
utils/                  auth-context, role (isAdminRole), token-store (SecureStore), app-storage, colors, order-summary, order-rules, order-stats
__tests__/              components/, screens/ and utils/ test suites (*-test.ts / *-test.tsx)
test-utils/             Shared test helpers (see Testing)
jest.setup.ts           Global Jest mocks and setup
```

## API

| Method | Endpoint        | Used by                      |
| ------ | --------------- | ---------------------------- |
| POST   | `/auth/signin`  | `authApi.signin`             |
| POST   | `/auth/signup`  | `authApi.signup`             |
| POST   | `/auth/profile` | `authApi.profile` (`{ id }`) |
| GET    | `/orders`       | `ordersApi.list`             |
| GET    | `/orders/assigned` | `ordersApi.listAssigned` (workers) |
| POST   | `/orders`       | `ordersApi.create`           |

`GET /orders` may return either `Order[]` or `{ orders: Order[] }`. Both shapes are handled.

Screens get server data only through React Query hooks in `services/`. Don't call Axios directly from components.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Auth gating uses `Stack.Protected` in `app/_layout.tsx` with `isSignedIn` from `useAuth()`. Add new signed-in screens inside the signed-in guard. Admin-only screens and tabs also go inside a `Protected guard={isAdminRole(role)}`. `isSignedIn` turns true only after the role has loaded.
- Order details live at `/order/[orderId]` (`app/order/[orderId].tsx`). `OrderCard` is pressable when given `onPress`. The details screen reads the order from the `useVisibleOrders()` cache (`/orders` for admins, `/orders/assigned` for workers).
- Updating an order's status calls `PATCH /orders/:orderId/status` with `{ order_id, status }` (status lowercased) through `ordersApi.updateStatus`. A delivered order's status can't be changed by anyone; the controls are replaced by a message. Otherwise both `admin` and `worker` see the status controls (admins pick from `ORDER_STATUSES`, workers from `WORKER_ORDER_STATUSES`: Delivered or Failed); on press, admins call that endpoint and workers call `PATCH /orders/assigned/:orderId/status` (`{ status }`).
- Docs: https://docs.expo.dev/router/introduction.md

## Coding conventions

- Async submit handlers passed to `onPress` / `onSubmitEditing` must be wrapped as `() => void handleSubmit()`. They must not be passed directly. If the handler returns a promise, RNTL's `fireEvent` waits for it, which hangs loading-state tests.
- Use colours from `utils/colors.ts` (`palette`). Don't hardcode them.

## Testing

Tools: Jest 30 with the `jest-expo` preset, `@testing-library/react-native` 14 and `test-renderer`. Config lives in `package.json` under `"jest"`. The `/app/` folder is excluded from test discovery, and `tsconfig.json` sets `"types": ["jest"]` because TypeScript 6 doesn't auto-include @types.

**RNTL 14 is async.** Always write `await render(...)`, `await fireEvent.press(...)` and `await fireEvent.changeText(...)`. The built-in matchers (`toBeOnTheScreen`, etc.) are already extended.

`jest.setup.ts` provides:
- `notifyManager.setScheduler(queueMicrotask)`, so React Query updates flush inside act() and don't cause act() warnings
- A mock for `expo-router`. Its shared `router` object (push/replace/back/navigate/dismiss/canGoBack/setParams) is returned by `useRouter()` too, so assert with `import { router } from "expo-router"`.
- Mocks for the Lucide icons and `react-native-safe-area-context`
- `afterEach`: clears test QueryClients and restores and clears all mocks

`test-utils/` contains:
- `render.tsx`:
  - `renderWithProviders(ui, client?)` wraps the UI in a fresh QueryClient (no retry, `gcTime: Infinity` so no timers keep the worker alive).
  - `createTestQueryClient()` creates that client on its own.
  - `deferred<T>()` returns a promise you resolve by hand, for testing loading states.
- `fixtures.ts`: `makeOrder(overrides)`
- `auth.ts`: `mockAuth(overrides)` returns a full `useAuth()` value. Use it with `jest.mock("../../utils/auth-context")` and `jest.mocked(useAuth).mockReturnValue(...)`.
- `api-error.ts`: `makeApiError(status, data)` builds an `AxiosError` with a response.

Patterns:
- Mock the API layer with `jest.spyOn(ordersApi | authApi, "method")`. Don't mock React Query.
- Before ending a test, wait until the query has settled, for example with `findBy…` on the loaded or empty state, or by waiting for the spinner text to go away. Otherwise act() warnings leak.
- For loading states, pass `deferred()` to the mock, press submit, assert the loading UI, then resolve the promise and wait for the result.
- The suite currently has 139 tests and should run with no console errors and no "worker failed to exit" warning. Keep it that way.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `npx eas-cli@latest <command>`; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- Never commit `.env` or other secrets.

## Status / progress

Done:
- Sign in and sign up, with token persistence in SecureStore and protected routing
- Worker role limited to assigned orders and status updates
- Order details screen with a role-based status update (admin and worker endpoints); pressable order cards
- Dashboard, Orders list (with a refresh button), Statistics (current calendar month: revenue, sales by date, orders placed, status breakdown), Profile, and Create order
- Jest + RNTL component and screen tests covering interactions, loading, empty and error states, form validation and navigation

Not yet built:
- Editing or updating orders
