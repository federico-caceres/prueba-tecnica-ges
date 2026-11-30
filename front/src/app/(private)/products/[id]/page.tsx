"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { ProductDetail } from "@/components/products/product-detail";
import { apiRequest, FrontendApiError } from "@/lib/api/client";
import type { Product } from "@/lib/api/types";
import styles from "../page.module.css";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isMissing, setIsMissing] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!session || !params.id) return;
    setIsLoading(true);
    setError("");
    setIsMissing(false);

    try {
      const result = await apiRequest<Product>(
        `/api/products/${encodeURIComponent(params.id)}`,
        { accessToken: session.accessToken },
      );
      setProduct(result);
    } catch (cause) {
      if (cause instanceof FrontendApiError && cause.status === 401) {
        signOut();
        router.replace("/login");
        return;
      }
      if (cause instanceof FrontendApiError && cause.status === 404) {
        setIsMissing(true);
        return;
      }
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo cargar el producto. Inténtalo de nuevo.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [params.id, router, session, signOut]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProduct(), 0);
    return () => window.clearTimeout(timer);
  }, [loadProduct]);

  if (isLoading) {
    return (
      <div className={styles.state} aria-live="polite" aria-busy="true">
        <span className={styles.spinner} aria-hidden="true" />
        <p>Cargando el producto…</p>
      </div>
    );
  }

  if (isMissing) {
    return (
      <div className={styles.state} role="status">
        <h1>Producto no disponible</h1>
        <p>El producto pudo haber sido eliminado o ya no está disponible.</p>
        <Link className={styles.retry} href="/products">Volver al catálogo</Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.state} role="alert">
        <h1>No pudimos cargar el producto</h1>
        <p className={styles.error}>{error}</p>
        <button className={styles.retry} type="button" onClick={() => void loadProduct()}>
          Reintentar
        </button>
      </div>
    );
  }

  return product ? <ProductDetail product={product} /> : null;
}
