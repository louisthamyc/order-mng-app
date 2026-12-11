# services/api

## Overview
The shared HTTP and React Query layer that every domain service in `services/` builds on. It holds the single Axios instance (base URL, timeout, bearer-token injection), the app-wide `QueryClient` defaults, thin `useApiQuery` / `useApiMutation` wrappers that pass the Axios instance to the query/mutation function, and a helper that turns API errors into user-facing text.

## Interface
- `client.ts`
  - `apiClient` - Axios instance created with `baseURL` from `EXPO_PUBLIC_API_URL` (trimmed; omitted when empty), `timeout` from `EXPO_PUBLIC_API_TIMEOUT_MS` (default `15_000` ms), and header `Accept: application/json`. [client.ts:apiClient, DEFAULT_TIMEOUT_MS]
  - `setAccessToken(token: string | null | undefined)` - replaces the token provider with one that returns a fixed token (falsy becomes `null`). [client.ts:setAccessToken]
  - `setAccessTokenProvider(provider: () => Promise<string | null>)` - installs an async token provider; throws `TypeError` if `provider` is not a function. Called once at module load in `app/_layout.tsx` with the SecureStore getter. [client.ts:setAccessTokenProvider]
  - `clearAccessToken()` - resets the provider to one that returns `null`. [client.ts:clearAccessToken]
- `hooks.ts`
  - `useApiQuery<TData, TQueryKey>({ queryKey, queryFn, ...options })` - wraps `useQuery`; `queryFn` receives `{ signal, api }` where `api` is `apiClient`. [hooks.ts:useApiQuery]
  - `useApiMutation<TData, TVariables = void>({ mutationFn, invalidateKeys?, onSuccess?, ...options })` - wraps `useMutation`; `mutationFn(variables, api)` receives `apiClient`; on success it invalidates every key in `invalidateKeys`, then awaits the caller's `onSuccess`. [hooks.ts:useApiMutation]
- `query-client.ts`
  - `queryClient` - the app `QueryClient`, provided by `app/_layout.tsx`. [query-client.ts:queryClient]
- `error-message.ts`
  - `getApiErrorMessage(error: unknown, fallback: string): string` - returns the first non-blank string among the Axios response body's `message`, `error`, `detail` keys; otherwise a non-blank `Error.message`; otherwise `fallback`. Results are trimmed. [error-message.ts:getApiErrorMessage]

## Invariants
- Every request through `apiClient` must have a base URL or an absolute `http(s)://` URL; otherwise the request interceptor throws `Error("Set EXPO_PUBLIC_API_URL before making API requests.")` before any network call. [client.ts:apiClient.interceptors.request]
- `EXPO_PUBLIC_API_TIMEOUT_MS` is used only when it parses to a finite number greater than 0; anything else falls back to 15000 ms. [client.ts:timeout]
- Exactly one token provider is active at a time (module-level `accessTokenProvider`); `setAccessToken`, `setAccessTokenProvider` and `clearAccessToken` each replace it. The default provider returns `null`. [client.ts:accessTokenProvider]
- The `Authorization: Bearer <token>` header is set only when the provider returns a truthy token. [client.ts:apiClient.interceptors.request]
- Query defaults: `staleTime` 30 s, `gcTime` 5 min, `refetchOnWindowFocus: false`; queries are not retried on HTTP 401, 403 or 404 and otherwise retry while `failureCount < 2`; mutations never retry. [query-client.ts:queryClient]
- In `useApiMutation`, cache invalidation for `invalidateKeys` completes before the caller's `onSuccess` runs; callers cannot override this wrapper `onSuccess` through `...options`. [hooks.ts:useApiMutation]
- Query functions passed to `useApiQuery` should forward `signal` to Axios so React Query can cancel requests. [hooks.ts:ApiQueryContext]
- Screens and components must not call `apiClient` directly; they go through hooks in `services/` (project rule in `AGENTS.md`).

## Side Effects
- Module load of `client.ts` reads `process.env.EXPO_PUBLIC_API_URL` and `process.env.EXPO_PUBLIC_API_TIMEOUT_MS` (inlined by Expo at build time). [client.ts:baseURL, configuredTimeout]
- Every `apiClient` request awaits the current token provider, which may read Expo SecureStore when installed from `utils/token-store`. [client.ts:apiClient.interceptors.request]
- `setAccessToken`, `setAccessTokenProvider`, `clearAccessToken` mutate module-level state shared by every caller. [client.ts]
- `useApiMutation` success invalidates React Query cache entries, which triggers refetches of active queries under those keys. [hooks.ts:useApiMutation]
- `queryClient` is a module-level singleton cache. [query-client.ts:queryClient]

## Verification
- Run: `npm test`
- Also: `npx expo lint`, `npx tsc --noEmit`
