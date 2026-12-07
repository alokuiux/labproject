import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homeFor = (user) => {
  if (!user) return '/login';
  if (user.must_change_password) return '/change-password';
  return { patient: '/patient', doctor: '/doctor', admin: '/admin' }[user.role] || '/';
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  useEffect(() => {
    if (!getToken()) return;
    api.get('/auth/me').then((d) => setUser(d.user)).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    window.addEventListener('clinic:unauthenticated', logout);
    return () => window.removeEventListener('clinic:unauthenticated', logout);
  }, [logout]);

  const accept = useCallback((data) => { setToken(data.token); setUser(data.user); return data.user; }, []);
  const login = useCallback(async (email, password, role) => accept(await api.post('/auth/login', { email, password, role })), [accept]);
  const register = useCallback(async (form) => accept(await api.post('/auth/register', form)), [accept]);
  const changePassword = useCallback(async (current_password, new_password) => accept(await api.post('/auth/change-password', { current_password, new_password })), [accept]);

  const value = useMemo(() => ({ user, loading, login, register, logout, changePassword }), [user, loading, login, register, logout, changePassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
