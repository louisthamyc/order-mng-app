# Order Manager

Order Manager is a cross-platform Expo/React Native application for managing store orders. still WIP

## Screens

| Screen  | Description                                    |
| ------- | ---------------------------------------------- |
| Sign in | Authenticates users through the configured API |
| Sign up | Creates a user account with a selected role    |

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

API responses are accessed through TanStack React Query hooks in `services/auth.ts`, and `services/api/hooks.ts`. Requests automatically include the stored access token in the `Authorization` bearer header.

## Project Structure

```text
app/                 Expo Router screens and layouts
assets/              App icons and navigation images
components/          Shared UI and authentication components
services/            API client and React Query services
utils/               Authentication, secure storage, and theme utilities
app.json             Expo app configuration
package.json         Dependencies and npm scripts
```

## Validation

Run the Expo ESLint configuration:

```bash
npm run lint
```

Run the TypeScript compiler:

```bash
npx tsc --noEmit
```
