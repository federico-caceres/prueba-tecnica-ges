"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { canManageProducts } from "@/lib/auth/permissions";
import { apiRequest, FrontendApiError } from "@/lib/api/client";
import { useToast } from "@/components/ui/toast";
import styles from "./product-actions.module.css";
import { Tooltip } from "@/components/ui/tooltip";

export function ProductActions({ id, name, onDeleted }: { id: string; name: string; onDeleted?: () => void }) {
  const { session, signOut } = useAuth(); const router = useRouter(); const [confirming, setConfirming] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { showToast } = useToast();
  useEffect(() => {
    const dialog = dialogRef.current;
    if (confirming && dialog && !dialog.open) dialog.showModal();
  }, [confirming]);
  if (!canManageProducts(session)) return null;
  async function remove() {
    if (!session) return;
    setBusy(true); setError("");
    try {
      await apiRequest(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE", accessToken: session.accessToken, body: {} });
      showToast("success", "Producto eliminado correctamente.");
      if (onDeleted) onDeleted(); else { router.push("/products"); router.refresh(); }
    } catch (cause) {
      const message = cause instanceof FrontendApiError && cause.status === 403 ? "No tienes permiso para eliminar este producto." : cause instanceof Error ? cause.message : "No se pudo eliminar el producto.";
      if (cause instanceof FrontendApiError && cause.status === 401) { signOut(); router.replace("/login"); }
      else { setError(message); showToast("error", message); }
    } finally { setBusy(false); setConfirming(false); }
  }
  return <div className={styles.actions}>
    <Tooltip label="Editar producto"><Link className={styles.iconButton} href={`/products/${encodeURIComponent(id)}/edit`} aria-label={`Editar ${name}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 5 4 4M4 20l4-.8L19.2 8a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z" /></svg>
    </Link></Tooltip>
    <Tooltip label="Eliminar producto"><button className={`${styles.iconButton} ${styles.delete}`} type="button" onClick={() => setConfirming(true)} aria-label={`Eliminar ${name}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" /></svg>
    </button></Tooltip>
    {error ? <span className={styles.error} role="alert">{error}</span> : null}
    {confirming ? <dialog ref={dialogRef} className={styles.confirm} aria-labelledby={`delete-title-${id}`} aria-describedby={`delete-description-${id}`} onClose={() => setConfirming(false)} onCancel={event => { if (busy) event.preventDefault(); }}>
      <div className={styles.modalIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4m0 3h.01" /></svg></div>
      <p className={styles.modalEyebrow}>Confirmación requerida</p>
      <h2 id={`delete-title-${id}`}>¿Eliminar este producto?</h2>
      <p className={styles.productName}>{name}</p>
      <p id={`delete-description-${id}`} className={styles.modalDescription}>Se quitará del catálogo. Esta acción no se puede deshacer.</p>
      <div className={styles.modalActions}>
        <button className={styles.cancelButton} type="button" autoFocus disabled={busy} onClick={() => setConfirming(false)}>Cancelar</button>
        <button className={styles.confirmButton} type="button" disabled={busy} onClick={() => void remove()}>{busy ? "Eliminando…" : "Sí, eliminar producto"}</button>
      </div>
    </dialog> : null}
  </div>;
}
