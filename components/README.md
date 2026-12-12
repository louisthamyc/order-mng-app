# components

## Overview

Shared presentational React Native components used by the Expo Router screens in [`../app/`](../app/README.md). The folder holds five modules and no subdirectories:

- `ui.tsx`: screen layout primitives (screen container, headers, card, status pill).
- `button.tsx`: the primary call-to-action button with a loading state.
- `auth-layout.tsx`: the sign-in and sign-up page shell and its labelled text field.
- `order-card.tsx`: the order list row and the currency formatter it uses.
- `daily-revenue-bars.tsx`: the Statistics tab's 7 daily revenue bars.

These components only render UI. They take data and callbacks through props, and they never fetch data or call the API. Server data comes from the React Query hooks in [`../services/`](../services/README.md). Colours come from `palette` in [`../utils/`](../utils/README.md) (`utils/colors.ts`).

## Interface

### `ui.tsx`

- `[ui.tsx:Screen]` `Screen({ children, scroll = true, style? })`: wraps content in a `SafeAreaView` (top edge only) with the `palette.canvas` background. When `scroll` is true the content goes in a `ScrollView` and `style` is merged into `contentContainerStyle`; otherwise it goes in a plain `View`.
- `[ui.tsx:Header]` `Header({ eyebrow, title, right? })`: a small eyebrow line above a large title, with an optional node on the right.
- `[ui.tsx:SectionHeading]` `SectionHeading({ title, action?, onAction? })`: a section title. When `action` is set, it also renders a `Pressable` with `accessibilityRole="button"` that calls `onAction`.
- `[ui.tsx:Card]` `Card({ children, style? })`: a white, rounded, bordered `View`. `style` is merged after the base card style.
- `[ui.tsx:Pill]` `Pill({ label, tone = "green" })`: a status badge. `tone` is `"orange" | "blue" | "green" | "red" | "neutral"`, and an unknown tone falls back to green.
- `[ui.tsx:styles]` exported `StyleSheet` (`safe`, `content`, `header`, `eyebrow`, `title`, `sectionHeading`, `sectionTitle`, `action`, `card`, `pill`, `pillText`).

### `button.tsx`

- `[button.tsx:PrimaryButton]` `PrimaryButton({ label, onPress, disabled = false, loading = false, loadingLabel = "Signing in..." })`: a green `Pressable` with `accessibilityRole="button"` and `accessibilityState={{ disabled, busy: loading }}`. While `loading`, it shows an `ActivityIndicator` and `loadingLabel` in place of `label`.
- `[button.tsx:styles]` exported `StyleSheet` (`primaryButton`, `primaryButtonPressed`, `primaryButtonDisabled`, `buttonSpinner`, `primaryButtonText`).

### `auth-layout.tsx`

- `[auth-layout.tsx:AuthLayout]` `AuthLayout({ children, footer?, title?, description? })`: a `SafeAreaView` (top and bottom edges) holding a `KeyboardAvoidingView` (`"padding"` on iOS, `"height"` elsewhere) and a centred `ScrollView` with `keyboardShouldPersistTaps="handled"`. Content is at most 440 wide. `footer` is rendered below the children when given.
- `[auth-layout.tsx:AuthField]` `AuthField({ label, value, onChangeText, placeholder, error?, prefix?, secureTextEntry = false, ...inputProps })`: a labelled `TextInput`. Any other `TextInputProps` (except `value`, `onChangeText`, `placeholder`, `secureTextEntry`) are passed through. `prefix` adds a text prefix such as a dial code. `error` adds a red border and an error message below the input. When `secureTextEntry` is true, it adds a Show/Hide toggle button.
- `[auth-layout.tsx:authStyles]` exported `StyleSheet` used by the layout and field.

### `order-card.tsx`

- `[order-card.tsx:formatOrderAmount]` `formatOrderAmount(value: number, currency?: string): string`: formats with `Intl.NumberFormat(undefined, { style: "currency", currency: currency || "MYR" })`. If that throws, for example on an unsupported currency code, it returns `` `${currency || ""} ${amount.toFixed(2)}`.trim() ``. A falsy `value` is treated as 0.
- `[order-card.tsx:OrderCard]` `OrderCard({ order, onPress? }: { order: Order; onPress?: () => void })`: a `Card` row (wrapped in a `Pressable` with `accessibilityRole="button"` and label `Open order for <client>` only when `onPress` is given) showing the client's initials, `client_name`, the formatted `created_at` date, a status `Pill` and the formatted `total_amount`. `Order` is imported as a type from `../services/orders`.

