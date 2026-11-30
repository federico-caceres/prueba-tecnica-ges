# Contrato de importación de datos

Este contrato define las interfaces de línea de comandos implementadas en el backend. Los CSV generados y los informes permanecen locales y están ignorados por Git; las reglas aprobadas se documentan en `back/src/modules/catalog/import/approved-corrections.ts`.

## Flujo combinado

```text
npm run data:sync -- --version v1
```

Ejecuta la corrección y, si el resultado es cargable, la importación. Imprime ambos resúmenes en consola y omite la conexión a la base si hay pendientes.

## 1. Preparar y validar correcciones

Interfaz:

```text
npm run data:correct -- --input data/source/productos.csv --version v1
```

El comando lee solo el archivo fuente y aplica las reglas aprobadas del código, verificando fila e información original antes de cada cambio. Nunca sobrescribe el origen. Produce:

- `back/data/corrected/productos-v1.csv`: filas normalizadas/corregidas para carga.
- `back/data/corrections/productos-v1-report.csv`: una entrada por cambio, consolidación o pendiente, con `sourceRow`, `sourceId`, `field`, `originalValue`, `correctedValue`, `status` y `reason`.
- Un resumen de ejecución con filas leídas, corregidas, duplicados idénticos consolidados y pendientes/bloqueantes.

Si quedan pendientes se escribe el informe, se informa el bloqueo y no se genera una nueva versión cargable del CSV. Los artefactos se pueden regenerar N veces y no se versionan.

Estados del informe: `corrected`, `consolidated_duplicate`, `pending`. El CSV corregido solo se declara cargable si todas las filas quedaron contabilizadas y no hay pendientes, campos inválidos, UPC repetidos incompatibles o relaciones ambiguas. Cuando el origen no permite recuperar el UPC, puede asignarse un código interno provisional documentado; se marca como provisional en BD y en la salida de importación.

## 2. Cargar una versión previamente validada

Interfaz:

```text
npm run data:import -- --input data/corrected/productos-v1.csv --report data/corrections/productos-v1-report.csv
```

Precondiciones:

- Docker Compose tiene PostgreSQL disponible y `DATABASE_URL` apunta a esa instancia.
- Migraciones aplicadas.
- La versión de entrada tiene informe sin pendientes y vuelve a superar la validación estricta.
- No se permite omitir validación usando una bandera de fuerza.

Resultado exitoso: resumen estructurado con número procesado, categorías/subcategorías/productos presentes, conteo de UPC provisionales y métricas creados/actualizados/sin cambios. Los productos tienen la UPC única y relaciones válidas; se inicializan las dos cuentas de prueba. El proceso termina con código `0`.

Error de archivo/validación: código distinto de cero, errores con fila/columna y motivo, cero escrituras persistidas. Error de BD durante escritura: rollback completo, código distinto de cero y mensaje sin secretos de conexión.

La clave de alineación para los productos es UPC numérico validado; la cuenta se alinea por email. El `Id` fuente nunca funciona como clave primaria ni como clave de actualización.

## Reglas de representación

- UPC se acepta como texto de exactamente 12 dígitos en el CSV corregido. La persistencia usa entero de 64 bits según la consigna; los contratos de salida lo serializan como cadena de 12 dígitos.
- Las fechas deben ser ISO 8601 con offset explícito (preferencia `Z`) y representan instantes UTC.
- CSV UTF-8, encabezados obligatorios y campos correctamente entrecomillados. Las columnas corresponden a la fuente: `Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy`.
- No se guardan archivos de ejecución, informes ni lotes en tablas de la BD.
