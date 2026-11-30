"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import styles from "./app-shell.module.css";
import { Tooltip } from "@/components/ui/tooltip";

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const { session, signOut } = useAuth();

  function handleSignOut() {
    signOut();
    router.replace("/login");
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
        <Link className={styles.brand} href="/products" aria-label="Catálogo UPC, inicio">
          <Image className={styles.brandMark} src="/logo-gobierno.webp" alt="" width={42} height={42} />
          <span>Catálogo UPC</span>
        </Link>

        <nav className={styles.navigation} aria-label="Navegación principal">
          <Link className={styles.navLink} href="/products">
            Productos
          </Link>
        </nav>

        <div className={styles.account}>
          <div className={styles.identity}>
            <span className={styles.email}>{session?.email}</span>
            <span className={styles.role}>
              {session?.role === "admin" ? "Administrador" : "Manager"}
            </span>
          </div>
          <Tooltip label="Cerrar sesión" placement="bottom">
            <button className={styles.logout} type="button" onClick={handleSignOut} aria-label="Cerrar sesión">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>
            </button>
          </Tooltip>
        </div>
        </div>
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