### `daily-revenue-bars.tsx`

- `[daily-revenue-bars.tsx:DailyRevenueBars]` `DailyRevenueBars({ days }: { days: DayRevenue[] })`: stateless. Draws one equal-width column per day (oldest left), each a `TRACK_HEIGHT` (56) track with a bar anchored to its bottom and the short `en-GB` weekday ("Sat") underneath. Today's bar is `palette.green`, the others `palette.chartBar`, on a `palette.chartTrack` track.
- `[daily-revenue-bars.tsx:TRACK_HEIGHT, MIN_BAR]` exported constants (56 and 3).
- Bar height: the busiest day fills the track. When the busiest day is 0, every bar is 0 (no 0/0). A day with no revenue is 0; a day with revenue gets `max(MIN_BAR, round(revenueSen / max × TRACK_HEIGHT))`.
- Accessibility: each column is `accessible` with `accessibilityRole="text"` and the label `"{Today, }{weekday day month}, {formatOrderAmount(revenueSen / 100, "MYR")}"`, e.g. "Today, Saturday 12 December, RM 50.00". The visible weekday is inside the column, so it isn't announced twice.
- Test IDs: `revenue-bar-{key}` (column) and `revenue-bar-fill-{key}` (bar).

## Invariants

- These components are presentational only. No module here imports Axios, React Query or `services/` runtime code. `order-card.tsx` imports only the `Order` type (`[order-card.tsx:import type { Order }]`) and the pure `statusLabel` rule from `utils/order-rules`; `daily-revenue-bars.tsx` imports only the `DayRevenue` type and `formatOrderAmount`. Keep data fetching in `services/` hooks and pass data in through props.
- Colours come from `palette` (`../utils/colors`) in every module. Don't hardcode colour values.
- `[auth-layout.tsx:AuthField]` sets `accessibilityLabel={label}` on the `TextInput` before spreading `inputProps`, so a caller's `accessibilityLabel` in `inputProps` replaces it. Tests and screens find the field by its label.
- `[auth-layout.tsx:AuthField]` renders the input as hidden only when `secureTextEntry && !passwordVisible`. The toggle's accessibility label is `"Show password"` or `"Hide password"`, and its visible text is `"Show"` or `"Hide"`.
- `[auth-layout.tsx:AuthLayout]` accepts `title` and `description` in its props type but does not render them. Screens render their own headings inside `children`.
- `[button.tsx:PrimaryButton]` is disabled when `disabled || loading`. The 0.5-opacity disabled style applies only when it is disabled and not loading. The default `loadingLabel` is `"Signing in..."`, so screens other than sign-in must pass their own.
- `[button.tsx:PrimaryButton]` `onPress` is typed `() => void`. Following the project convention, pass async handlers as `() => void handleSubmit()`, never the promise-returning function itself.
- `[order-card.tsx:OrderCard]` status display comes from `statusLabel`: the status is trimmed and lowercased, then its first letter is upper-cased ("SHIPPED" → "Shipped"), and a missing or blank status becomes `"Unknown"`. The Pill tone is `delivered` -> `green`, `shipped` -> `blue`, `processing` / `pending` -> `orange`, anything else -> `neutral` (case-insensitive).
- `[order-card.tsx:OrderCard]` fallbacks: no client name shows `"Customer"` and initials `"?"`. Initials are the first letters of up to two words, upper-cased. A missing or unparseable `created_at` shows `"Date unavailable"`.
- `[order-card.tsx:OrderCard]` is pressable only when `onPress` is passed. `[order-card.tsx:statusTone]` maps a status to a `Pill` tone and is shared with the order details screen.
- `button.tsx` and `ui.tsx` both export a value named `styles`. Import them with aliases if a file needs both.

## Side Effects

- None outside the component. No network, storage or navigation calls are made here.
- `[auth-layout.tsx:AuthField]` keeps local React state (`passwordVisible`) that the Show/Hide button toggles.
- `[order-card.tsx:formatOrderAmount]` and `[order-card.tsx:OrderCard]` format with `Intl` using the device's default locale (`undefined`), so the output depends on the runtime locale and on ICU support.

## Verification

- Tests: [`../__tests__/components/`](../__tests__/components) (`auth-field-test.tsx`, `button-test.tsx`, `daily-revenue-bars-test.tsx`, `order-card-test.tsx`, `ui-test.tsx`). Shared helpers are in [`../test-utils/`](../test-utils/README.md).
- Run: `npm test`
- Also: `npx expo lint` and `npx tsc --noEmit`
