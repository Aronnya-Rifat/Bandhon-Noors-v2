import * as SecureStore from "expo-secure-store";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ApiError,
  apiRequest,
} from "@/lib/api";
import {
  AdminUser,
  LoginResponse,
} from "@/types/auth";

const TOKEN_KEY =
  "bandhon_noors_admin_token";

interface AuthContextValue {
  token: string | null;
  user: AdminUser | null;
  isLoading: boolean;
  signIn: (
    login: string,
    password: string,
  ) => Promise<AdminUser>;
  signOut: () => Promise<void>;
}

const AuthContext =
  createContext<AuthContextValue | null>(
    null,
  );

function isAdministrator(
  user: AdminUser,
): boolean {
  return (
    user.role === "ADMIN" ||
    user.role === "SUPER_ADMIN"
  );
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const [token, setToken] =
    useState<string | null>(null);

  const [user, setUser] =
    useState<AdminUser | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const clearSession = useCallback(async () => {
  await SecureStore.deleteItemAsync(TOKEN_KEY);

  setToken(null);
  setUser(null);
  queryClient.clear();
}, [queryClient]);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const savedToken =
          await SecureStore.getItemAsync(
            TOKEN_KEY,
          );

        if (!savedToken) {
          return;
        }

        const currentUser =
          await apiRequest<AdminUser>(
            "/me",
            {
              token: savedToken,
            },
          );

        if (
          !currentUser.is_active ||
          !isAdministrator(currentUser)
        ) {
          await SecureStore.deleteItemAsync(
            TOKEN_KEY,
          );
          return;
        }

        if (!cancelled) {
          setToken(savedToken);
          setUser(currentUser);
        }
      } catch {
        await SecureStore.deleteItemAsync(
          TOKEN_KEY,
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(
    async (
      login: string,
      password: string,
    ) => {
      const result =
        await apiRequest<LoginResponse>(
          "/login",
          {
            method: "POST",
            body: JSON.stringify({
              login: login.trim(),
              password,
            }),
          },
        );

      const currentUser =
        await apiRequest<AdminUser>(
          "/me",
          {
            token: result.access_token,
          },
        );

      if (
        !currentUser.is_active ||
        !isAdministrator(currentUser)
      ) {
        throw new ApiError(
          "This account does not have administrator access.",
          403,
        );
      }

      await SecureStore.setItemAsync(
        TOKEN_KEY,
        result.access_token,
      );

      setToken(result.access_token);
      setUser(currentUser);

      return currentUser;
    },
    [],
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isLoading,
      signIn,
      signOut: clearSession,
    }),
    [
      token,
      user,
      isLoading,
      signIn,
      clearSession,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider.",
    );
  }

  return context;
}
