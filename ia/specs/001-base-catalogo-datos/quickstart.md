# Guía de validación de la base y la carga inicial

Esta guía permite ejecutar las migraciones y los procesos de corrección/carga implementados en el backend.

## Prerrequisitos

- Docker Desktop con soporte para Docker Compose.
- Node.js compatible con el backend y npm.
- Copia del archivo recibido en `back/data/source/productos.csv`; el original temporal de `tmp/` permanece sin editar.
- Archivo de entorno local preparado desde `back/.env.example`; no se versiona `.env`.

## Preparar base de datos

Desde `back/`:

```bash
docker compose up -d db
npm install
npx prisma migrate deploy
```

Esperado: el servicio `db` queda healthy y las migraciones versionadas se aplican sin recrear ni borrar datos preexistentes.

## Corregir e importar en un solo comando

Desde `back/`:

```bash
npm run data:sync -- --version v1
```

El comando regenera el informe y CSV corregido, valida las 120 filas y, si no quedan pendientes, ejecuta la carga transaccional. El resumen de ambas etapas aparece en consola. Los artefactos se escriben en `back/data/corrections/` y `back/data/corrected/`; esas carpetas están excluidas de Git para que se puedan regenerar en cada prueba.

Las correcciones aprobadas y sus motivos están en `back/src/modules/catalog/import/approved-corrections.ts`. Si la fuente cambia respecto a los valores esperados por las reglas, la corrección falla para que se revise el caso.

## Ejecutar las etapas por separado

```bash
npm run data:correct -- --input data/source/productos.csv --version v1
```

Esperado: el original no cambia y se genera el informe con las 120 filas contabilizadas. El CSV corregido se genera solo cuando no quedan pendientes.

Cuando las decisiones estén revisadas, repetir el comando debe generar artefactos deterministas para la misma entrada y versión. Revisar el informe y confirmar cero pendientes y que los UPC/relaciones pasan la validación.

Las correcciones particulares y su razonamiento se registran en `approved-corrections.ts`; los UPC internos provisionales quedan marcados en la base y se cuentan en el resumen.

## Cargar y repetir carga

```bash
npm run data:import -- --input data/corrected/productos-v1.csv --report data/corrections/productos-v1-report.csv
```

Esperado en primera ejecución: importación completa, sin errores, resumen de categorías, subcategorías, productos, UPC provisionales y cuentas.

Repetir exactamente el mismo comando. Esperado: no aumentan los conteos por duplicación; las filas existentes quedan alineadas al archivo corregido, las que no cambian se informan como tales y no quedan escrituras parciales si la ejecución falla.

## Comprobaciones de fallo

- Pasar el archivo original o un CSV con errores pendientes debe terminar con código no cero y no dejar cambios en BD.
- Alterar un UPC para que tenga 11 dígitos, caracteres no numéricos o un conflicto duplicado debe producir una incidencia localizada por fila.
- Simular un error de persistencia debe revertir la transacción completa.
- Revisar por consultas Prisma/SQL que `Category.code`, `(Subcategory.categoryId, code)`, `Product.upc` y `User.email` tienen sus unicidades y claves foráneas.
- Confirmar las dos cuentas de prueba con los emails/roles fijados en la especificación; comprobar su valor de contraseña según el requisito excepcional de la prueba.

Los comandos de pruebas automatizadas y sus fixtures se definirán en `tasks.md`/implementación una vez confirmado el framework y las decisiones pendientes del archivo.

Más detalle: [contrato CLI](./contracts/importacion-datos.md), [modelo](./data-model.md), [criterios de aceptación](./spec.md).
