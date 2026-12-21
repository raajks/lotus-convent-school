import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUser: (nextUser: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('lcs_token'));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('lcs_user');
    try {
      const parsed = raw ? (JSON.parse(raw) as AuthUser) : null;
      if (parsed?.role === 'student') {
        localStorage.removeItem('lcs_token');
        localStorage.removeItem('lcs_user');
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem('lcs_token')));

  const refreshUser = async () => {
    const storedToken = localStorage.getItem('lcs_token');
    if (!storedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest<{ user: AuthUser }>('/auth/me');
      if (res.user.role === 'student') {
        throw new Error('Student portal is available on the Mobile App only.');
      }
      setUser(res.user);
      localStorage.setItem('lcs_user', JSON.stringify(res.user));
    } catch {
      localStorage.removeItem('lcs_token');
      localStorage.removeItem('lcs_user');
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (identifier: string, password: string): Promise<AuthUser> => {
    const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    if (res.user.role === 'student') {
      localStorage.removeItem('lcs_token');
      localStorage.removeItem('lcs_user');
      throw new Error(
        'Students & Parents must use the Lotus Convent School Android Mobile App. Website ERP is for Admin & Teachers only.'
      );
    }
    localStorage.setItem('lcs_token', res.token);
    localStorage.setItem('lcs_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('lcs_token');
    localStorage.removeItem('lcs_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (nextUser: AuthUser) => {
    setUser(nextUser);
    localStorage.setItem('lcs_user', JSON.stringify(nextUser));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
