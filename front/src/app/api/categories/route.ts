import { NextResponse } from "next/server";
import { backendErrorResponse, readBearerToken, requestBackend } from "@/lib/api/server";
import type { Category } from "@/lib/api/types";

export async function GET(request: Request) {
  const accessToken = readBearerToken(request);
  if (!accessToken) return NextResponse.json({ message: "Inicia sesión para continuar." }, { status: 401 });
  try {
    const categories = await requestBackend<Category[]>("categories", { accessToken });
    return NextResponse.json(categories, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return backendErrorResponse(error); }
}
