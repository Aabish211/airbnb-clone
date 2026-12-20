import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_UNAUTHORIZED_EVENT } from '../services/api';
import { authService } from '../services/authService';
import { AuthContext } from './authContextValue';

const TOKEN_KEY = 'stayscape_token';
const USER_KEY = 'stayscape_user';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((token, nextUser) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await authService.getMe();
        persistSession(token, data.user);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };
    verifySession();
  }, [clearSession, persistSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors on stateless logout
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const becomeHost = useCallback(async () => {
    const data = await authService.becomeHost();
    persistSession(data.token || localStorage.getItem(TOKEN_KEY), data.user);
    return data.user;
  }, [persistSession]);

  const updateProfile = useCallback(
    async (payload) => {
      const data = await authService.updateProfile(payload);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    },
    []
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isHost: user?.role === 'host' || user?.role === 'admin',
      login,
      register,
      logout,
      becomeHost,
      updateProfile,
    }),
    [user, loading, login, register, logout, becomeHost, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
