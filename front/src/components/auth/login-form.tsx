"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-provider";
import type { LoginResponse } from "@/lib/auth/types";
import styles from "./login-form.module.css";
import { Feedback } from "@/components/ui/feedback";

export function LoginForm() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await apiRequest<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: { username, password },
      });
      signIn(result.accessToken);
      router.replace("/products");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo iniciar sesión. Inténtalo nuevamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.intro}>
        <div>
          <p className={styles.brand}>Catálogo UPC</p>
          <h1>Iniciar sesión</h1>
        </div>
        <Image className={styles.logo} src="/logo-gobierno.webp" alt="Gobierno de El Salvador" width={56} height={56} priority />
      </div>

      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor="username">Correo electrónico</label>
          <input
            autoComplete="username"
            id="username"
            name="username"
            type="email"
            value={username}
            onChange={(event) => { setUsername(event.target.value); setError(""); }}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="password">Contraseña</label>
          <input
            autoComplete="current-password"
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => { setPassword(event.target.value); setError(""); }}
            required
          />
        </div>
      </div>

      {error ? <div className={styles.loginError}><Feedback title="No pudimos iniciar sesión">{error}</Feedback></div> : null}

      <button className={styles.submit} type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
