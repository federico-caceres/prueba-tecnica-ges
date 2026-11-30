"use client";
import Link from "next/link";
import type { Product } from "@/lib/api/types";
import { formatUtcDate } from "@/lib/products/formatters";
import { ProductActions } from "@/components/products/product-actions";
import { useAuth } from "@/components/auth/auth-provider";
import { canManageProducts } from "@/lib/auth/permissions";
import { Feedback } from "@/components/ui/feedback";
import styles from "./product-table.module.css";
import { Tooltip } from "@/components/ui/tooltip";

export function ProductTable({ products, page, pageSize, totalPages, total, onPageChange, onPageSizeChange, onDeleted }: { products: Product[]; page: number; pageSize: number; totalPages: number; total: number; onPageChange: (page: number) => void; onPageSizeChange: (pageSize: number) => void; onDeleted?: () => void }) {
  const { session } = useAuth();
  if (products.length === 0) {
    return <Feedback kind="empty" title="El catálogo está vacío">No hay productos disponibles para consultar.</Feedback>;
  }

  return (
    <div className={styles.tableSection}>
    <div className={styles.tableFrame}>
      <table className={styles.table}>
        <caption className={styles.visuallyHidden}>Productos, página {page} de {totalPages}</caption>
        <thead>
          <tr>
            <th scope="col">UPC</th>
            <th scope="col">Producto</th>
            <th scope="col">Categoría</th>
            <th scope="col">Subcategoría</th>
            <th scope="col">Actualizado en origen</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td data-label="UPC">
                <div className={styles.cellValue}>
                <span className={styles.upc}>{product.upcCode}</span>
                {product.upcProvisional ? (
                  <span className={styles.provisional}>Provisional</span>
                ) : null}
                </div>
              </td>
              <td data-label="Producto" className={styles.description}>
                <span className={styles.cellValue}>{product.upcDescription}</span>
              </td>
              <td data-label="Categoría"><span className={styles.cellValue}>{product.category.name}</span></td>
              <td data-label="Subcategoría"><span className={styles.cellValue}>{product.subcategory.name}</span></td>
              <td data-label="Actualizado en origen" className={styles.date}>
                <span className={styles.cellValue}>{formatUtcDate(product.updatedDate)}</span>
              </td>
              <td data-label="Acciones" className={styles.actionCell}>
                <div className={styles.rowActions}>
                  <Tooltip label="Ver detalle">
                    <Link className={styles.detailLink} href={`/products/${encodeURIComponent(product.id)}`} aria-label={`Ver detalle de ${product.upcDescription}`}>
                      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                    </Link>
                  </Tooltip>
                  {canManageProducts(session) ? <ProductActions id={product.id} name={product.upcDescription} onDeleted={onDeleted} /> : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <nav className={styles.pagination} aria-label="Paginación de productos">
      <div className={styles.paginationInfo}>
        <label className={styles.pageSizeLabel} htmlFor="products-page-size">Registros por página
          <select id="products-page-size" value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
            {[5, 10, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
        <span className={styles.pageSummary}>{total} productos · Página {page} de {totalPages}</span>
      </div>
      <div className={styles.pageControls}>
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Página anterior">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6" /></svg><span>Anterior</span>
        </button>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} aria-label="Página siguiente">
          <span>Siguiente</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>
    </nav>
    </div>
  );
}
