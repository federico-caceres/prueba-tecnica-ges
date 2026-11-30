# Modelo de datos: servicios backend

## Alcance

Esta feature consume las entidades ya definidas en `back/prisma/schema.prisma`; no agrega tablas ni requiere una migración de esquema. La importación del catálogo y la creación de usuarios iniciales pertenecen a `001-base-catalogo-datos`.

## Entidades persistidas

### Producto (`Product`)

| Campo persistido | Uso en API | Regla |
|---|---|---|
| `id` (UUID) | `id` y parámetro `:id` | Identidad interna persistida; el `Id` del CSV se conserva separadamente y no es único. |
| `upc` (entero de 64 bits, único) | `upcCode` (cadena) | Obligatorio, 12 dígitos. La salida rellena ceros iniciales para representar siempre 12 dígitos. |
| `upcProvisional` (booleano) | `upcProvisional` | Indica si el UPC es interno provisional según la política de la carga. |
| `description` | `upcDescription` | Descripción del producto. |
| `subcategoryId` (FK) | `subCategoryCode`, `subcategory` | Debe apuntar a una subcategoría que corresponda al `categoryCode` recibido. |
| `sourceId` (entero nullable) | `sourceId` (si se expone en detalle) | Referencia al `Id` de origen; no se usa para resolver `:id`. |
| `dateAdded` | `dateAdded` | Fecha UTC ISO 8601. En alta/edición se conserva el valor enviado por el cliente. |
| `sourceUpdatedAt` | `updatedDate` | Fecha UTC ISO 8601 de origen; se conserva el valor enviado por el cliente. |
| `addedBy` | `addedBy` | Auditoría de origen enviada por el cliente. |
| `modifiedBy` | `modifiedBy` | Auditoría de origen enviada por el cliente. |
| `createdAt`, `updatedAt` | Campos técnicos opcionales en detalle | Auditoría de persistencia; no sustituye a las fechas de negocio anteriores. |

### Categoría (`Category`)

| Campo persistido | Regla |
|---|---|
| `id` (UUID) | Identidad primaria. |
| `code` (hasta 32 caracteres) | Obligatorio y único. |
| `name` (hasta 120 caracteres) | Obligatorio; inicialmente coincide con `code`. |
| `createdAt`, `updatedAt` | Fechas UTC de auditoría técnica. |

Una categoría tiene cero o más subcategorías. Las consultas se hacen por código; no existe CRUD en esta feature.

### Subcategoría (`Subcategory`)

| Campo persistido | Regla |
|---|---|
| `id` (UUID) | Identidad primaria. |
| `categoryId` (UUID) | Obligatorio; FK a `Category.id`. |
| `code` (hasta 32 caracteres) | Obligatorio. |
| `name` (hasta 120 caracteres) | Obligatorio; inicialmente coincide con `code`. |
| `createdAt`, `updatedAt` | Fechas UTC de auditoría técnica. |

La clave `(categoryId, code)` es única. Los productos se asocian a una sola subcategoría; la categoría se obtiene desde esta relación. Las consultas se hacen por `categoryCode`; no existe CRUD en esta feature.

### Cuenta de prueba (`User`)

| Campo persistido | Regla |
|---|---|
| `id` (UUID) | Identidad primaria; se usa como sujeto del token. |
| `email` (hasta 254 caracteres) | Obligatorio, único y usado como `username` en el login. |
| `password` (hasta 255 caracteres) | Obligatorio; legible en la base por excepción de la prueba. |
| `role` | Obligatorio; enum restringido a `admin` o `manager`. |
| `createdAt`, `updatedAt` | Fechas UTC de auditoría técnica. |

La carga inicial proporciona `admin@prueba.local` y `manager@prueba.local`. Para autenticación se consulta la cuenta por correo y se compara la contraseña conforme a la excepción de credenciales legibles de esta prueba. El objeto de usuario y la contraseña nunca se incluyen en la respuesta de login ni en logs.

## Entidad de sesión (no persistida)

El token representa la identidad autenticada. Lleva al menos el identificador del usuario, el correo y el rol firmado en un JWT HS256. No se crea una tabla de sesiones ni se emite un claim de expiración, conforme a la prueba.

## Relaciones

```text
Category 1 ── N Subcategory 1 ── N Product
User (cuentas de prueba; roles fijos)
```

El `categoryCode` recibido en una escritura localiza una categoría. La pareja `(categoryCode, subCategoryCode)` localiza la subcategoría y se valida antes de persistir. Se guarda únicamente su FK en el producto; no se guarda una segunda categoría redundante.

## Validaciones de entrada y serialización

- `upcCode`: texto de exactamente 12 dígitos, incluidos ceros iniciales; se convierte al entero persistido solo después de validarlo.
- `upcDescription`, `categoryCode` y `subCategoryCode`: requeridos según el contrato de alta/edición.
- `dateAdded` y `updatedDate`: UTC ISO 8601 válida; persistir el instante recibido sin cambiarlo.
- `addedBy` y `modifiedBy`: conservar el valor suministrado en la petición.
- El campo `token` es credencial de transporte; no forma parte de `Product` ni se persiste ni se devuelve.
- Las lecturas devuelven relaciones en forma consultable y exponen códigos de clasificación suficientes para editar.
- Una restricción única de UPC o FK de PostgreSQL sigue protegiendo la integridad si dos peticiones concurrentes superan una validación previa.
