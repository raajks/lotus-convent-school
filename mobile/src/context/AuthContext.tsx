import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { authApi, setUnauthorizedListener, tokenStorage } from '@/services/api';
import type { AuthUser } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (identifier: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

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
      if (cachedUser && cachedUser.role === 'student') {
        setUser(cachedUser);
        setIsLoading(false);
      }

      const data = await authApi.me();
      if ((data.user?.role as string) !== 'student') {
        await tokenStorage.clear();
        setUser(null);
        return;
      }

      setUser(data.user);
      await tokenStorage.setUser(data.user);
    } catch {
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
    if ((res.user?.role as string) !== 'student') {
      await tokenStorage.clear();
      throw new Error(
        'This app is exclusively for Students & Parents. Principal and Teachers should sign in on the Website ERP Portal.'
      );
    }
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

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signOut, refreshSession }}>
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
