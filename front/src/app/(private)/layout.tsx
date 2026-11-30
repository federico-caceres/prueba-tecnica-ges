"use client";

import { useEffect, type PropsWithChildren } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { AppShell } from "@/components/layout/app-shell";

export default function PrivateLayout({ children }: PropsWithChildren) {
  const router = useRouter();
  const { session, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !session) router.replace("/login");
  }, [isLoading, router, session]);

  if (isLoading || !session) {
    return (
      <main className="auth-loading" aria-live="polite">
        <p>{isLoading ? "Verificando sesión…" : "Redirigiendo al inicio de sesión…"}</p>
      </main>
    );
  }

  return <AppShell>{children}</AppShell>;
}
