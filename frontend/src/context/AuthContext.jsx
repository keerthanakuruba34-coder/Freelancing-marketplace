import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const TOKEN_KEY = 'skillconnect_token';
const USER_KEY = 'skillconnect_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(USER_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken && nextUser) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }, []);

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      const freshUser = res.data.data.user;
      setUser(freshUser);
      localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
      return freshUser;
    } catch {
      persistSession(null, null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistSession]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('skillconnect:unauthorized', onUnauthorized);
    return () => window.removeEventListener('skillconnect:unauthorized', onUnauthorized);
  }, [logout]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { token: nextToken, user: nextUser } = res.data.data;
    persistSession(nextToken, nextUser);
    return nextUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token: nextToken, user: nextUser } = res.data.data;
    persistSession(nextToken, nextUser);
    return nextUser;
  };

  const updateUserState = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
