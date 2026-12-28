import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getAdminToken, setAdminToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAdminToken()));

  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;

    let active = true;
    apiRequest('/auth/me', { auth: true })
      .then((res) => {
        if (active) setAdmin(res.admin);
      })
      .catch(() => {
        setAdminToken('');
        if (active) setAdmin(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setAdminToken(res.token);
    setAdmin(res.admin);
    return res.admin;
  }

  function logout() {
    setAdminToken('');
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
