import Link from "next/link";
import type { Product } from "@/lib/api/types";
import { formatUtcDate } from "@/lib/products/formatters";
import styles from "./product-detail.module.css";
import { ProductActions } from "@/components/products/product-actions";

export function ProductDetail({ product }: { product: Product }) {
  return (
    <article className={styles.card}>
      <div className={styles.topline}>
        <Link className={styles.backLink} href="/products">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12" /></svg>
          Volver al catálogo
        </Link>
      </div>

      <header className={styles.heading}>
        <div className={styles.identity}>
          <span className={styles.eyebrow}>DETALLE DEL PRODUCTO</span>
          <h1>{product.upcDescription}</h1>
          <div className={styles.identityMeta}>
            <span className={styles.upcLabel}>UPC</span>
            <p className={styles.upc}>{product.upcCode}</p>
            {product.upcProvisional ? <span className={styles.provisional}>Provisional</span> : null}
          </div>
        </div>
        <div className={styles.productActions}><ProductActions id={product.id} name={product.upcDescription} /></div>
      </header>

      <div className={styles.details}>
      <section className={`${styles.section} ${styles.classificationSection}`} aria-labelledby="classification-heading">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v5H4zM4 14h7v5H4zM15 14h5v5h-5z" /></svg></span>
          <h2 id="classification-heading">Clasificación</h2>
        </div>
        <div className={styles.classificationPath}>
          <div className={styles.classificationItem}>
            <span className={styles.classificationLabel}>Categoría</span>
            <strong>{product.category.name}</strong>
            <span className={styles.code}>{product.category.code}</span>
          </div>
          <svg className={styles.pathArrow} aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          <div className={styles.classificationItem}>
            <span className={styles.classificationLabel}>Subcategoría</span>
            <strong>{product.subcategory.name}</strong>
            <span className={styles.code}>{product.subcategory.code}</span>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.auditSection}`} aria-labelledby="dates-heading">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg></span>
          <h2 id="dates-heading">Fechas y auditoría</h2>
        </div>
        <dl className={styles.grid}>
          <div>
            <dt>Agregado al catálogo</dt>
            <dd>{formatUtcDate(product.dateAdded)}</dd>
          </div>
          <div>
            <dt>Actualización de origen</dt>
            <dd>{formatUtcDate(product.updatedDate)}</dd>
          </div>
          <div>
            <dt>Agregado por</dt>
            <dd>{product.addedBy || "No informado"}</dd>
          </div>
          <div>
            <dt>Modificado por</dt>
            <dd>{product.modifiedBy || "No informado"}</dd>
          </div>
          <div>
            <dt>Creado en el sistema</dt>
            <dd>{formatUtcDate(product.createdAt)}</dd>
          </div>
          <div>
            <dt>Último cambio en el sistema</dt>
            <dd>{formatUtcDate(product.updatedAt)}</dd>
          </div>
        </dl>
      </section>

      <section className={`${styles.section} ${styles.systemSection}`} aria-labelledby="system-heading">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" /></svg></span>
          <h2 id="system-heading">Datos del registro</h2>
        </div>
        <dl className={styles.grid}>
          <div><dt>Registro de origen</dt><dd>{product.sourceId ?? "No informado"}</dd></div>
          <div><dt>Identificador</dt><dd className={styles.monospace}>{product.id}</dd></div>
        </dl>
      </section>
      </div>
    </article>
  );
}
