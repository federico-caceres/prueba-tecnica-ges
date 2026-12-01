import { NextResponse } from "next/server";
import {
  backendErrorResponse,
  readBearerToken,
  requestBackend,
} from "@/lib/api/server";

interface UpcAvailability {
  available: boolean;
}

export async function GET(request: Request) {
  const accessToken = readBearerToken(request);
  if (!accessToken) {
    return NextResponse.json(
      { message: "Inicia sesión para consultar el catálogo." },
      { status: 401 },
    );
  }

  const incoming = new URL(request.url).searchParams;
  const upcCode = incoming.get("upcCode") ?? "";
  const excludeProductId = incoming.get("excludeProductId");
  if (!/^\d{12}$/.test(upcCode)) {
    return NextResponse.json(
      { message: "El UPC debe contener exactamente 12 dígitos." },
      { status: 400 },
    );
  }

  const query = new URLSearchParams({ upcCode });
  if (excludeProductId) query.set("excludeProductId", excludeProductId);

  try {
    const result = await requestBackend<UpcAvailability>(
      `products/upc/availability?${query.toString()}`,
      { accessToken },
    );
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
