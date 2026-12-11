# (auth) route group

## Overview
Expo Router route group for signed-out users. It holds the sign-in screen (`/`) and the sign-up screen (`/sign-up`). The root layout (`../_layout.tsx`) only mounts this group when `isSignedIn` is false (`Stack.Protected guard={!isSignedIn}`). Both screens use `AuthLayout` / `AuthField` from [../../components/README.md](../../components/README.md) and the auth mutation hooks from [../../services/README.md](../../services/README.md).

## Interface
- `[index.tsx:SignInScreen]` (default export, route `/`): email and password form. Calls `useSignin().mutateAsync({ email, password })`, then `useAuth().signIn(accessToken, expiresAt, user.id)`, then `router.replace("/(tabs)")`. The footer link calls `router.replace("/sign-up")`. "Forgot password?" only sets the notice text to `"not available"`.
- `[sign-up.tsx:SignUpScreen]` (default export, route `/sign-up`): name, email, phone (shown with a `+60` prefix), role (`"admin" | "worker"`, default `"worker"`), password and terms checkbox. Calls `useSignup().mutateAsync({ name, email, password, role, phone_number })`, then `router.replace("/")`. It does not sign the user in. The footer link calls `router.replace("/")`.
- `[sign-up.tsx:sanitizeMalaysianPhone]` (module-private): keeps digits only and strips one leading `60` and then one leading `0`.

## Invariants
- Sign-in validation `[index.tsx:handleSubmit]`: the trimmed email must match `/^\S+@\S+\.\S+$/` and the password must not be empty. No request is sent while there are field errors. The request sends the trimmed email; the password is sent as typed.
- Sign-up validation `[sign-up.tsx:handleSubmit]`: trimmed name of at least 2 characters, the same email regex, non-empty phone, password of at least 8 characters, and terms accepted.
- Both submit handlers return early while their mutation is pending (`signin.isPending` / `signup.isPending`), so a double tap sends one request.
- Async submit handlers are wrapped as `() => void handleSubmit()` on `onPress` and `onSubmitEditing` in both screens. This follows the project rule (RNTL `fireEvent` would otherwise wait on the returned promise).
- `[sign-up.tsx:handleSubmit]` sends `phone_number` as `` `60${phoneNumber}` ``, where `phoneNumber` has already been sanitized to drop any `60`/`0` prefix. Name and email are trimmed; the password is sent as typed.
- `[index.tsx:handleSubmit]` calls `signin.reset()` before each attempt. A mutation error is shown through `getApiErrorMessage(signin.error, "Unable to sign in.")`. A failure while saving the session (`signIn`) is shown as the notice with the fallback `"Unable to save sign-in."`.
- Colours come from `palette` (`utils/colors`); none are hardcoded.

## Side Effects
- Network: `POST /auth/signin` through `[index.tsx:useSignin]` and `POST /auth/signup` through `[sign-up.tsx:useSignup]` (both from `services/auth`).
- Persistent auth state: `[index.tsx:signIn]` from `utils/auth-context` stores the token, expiry and user id (SecureStore-backed, see [../../utils/README.md](../../utils/README.md)).
- Navigation: `router.replace` to `/(tabs)`, `/sign-up` or `/`.

## Verification
- Run: `npm test` (screen tests: `__tests__/screens/sign-in-test.tsx`, `__tests__/screens/sign-up-test.tsx`; Jest excludes `/app/` from test discovery)
- Also: `npx expo lint`, `npx tsc --noEmit`
