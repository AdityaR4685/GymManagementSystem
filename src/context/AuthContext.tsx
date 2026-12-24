import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, refreshAccessToken, setAccessToken } from '@/api';
import { registerUnauthorizedHandler } from '@/api/client';
import { env, isApiConfigured } from '@/config/env';
import type { AuthUser, LoginPayload } from '@/types/models';
import { demoOwnerUser, demoTrainerUser } from '@/mocks/demoData';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isDemoMode: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  loginAsDemo: (role: 'OWNER' | 'TRAINER') => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(clearAuth);
  }, [clearAuth]);

  const refreshUser = useCallback(async () => {
    if (env.demoMode) return;
    if (!isApiConfigured()) {
      clearAuth();
      return;
    }
    const profile = await authApi.me();
    setUser(profile);
  }, [clearAuth]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      if (env.demoMode) {
        if (active) setIsInitializing(false);
        return;
      }
      if (!isApiConfigured()) {
        if (active) setIsInitializing(false);
        return;
      }
      try {
        const token = await refreshAccessToken();
        if (token && active) {
          const profile = await authApi.me();
          if (active) setUser(profile);
        }
      } catch {
        if (active) clearAuth();
      } finally {
        if (active) setIsInitializing(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [clearAuth]);

  const login = useCallback(async (payload: LoginPayload) => {
    if (env.demoMode) {
      const normalized = payload.email.trim().toLowerCase();
      if (normalized.includes('trainer') || normalized.includes('amit')) {
        setUser(demoTrainerUser);
      } else {
        setUser(demoOwnerUser);
      }
      return;
    }
    const res = await authApi.login(payload);
    setUser(res.user);
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      // Login user object already contains core identity fields
    }
  }, []);

  const loginAsDemo = useCallback((role: 'OWNER' | 'TRAINER') => {
    if (!env.demoMode) return;
    setUser(role === 'OWNER' ? demoOwnerUser : demoTrainerUser);
  }, []);

  const logout = useCallback(async () => {
    if (env.demoMode) {
      clearAuth();
      return;
    }
    try {
      await authApi.logout();
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        isDemoMode: env.demoMode,
        login,
        loginAsDemo,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
