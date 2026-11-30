# Contrato de interfaz Front / servicios

Este contrato describe el límite de interacción del Front. Las rutas `/api/...` son endpoints internos del Front para el navegador; cada Route Handler llama al backend NestJS existente y conserva el contrato upstream indicado.

## Reglas comunes

- URL upstream: `BACKEND_URL` configurada en `front/.env` (por ejemplo `http://localhost:3000`).
- Secreto de ejercicio: `JWT_SECRET` configurado en el entorno servidor del Front. Cada solicitud upstream lleva `X-Jwt-Secret`. No usar prefijo `NEXT_PUBLIC_`; no registrar secreto, contraseñas, tokens ni URLs de login.
- El navegador envía el access token al BFF en `Authorization: Bearer <accessToken>`. El BFF lo reenvía en lecturas y lo convierte a `body.token` para métodos de escritura de Nest.
- Métodos internos que mutan datos validan entrada y no aceptan destinos upstream, headers arbitrarios ni rutas libres de parte del cliente.
- Los valores de respuesta de Nest se pasan en forma JSON compatible, sin perder UPC como cadena ni cambiar timestamps UTC. El BFF traduce falta de conectividad upstream a error de servicio disponible para reintento (502); no expone stack traces.
- Los Route Handlers de `GET` no se cachean. No hay revalidación de catálogos privados entre usuarios.

## Contratos del navegador con el Front

| Operación | Entrada del navegador | Salida correcta | Llamada del BFF a Nest |
|---|---|---|---|
| Login `POST /api/auth/login` | JSON `{ username, password }` | `200 { accessToken }` | `GET /auth/login?username=...&password=...` con `X-Jwt-Secret`; backend devuelve `{ accessToken }`. |
| Listar `GET /api/products?page=1&pageSize=5` | Header Bearer; query opcional | `200 ProductPage` con `items`, `page`, `pageSize`, `total` y `totalPages` | `GET /products?page=1&pageSize=5`, secret y bearer. Por defecto `page=1`, `pageSize=5`; máximo `pageSize=100`. UI permite 5, 10, 25 o 50. |
| Detalle `GET /api/products/:id` | Header Bearer | `200 Product` | `GET /products/:id`, secret y bearer. |
| Categorías `GET /api/categories` | Header Bearer | `200 Category[]` | `GET /categories`, secret y bearer. |
| Subcategorías `GET /api/categories/:code/subcategories` | Header Bearer | `200 Subcategory[]` | `GET /categories/:code/subcategories`, secret y bearer. |
| Crear `POST /api/products` | Header Bearer y JSON de escritura sin token | `201 Product` | `POST /products`; el BFF añade `body.token` y secret. |
| Actualizar `PUT /api/products/:id` | Header Bearer y JSON de escritura sin token | `200 Product` | `PUT /products/:id`; el BFF añade `body.token` y secret. |
| Eliminar `DELETE /api/products/:id` | Header Bearer | `200 { message }` | `DELETE /products/:id` con `{ token }` y secret. |

El browser no usa `GET /products/:id/delete`: es una ruta heredada no apta para enviar el token en cuerpo desde navegador. `PATCH` no se expone al UI mientras el formulario envía un producto completo; puede añadirse si una historia futura necesita actualización parcial.

## Modelos JSON

```ts
type Product = {
  id: string;
  upcCode: string; // 12 dígitos, incluidos ceros iniciales
  upcProvisional: boolean;
  upcDescription: string;
  category: { code: string; name: string };
  subcategory: { code: string; name: string };
  sourceId: number | null;
  dateAdded: string; // UTC ISO 8601
  updatedDate: string; // UTC ISO 8601
  addedBy: string | null;
  modifiedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

type ProductPage = { items: Product[]; page: number; pageSize: number; total: number; totalPages: number };

type ProductWrite = {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy?: string | null;
  modifiedBy?: string | null;
};

type Category = { id: string; code: string; name: string };
type Subcategory = { id: string; code: string; name: string; categoryCode: string };
```

## Errores

| Estado upstream | Significado en UI | Respuesta BFF |
|---|---|---|
| 400 | Datos o clasificación inválida | 400 con error de campo/mensaje seguro; conservar formulario. |
| 401 | Credenciales o sesión no válida | Login: mensaje de credenciales; consulta/mutación: borrar sesión local y dirigir a login. |
| 403 | Rol sin permiso | 403 con mensaje de acción no autorizada; no asumir que ocultar botón basta. |
| 404 | Producto no disponible | 404 con opción de volver al listado. |
| 409 | UPC duplicado | 409 con mensaje de conflicto, conservar formulario. |
| Error de red/5xx | Backend temporalmente inaccesible | 502/error de servicio con reintento; sin detalle interno. |

## Vistas y permisos

| Ruta UI | Usuario | Contenido/acciones |
|---|---|---|
| `/` | Cualquiera | Envía a `/products` si hay sesión y a `/login` si no la hay. |
| `/login` | Anónimo | Formulario de login; credenciales nunca se persisten. |
| `/products` | admin, manager | Tabla/lista y estado vacío/error; admin ve alta y edición/eliminación contextual, manager solo lectura. |
| `/products/[id]` | admin, manager | Detalle, clasificación y auditoría; admin dispone de edición/eliminación. |
| `/products/new` | admin | Formulario de alta. |
| `/products/[id]/edit` | admin | Formulario prellenado de edición. |

El rol extraído del JWT solo controla presentación y navegación. Cada petición de escritura sigue autenticada y autorizada por NestJS.
