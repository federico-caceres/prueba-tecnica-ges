import type { UserRole, UserSession } from "@/lib/auth/types";

const STORAGE_KEY = "upc-catalog-access-token";
const SESSION_CHANGE_EVENT = "upc-catalog-session-change";

let cachedToken: string | null | undefined;
let cachedSession: UserSession | null = null;

interface JwtClaims {
  sub?: unknown;
  email?: unknown;
  role?: unknown;
}

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "manager";
}

function decodeClaims(accessToken: string): JwtClaims | null {
  try {
    const payloadPart = accessToken.split(".")[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as JwtClaims;
  } catch {
    return null;
  }
}

export function parseSession(accessToken: string): UserSession | null {
  const claims = decodeClaims(accessToken);
  if (
    !claims ||
    typeof claims.sub !== "string" ||
    typeof claims.email !== "string" ||
    !isUserRole(claims.role)
  ) {
    return null;
  }

  return {
    accessToken,
    userId: claims.sub,
    email: claims.email,
    role: claims.role,
  };
}

export function readSession(): UserSession | null {
  if (typeof window === "undefined") return null;

  try {
    const accessToken = window.localStorage.getItem(STORAGE_KEY);
    if (accessToken === cachedToken) return cachedSession;

    cachedToken = accessToken;
    cachedSession = accessToken ? parseSession(accessToken) : null;
    if (accessToken && !cachedSession) {
      window.localStorage.removeItem(STORAGE_KEY);
      cachedToken = null;
    }
    return cachedSession;
  } catch {
    return null;
  }
}

export function storeAccessToken(accessToken: string): UserSession | null {
  const session = parseSession(accessToken);
  if (!session || typeof window === "undefined") return null;

  window.localStorage.setItem(STORAGE_KEY, accessToken);
  cachedToken = accessToken;
  cachedSession = session;
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  return session;
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    cachedToken = null;
    cachedSession = null;
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  } catch {
    // Clearing in-memory session still logs the current tab out.
  }
}

export function subscribeToSession(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SESSION_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SESSION_CHANGE_EVENT, onChange);
  };
}
