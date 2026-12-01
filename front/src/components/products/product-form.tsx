"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Category, Product, Subcategory } from "@/lib/api/types";
import { apiRequest, FrontendApiError } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-provider";
import { Feedback } from "@/components/ui/feedback";
import styles from "./product-form.module.css";
import { useToast } from "@/components/ui/toast";
import { fromUtcDateTimeLocal, toUtcDateTimeLocal } from "@/lib/products/utc-datetime.mjs";

const PRODUCT_DESCRIPTION_MAX_LENGTH = 500;
type Fields = {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
};
type FieldErrors = Partial<Record<keyof Fields, string>>;
type UpcCheck = {
  code: string;
  status: "checking" | "available" | "duplicate" | "error";
};

const initial = (product?: Product): Fields => ({
  upcCode: product?.upcCode ?? "",
  upcDescription: product?.upcDescription ?? "",
  categoryCode: product?.category.code ?? "",
  subCategoryCode: product?.subcategory.code ?? "",
  dateAdded: toUtcDateTimeLocal(product?.dateAdded),
});

export function ProductForm({ mode, product }: { mode: "create" | "edit"; product?: Product }) {
  const { session, signOut } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [fields, setFields] = useState(() => initial(product));
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [categoriesError, setCategoriesError] = useState(false);
  const [subcategoriesError, setSubcategoriesError] = useState(false);
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(() => Boolean(product?.category.code));
  const subcategoryRequestId = useRef(0);
  const upcRequestId = useRef(0);
  const [upcCheck, setUpcCheck] = useState<UpcCheck | null>(() =>
    product ? { code: product.upcCode, status: "available" } : null,
  );
  const upcDigits = fields.upcCode.length;

  function updateField<K extends keyof Fields>(field: K, value: Fields[K]) {
    setFields((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    if (!categoriesError && !subcategoriesError) setError("");
  }

  async function checkUpc(code: string) {
    const requestId = ++upcRequestId.current;
    if (!/^\d{12}$/.test(code)) {
      setUpcCheck(null);
      setFieldErrors((current) => ({ ...current, upcCode: undefined }));
      return;
    }

    setUpcCheck({ code, status: "checking" });
    try {
      const query = new URLSearchParams({ upcCode: code });
      if (product?.id) query.set("excludeProductId", product.id);
      const result = await apiRequest<{ available: boolean }>(
        `/api/products/upc-availability?${query.toString()}`,
        { accessToken: session?.accessToken },
      );
      if (upcRequestId.current !== requestId) return;
      setUpcCheck({ code, status: result.available ? "available" : "duplicate" });
      setFieldErrors((current) => ({
        ...current,
        upcCode: result.available ? undefined : "Este UPC ya existe en el catálogo.",
      }));
    } catch (checkError) {
      if (upcRequestId.current !== requestId) return;
      if (checkError instanceof FrontendApiError && checkError.status === 401) {
        signOut();
        router.replace("/login");
      } else {
        setUpcCheck({ code, status: "error" });
        setFieldErrors((current) => ({ ...current, upcCode: undefined }));
      }
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest<Category[]>("/api/categories", { accessToken: session?.accessToken })
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        if (loadError instanceof FrontendApiError && loadError.status === 401) {
          signOut();
          router.replace("/login");
        } else {
          setCategoriesError(true);
          setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las categorías.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session?.accessToken, optionsAttempt, router, signOut]);

  useEffect(() => {
    const categoryCode = fields.categoryCode;
    const requestId = ++subcategoryRequestId.current;
    if (!categoryCode || !session?.accessToken) {
      return () => {
        if (subcategoryRequestId.current === requestId) subcategoryRequestId.current += 1;
      };
    }

    apiRequest<Subcategory[]>(
      `/api/categories/${encodeURIComponent(categoryCode)}/subcategories`,
      { accessToken: session.accessToken },
    )
      .then((data) => {
        if (subcategoryRequestId.current === requestId) setSubcategories(data);
      })
      .catch((loadError: unknown) => {
        if (subcategoryRequestId.current !== requestId) return;
        if (loadError instanceof FrontendApiError && loadError.status === 401) {
          signOut();
          router.replace("/login");
        } else {
          setSubcategoriesError(true);
          setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las subcategorías.");
        }
      })
      .finally(() => {
        if (subcategoryRequestId.current === requestId) setSubcategoriesLoading(false);
      });
    return () => {
      if (subcategoryRequestId.current === requestId) subcategoryRequestId.current += 1;
    };
  }, [session?.accessToken, fields.categoryCode, optionsAttempt, router, signOut]);

  function changeCategory(categoryCode: string) {
    subcategoryRequestId.current += 1;
    setFields((current) => ({ ...current, categoryCode, subCategoryCode: "" }));
    setFieldErrors((current) => ({ ...current, categoryCode: undefined, subCategoryCode: undefined }));
    setSubcategories([]);
    setSubcategoriesLoading(Boolean(categoryCode));
    setSubcategoriesError(false);
    setError("");
  }

  function validateFields(): FieldErrors {
    const nextErrors: FieldErrors = {};
    if (!/^\d{12}$/.test(fields.upcCode)) {
      nextErrors.upcCode = "Ingresa un UPC de exactamente 12 dígitos.";
    } else if (upcCheck?.code === fields.upcCode && upcCheck.status === "duplicate") {
      nextErrors.upcCode = "Este UPC ya existe en el catálogo.";
    }

    const description = fields.upcDescription.trim();
    if (!description) nextErrors.upcDescription = "La descripción es obligatoria.";
    else if (description.length > PRODUCT_DESCRIPTION_MAX_LENGTH) {
      nextErrors.upcDescription = `La descripción no puede superar ${PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres.`;
    }

    if (!fields.categoryCode) nextErrors.categoryCode = "Selecciona una categoría.";
    if (!subcategories.some((item) => item.code === fields.subCategoryCode && item.categoryCode === fields.categoryCode)) {
      nextErrors.subCategoryCode = "Selecciona una subcategoría de la categoría elegida.";
    }
    if (!fields.dateAdded || !Number.isFinite(Date.parse(`${fields.dateAdded}:00Z`))) {
      nextErrors.dateAdded = "Ingresa una fecha y hora UTC válidas.";
    }
    return nextErrors;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const nextErrors = validateFields();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    if (subcategoriesLoading || subcategoriesError) {
      setError("Espera a que se carguen las subcategorías e inténtalo de nuevo.");
      return;
    }
    if (upcCheck?.code === fields.upcCode && upcCheck.status === "checking") {
      setError("Espera a que termine la comprobación del UPC.");
      return;
    }

    setSaving(true);
    const dateAdded = fromUtcDateTimeLocal(fields.dateAdded);
    const payload = {
      upcCode: fields.upcCode.trim(),
      upcDescription: fields.upcDescription.trim(),
      categoryCode: fields.categoryCode,
      subCategoryCode: fields.subCategoryCode,
      dateAdded,
      updatedDate: mode === "edit" ? product?.updatedDate ?? dateAdded : new Date().toISOString(),
      addedBy: mode === "edit" ? product?.addedBy ?? null : session?.email ?? null,
      modifiedBy: mode === "edit" ? session?.email ?? null : null,
    };

    try {
      await apiRequest(mode === "create" ? "/api/products" : `/api/products/${encodeURIComponent(product!.id)}`, {
        method: mode === "create" ? "POST" : "PUT",
        accessToken: session?.accessToken,
        body: payload,
      });
      showToast("success", mode === "create" ? "Producto creado correctamente." : "Producto actualizado correctamente.");
      router.push("/products");
      router.refresh();
    } catch (saveError) {
      const message = saveError instanceof FrontendApiError && saveError.status === 403
        ? "Tu sesión no tiene permiso para realizar este cambio."
        : saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar el producto.";
      if (saveError instanceof FrontendApiError && saveError.status === 409) {
        setFieldErrors((current) => ({ ...current, upcCode: "Este UPC ya existe en el catálogo." }));
      }
      setError(message);
      showToast("error", message);
      if (saveError instanceof FrontendApiError && saveError.status === 401) {
        signOut();
        router.replace("/login");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p role="status">Cargando clasificaciones…</p>;

  const fieldError = (name: keyof Fields) => fieldErrors[name]
    ? <span className={styles.fieldError} id={`product-${name}-error`} role="alert">{fieldErrors[name]}</span>
    : null;
  const invalidProps = (name: keyof Fields) => ({
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? `product-${name}-error` : undefined,
  });

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h1>{mode === "create" ? "Nuevo producto" : "Editar producto"}</h1>
      {error ? (
        <Feedback>
          {error}
          {categoriesError || subcategoriesError ? (
            <div>
              <button type="button" onClick={() => {
                setError("");
                setCategoriesError(false);
                setSubcategoriesError(false);
                setLoading(true);
                setSubcategoriesLoading(Boolean(fields.categoryCode));
                setOptionsAttempt((value) => value + 1);
              }}>
                Reintentar carga de clasificaciones
              </button>
            </div>
          ) : null}
        </Feedback>
      ) : null}

      <fieldset className={styles.fields} disabled={saving}>
        <div className={styles.field}>
          <div className={styles.fieldHeading}>
            <label htmlFor="product-upc">UPC (12 dígitos)</label>
            <span className={styles.digitCount}>{upcDigits}/12</span>
          </div>
          <input
            id="product-upc"
            required
            inputMode="numeric"
            pattern="[0-9]{12}"
            maxLength={12}
            value={fields.upcCode}
            onChange={(event) => {
              const code = event.target.value.replace(/\D/g, "").slice(0, 12);
              updateField("upcCode", code);
              void checkUpc(code);
            }}
            aria-describedby={`product-upc-progress product-upc-status${fieldErrors.upcCode ? " product-upcCode-error" : ""}`}
            aria-invalid={Boolean(fieldErrors.upcCode || upcCheck?.status === "duplicate")}
          />
          <div className={styles.progressTrack} id="product-upc-progress" role="progressbar" aria-label="Progreso del código UPC" aria-valuemin={0} aria-valuemax={12} aria-valuenow={upcDigits} aria-valuetext={`${upcDigits} de 12 dígitos`}>
            <span className={styles.progressValue} style={{ width: `${(upcDigits / 12) * 100}%` }} />
          </div>
          <div id="product-upc-status" role="status" aria-live="polite">
            {upcCheck?.status === "checking" ? "Comprobando disponibilidad del UPC…" : null}
            {upcCheck?.status === "available" ? "UPC disponible." : null}
            {upcCheck?.status === "error" ? <>No se pudo comprobar ahora. Puedes guardar y el servidor validará el UPC. <button type="button" onClick={() => void checkUpc(fields.upcCode)}>Reintentar</button></> : null}
          </div>
          {fieldError("upcCode")}
        </div>

        <div className={styles.field}>
          <label htmlFor="product-description">Descripción</label>
          <textarea
            id="product-description"
            required
            maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
            rows={3}
            value={fields.upcDescription}
            onChange={(event) => updateField("upcDescription", event.target.value)}
            {...invalidProps("upcDescription")}
          />
          <span className={styles.helpText}>{fields.upcDescription.length}/{PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres</span>
          {fieldError("upcDescription")}
        </div>

        <div className={styles.field}>
          <label htmlFor="product-category">Categoría</label>
          <select id="product-category" required disabled={loading || categoriesError} value={fields.categoryCode} onChange={(event) => changeCategory(event.target.value)} {...invalidProps("categoryCode")}>
            <option value="">Selecciona una categoría</option>
            {categories.map((category) => <option key={category.code} value={category.code}>{category.name}</option>)}
          </select>
          {fieldError("categoryCode")}
        </div>

        <div className={styles.field}>
          <label htmlFor="product-subcategory">Subcategoría</label>
          <select id="product-subcategory" required disabled={!fields.categoryCode || subcategoriesLoading || subcategoriesError || subcategories.length === 0} value={fields.subCategoryCode} onChange={(event) => updateField("subCategoryCode", event.target.value)} {...invalidProps("subCategoryCode")}>
            <option value="">Selecciona una subcategoría</option>
            {subcategories.map((subcategory) => <option key={subcategory.code} value={subcategory.code}>{subcategory.name}</option>)}
          </select>
          {subcategoriesLoading ? <span role="status">Cargando subcategorías…</span> : null}
          {!subcategoriesLoading && fields.categoryCode && !subcategoriesError && subcategories.length === 0 ? <span role="status">Esta categoría no tiene subcategorías disponibles.</span> : null}
          {fieldError("subCategoryCode")}
        </div>

        <div className={styles.field}>
          <label htmlFor="product-date-added">Fecha y hora de alta (UTC)</label>
          <input id="product-date-added" required type="datetime-local" value={fields.dateAdded} onChange={(event: ChangeEvent<HTMLInputElement>) => updateField("dateAdded", event.target.value)} {...invalidProps("dateAdded")} />
          <span className={styles.helpText}>La hora indicada se interpreta como UTC.</span>
          {fieldError("dateAdded")}
        </div>

        <div className={styles.actions}>
          <button type="submit" disabled={saving || loading || categoriesError || subcategoriesLoading || subcategoriesError || upcCheck?.status === "checking"}>
            {saving ? (mode === "edit" ? "Actualizando…" : "Creando…") : mode === "edit" ? "Actualizar producto" : "Crear producto"}
          </button>
          <button type="button" className={styles.secondary} onClick={() => router.push("/products")}>Cancelar</button>
        </div>
      </fieldset>
    </form>
  );
}
