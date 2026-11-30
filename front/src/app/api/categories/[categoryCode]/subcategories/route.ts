import { NextResponse } from "next/server";
import { backendErrorResponse, readBearerToken, requestBackend } from "@/lib/api/server";
import type { Subcategory } from "@/lib/api/types";

export async function GET(request: Request, context: RouteContext<"/api/categories/[categoryCode]/subcategories">) {
  const accessToken = readBearerToken(request);
  if (!accessToken) return NextResponse.json({ message: "Inicia sesión para continuar." }, { status: 401 });
  const { categoryCode } = await context.params;
  try {
    const items = await requestBackend<Subcategory[]>(`categories/${encodeURIComponent(categoryCode)}/subcategories`, { accessToken });
    return NextResponse.json(items, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return backendErrorResponse(error); }
}
