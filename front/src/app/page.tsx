"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";

export default function HomePage() {
  const router = useRouter();
  const { session, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) router.replace(session ? "/products" : "/login");
  }, [isLoading, router, session]);

  return (
    <main className="auth-loading" aria-live="polite">
      <p>Abriendo el catálogo…</p>
    </main>
  );
}
