# Investigación y decisiones técnicas

## Persistencia, migraciones e idempotencia

**Decisión**: versionar el esquema mediante migraciones Prisma y aplicar migraciones pendientes al preparar la base. Mantener la carga de catálogo como operación explícita separada de las migraciones. Usar `upsert` con claves de negocio estables y transacción para escribir el conjunto validado; validar y parsear el archivo antes de abrir la transacción.

**Racional**: una migración describe cambios de estructura; el seed/import prepara datos y debe poder ejecutarse de nuevo. Las restricciones únicas de PostgreSQL son la última defensa contra duplicados. Las operaciones de hasta 120 filas caben en una transacción sencilla. El resumen medirá por comparación explícita cuántos registros fueron creados, actualizados o permanecieron iguales; el resultado de un `upsert` por sí solo no da esas métricas.

**Alternativas consideradas**: insertar sin clave única (rechazado porque no garantiza idempotencia); guardar lotes de importación en una tabla (rechazado por decisión de alcance); hacer transacciones por fila (rechazado porque podría dejar un conjunto parcial).

Fuentes primarias: [Prisma Migrate](https://www.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate), [seeding Prisma](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/seeding), [transacciones Prisma](https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions), [receta Prisma para NestJS](https://docs.nestjs.com/recipes/prisma), [restricciones PostgreSQL](https://www.postgresql.org/docs/current/ddl-constraints.html).

## Lectura y corrección de CSV

**Decisión**: utilizar `csv-parse` y `csv-stringify`; procesar valores como texto, con encabezados esperados y validación estricta de columnas. Generar una copia corregida independiente y un informe versionado con posición de fila, identificador de origen, columna, valor anterior, valor final y motivo. El cargador aceptará solo un CSV corregido que valide sin bloqueos.

**Racional**: el archivo tiene 120 filas y errores de estructura/contenido, incluyendo una coma sin escapar que desplaza campos. El parseo estricto ayuda a no aceptar silenciosamente registros mal formados; el serializador vuelve a escapar comas y otros caracteres. Se deben informar errores con fila y motivo, sin inferir los valores dudosos. El original permanece íntegro.

**Alternativas consideradas**: parsear por `split(',')` (rechazado porque no soporta comillas/comas en campos); relajar conteo de columnas en todas las etapas (rechazado porque puede ocultar corrupción); editar directamente el original (rechazado por trazabilidad).

**Nota de implementación**: si se necesita recolectar múltiples errores de columnas en una sola ejecución, una tolerancia acotada del parser puede servir solo para diagnóstico; nunca puede habilitar la carga. Cada fila con excepción deberá quedar bloqueada hasta que exista una decisión explícita. La fila Id 118 no se corregirá suponiendo dónde iba la coma sin aprobación.

Fuentes primarias: [columnas de csv-parse](https://csv.js.org/parse/options/columns/), [conteo flexible de columnas](https://csv.js.org/parse/options/relax_column_count/), [errores de csv-parse](https://csv.js.org/parse/errors/), [csv-stringify](https://csv.js.org/stringify/).

## UPC, entidades y relaciones

**Decisión**: almacenar UPC como entero de 64 bits (`BigInt` Prisma / `BIGINT` PostgreSQL), según el requisito explícito del documento de la prueba de almacenarlo numéricamente. Antes de convertir, validar que la entrada corregida consista exactamente en 12 dígitos; al serializar para API o CSV de salida, convertir a texto decimal y completar a 12 caracteres para conservar ceros iniciales. No usar el `Id` fuente como clave única. Usar claves de negocio únicas: categoría por código, subcategoría por categoría+código, producto por UPC y usuario por correo. El producto apunta a la subcategoría, y la categoría se deriva de ella.

**Racional**: 12 dígitos caben en un entero con signo de 64 bits. La representación numérica pierde ceros iniciales, por lo que el formateo a cadena de 12 dígitos debe ser parte del contrato de salida. `BIGINT` no se serializa como número JSON de JavaScript de forma segura/estándar; exponer UPC como cadena. La relación de categoría desde subcategoría evita mantener dos referencias que podrían discrepar. Las restricciones únicas y FKs quedan en PostgreSQL.

**Alternativas consideradas**: `String(12)` para UPC (técnicamente conserva ceros con menor riesgo de serialización, pero se descarta por el requisito expreso de dato numérico); relación directa redundante del producto a categoría además de subcategoría (rechazada porque permite inconsistencias o exige una FK compuesta); usar `Id` fuente como identidad (rechazado porque se repite).

Fuentes primarias: [tipos PostgreSQL de Prisma](https://www.prisma.io/docs/orm/v6/overview/databases/postgresql), [modelos Prisma](https://www.prisma.io/docs/orm/v6/prisma-schema/data-model/models), [relaciones Prisma](https://www.prisma.io/docs/orm/v6/prisma-schema/data-model/relations), [restricciones PostgreSQL](https://www.postgresql.org/docs/current/ddl-constraints.html).

## Roles y credenciales de prueba

**Decisión**: el rol es un campo de valor fijo en la cuenta de usuario (`admin` o `manager`); no se crean tablas separadas de roles o permisos. La inicialización de las dos cuentas se hará de forma idempotente por correo, aplicando el mecanismo de almacenamiento de contraseña que defina la consigna y la especificación.

**Racional**: los roles permitidos son fijos y la especificación ya decidió que no se administrarán dinámicamente. Una relación RBAC agregaría entidades sin caso de uso en el alcance. La excepción de contraseña consultable está documentada por la consigna y no representa una práctica productiva.

**Alternativas consideradas**: tablas `Role`, `Permission` y tablas puente (no justificadas para dos roles fijos); almacenar contraseñas de producción en claro (no aceptable; la excepción se limita a las cuentas de demostración exigidas).

## Incógnitas y decisiones pendientes para implementación

- Las correcciones para UPC no válidos, UPC compartido por descripciones distintas y campos incompletos necesitan aprobación basada en la fuente/instrucciones de la prueba. El script deberá detener la generación de un artefacto cargable mientras queden pendientes.
- Confirmar en la consigna el formato exacto de las credenciales y las fechas/valores iniciales de las dos cuentas antes de implementar seed.
- El nombre visible de categoría/subcategoría se limita a los códigos de origen porque no existe catálogo de nombres alternativo.

## Hallazgo de dependencias durante implementación

Se fijó Prisma 6.19.3 para conservar el modelo de configuración y el cliente directo usados por esta implementación. La auditoría de npm reporta cuatro vulnerabilidades altas en dependencias transitivas de configuración de Prisma (`deepmerge-ts` y `effect`); el arreglo automático disponible propone Prisma 7.10.1, un cambio mayor. No se aplicó una actualización mayor automática porque requiere migrar y volver a probar la configuración y el acceso a datos. Revisar este hallazgo antes de reutilizar el proyecto fuera de la prueba técnica.
