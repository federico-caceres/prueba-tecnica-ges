"use client";
import { useEffect, type PropsWithChildren } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";

export function AdminRoute({ children }: PropsWithChildren) {
  const { session, isLoading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!isLoading && !session) router.replace("/login");
    else if (!isLoading && session?.role !== "admin") router.replace("/products");
  }, [isLoading, session, router]);
  if (isLoading || !session || session.role !== "admin") return <p role="status">Verificando permisos…</p>;
  return children;
}
