import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { authApi, setUnauthorizedListener, tokenStorage } from '@/services/api';
import type { AuthUser, UserRole } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (identifier: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateUser: (nextUser: AuthUser) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomeRouteForRole(
  role: UserRole
): '/(admin)' | '/(director)' | '/(teacher)' | '/(student)' {
  if (role === 'admin') return '/(admin)';
  if (role === 'director') return '/(director)';
  if (role === 'teacher') return '/(teacher)';
  return '/(student)';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleUnauthorized = useCallback(() => {
    setUser(null);
    router.replace('/login');
  }, []);

  useEffect(() => {
    setUnauthorizedListener(handleUnauthorized);
    return () => setUnauthorizedListener(null);
  }, [handleUnauthorized]);

  const refreshSession = useCallback(async () => {
    try {
      const storedToken = await tokenStorage.getToken();
      if (!storedToken) {
        setUser(null);
        return;
      }

      const cachedUser = await tokenStorage.getUser();
      if (cachedUser) {
        setUser(cachedUser);
      }

      const data = await authApi.me();
      setUser(data.user);
      await tokenStorage.setUser(data.user);
    } catch {
      // Only clear if token itself was invalid (401 already clears storage via request()).
      const stillHasToken = await tokenStorage.getToken();
      if (!stillHasToken) {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const signIn = useCallback(async (identifier: string, password: string) => {
    const res = await authApi.login(identifier.trim(), password);
    await tokenStorage.setToken(res.token);
    await tokenStorage.setUser(res.user);
    setUser(res.user);
    return res.user;
  }, []);

  const signOut = useCallback(async () => {
    await tokenStorage.clear();
    setUser(null);
    router.replace('/login');
  }, []);

  const updateUser = useCallback(async (nextUser: AuthUser) => {
    setUser(nextUser);
    await tokenStorage.setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signOut, refreshSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
