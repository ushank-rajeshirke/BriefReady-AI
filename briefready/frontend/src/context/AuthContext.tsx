"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface AuthUser {
  name: string;
  email: string;
  initials: string;
  provider: "email" | "google" | "demo";
  signedInAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<AuthUser>;
  signup: (name: string, email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: () => Promise<AuthUser>;
  loginWithDemo: () => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const AUTH_STORAGE_KEY = "briefready_auth_user_v1";

function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "BR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function nameFromEmail(email: string): string {
  const prefix = email.split("@")[0] ?? "User";
  return prefix
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydration-safe read strictly inside useEffect (zero SSR mismatch!)
  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(AUTH_STORAGE_KEY) ||
        sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AuthUser;
        if (parsed?.email && parsed?.initials) {
          setUser(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const persistUser = useCallback((next: AuthUser, remember = true) => {
    setUser(next);
    try {
      const serialized = JSON.stringify(next);
      if (remember) {
        localStorage.setItem(AUTH_STORAGE_KEY, serialized);
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      } else {
        sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const login = useCallback(
    async (email: string, _password: string, remember = true) => {
      await delay(520);
      const displayName = nameFromEmail(email);
      const next: AuthUser = {
        name: displayName,
        email: email.trim().toLowerCase(),
        initials: deriveInitials(displayName),
        provider: "email",
        signedInAt: new Date().toISOString(),
      };
      persistUser(next, remember);
      return next;
    },
    [persistUser]
  );

  const signup = useCallback(
    async (name: string, email: string, _password: string) => {
      await delay(560);
      const cleanName = name.trim() || nameFromEmail(email);
      const next: AuthUser = {
        name: cleanName,
        email: email.trim().toLowerCase(),
        initials: deriveInitials(cleanName),
        provider: "email",
        signedInAt: new Date().toISOString(),
      };
      persistUser(next, true);
      return next;
    },
    [persistUser]
  );

  const loginWithGoogle = useCallback(async () => {
    await delay(480);
    const next: AuthUser = {
      name: "Alex Rivera",
      email: "alex@riverastudio.co",
      initials: "AR",
      provider: "google",
      signedInAt: new Date().toISOString(),
    };
    persistUser(next, true);
    return next;
  }, [persistUser]);

  const loginWithDemo = useCallback(async () => {
    await delay(420);
    const next: AuthUser = {
      name: "Alex Rivera",
      email: "demo@briefready.app",
      initials: "AR",
      provider: "demo",
      signedInAt: new Date().toISOString(),
    };
    persistUser(next, true);
    return next;
  }, [persistUser]);

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isHydrated,
        login,
        signup,
        loginWithGoogle,
        loginWithDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
