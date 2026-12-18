import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler } from '@/lib/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  // Session persists across refresh: the cookie is still there, so ask who we are.
  useEffect(() => {
    api
      .get('/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);
  const clearSession = useCallback(() => {
    setUser(null);
    queryClient.clear(); // never show the previous user's cached data
  }, [queryClient]);
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);
  const value = useMemo(
    () => ({
      user,
      loading,
      login: async (email, password) => {
        queryClient.clear();
        const r = await api.post('/auth/login', { email, password });
        setUser(r.user);
      },
      register: async (name, email, password) => {
        queryClient.clear();
        const r = await api.post('/auth/register', { name, email, password });
        setUser(r.user);
      },
      logout: async () => {
        await api.post('/auth/logout').catch(() => undefined);
        clearSession();
      },
    }),
    [user, loading, queryClient, clearSession],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
