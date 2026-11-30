# Modelo de datos de interfaz: Frontend catálogo UPC

Este modelo describe los datos que la interfaz representa o transporta. El backend PostgreSQL/Prisma sigue siendo el propietario de persistencia, integridad y autorización.

## Entidades

### Sesión del usuario

| Campo | Tipo lógico | Regla |
|---|---|---|
| accessToken | cadena opaca (JWT) | Recibida tras login; necesaria para operaciones privadas; no se registra. |
| userId | cadena | Se obtiene del claim `sub` para identificar la cuenta en UI. |
| email | cadena | Se obtiene del claim `email`; puede mostrarse como usuario actual. |
| role | `admin` o `manager` | Se obtiene del claim `role`; solo gobierna la presentación. El backend vuelve a validar el token y el permiso. |

**Transiciones**: sin sesión → login correcto → sesión activa; sesión activa → logout o 401 → sesión borrada. Token inválido o claims desconocidos no habilitan controles de escritura.

### Producto

| Campo | Tipo lógico | Regla |
|---|---|---|
| id | UUID cadena | Identificador usado en detalle, edición y borrado. |
| upcCode | cadena | Exactamente 12 dígitos; conservar ceros iniciales. |
| upcProvisional | booleano | Si es `true`, mostrar que el UPC es provisional para no confundirlo con uno confirmado. |
| upcDescription | cadena | Requerida y no vacía. |
| category | `{ code, name }` | Clasificación superior asociada al producto. |
| subcategory | `{ code, name }` | Debe pertenecer a `category`; al cambiar categoría se invalida la selección hija. |
| dateAdded | fecha/hora UTC ISO 8601 | Requerida al escribir; al editar se prellena con el valor actual y se conserva salvo cambio explícito. |
| updatedDate | fecha/hora UTC ISO 8601 | Requerida al escribir; no se muestra ni se edita. En alta se asigna la fecha/hora actual; en edición se conserva el valor existente. |
| addedBy | cadena o nulo | Auditoría de alta, campo opcional de escritura; preservar al editar. |
| modifiedBy | cadena o nulo | Auditoría de edición, campo opcional. |
| sourceId | número o nulo | Solo lectura, origen de importación. |
| createdAt / updatedAt | fecha/hora UTC ISO 8601 | Auditoría técnica de solo lectura de API. |

**Relaciones**: cada producto tiene una categoría y subcategoría. La subcategoría seleccionada pertenece a la categoría seleccionada. `id` identifica la fila; UPC es el código comercial único, no el identificador de rutas.

### Categoría

| Campo | Tipo lógico | Regla |
|---|---|---|
| id | cadena | Identidad de la fila. |
| code | cadena | Código para seleccionar/consultar. |
| name | cadena | Etiqueta visible. |

Una categoría tiene cero o más subcategorías. Las categorías y subcategorías se consultan; su mantenimiento está fuera del alcance.

### Subcategoría

| Campo | Tipo lógico | Regla |
|---|---|---|
| id | cadena | Identidad de la fila. |
| code | cadena | Código dentro de categoría. |
| name | cadena | Etiqueta visible. |
| categoryCode | cadena | Código de categoría propietaria; debe coincidir con la elegida. |

## Formularios y valores transportados

- Alta/edición envía `upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy`, según DTO backend.
- El token se agrega al cuerpo para crear/editar y eliminar cuando el BFF llama al backend; el secreto de sesión va en `X-Jwt-Secret` desde configuración del servidor Front.
- Para edición se prellenan todos los valores de origen disponibles. El formulario valida los campos obligatorios, UPC de 12 dígitos y relación categoría/subcategoría antes de enviar; las restricciones definitivas son del backend.
- Para fechas, mostrar sin modificar el instante. Los valores enviados deben seguir el formato UTC con `Z` esperado por el backend.

## Datos que no persiste el Front

El Front no mantiene copias permanentes del catálogo, clasificaciones, credenciales ni secreto. La única persistencia local de usuario es el token de sesión de demostración descrito en [research.md](research.md).
