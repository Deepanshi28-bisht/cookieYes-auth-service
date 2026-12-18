import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/authApi';
import { setAccessToken } from '../api/tokenStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // true while we check for an existing session

  const loadUser = useCallback(async () => {
    try {
      const { data } = await authApi.getMe();
      setUser(data?.data?.user ?? null);
    } catch {
      setUser(null);
      setAccessToken(null);
    }
  }, []);

  // On first load, try to restore the session. If the access token is
  // missing/expired, the axios interceptor will fall back to the
  // httpOnly refresh-token cookie before giving up.
  useEffect(() => {
    loadUser().finally(() => setIsLoading(false));
  }, [loadUser]);

  const register = async ({ name, email, password }) => {
    const { data } = await authApi.register({ name, email, password });
    startSession(data);
  };

  const login = async ({ email, password }) => {
    const { data } = await authApi.login({ email, password });
    startSession(data);
  };

  // Stores the token and user from a login/register reply. Throws (so the
  // form shows an error) if the reply doesn't have them.
  const startSession = (data) => {
    const accessToken = data?.data?.accessToken;
    const loggedInUser = data?.data?.user;
    if (!accessToken || !loggedInUser) throw new Error('Unexpected response from the server');
    setAccessToken(accessToken);
    setUser(loggedInUser);
  };

  const logout = async () => {
    await authApi.logout().catch(() => {});
    setAccessToken(null);
    setUser(null);
  };

  const value = { user, isLoading, isAuthenticated: Boolean(user), register, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
