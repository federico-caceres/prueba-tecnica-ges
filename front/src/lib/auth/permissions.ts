import type { UserSession } from "@/lib/auth/types";

export function canManageProducts(session: UserSession | null): boolean {
  return session?.role === "admin";
}

export function canReadCatalog(session: UserSession | null): boolean {
  return session?.role === "admin" || session?.role === "manager";
}
