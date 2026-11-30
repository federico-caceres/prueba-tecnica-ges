"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AdminRoute } from "@/components/auth/admin-route";
import { ProductForm } from "@/components/products/product-form";
import { useAuth } from "@/components/auth/auth-provider";
import { apiRequest, FrontendApiError } from "@/lib/api/client";
import type { Product } from "@/lib/api/types";
import { Feedback } from "@/components/ui/feedback";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>(); const { session, signOut } = useAuth(); const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null); const [error, setError] = useState("");
  useEffect(() => { let active = true; apiRequest<Product>(`/api/products/${encodeURIComponent(id)}`, { accessToken: session?.accessToken }).then(p => { if (active) setProduct(p); }).catch((e: unknown) => { if (!active) return; if (e instanceof FrontendApiError && e.status === 401) { signOut(); router.replace("/login"); } else setError(e instanceof Error ? e.message : "No se pudo cargar el producto."); }); return () => { active = false; }; }, [id, session?.accessToken, signOut, router]);
  return <AdminRoute>{product ? <ProductForm mode="edit" product={product} /> : error ? <Feedback>{error}</Feedback> : <p role="status">Cargando producto…</p>}</AdminRoute>;
}
