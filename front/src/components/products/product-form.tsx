"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Category, Product, ProductPage, Subcategory } from "@/lib/api/types";
import { apiRequest, FrontendApiError } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-provider";
import { Feedback } from "@/components/ui/feedback";
import styles from "./product-form.module.css";
import { useToast } from "@/components/ui/toast";

type Fields = { upcCode: string; upcDescription: string; categoryCode: string; subCategoryCode: string; dateAdded: string };
const localUtc = (value?: string) => value ? new Date(value).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16);
const initial = (product?: Product): Fields => ({ upcCode: product?.upcCode ?? "", upcDescription: product?.upcDescription ?? "", categoryCode: product?.category.code ?? "", subCategoryCode: product?.subcategory.code ?? "", dateAdded: localUtc(product?.dateAdded) });

export function ProductForm({ mode, product }: { mode: "create" | "edit"; product?: Product }) {
  const { session, signOut } = useAuth(); const router = useRouter();
  const { showToast } = useToast();
  const [fields, setFields] = useState(() => initial(product)); const [categories, setCategories] = useState<Category[]>([]); const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [categoriesError, setCategoriesError] = useState(false);
  const [subcategoriesError, setSubcategoriesError] = useState(false);
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(() => Boolean(product?.category.code));
  const subcategoryRequestId = useRef(0);
  const upcRequestId = useRef(0);
  const [upcCheck, setUpcCheck] = useState<{ code: string; status: "checking" | "available" | "duplicate" | "error" } | null>(() => product ? { code: product.upcCode, status: "available" } : null);
  const upcDigits = fields.upcCode.length;
  async function checkUpc(code: string) {
    const requestId = ++upcRequestId.current;
    if (!/^\d{12}$/.test(code)) { setUpcCheck(null); return; }
    setUpcCheck({ code, status: "checking" });
    try {
      let page = 1;
      let totalPages = 1;
      let duplicate = false;
      do {
        const result = await apiRequest<ProductPage>(`/api/products?page=${page}&pageSize=100`, { accessToken: session?.accessToken });
        if (upcRequestId.current !== requestId) return;
        duplicate ||= result.items.some((item) => item.upcCode === code && item.id !== product?.id);
        totalPages = result.totalPages;
        page += 1;
      } while (!duplicate && page <= totalPages);
      setUpcCheck({ code, status: duplicate ? "duplicate" : "available" });
    } catch (e) {
      if (upcRequestId.current !== requestId) return;
      if (e instanceof FrontendApiError && e.status === 401) { signOut(); router.replace("/login"); }
      else setUpcCheck({ code, status: "error" });
    }
  }
  useEffect(() => {
    let active = true;
    apiRequest<Category[]>("/api/categories", { accessToken: session?.accessToken }).then((data) => {
      if (!active) return; setCategories(data);
    }).catch((e: unknown) => { if (!active) return; if (e instanceof FrontendApiError && e.status === 401) { signOut(); router.replace("/login"); } else { setCategoriesError(true); setError(e instanceof Error ? e.message : "No se pudieron cargar las categorías."); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session?.accessToken, optionsAttempt, router, signOut]);
  useEffect(() => {
    const categoryCode = fields.categoryCode;
    const requestId = ++subcategoryRequestId.current;
    if (!categoryCode || !session?.accessToken) {
      return () => { if (subcategoryRequestId.current === requestId) subcategoryRequestId.current += 1; };
    }

    apiRequest<Subcategory[]>(`/api/categories/${encodeURIComponent(categoryCode)}/subcategories`, { accessToken: session.accessToken })
      .then((data) => { if (subcategoryRequestId.current === requestId) setSubcategories(data); })
      .catch((e: unknown) => {
        if (subcategoryRequestId.current !== requestId) return;
        if (e instanceof FrontendApiError && e.status === 401) { signOut(); router.replace("/login"); }
        else { setSubcategoriesError(true); setError(e instanceof Error ? e.message : "No se pudieron cargar las subcategorías."); }
      })
      .finally(() => { if (subcategoryRequestId.current === requestId) setSubcategoriesLoading(false); });
    return () => { if (subcategoryRequestId.current === requestId) subcategoryRequestId.current += 1; };
  }, [session?.accessToken, fields.categoryCode, optionsAttempt, router, signOut]);
  function changeCategory(categoryCode: string) {
    subcategoryRequestId.current += 1;
    setFields((current) => ({ ...current, categoryCode, subCategoryCode: "" }));
    setSubcategories([]); setSubcategoriesLoading(Boolean(categoryCode)); setSubcategoriesError(false); setError("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    if (upcCheck?.code !== fields.upcCode || upcCheck.status !== "available") {
      setError("Verifica que el código UPC esté disponible antes de guardar."); setSaving(false); return;
    }
    if (subcategoriesLoading || subcategoriesError || !subcategories.some((item) => item.code === fields.subCategoryCode && item.categoryCode === fields.categoryCode)) {
      setError("Selecciona una subcategoría disponible para la categoría elegida."); setSaving(false); return;
    }
    const toUtc = (value: string) => new Date(`${value}:00Z`).toISOString();
    const dateAdded = toUtc(fields.dateAdded);
    const payload = { upcCode: fields.upcCode.trim(), upcDescription: fields.upcDescription.trim(), categoryCode: fields.categoryCode, subCategoryCode: fields.subCategoryCode, dateAdded, updatedDate: mode === "edit" ? product?.updatedDate ?? dateAdded : new Date().toISOString(), addedBy: mode === "edit" ? product?.addedBy ?? null : session?.email ?? null, modifiedBy: mode === "edit" ? session?.email ?? null : null };
    try { await apiRequest(mode === "create" ? "/api/products" : `/api/products/${encodeURIComponent(product!.id)}`, { method: mode === "create" ? "POST" : "PUT", accessToken: session?.accessToken, body: payload }); showToast("success", mode === "create" ? "Producto creado correctamente." : "Producto actualizado correctamente."); router.push("/products"); router.refresh(); }
    catch (e) { const message = e instanceof FrontendApiError && e.status === 403 ? "Tu sesión no tiene permiso para realizar este cambio." : e instanceof Error ? e.message : "No se pudo guardar el producto."; setError(message); showToast("error", message); if (e instanceof FrontendApiError && e.status === 401) { signOut(); router.replace("/login"); } }
    finally { setSaving(false); }
  }
  if (loading) return <p role="status">Cargando clasificaciones…</p>;
  return <form className={styles.form} onSubmit={submit}>
    <h1>{mode === "create" ? "Nuevo producto" : "Editar producto"}</h1>
    {error ? <Feedback>{error}{categoriesError || subcategoriesError ? <div><button type="button" onClick={() => { setError(""); setCategoriesError(false); setSubcategoriesError(false); setLoading(true); setSubcategoriesLoading(Boolean(fields.categoryCode)); setOptionsAttempt(value => value + 1); }}>Reintentar carga de clasificaciones</button></div> : null}</Feedback> : null}
    <div className={styles.field}>
      <div className={styles.fieldHeading}><label htmlFor="product-upc">UPC (12 dígitos)</label><span className={styles.digitCount}>{upcDigits}/12</span></div>
      <input id="product-upc" required inputMode="numeric" pattern="[0-9]{12}" maxLength={12} value={fields.upcCode} onChange={e => { const code = e.target.value.replace(/\D/g, "").slice(0, 12); setFields(current => ({ ...current, upcCode: code })); void checkUpc(code); }} aria-describedby="product-upc-progress product-upc-status" aria-invalid={upcCheck?.status === "duplicate"} />
      <div className={styles.progressTrack} id="product-upc-progress" role="progressbar" aria-label="Progreso del código UPC" aria-valuemin={0} aria-valuemax={12} aria-valuenow={upcDigits} aria-valuetext={`${upcDigits} de 12 dígitos`}>
        <span className={styles.progressValue} style={{ width: `${(upcDigits / 12) * 100}%` }} />
      </div>
      <div id="product-upc-status" role="status" aria-live="polite">
        {upcCheck?.status === "checking" ? "Comprobando disponibilidad del UPC…" : null}
        {upcCheck?.status === "available" ? "UPC disponible." : null}
        {upcCheck?.status === "duplicate" ? "Este UPC ya existe en el catálogo." : null}
        {upcCheck?.status === "error" ? <>No se pudo comprobar el UPC. <button type="button" onClick={() => void checkUpc(fields.upcCode)}>Reintentar</button></> : null}
      </div>
    </div>
    <label>Descripción<input required maxLength={255} value={fields.upcDescription} onChange={e => setFields({ ...fields, upcDescription: e.target.value })} /></label>
    <label>Categoría<select required disabled={loading || categoriesError} value={fields.categoryCode} onChange={e => changeCategory(e.target.value)}><option value="">Selecciona una categoría</option>{categories.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
    <label>Subcategoría<select required disabled={!fields.categoryCode || subcategoriesLoading || subcategoriesError || subcategories.length === 0} value={fields.subCategoryCode} onChange={e => setFields({ ...fields, subCategoryCode: e.target.value })}><option value="">Selecciona una subcategoría</option>{subcategories.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select>
      {subcategoriesLoading ? <span role="status">Cargando subcategorías…</span> : null}
      {!subcategoriesLoading && fields.categoryCode && !subcategoriesError && subcategories.length === 0 ? <span role="status">Esta categoría no tiene subcategorías disponibles.</span> : null}
    </label>
    <label>Fecha de alta (UTC)<input required type="datetime-local" value={fields.dateAdded} onChange={e => setFields({ ...fields, dateAdded: e.target.value })} /></label>
    <div className={styles.actions}><button type="submit" disabled={saving || loading || categoriesError || subcategoriesLoading || subcategoriesError || upcCheck?.code !== fields.upcCode || upcCheck?.status !== "available" || !subcategories.some((item) => item.code === fields.subCategoryCode && item.categoryCode === fields.categoryCode)}>{saving ? (mode === "edit" ? "Actualizando…" : "Creando…") : mode === "edit" ? "Actualizar productos" : "Crear producto"}</button><button type="button" className={styles.secondary} onClick={() => router.push("/products")}>Cancelar</button></div>
  </form>;
}
