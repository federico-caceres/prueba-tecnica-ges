# Modelo de datos

El modelo contiene cuatro entidades persistentes. El registro/posición de origen se conserva en los artefactos de corrección; no es una quinta tabla.

## Entidades

### Category (Categoría)

| Campo | Tipo lógico | Reglas |
|---|---|---|
| `id` | UUID | Clave primaria generada por la aplicación/BD. |
| `code` | cadena de hasta 32 caracteres | Obligatoria, única, normalizada solo mediante una decisión explícita de corrección; proviene de `CategoryCode`. |
| `name` | cadena de hasta 120 caracteres | Obligatoria; inicialmente igual a `code`, porque el origen no proporciona nombres. |
| `createdAt` | fecha-hora UTC | Auditoría técnica. |
| `updatedAt` | fecha-hora UTC | Auditoría técnica. |

Relación: una categoría tiene cero o más subcategorías. La unicidad de `code` impide duplicados al reejecutar la carga.

### Subcategory (Subcategoría)

| Campo | Tipo lógico | Reglas |
|---|---|---|
| `id` | UUID | Clave primaria. |
| `categoryId` | UUID | FK obligatoria a `Category`. |
| `code` | cadena de hasta 32 caracteres | Obligatoria; proviene de `SubCategoryCode`. |
| `name` | cadena de hasta 120 caracteres | Obligatoria; inicialmente igual a `code`. |
| `createdAt` / `updatedAt` | fecha-hora UTC | Auditoría técnica. |

Restricción única compuesta: `(categoryId, code)`. La carga debe además comprobar que un código de subcategoría no resulte asociado a categorías diferentes en el conjunto corregido, salvo que una decisión aprobada indique su tratamiento. El modelo de la base permite que el mismo código exista bajo categorías distintas; la regla global del catálogo se valida en la importación.

### Product (Producto)

| Campo | Tipo lógico | Reglas |
|---|---|---|
| `id` | UUID | Clave primaria. |
| `upc` | entero 64 bits | Obligatorio y único; validación de entrada: exactamente 12 dígitos antes de conversión. Se entrega como texto de 12 dígitos. |
| `upcProvisional` | booleano | `true` cuando el UPC fue sustituido por un número interno provisional por una incidencia irresoluble desde el archivo; no es un GTIN comercial. |
| `description` | cadena | Obligatoria y no vacía. |
| `subcategoryId` | UUID | FK obligatoria a `Subcategory`; categoría obtenida desde esta relación. |
| `sourceId` | entero nullable | Valor `Id` del CSV; deliberadamente no único. |
| `dateAdded` | fecha-hora UTC | Valor `DateAdded` del origen. |
| `sourceUpdatedAt` | fecha-hora UTC | Valor `UpdatedDate` del origen. |
| `addedBy` | cadena nullable de hasta 120 caracteres | Valor `AddedBy` si está disponible. |
| `modifiedBy` | cadena nullable de hasta 120 caracteres | Valor `ModifiedBy` si está disponible. |
| `createdAt` / `updatedAt` | fecha-hora UTC | Auditoría técnica de la fila persistida, distinta de fechas de origen. |

La entrada CSV debe parsear `dateAdded` y `sourceUpdatedAt` como ISO 8601 con zona/UTC válida, preservando el instante. La salida de API representa `upc` como cadena con relleno a 12 dígitos para evitar la pérdida de ceros iniciales y problemas JSON con `BigInt`. Un UPC provisional usa el rango GS1 de circulación restringida dentro de la empresa y solo es adecuado para esta prueba; debe sustituirse por un GTIN confirmado antes de uso comercial.

### User (Cuenta de prueba)

| Campo | Tipo lógico | Reglas |
|---|---|---|
| `id` | UUID | Clave primaria. |
| `email` | cadena de hasta 254 caracteres | Obligatoria, normalizada y única. Identifica el upsert. |
| `password` | cadena de hasta 255 caracteres | Obligatoria; valor consultable por excepción expresa de la consigna. |
| `role` | enum/cadena restringida | Solo `admin` o `manager`; no existe tabla de roles. |
| `createdAt` / `updatedAt` | fecha-hora UTC | Auditoría técnica. |

Se inicializan `admin@prueba.local` y `manager@prueba.local` con los valores de credencial indicados por la consigna. No incluir secretos de entorno reales en migraciones ni en el repositorio.

## Relaciones e integridad

```text
Category 1 ─── N Subcategory 1 ─── N Product
User (independiente; roles fijos)
```

- Las claves foráneas se aplican en PostgreSQL (modo `foreignKeys` de Prisma).
- Los identificadores internos son UUID; los identificadores CSV solo son referencias de origen.
- Un producto no guarda un `categoryId` redundante: la categoría se deriva de `product.subcategory.category` y la importación valida la coherencia indicada por el CSV.
- No hay entidades `Role`, `Permission`, `ImportBatch` ni tabla de correcciones.
- La unicidad comercial es `Product.upc`; la categoría usa código único; la subcategoría usa clave compuesta `(categoryId, code)`; el usuario usa email único.

## Reglas de carga

1. Parsear/validar el archivo completo antes de modificar la BD.
2. Rechazar UPC que no sean 12 dígitos, campos obligatorios ausentes, fechas inválidas, UPC duplicados tras consolidar duplicados idénticos y códigos de clasificación ambiguos.
3. Una misma fila fuente idéntica repetida se consolida con referencia explícita en el informe; una misma UPC con datos distintos permanece bloqueante hasta decisión aprobada.
4. Ejecutar escrituras de catálogo y cuentas en una sola transacción de importación para evitar resultados parciales. Respetar el orden padre-hijo: categorías, subcategorías, productos y cuentas.
5. Las claves únicas y `upsert` hacen repetible la carga. Comparar valores previos y deseados para informar `creados`, `actualizados` y `sin cambios` sin alterar los resultados cuando se repite el archivo.
