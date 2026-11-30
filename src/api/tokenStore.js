// Keeps the in-memory access token in one place so the axios interceptor
// and AuthContext don't fight over where it lives. Persisted to
// localStorage only so a page refresh doesn't immediately log the user out
// (the refresh-token cookie is the real source of truth for the session).
const STORAGE_KEY = 'cookieyes_access_token';

let accessToken = localStorage.getItem(STORAGE_KEY) || null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token;
  if (token) {
    localStorage.setItem(STORAGE_KEY, token);
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}
