import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import * as authService from '../services/authService.js';
import { refreshSession, setAccessToken, setAuthFailureHandler } from '../services/api.js';
import { getErrorMessage } from '../utils/formatters.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [bootError, setBootError] = useState(null);
  const [bootAttempt, setBootAttempt] = useState(0);
  const userRef = useRef(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // On page load, try to restore the session from the HttpOnly refresh cookie.
  // refreshSession() shares one in-flight request, so React StrictMode's double
  // effect run in development does not spend the one-time refresh token twice.
  useEffect(() => {
    let cancelled = false;
    setInitializing(true);
    setBootError(null);

    refreshSession()
      .then(({ user: restored }) => {
        if (!cancelled) setUser(restored);
      })
      .catch((error) => {
        if (cancelled) return;
        setUser(null);
        // 401 simply means "not signed in". Anything else (network down,
        // server error) is shown so the user can retry instead of being
        // silently treated as logged out.
        const status = error?.response?.status;
        if (!status || status >= 500) setBootError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bootAttempt]);

  // api.js calls this when a session can no longer be refreshed.
  useEffect(() => {
    setAuthFailureHandler(() => {
      setAccessToken(null);
      if (userRef.current) toast.error('Your session expired. Please sign in again.');
      setUser(null);
    });
    return () => setAuthFailureHandler(null);
  }, []);

  // The accent color is a user preference stored in the database.
  const accent = user?.preferences?.accent || 'violet';
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const data = await authService.register(details);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // The local session is cleared even if the server could not be reached.
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  // Reloads the user (XP, level, preferences) from the API.
  const refreshUser = useCallback(async () => {
    try {
      const data = await authService.getMe();
      setUser(data.user);
      return data.user;
    } catch {
      return null;
    }
  }, []);

  const retryBoot = useCallback(() => setBootAttempt((n) => n + 1), []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      initializing,
      bootError,
      retryBoot,
      login,
      register,
      logout,
      setUser,
      refreshUser,
    }),
    [user, initializing, bootError, retryBoot, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}