"use client";

import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from "react";
import styles from "./toast.module.css";

type ToastKind = "success" | "error" | "info";
type ToastMessage = { id: number; kind: ToastKind; message: string };
type ToastContextValue = { showToast: (kind: ToastKind, message: string) => void };
const ToastContext = createContext<ToastContextValue | null>(null);
const titles: Record<ToastKind, string> = { success: "Operación completada", error: "No se pudo completar", info: "Información" };

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = useCallback((kind: ToastKind, message: string) => setToast({ id: Date.now(), kind, message }), []);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 5000); return () => window.clearTimeout(timer); }, [toast]);
  return <ToastContext.Provider value={{ showToast }}>{children}{toast ? <div className={`${styles.toast} ${styles[toast.kind]}`} role={toast.kind === "error" ? "alert" : "status"} key={toast.id}>
    <span className={styles.icon} aria-hidden="true"><svg viewBox="0 0 24 24">{toast.kind === "success" ? <path d="m5 12 4 4L19 6" /> : toast.kind === "error" ? <><path d="M12 7v6" /><path d="M12 17h.01" /></> : <><path d="M12 11v6" /><path d="M12 7h.01" /></>}</svg></span>
    <div className={styles.content}><strong>{titles[toast.kind]}</strong><span>{toast.message}</span></div>
    <button className={styles.close} type="button" aria-label="Cerrar notificación" onClick={() => setToast(null)}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
  </div> : null}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast debe utilizarse dentro de ToastProvider.");
  return context;
}
