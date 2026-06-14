"use client";

import * as React from "react";

import type { AuthUser, LoginRequest, RegisterRequest } from "@/features/auth/types";
import { getMe, login as loginApi, register as registerApi } from "@/services/auth/auth-api";
import { ApiError } from "@/services/api-error";
import { clearToken, getToken, setToken } from "@/services/auth/token-storage";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (body: LoginRequest) => Promise<void>;
  register: (body: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

export const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [token, setTokenState] = React.useState<string | null>(null);
  // Starts as "loading" on both server and client so the first render matches
  // (no hydration mismatch); the token is only read inside the effect below.
  const [status, setStatus] = React.useState<AuthStatus>("loading");

  const applySession = React.useCallback((accessToken: string, nextUser: AuthUser) => {
    setToken(accessToken);
    setTokenState(accessToken);
    setUser(nextUser);
    setStatus("authenticated");
  }, []);

  const clearSession = React.useCallback(() => {
    clearToken();
    setTokenState(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const refreshMe = React.useCallback(async () => {
    const existing = getToken();
    if (!existing) {
      clearSession();
      return;
    }
    try {
      const me = await getMe();
      setTokenState(existing);
      setUser(me);
      setStatus("authenticated");
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        // Stale or invalid token — drop it.
        clearSession();
      } else {
        // Backend unreachable or 5xx: keep the token for a later retry but
        // present a signed-out UI for now.
        setUser(null);
        setStatus("unauthenticated");
      }
    }
  }, [clearSession]);

  // Hydrate the session once, on the client only.
  React.useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = React.useCallback(
    async (body: LoginRequest) => {
      const response = await loginApi(body);
      applySession(response.accessToken, response.user);
    },
    [applySession],
  );

  const register = React.useCallback(
    async (body: RegisterRequest) => {
      const response = await registerApi(body);
      applySession(response.accessToken, response.user);
    },
    [applySession],
  );

  const logout = React.useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: status === "authenticated",
      isLoading: status === "loading",
      login,
      register,
      logout,
      refreshMe,
    }),
    [user, token, status, login, register, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
