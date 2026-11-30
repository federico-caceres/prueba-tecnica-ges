"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { ProductTable } from "@/components/products/product-table";
import { apiRequest, FrontendApiError } from "@/lib/api/client";
import type { ProductPage } from "@/lib/api/types";
import styles from "./page.module.css";
import Link from "next/link";
import { canManageProducts } from "@/lib/auth/permissions";

export default function ProductsPage() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [catalog, setCatalog] = useState<ProductPage | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async (requestedPage = page) => {
    if (!session) return;
    setIsLoading(true);
    setError("");

    try {
      const result = await apiRequest<ProductPage>(`/api/products?page=${requestedPage}&pageSize=${pageSize}`, {
        accessToken: session.accessToken,
      });
      if (result.total > 0 && requestedPage > result.totalPages) {
        setPage(result.totalPages);
        return;
      }
      setCatalog(result);
    } catch (cause) {
      if (cause instanceof FrontendApiError && cause.status === 401) {
        signOut();
        router.replace("/login");
        return;
      }
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo cargar el catálogo. Inténtalo de nuevo.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, router, session, signOut]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProducts(), 0);
    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  return (
    <section className={styles.page} aria-labelledby="products-title">
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>CATÁLOGO</p>
          <h1 id="products-title">Productos</h1>
        </div>
        {canManageProducts(session) ? <Link className={styles.createButton} href="/products/new"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg><span>Nuevo producto</span></Link> : null}
      </header>

      {isLoading ? (
        <div className={styles.state} aria-live="polite" aria-busy="true">
          <span className={styles.spinner} aria-hidden="true" />
          <p>Cargando el catálogo…</p>
        </div>
      ) : error ? (
        <div className={styles.state} role="alert">
          <h2>No pudimos cargar los productos</h2>
          <p className={styles.error}>{error}</p>
          <button className={styles.retry} type="button" onClick={() => void loadProducts()}>
            Reintentar
          </button>
        </div>
      ) : (
        <ProductTable products={catalog?.items ?? []} page={catalog?.page ?? page} pageSize={pageSize} totalPages={catalog?.totalPages ?? 1} total={catalog?.total ?? 0} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} onDeleted={() => void loadProducts(page)} />
      )}
    </section>
  );
}
