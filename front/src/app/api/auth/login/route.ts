import { NextResponse } from "next/server";
import {
  BackendApiError,
  backendErrorResponse,
  requestBackend,
} from "@/lib/api/server";
import type { LoginResponse } from "@/lib/auth/types";

interface LoginRequest {
  username?: unknown;
  password?: unknown;
}

export async function POST(request: Request) {
  let input: LoginRequest;
  try {
    input = (await request.json()) as LoginRequest;
  } catch {
    return NextResponse.json(
      { message: "Completa el usuario y la contraseña." },
      { status: 400 },
    );
  }

  if (
    typeof input.username !== "string" ||
    typeof input.password !== "string" ||
    !input.username.trim() ||
    !input.password
  ) {
    return NextResponse.json(
      { message: "Completa el usuario y la contraseña." },
      { status: 400 },
    );
  }

  const query = new URLSearchParams({
    username: input.username.trim(),
    password: input.password,
  });

  try {
    const result = await requestBackend<LoginResponse>(
      `auth/login?${query.toString()}`,
    );
    if (typeof result?.accessToken !== "string" || !result.accessToken) {
      return NextResponse.json(
        { message: "No se pudo iniciar sesión." },
        { status: 502 },
      );
    }
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) {
      const message = error.message === "El usuario no existe."
        ? "No encontramos una cuenta con ese correo electrónico."
        : error.message === "La contraseña es incorrecta."
          ? "La contraseña es incorrecta. Revísala e inténtalo de nuevo."
          : "No se pudo iniciar sesión. Verifica tus datos e inténtalo de nuevo.";
      return NextResponse.json(
        { message },
        { status: 401 },
      );
    }
    return backendErrorResponse(error);
  }
}
