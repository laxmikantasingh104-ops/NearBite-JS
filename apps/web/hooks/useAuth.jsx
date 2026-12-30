'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, clearAuthTokens, setAuthTokens } from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/me', { retryOnUnauthorized: true });
      setUser(data.user || null);
      if (data.csrfToken) setAuthTokens({ csrfToken: data.csrfToken });
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      retryOnUnauthorized: false,
    });
    if (data.mfaRequired) {
      return data;
    }
    setAuthTokens({ accessToken: data.accessToken, csrfToken: data.csrfToken });
    setUser(data.user);
    return data;
  }, []);

  const verifyMfaLogin = useCallback(async ({ mfaToken, code }) => {
    const data = await apiRequest('/auth/mfa/verify-login', {
      method: 'POST',
      body: { mfaToken, code },
      retryOnUnauthorized: false,
    });
    setAuthTokens({ accessToken: data.accessToken, csrfToken: data.csrfToken });
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: payload,
      retryOnUnauthorized: false,
    });
    setAuthTokens({ accessToken: data.accessToken, csrfToken: data.csrfToken });
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', retryOnUnauthorized: false });
    } catch {
      // clear local auth state even if network call fails
    }
    clearAuthTokens();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isOwner: user?.role === 'OWNER' || user?.role === 'ADMIN',
        isAdmin: user?.role === 'ADMIN',
        login,
        verifyMfaLogin,
        register,
        logout,
        refreshUser,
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
