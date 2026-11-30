# Modelo de datos y estado: Puntos extra UPC

## Persistencia

Esta feature no agrega entidades persistentes, tablas, migraciones ni campos. Reutiliza el modelo actual de producto, categoría, subcategoría y usuario de HU-01.

| Entidad existente | Uso en esta feature | Reglas relevantes |
|---|---|---|
| Producto | Casos de prueba de validación y unicidad | `upcCode` único; requiere categoría y subcategoría coherentes al escribir. |
| Categoría | Determina las opciones válidas del formulario | Identificada por `code`. |
| Subcategoría | Opción dependiente elegible para un producto | Pertenece a una sola categoría; solo las de la categoría seleccionada se ofrecen. |
| Usuario/cuenta | Casos de login y rol | Admin puede escribir; manager solo consulta. |

### Campos y restricciones citables en tareas

- `Producto.upcCode`: obligatorio y único en el catálogo; para probar una repetición se puede usar el mismo valor en un caso de creación/actualización.
- `Producto.categoryCode`: obligatorio en una solicitud de escritura.
- `Producto.subCategoryCode`: obligatorio en una solicitud de escritura y debe identificar una subcategoría de `Producto.categoryCode`.
- `Cuenta.username`: identifica la cuenta para el login.
- `Cuenta.password`: debe coincidir con la credencial de la cuenta de prueba.
- `Cuenta.role`: distingue `admin` y `manager`; admin puede escribir y manager solo consultar.

## Modelos efímeros

### Estado de salud

- `status`: agregado `healthy` o `unhealthy`.
- `checks.api`: estado de la API en ejecución.
- `checks.database`: estado de la conexión verificada a PostgreSQL.
- La respuesta no contiene host, credenciales, secretos ni mensajes internos de excepción.
- HTTP exitoso corresponde a salud agregada completa; fallo de base devuelve HTTP no exitoso.

Campos canónicos para implementación: `Estado de salud.status`, `Estado de salud.checks.api` y `Estado de salud.checks.database`.

### Ejecución de pruebas

- Resultado efímero de Jest: casos ejecutados, aprobados/fallidos y código de salida del comando.
- No se almacenan fixtures persistentes. Cada unidad usa dependencias aisladas; las pruebas de integración existentes administran sus propios datos temporales.

### Estado del formulario de clasificación

- `categoryCode`: categoría actualmente elegida.
- `subCategoryCode`: subcategoría elegida, vacía al cambiar de categoría.
- `subcategories`: opciones confirmadas para la categoría activa.
- Estado de consulta: `idle`, `loading`, `success` (con cero o más opciones) o `error`.
- Solo se acepta una respuesta asociada a la categoría vigente; respuestas obsoletas no actualizan opciones ni estado.
- En `loading`, `error` o `success` con lista vacía, el formulario no habilita una selección inexistente; el envío requiere una subcategoría válida disponible.

Campos canónicos para implementación: `Estado del formulario.categoryCode`, `Estado del formulario.subCategoryCode`, `Estado del formulario.subcategories` y `Estado del formulario.queryStatus`.

## Relaciones y transiciones

```text
Categoría elegida
   ├─ cambio → limpiar subcategoría y opciones, iniciar consulta
   ├─ respuesta vigente con opciones → habilitar selector de esas opciones
   ├─ respuesta vigente vacía → selector sin opción válida, comunicar vacío
   ├─ error vigente → selector bloqueado, mostrar error y reintento
   └─ respuesta obsoleta → ignorar
```
