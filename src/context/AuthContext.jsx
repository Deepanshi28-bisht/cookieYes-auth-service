import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/authApi';
import { setAccessToken, onSessionEnded } from '../api/tokenStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // true while we check for an existing session
  // true when the server couldn't be reached while checking the session —
  // that's not the same as being logged out, so we offer a retry instead.
  const [connectionError, setConnectionError] = useState(false);
  // true after a session ended under the user (expired, logged out elsewhere,
  // password reset) — the login page then explains why they're there.
  const [sessionEnded, setSessionEnded] = useState(false);

  // On first load, try to restore the session. With no access token yet,
  // /auth/me answers 401 and the axios interceptor falls back to the
  // httpOnly refresh-token cookie before giving up.
  const loadUser = useCallback(async () => {
    setIsLoading(true);
    setConnectionError(false);
    try {
      const { data } = await authApi.getMe();
      setUser(data?.data?.user ?? null);
    } catch (err) {
      setUser(null);
      // Only a 401 means "not logged in". Anything else (server waking up,
      // offline, 5xx) keeps the session and lets the user try again.
      if (err.response?.status !== 401) setConnectionError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Called by the axios interceptor when a refresh is refused mid-session.
  useEffect(() => {
    onSessionEnded(() => {
      setUser((current) => {
        if (current) setSessionEnded(true); // only worth a message if they were logged in
        return null;
      });
    });
    return () => onSessionEnded(null);
  }, []);

  // Stores the token and user from a login/register reply. Throws (so the
  // form shows an error) if the reply doesn't have them.
  const startSession = (data) => {
    const accessToken = data?.data?.accessToken;
    const loggedInUser = data?.data?.user;
    if (!accessToken || !loggedInUser) throw new Error('Unexpected response from the server');
    setAccessToken(accessToken);
    setSessionEnded(false);
    setUser(loggedInUser);
  };

  const register = async ({ name, email, password }) => {
    const { data } = await authApi.register({ name, email, password });
    startSession(data);
  };

  const login = async ({ email, password }) => {
    const { data } = await authApi.login({ email, password });
    startSession(data);
  };

  const logout = async () => {
    await authApi.logout().catch(() => {});
    setAccessToken(null);
    setSessionEnded(false);
    setUser(null);
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    connectionError,
    sessionEnded,
    retry: loadUser,
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// oxlint-disable-next-line only-export-components -- the hook belongs with its provider
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
