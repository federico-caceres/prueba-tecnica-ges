# Contrato HTTP: API del catálogo UPC

## Convenciones

- Base URL local: `http://localhost:3000`.
- Todas las peticiones, incluido login, envían `X-Jwt-Secret`.
- Productos y clasificaciones requieren token válido. Las consultas usan `Authorization: Bearer <accessToken>`; `POST`, `PUT`, `PATCH` y la ruta de borrado usan el campo `token` en el cuerpo JSON.
- Roles: `admin` puede leer y escribir; `manager` solo puede leer.
- Las fechas usan UTC ISO 8601. `upcCode` se transporta como texto de 12 dígitos.
- Listado paginado: `GET /products` acepta `page` (predeterminado 1) y `pageSize` (predeterminado 5, máximo 100); responde `{ items, page, pageSize, total, totalPages }`.
- OpenAPI debe reflejar este documento. Publicar la interfaz Swagger en `/docs`.

## Endpoints

| Método y ruta | Entrada | Acceso | Respuesta satisfactoria |
|---|---|---|---|
| `GET /auth/login?username=...&password=...` | Query: correo en `username`, contraseña en `password`; header `X-Jwt-Secret` | Público (excepto secreto requerido) | `200 { "accessToken": "<jwt>" }` |
| `GET /products?page=1&pageSize=5` | Header `Authorization: Bearer ...` y `X-Jwt-Secret`; query opcional | admin, manager | `200 { items, page, pageSize, total, totalPages }`; valores predeterminados page 1 y tamaño 5; tamaño máximo 100 |
| `GET /products/upc/availability?upcCode=012345678905&excludeProductId=<uuid>` | UPC de 12 dígitos; `excludeProductId` opcional para edición; headers de lectura | admin, manager | `200 { "available": true }`; `excludeProductId` no se cuenta como duplicado |
| `GET /products/:id` | UUID persistido en ruta; headers de lectura | admin, manager | `200` y objeto producto; `404` si no existe |
| `POST /products` | Producto de escritura y `token` en JSON; `X-Jwt-Secret` | admin | `201` y producto creado |
| `PUT /products/:id` | Producto completo y `token` en JSON; `X-Jwt-Secret` | admin | `200` y producto actualizado |
| `PATCH /products/:id` | El mismo contrato completo que PUT y `token` en JSON | admin | `200` y producto actualizado |
| `GET /products/:id/delete` | UUID y cuerpo JSON con `token`; `X-Jwt-Secret` | admin | `200 { "message": "Producto eliminado" }` |
| `DELETE /products/:id` | UUID y cuerpo JSON `{ "token": "..." }`; `X-Jwt-Secret` | admin | `200 { "message": "Producto eliminado" }`; alias compatible con navegador |
| `GET /categories` | Headers de lectura | admin, manager | `200` y arreglo de categorías |
| `GET /categories/:categoryCode/subcategories` | Código de categoría y headers de lectura | admin, manager | `200` y arreglo de sus subcategorías |

### Login y token

- Se localiza el usuario por correo (`username`). Si no existe, devolver 401 con mensaje que lo indique; contraseña no coincidente devuelve 401 con mensaje diferenciado.
- Firmar JWT con HS256, incluir `sub`, correo y rol; no añadir expiración.
- En cada ruta protegida verificar la firma únicamente con HS256 y el secreto proporcionado en esa solicitud mediante `X-Jwt-Secret`.
- Para compatibilidad con clientes web, usar `DELETE /products/:id` con token en body; mantener también la ruta GET de la prueba. Los navegadores no envían cuerpo en peticiones GET.
- Token ausente o inválido devuelve 401. Token válido con rol manager en operación de escritura devuelve 403.
- La API no registra URL/query del login, contraseña, token ni secreto.

### Producto de escritura

Ejemplo de cuerpo para `POST`, `PUT` o `PATCH` (además del token de transporte):

```json
{
  "token": "<accessToken>",
  "upcCode": "012345678905",
  "upcDescription": "Producto de ejemplo",
  "categoryCode": "BEV",
  "subCategoryCode": "WATER",
  "dateAdded": "2026-01-15T14:30:00Z",
  "updatedDate": "2026-01-15T14:30:00Z",
  "addedBy": "admin@prueba.local",
  "modifiedBy": "admin@prueba.local"
}
```

`upcCode`, descripción, categoría, subcategoría y ambas fechas deben validarse antes de guardar; `addedBy` y `modifiedBy` conservan los valores recibidos. El token no se persiste. Las rutas PUT y PATCH requieren el mismo conjunto de campos para evitar semánticas divergentes en esta prueba.

La descripción (`upcDescription`) es obligatoria y admite hasta 500 caracteres. El límite se valida en la API y se impone también en PostgreSQL.

### Producto de lectura

Forma representativa de un objeto devuelto:

```json
{
  "id": "<uuid>",
  "upcCode": "012345678905",
  "upcProvisional": false,
  "upcDescription": "Producto de ejemplo",
  "category": { "code": "BEV", "name": "BEV" },
  "subcategory": { "code": "WATER", "name": "WATER" },
  "sourceId": 42,
  "dateAdded": "2026-01-15T14:30:00.000Z",
  "updatedDate": "2026-01-15T14:30:00.000Z",
  "addedBy": "admin@prueba.local",
  "modifiedBy": "admin@prueba.local",
  "createdAt": "2026-11-30T18:00:00.000Z",
  "updatedAt": "2026-11-30T18:00:00.000Z"
}
```

La lista usa los mismos campos de negocio; puede omitir auditoría técnica `createdAt` y `updatedAt` si no se necesita en la tabla. El detalle incluye toda la información disponible. No devolver `token`, correo/contraseña del usuario ni secreto JWT.

## Formato de errores

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "La entrada no es válida",
  "details": ["upcCode debe contener 12 dígitos"]
}
```

| Código | Uso |
|---|---|
| 400 | Campos obligatorios, formato UPC/fecha o relación categoría-subcategoría inválida |
| 401 | Credenciales incorrectas, falta de token/secreto o JWT inválido |
| 403 | Usuario autenticado sin permiso para escribir |
| 404 | UUID de producto no encontrado |
| 409 | UPC ya utilizado, incluida una colisión concurrente |
| 500 | Fallo inesperado con mensaje y detalle técnico disponible, saneado para no revelar credenciales o secretos |

Los valores de `message` y `details` deben señalar el problema y no incluir en ningún caso contraseñas, tokens o el valor de `X-Jwt-Secret`.

## CORS

Aceptar cualquier origen para el cliente de la prueba; permitir `Authorization`, `X-Jwt-Secret`, `Content-Type` y los métodos documentados. No se requiere envío de cookies.
