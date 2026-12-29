# Order Manager

Order Manager is a cross-platform Expo/React Native application for managing store orders. still WIP

## System Overview

The app is an Expo Router client for a REST API. It has two layers, and data flows in one direction:

```text
app/ (routes, screens)
  ├─> components/   presentational UI (props only, no I/O)
  ├─> services/     React Query hooks + endpoint objects ──> services/api/ (Axios client, QueryClient)
  └─> utils/        auth session context (SecureStore), palette, order rules, dashboard summary, monthly stats
```

- `app/_layout.tsx` wraps the app in `QueryClientProvider` and `AuthProvider`. It gates routes with `Stack.Protected` on `isSignedIn`. When signed in, users see `(tabs)`; admins also get `create-order`, the Dashboard and Order stats tabs. Workers get only Orders (assigned to them) and Profile. When signed out, they see `(auth)`.
- Screens get server data only through the hooks in `services/`. Those hooks call one shared Axios instance (`services/api/client.ts`), and its request interceptor adds the bearer token.
- `utils/auth-context.tsx` owns the session. It saves the token, its expiry and the user id in Expo SecureStore. It also switches the API client's token provider.

## Screens

| Screen       | Route                    | Description                                                         |
| ------------ | ------------------------ | ------------------------------------------------------------------- |
| Sign in      | `/` (signed out)         | Authenticates users through the configured API                      |
| Sign up      | `/sign-up` (signed out)  | Creates a user account with a selected role (admin or worker)       |
| Dashboard    | `/(tabs)` (signed in)    | Order totals, today's revenue, orders needing attention, recent orders |
| Orders       | `/(tabs)/orders`         | Order list with status filter, search and refresh                   |
| Order stats  | `/(tabs)/statistics`     | Current month: MYR revenue with sales listed by date, orders placed and status breakdown, computed from the cached order list |
| Profile      | `/(tabs)/profile`        | Loads the signed-in profile; sign out                               |
| Create order | `/create-order`          | Order form; on success returns to the Orders tab                    |

## Subdirectories & System Boundaries

- app: [./app/README.md](./app/README.md) - Expo Router root layout, auth gating, and the create-order screen.
  - (auth): [./app/(auth)/README.md](./app/(auth)/README.md) - Sign-in and sign-up screens, shown when signed out.
  - (tabs): [./app/(tabs)/README.md](./app/(tabs)/README.md) - Signed-in tab navigator: Dashboard, Orders, Order stats, Profile.
- components: [./components/README.md](./components/README.md) - Shared presentational components (`Screen`, `Header`, `Card`, `Pill`, `PrimaryButton`, `AuthLayout`, `AuthField`, `OrderCard`, `DailyRevenueList`).
- services: [./services/README.md](./services/README.md) - `authApi` and `ordersApi` endpoint objects, `Order` types, and React Query hooks (`useSignin`, `useSignup`, `useProfile`, `useOrders`, `useCreateOrder`).
  - api: [./services/api/README.md](./services/api/README.md) - Axios `apiClient` with a token provider, the app `queryClient`, the `useApiQuery`/`useApiMutation` wrappers, and `getApiErrorMessage`.
- utils: [./utils/README.md](./utils/README.md) - `AuthProvider`/`useAuth`, the SecureStore token store, the `palette` colours, the shared order rules (`order-rules`), `summarizeOrders` and `summarizeThisMonth`.
- test-utils: [./test-utils/README.md](./test-utils/README.md) - Jest helpers: `renderWithProviders`, `createTestQueryClient`, `deferred`, `makeOrder`, `mockAuth`, `makeApiError`.
- `__tests__/` (component, screen and `utils/` unit suites) and `assets/` (icons, tab images) hold no contract.

## Local Interface & Invariants

