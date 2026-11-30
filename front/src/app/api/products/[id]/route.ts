import { NextResponse } from "next/server";
import {
  backendErrorResponse,
  readBearerToken,
  requestBackend,
} from "@/lib/api/server";
import type { Product } from "@/lib/api/types";

export async function GET(
  request: Request,
  context: RouteContext<"/api/products/[id]">,
) {
  const accessToken = readBearerToken(request);
  if (!accessToken) {
    return NextResponse.json(
      { message: "Inicia sesión para consultar el catálogo." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!id.trim()) {
    return NextResponse.json(
      { message: "El identificador del producto no es válido." },
      { status: 400 },
    );
  }

  try {
    const product = await requestBackend<Product>(
      `products/${encodeURIComponent(id)}`,
      { accessToken },
    );
    return NextResponse.json(product, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function PUT(request: Request, context: RouteContext<"/api/products/[id]">) {
  const accessToken = readBearerToken(request);
  if (!accessToken) return NextResponse.json({ message: "Inicia sesión para continuar." }, { status: 401 });
  const { id } = await context.params;
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return NextResponse.json({ message: "El formulario no contiene JSON válido." }, { status: 400 }); }
  if (!input || typeof input !== "object" || Array.isArray(input)) return NextResponse.json({ message: "El formulario no es válido." }, { status: 400 });
  try {
    const product = await requestBackend<Product>(`products/${encodeURIComponent(id)}`, { method: "PUT", accessToken, body: { ...input, token: accessToken } });
    return NextResponse.json(product, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return backendErrorResponse(error); }
}

export async function DELETE(request: Request, context: RouteContext<"/api/products/[id]">) {
  const accessToken = readBearerToken(request);
  if (!accessToken) return NextResponse.json({ message: "Inicia sesión para continuar." }, { status: 401 });
  const { id } = await context.params;
  try {
    const result = await requestBackend<unknown>(`products/${encodeURIComponent(id)}`, { method: "DELETE", accessToken, body: { token: accessToken } });
    return NextResponse.json(result);
  } catch (error) { return backendErrorResponse(error); }
}
