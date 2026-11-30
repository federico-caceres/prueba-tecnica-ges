import { NextResponse } from "next/server";
import {
  backendErrorResponse,
  readBearerToken,
  requestBackend,
} from "@/lib/api/server";
import type { Product, ProductPage } from "@/lib/api/types";

export async function GET(request: Request) {
  const accessToken = readBearerToken(request);
  if (!accessToken) {
    return NextResponse.json(
      { message: "Inicia sesión para consultar el catálogo." },
      { status: 401 },
    );
  }

  try {
    const incoming = new URL(request.url).searchParams;
    const page = incoming.get("page") ?? "1";
    const pageSize = incoming.get("pageSize") ?? "5";
    if (!/^\d+$/.test(page) || Number(page) < 1 || !/^\d+$/.test(pageSize) || Number(pageSize) < 1 || Number(pageSize) > 100) {
      return NextResponse.json({ message: "La página o el tamaño solicitado no es válido." }, { status: 400 });
    }
    const products = await requestBackend<ProductPage>(`products?page=${page}&pageSize=${pageSize}`, { accessToken });
    return NextResponse.json(products, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const accessToken = readBearerToken(request);
  if (!accessToken) return NextResponse.json({ message: "Inicia sesión para continuar." }, { status: 401 });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return NextResponse.json({ message: "El formulario no contiene JSON válido." }, { status: 400 }); }
  if (!input || typeof input !== "object" || Array.isArray(input)) return NextResponse.json({ message: "El formulario no es válido." }, { status: 400 });
  try {
    const product = await requestBackend<Product>("products", { method: "POST", accessToken, body: { ...input, token: accessToken } });
    return NextResponse.json(product, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return backendErrorResponse(error); }
}
