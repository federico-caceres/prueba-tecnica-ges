"use client";

import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from "react";
import styles from "./toast.module.css";

type ToastKind = "success" | "error" | "info";
type ToastMessage = { id: number; kind: ToastKind; message: string };
type ToastContextValue = { showToast: (kind: ToastKind, message: string) => void };
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = useCallback((kind: ToastKind, message: string) => setToast({ id: Date.now(), kind, message }), []);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 5000); return () => window.clearTimeout(timer); }, [toast]);
  return <ToastContext.Provider value={{ showToast }}>{children}{toast ? <div className={`${styles.toast} ${styles[toast.kind]}`} role={toast.kind === "error" ? "alert" : "status"} key={toast.id}>
    <span>{toast.message}</span><button type="button" aria-label="Cerrar notificación" onClick={() => setToast(null)}>×</button>
  </div> : null}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast debe utilizarse dentro de ToastProvider.");
  return context;
}
