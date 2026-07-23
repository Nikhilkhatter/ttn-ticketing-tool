'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { can, canAny, canAll } from '@/lib/auth/clientPermissions';
import { ApiError } from '@/lib/api/errors';

const API_BASE = '/api';

const AuthContext = createContext(null);

async function parseJson(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(null);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setRole(null);
    setPermissions([]);
  }, []);

  const applySession = useCallback((token, sessionUser, sessionPermissions) => {
    setAccessToken(token);
    setUser(sessionUser);
    setRole(sessionUser?.role || null);
    setPermissions(sessionPermissions || sessionUser?.permissions || []);
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      clearSession();
      return null;
    }

    const data = await parseJson(response);
    setAccessToken(data.accessToken);
    return data.accessToken;
  }, [clearSession]);

  const fetchMe = useCallback(
    async (token) => {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to load session');
      }

      const data = await parseJson(response);
      applySession(token, data.user, data.permissions);
      return data;
    },
    [applySession]
  );

  const login = useCallback(
    async (email, password) => {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      applySession(data.accessToken, data.user, data.user.permissions);
      return data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    clearSession();
  }, [clearSession]);

  const register = useCallback(
    async (name, email, password) => {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      applySession(data.accessToken, data.user, data.user.permissions);
      return data;
    },
    [applySession]
  );

  const refreshSession = useCallback(async () => {
    const token = accessToken || (await refreshAccessToken());
    if (!token) {
      return null;
    }
    return fetchMe(token);
  }, [accessToken, refreshAccessToken, fetchMe]);

  const apiFetch = useCallback(
    async (path, options = {}) => {
      const syncSession = async (token) => {
        if (!token) {
          return;
        }
        try {
          await fetchMe(token);
        } catch {
          // Session sync is best-effort; the original error is still thrown.
        }
      };

      const doFetch = async (token, isRetry = false) => {
        const headers = { ...options.headers };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        if (options.body && !headers['Content-Type']) {
          headers['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${API_BASE}${path}`, {
          method: options.method || 'GET',
          headers,
          credentials: 'include',
          body: options.body ? JSON.stringify(options.body) : undefined,
        });

        if (response.status === 401 && !isRetry) {
          const newToken = await refreshAccessToken();
          if (newToken) {
            await syncSession(newToken);
            return doFetch(newToken, true);
          }
          clearSession();
          throw new ApiError('Unauthorized', 401);
        }

        if (response.status === 204) {
          return null;
        }

        let data = null;
        const text = await response.text();
        if (text) {
          try {
            data = JSON.parse(text);
          } catch {
            data = text;
          }
        }

        if (response.status === 403) {
          await syncSession(token);
          throw new ApiError(data?.error || 'Permission denied', 403, {
            permissionsSynced: true,
          });
        }

        if (!response.ok) {
          throw new ApiError(data?.error || 'Request failed', response.status);
        }

        return data;
      };

      return doFetch(accessToken);
    },
    [accessToken, refreshAccessToken, clearSession, fetchMe]
  );

  useEffect(() => {
    async function bootstrap() {
      try {
        const token = await refreshAccessToken();
        if (token) {
          await fetchMe(token);
        }
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    }

    bootstrap();
  }, [refreshAccessToken, fetchMe, clearSession]);

  const value = useMemo(
    () => ({
      accessToken,
      user,
      role,
      permissions,
      loading,
      isAuthenticated: Boolean(accessToken && user),
      login,
      logout,
      register,
      refreshAccessToken,
      refreshSession,
      apiFetch,
      can: (permission) => can(permissions, permission),
      canAny: (requiredPermissions) => canAny(permissions, requiredPermissions),
      canAll: (requiredPermissions) => canAll(permissions, requiredPermissions),
    }),
    [
      accessToken,
      user,
      role,
      permissions,
      loading,
      login,
      logout,
      register,
      refreshAccessToken,
      refreshSession,
      apiFetch,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
