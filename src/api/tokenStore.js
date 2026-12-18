// Keeps the access token in memory only. It is never written to
// localStorage, so a script injected into the page (XSS) can't read it from
// there. A page refresh doesn't log the user out: on startup /auth/me gets a
// 401, and the axios interceptor gets a new token from the httpOnly
// refresh-token cookie, which JavaScript can't read at all.
let accessToken = null;

// Older versions stored the token in localStorage; remove that copy.
try {
  localStorage.removeItem('cookieyes_access_token');
} catch {
  // Storage can be blocked (private mode, sandboxed frames) — nothing to clean.
}

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

// AuthContext registers a callback here; the axios interceptor calls it when
// the refresh token is rejected (session ended, expired or logged out
// elsewhere), so the app can send the user to the login page.
let sessionEndedHandler = null;

export function onSessionEnded(handler) {
  sessionEndedHandler = handler;
}

export function notifySessionEnded() {
  if (sessionEndedHandler) sessionEndedHandler();
}
