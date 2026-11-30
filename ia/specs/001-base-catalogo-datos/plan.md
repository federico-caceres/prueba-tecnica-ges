# Plan de implementación: Base de datos del catálogo y carga inicial

**Rama**: `001-base-catalogo-datos` (identificador Spec Kit; rama Git actual: `main`)  
**Fecha**: 2026-11-30  
**Especificación**: [spec.md](./spec.md)

## Resumen

Preparar PostgreSQL y Prisma para el catálogo UPC con cuatro entidades persistentes: categoría, subcategoría, producto y cuenta de prueba. La fuente se conservará intacta; un proceso separado producirá una versión corregida y un informe versionados, y otro validará y cargará exclusivamente esa versión. Restricciones únicas y claves estables permitirán repetir la carga y alinear los datos sin duplicarlos. No se añade historial de cargas a la base.

## Contexto técnico

- **Lenguaje/versión**: TypeScript; backend NestJS 11 sobre Node.js 22 (versión instalada en el proyecto).
- **Dependencias principales**: Prisma ORM 6.19.3 y su CLI, PostgreSQL 16; `csv-parse` y `csv-stringify` para lectura estricta y serialización CSV. NestJS se conectará mediante un servicio Prisma inyectable, sin acoplar el dominio a Prisma.
- **Almacenamiento**: PostgreSQL en Docker Compose; artefactos de importación versionados en `back/data/`.
- **Validación**: Jest para pruebas unitarias e integración contra PostgreSQL de restricciones, transacción e idempotencia; escenarios de extremo a extremo descritos en quickstart.
- **Plataforma objetivo**: desarrollo local y ejecución en entornos compatibles con Docker y Node.js.
- **Tipo de proyecto**: monorepo web; esta feature implementa esquema y procesos de datos del backend NestJS.
- **Objetivo de rendimiento**: procesar el archivo fuente de 120 filas sin optimización prematura; priorizar validación clara y atomicidad.
- **Restricciones**: no modificar el archivo fuente; no cargar datos con errores pendientes; ninguna carga fallida deja cambios parciales; UTC ISO 8601; conservar UPC como 12 dígitos al presentarlo; no crear tablas de permisos ni de lotes de importación.
- **Escala/alcance**: cuatro entidades persistentes y el catálogo inicial de 120 filas, además de dos cuentas de prueba.

## Comprobación de la constitución

| Principio/gate | Evaluación antes del diseño | Evaluación después del diseño |
|---|---|---|
| SDD y documentación en español | Cumple: parte de la especificación validada y genera artefactos en español. | Cumple: plan, investigación, modelo, contratos y guía se documentan en español. |
| NestJS y arquitectura hexagonal pragmática | Cumple: backend NestJS existente; las decisiones de importación se ubican detrás de casos de uso y puertos necesarios. | Cumple: Prisma queda como adaptador de persistencia; no se crean capas sin responsabilidad concreta. |
| PostgreSQL, Prisma e integridad | Cumple: PostgreSQL 16 ya está definido en Compose; Prisma es ORM requerido por constitución. | Cumple: claves únicas y relaciones se imponen en PostgreSQL, migraciones Prisma versionadas; carga atómica. |
| Seguridad y credenciales | Excepción de la prueba: las credenciales de prueba deben ser consultables; no trasladar este patrón a producción. | Cumple dentro del alcance: rol fijo en usuario y contraseñas configuradas según consigna; no se guardan secretos de entorno en Git. |
| Alcance acotado / sin sobreingeniería | Cumple: cuatro entidades aceptadas, sin historial persistente. | Cumple: no hay RBAC relacional ni tabla de importaciones; se versionan el CSV corregido y su informe. |
| Calidad verificable | Cumple: los criterios de aceptación son medibles en la especificación. | Cumple: guía de validación cubre archivo, restricciones, transacción e idempotencia. |

**Resultado**: no se identifican violaciones que requieran excepción o registro de complejidad.

## Estructura del proyecto

### Documentación de esta feature

```text
ia/specs/001-base-catalogo-datos/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── importacion-datos.md
└── tasks.md                 # siguiente fase: $speckit-tasks
```

### Código y datos previstos

```text
back/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── data/
│   ├── source/productos.csv
│   ├── corrected/productos-v1.csv
│   └── corrections/productos-v1-report.csv
├── scripts/
│   ├── correct-products.ts
│   └── import-products.ts
├── src/
│   ├── modules/catalog/       # entidades/casos de uso/puertos y adaptadores necesarios
│   └── shared/database/       # PrismaModule y PrismaService
└── test/
    ├── unit/
    └── integration/
```

Los nombres y ubicaciones son una propuesta para la fase de tareas; deben ajustarse a la estructura NestJS real sin generar capas vacías. El CSV original actualmente vive bajo `tmp/` y está excluido de Git; durante la implementación se copiará sin modificaciones a `back/data/source/` para que el repositorio limpio incluya la fuente requerida. `tmp/` seguirá ignorada.

**Decisión de estructura**: mantener el esquema y los scripts de importación en `back/`, y los artefactos SDD en `ia/specs/`. El proceso de corrección será independiente de la carga a la base; no se implementará la carga de la BD durante esta etapa de planificación.

## Complejidad

No aplica: todos los gates pasan; el uso de puertos/adaptadores responde a la constitución y no requiere una excepción arquitectónica.
