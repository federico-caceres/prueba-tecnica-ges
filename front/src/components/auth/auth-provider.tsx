"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import {
  clearSession,
  readSession,
  storeAccessToken,
  subscribeToSession,
} from "@/lib/auth/session";
import type { UserSession } from "@/lib/auth/types";

interface AuthContextValue {
  session: UserSession | null;
  isLoading: boolean;
  signIn: (accessToken: string) => UserSession;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const subscribeToHydration = () => () => undefined;
const getHydratedSnapshot = () => true;
const getServerHydrationSnapshot = () => false;
const getEmptySessionSnapshot = () => null;

export function AuthProvider({ children }: PropsWithChildren) {
  const session = useSyncExternalStore(
    subscribeToSession,
    readSession,
    getEmptySessionSnapshot,
  );
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydrationSnapshot,
  );
  const isLoading = !isHydrated;

  const signIn = useCallback((accessToken: string) => {
    const nextSession = storeAccessToken(accessToken);
    if (!nextSession) {
      throw new Error("La sesión recibida no contiene una identidad válida.");
    }
    return nextSession;
  }, []);

  const signOut = useCallback(() => {
    clearSession();
  }, []);

  const value = useMemo(
    () => ({ session, isLoading, signIn, signOut }),
    [session, isLoading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }
  return context;
}
