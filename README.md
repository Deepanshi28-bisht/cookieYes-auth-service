# CookieYes Auth Service — Client

React (Vite) frontend for the auth service, styled after CookieYes. Talks to the Express API in [`../server`](../server).

## Stack

- React 19 + Vite
- react-router-dom for routing
- axios for API calls (with an interceptor that auto-refreshes an expired access token)

## Project structure

```
src/
  api/          # axios client, token store, auth endpoint wrappers
  context/      # AuthContext — holds the current user + auth actions
  components/   # shared UI: AuthLayout, Alert, ProtectedRoute
  pages/        # Login, Register, ForgotPassword, ResetPassword, Dashboard
  App.jsx       # route definitions
  main.jsx      # entry point (BrowserRouter + AuthProvider)
```

## Setup

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:5173` and proxies any `/api/*` request to the backend at `http://localhost:5000` (configured in `vite.config.js`), so the server must also be running — see [`../server/README.md`](../server/README.md).

## Auth flow

- On login/register, the server returns a short-lived **access token** (kept in memory + localStorage) and sets an `httpOnly` **refresh token** cookie.
- Every request attaches the access token as `Authorization: Bearer <token>` (see `src/api/axiosClient.js`).
- If a request comes back `401` (expired access token), the client automatically calls `/refresh-token` once using the cookie, then retries the original request — the user never notices.
- `AuthContext` exposes `user`, `isAuthenticated`, `isLoading`, `login`, `register`, `logout` to the rest of the app. `ProtectedRoute` redirects to `/login` if there's no authenticated user.
