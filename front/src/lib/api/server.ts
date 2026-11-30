import "server-only";

type BackendMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface BackendRequestOptions {
  method?: BackendMethod;
  accessToken?: string;
  body?: unknown;
}

export class BackendApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BackendApiError";
  }
}

export class BackendConfigurationError extends Error {
  constructor() {
    super("La configuración del servicio backend está incompleta.");
    this.name = "BackendConfigurationError";
  }
}

function getBackendConfiguration() {
  const backendUrl = process.env.BACKEND_URL?.trim();
  const jwtSecret = process.env.JWT_SECRET?.trim();

  if (!backendUrl || !jwtSecret) {
    throw new BackendConfigurationError();
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(backendUrl);
  } catch {
    throw new BackendConfigurationError();
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new BackendConfigurationError();
  }

  return { backendUrl: parsedUrl, jwtSecret };
}

function readPublicMessage(payload: unknown): string {
  if (!payload || typeof payload !== "object" || !("message" in payload)) {
    return "La solicitud no pudo completarse.";
  }

  const message = payload.message;
  if (typeof message === "string") return message.slice(0, 300);
  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === "string")
      .join(" ")
      .slice(0, 300);
  }

  return "La solicitud no pudo completarse.";
}

export async function requestBackend<T>(
  path: string,
  options: BackendRequestOptions = {},
): Promise<T> {
  const { backendUrl, jwtSecret } = getBackendConfiguration();

  if (path.startsWith("/") || path.includes("://")) {
    throw new Error("La ruta backend debe ser relativa y controlada por el servidor.");
  }

  const basePath = backendUrl.pathname.endsWith("/")
    ? backendUrl.pathname
    : `${backendUrl.pathname}/`;
  backendUrl.pathname = basePath;
  const url = new URL(path, backendUrl);
  const headers = new Headers({ "X-Jwt-Secret": jwtSecret });

  if (options.accessToken) {
    headers.set("Authorization", `Bearer ${options.accessToken}`);
  }
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
    });
  } catch {
    throw new BackendApiError(502, "No se pudo conectar con el servicio backend.");
  }

  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new BackendApiError(response.status, readPublicMessage(payload));
  }

  return payload as T;
}

export function backendErrorResponse(error: unknown): Response {
  if (error instanceof BackendConfigurationError) {
    return Response.json(
      { message: "El servicio backend no está configurado en el Front." },
      { status: 503 },
    );
  }

  if (error instanceof BackendApiError) {
    if (error.status >= 500) {
      return Response.json(
        { message: "No se pudo conectar con el servicio backend." },
        { status: 502 },
      );
    }
    return Response.json({ message: error.message }, { status: error.status });
  }

  return Response.json(
    { message: "No se pudo conectar con el servicio backend." },
    { status: 502 },
  );
}

export function readBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}