- [jest.setup.ts:notifyManager.setScheduler] React Query notifications run on `queueMicrotask`, so updates flush inside RNTL's `act()`.
- [jest.setup.ts:jest.mock("expo-router")] Every test gets one shared `router` mock (`push`, `replace`, `back`, `navigate`, `dismiss`, `canGoBack` → `true`, `setParams`). `useRouter()` returns it. `useLocalSearchParams`, `useSegments` and `Link` are stubbed.
- [jest.setup.ts:jest.mock] Lucide icons render `null`. `react-native-safe-area-context` uses its own Jest mock.
- [jest.setup.ts:afterEach] Calls `clearTestQueryClients()`, `jest.restoreAllMocks()` and `jest.clearAllMocks()` after every test.
- [eslint.config.js] Uses `eslint-config-expo/flat` plus `react-native/no-unused-styles: error`. Ignores `.expo/*`, `dist/*` and `node_modules/*`.
- [package.json:jest] Uses the `jest-expo` preset. `/app/` is excluded from test discovery.
- [tsconfig.json] Extends `expo/tsconfig.base` with `strict: true` and `types: ["jest"]`.

## Global Invariants

- Routes are gated only by `isSignedIn` from `useAuth()` in `app/_layout.tsx`. Nothing renders until `isAuthReady` is true. New signed-in screens go inside the `guard={isSignedIn}` block.
- Screens call the API only through hooks in `services/`. Components never call Axios directly.
- Query keys are namespaced: `['auth', ...]` and `['orders', ...]`. Mutations refresh data by invalidating these prefixes.
- `EXPO_PUBLIC_API_URL` must be set. Without it, the request interceptor throws before any relative request is sent.
- A session is valid only with a non-empty token, a non-empty user id and a future `expiresAt` (in seconds). Signing out or an expired session clears all three stored values together.
- Phone numbers are entered without the country code and sent as `60<digits>`. Amounts use the `MYR` currency.
- Colours come from `utils/colors.ts` (`palette`). Async submit handlers are wrapped as `() => void handler()`. One exception exists today: the Sign out button in `app/(tabs)/profile.tsx` passes an async arrow function directly.

## Global Side Effects

- Network calls through `apiClient` to `POST /auth/signin`, `POST /auth/signup`, `POST /auth/profile`, `GET /orders` and `POST /orders`.
- Expo SecureStore keys `access-token`, `access-token-exp` and `user-id`, owned by `utils/token-store.ts`.
- AsyncStorage keys `user_name`, `user_email` and `user_role` in `utils/app-storage.ts`. Nothing imports that module yet.
- An in-memory React Query cache (`services/api/query-client.ts`), and an auto sign-out timer at token expiry (`utils/auth-context.tsx`).

## Tech Stack

- Expo SDK 58
- React 19
- React Native 0.88
- Expo Router
- TanStack React Query
- Axios
- Expo SecureStore
- TypeScript

## Prerequisites

- Node.js 20 or newer
- npm
- A compatible Expo development environment
- Expo Go or an Android/iOS emulator/simulator

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the API URL in `.env`:

   ```env
   EXPO_PUBLIC_API_URL=https://your-api.example.com/api/
   EXPO_PUBLIC_API_TIMEOUT_MS=25000
   ```

   `EXPO_PUBLIC_API_URL` is required before any API request is made.
   `EXPO_PUBLIC_API_TIMEOUT_MS` is optional and defaults to 15 seconds.

3. Start the Expo development server:

   ```bash
   npm start
   ```

4. Open the app using one of the available platforms:

   ```bash
   npm run android
   npm run ios
   npm run web
   ```

## API

The API client is configured in `services/api/client.ts`.

| Method | Endpoint        | Purpose                    |
| ------ | --------------- | -------------------------- |
| POST   | `/auth/signin`  | Sign in                    |
| POST   | `/auth/signup`  | Create an account          |
| POST   | `/auth/profile` | Load the signed-in profile |
| GET    | `/orders`       | List orders                |
| GET    | `/orders/assigned` | List a worker's assigned orders |
| POST   | `/orders`       | Create an order            |

API responses are accessed through TanStack React Query hooks in `services/auth.ts`, `services/orders.ts` and `services/api/hooks.ts`. Requests automatically include the stored access token in the `Authorization` bearer header. `GET /orders` may return `Order[]` or `{ orders: Order[] }`, and both shapes are handled.

## Project Structure

```text
app/                 Expo Router screens and layouts
assets/              App icons and navigation images
components/          Shared UI and authentication components
services/            API client and React Query services
utils/               Authentication, secure storage, and theme utilities
test-utils/          Shared Jest helpers
__tests__/           Component, screen and utils test suites
app.json             Expo app configuration
package.json         Dependencies and npm scripts
```

## System Verification

- Run: `npm test`
- Run: `npm run lint`
- Run: `npx tsc --noEmit`
