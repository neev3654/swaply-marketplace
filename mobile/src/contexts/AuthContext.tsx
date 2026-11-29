import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  authService,
  resetUnauthorizedFlag,
  setApiAuthToken,
  setUnauthorizedHandler,
} from '@/services';
import type { LoginPayload, RegisterPayload, User } from '@/types';
import { parseApiError, tokenStorage } from '@/utils';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  restoreError: string | null;
  sessionExpiredMessage: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  refreshUser: () => Promise<User>;
  updateSession: (nextUser: User, nextToken?: string) => Promise<void>;
  clearSessionExpiredMessage: () => void;
}

type RestoreResult =
  | { status: 'empty' }
  | { status: 'authenticated'; token: string; user: User }
  | { status: 'expired'; message: string }
  | { status: 'network_error'; message: string };

async function fetchVerifiedSession(): Promise<RestoreResult> {
  try {
    const savedToken = await tokenStorage.getToken();
    if (!savedToken) {
      setApiAuthToken(null);
      return { status: 'empty' };
    }

    setApiAuthToken(savedToken);
    const verifiedUser = await authService.getMe({ skipUnauthorizedHandler: true });
    resetUnauthorizedFlag();

    return {
      status: 'authenticated',
      token: savedToken,
      user: verifiedUser,
    };
  } catch (error: unknown) {
    const parsed = parseApiError(error, 'Unable to verify your session.');

    if (parsed.isUnauthorized) {
      // Genuinely expired, malformed, or revoked token: wipe stored token
      setApiAuthToken(null);
      await tokenStorage.deleteToken();
      return {
        status: 'expired',
        message: parsed.message || 'Your session has expired. Please sign in again.',
      };
    }

    // Temporary network or server availability issue: keep token safely in SecureStore
    return {
      status: 'network_error',
      message: parsed.message,
    };
  }
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(null);

  const clearAuthSession = useCallback(async () => {
    setApiAuthToken(null);
    await tokenStorage.deleteToken();
    setToken(null);
    setUser(null);
    setRestoreError(null);
  }, []);

  const applyRestoreResult = useCallback((result: RestoreResult) => {
    switch (result.status) {
      case 'empty':
        setToken(null);
        setUser(null);
        setRestoreError(null);
        break;
      case 'authenticated':
        setToken(result.token);
        setUser(result.user);
        setRestoreError(null);
        setSessionExpiredMessage(null);
        break;
      case 'expired':
        setToken(null);
        setUser(null);
        setRestoreError(null);
        setSessionExpiredMessage(result.message);
        break;
      case 'network_error':
        setUser(null);
        setRestoreError(result.message);
        break;
    }
    setIsLoading(false);
  }, []);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    setRestoreError(null);
    const result = await fetchVerifiedSession();
    applyRestoreResult(result);
  }, [applyRestoreResult]);

  useEffect(() => {
    setUnauthorizedHandler((message: string) => {
      void clearAuthSession().then(() => {
        setSessionExpiredMessage(message);
      });
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearAuthSession]);

  useEffect(() => {
    let isCancelled = false;

    void fetchVerifiedSession().then((result) => {
      if (!isCancelled) {
        applyRestoreResult(result);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [applyRestoreResult]);

  const login = useCallback(async (payload: LoginPayload) => {
    const authData = await authService.login(payload);
    await tokenStorage.saveToken(authData.token);
    setApiAuthToken(authData.token);
    resetUnauthorizedFlag();
    setToken(authData.token);
    setUser(authData.user);
    setRestoreError(null);
    setSessionExpiredMessage(null);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const authData = await authService.register(payload);
    await tokenStorage.saveToken(authData.token);
    setApiAuthToken(authData.token);
    resetUnauthorizedFlag();
    setToken(authData.token);
    setUser(authData.user);
    setRestoreError(null);
    setSessionExpiredMessage(null);
  }, []);

  const logout = useCallback(async () => {
    resetUnauthorizedFlag();
    await clearAuthSession();
    setSessionExpiredMessage(null);
  }, [clearAuthSession]);

  const refreshUser = useCallback(async (): Promise<User> => {
    const freshUser = await authService.getMe();
    setUser(freshUser);
    return freshUser;
  }, []);

  const updateSession = useCallback(async (nextUser: User, nextToken?: string) => {
    if (nextToken) {
      await tokenStorage.saveToken(nextToken);
      setApiAuthToken(nextToken);
      resetUnauthorizedFlag();
      setToken(nextToken);
    }
    setUser(nextUser);
  }, []);

  const clearSessionExpiredMessage = useCallback(() => {
    setSessionExpiredMessage(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      restoreError,
      sessionExpiredMessage,
      login,
      register,
      logout,
      restoreSession,
      refreshUser,
      updateSession,
      clearSessionExpiredMessage,
    }),
    [
      user,
      token,
      isLoading,
      restoreError,
      sessionExpiredMessage,
      login,
      register,
      logout,
      restoreSession,
      refreshUser,
      updateSession,
      clearSessionExpiredMessage,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
