# Tareas: Base de datos del catálogo y carga inicial

**Entrada**: documentos de diseño de `ia/specs/001-base-catalogo-datos/`  
**Prerrequisitos**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/importacion-datos.md`

Las tareas de pruebas se incluyen porque la constitución exige verificar integridad, autenticación y carga idempotente. Deben ejecutarse antes de completar la implementación correspondiente.

## Phase 1: Setup

**Propósito**: dependencias y estructura común del backend para persistencia e importación.

- [X] T001 Agregar dependencias Prisma, `csv-parse` y `csv-stringify` y scripts npm de Prisma en `back/package.json` y actualizar `back/package-lock.json`.
- [X] T002 [P] Verificar y ampliar los patrones de Node, artefactos locales, archivos fuente y salida generada en `.gitignore` y `back/.gitignore` si existe.
- [X] T003 Copiar sin modificar `tmp/data/productos.csv` a `back/data/source/productos.csv` para incluir la fuente al repositorio.

## Phase 2: Fundacional

**Propósito**: esquema, migraciones y conexión Prisma requeridos por todas las historias.

- [X] T004 Definir `Category`, `Subcategory`, `Product`, enums y `User` en `back/prisma/schema.prisma`, cubriendo los campos y restricciones de `data-model.md` (Category.id, Category.code, Category.name, Category.createdAt, Category.updatedAt; Subcategory.id, Subcategory.categoryId, Subcategory.code, Subcategory.name, Subcategory.createdAt, Subcategory.updatedAt; Product.id, Product.upc, Product.description, Product.subcategoryId, Product.sourceId, Product.dateAdded, Product.sourceUpdatedAt, Product.addedBy, Product.modifiedBy, Product.createdAt, Product.updatedAt; User.id, User.email, User.password, User.role, User.createdAt, User.updatedAt).
- [X] T005 Crear la migración inicial PostgreSQL desde `back/prisma/schema.prisma` en `back/prisma/migrations/` con PK, FK, unicidades, enum y tipos temporales definidos por `data-model.md`.
- [X] T006 [P] Implementar `PrismaService` inyectable y `PrismaModule` en `back/src/shared/database/prisma.service.ts` y `back/src/shared/database/prisma.module.ts`.
- [X] T007 Configurar cliente Prisma generado y exportar el módulo de base de datos en `back/src/app.module.ts` sin incorporar endpoints ajenos al alcance.

## Phase 3: US1 — Organizar el catálogo (P1)

**Criterio independiente**: la base permite recorrer categoría → subcategorías → productos, rechaza relaciones inválidas y conserva UPC/fechas de acuerdo al contrato.

- [X] T008 [P] [US1] Crear pruebas de integración de unicidad y relaciones para categoría, subcategoría y producto en `back/test/catalog-relations.e2e-spec.ts`.
- [X] T009 [US1] Implementar mapeo de filas CSV a entidades y validaciones de clasificación/fechas en `back/src/modules/catalog/import/csv-correction.service.ts`, siguiendo `data-model.md` para `Category.code`, `Category.name`, `Subcategory.categoryId`, `Subcategory.code`, `Product.upc`, `Product.description`, `Product.subcategoryId`, `Product.dateAdded` y `Product.sourceUpdatedAt`.
- [X] T010 [US1] Implementar adaptador/repositorio Prisma para persistir Category, Subcategory y Product, respetando `data-model.md` para sus IDs, relaciones, unicidades, campos de auditoría y campos de origen, en `back/src/modules/catalog/infrastructure/prisma-catalog.repository.ts`.
- [X] T011 [US1] Completar las pruebas de integración y confirmar relaciones, restricciones y representación UTC/UPC en `back/test/catalog-relations.e2e-spec.ts`.

## Phase 4: US2 — Corregir y validar el archivo de origen (P1)

**Criterio independiente**: el proceso conserva intacta la fuente, contabiliza todas las filas y genera un informe auditable; pendientes impiden producir una entrada cargable.

- [X] T012 [P] [US2] Crear fixtures CSV para encabezados, comas citadas, filas malformadas, UPC y duplicados en `back/test/fixtures/csv-correction/`.
- [X] T013 [P] [US2] Crear pruebas unitarias de parseo estricto, validación, conteo de filas y bloqueo ante decisiones pendientes en `back/test/csv-correction.spec.ts`.
- [X] T014 [US2] Implementar parser estricto con `csv-parse`, validación por fila y diagnóstico sin corregir valores implícitamente en `back/src/modules/catalog/import/csv-correction.service.ts`.
- [X] T015 [US2] Implementar generación determinista de CSV con `csv-stringify` e informe versionado con fila, Id, antes/después, estado y motivo en `back/src/modules/catalog/import/csv-correction.service.ts`.
- [X] T016 [US2] Implementar comando `data:correct` en `back/src/cli/correct-products.ts` y conectarlo al script de `back/package.json`; debe fallar como cargable si quedan pendientes.
- [X] T017 [US2] Ejecutar corrección sobre la fuente copiada, generar el informe versionado en `back/data/corrections/` y registrar explícitamente los bloqueos que requieren decisión humana; mientras haya pendientes, no generar una copia que pueda cargarse.

## Phase 5: US3 — Cargar el archivo validado (P1)

**Criterio independiente**: solo un artefacto validado se persiste; se informa el resultado y cualquier fallo revierte la operación completa.

- [X] T018 [P] [US3] Crear fixtures de importación válidos e inválidos en `back/test/fixtures/catalog-import/`.
- [X] T019 [P] [US3] Crear pruebas del validador para rechazo previo a escrituras en `back/test/catalog-import-validator.spec.ts` y de rollback transaccional en `back/test/catalog-idempotency.e2e-spec.ts`.
- [X] T020 [US3] Implementar validación de elegibilidad del informe/CSV y resumen de incidencias en `back/src/modules/catalog/import/catalog-import.validator.ts` según `contracts/importacion-datos.md`.
- [X] T021 [US3] Implementar caso de uso de importación transaccional y resumen de filas/categorías/subcategorías/productos en `back/src/modules/catalog/application/import-catalog.use-case.ts`.
- [X] T022 [US3] Implementar comando `data:import` en `back/src/cli/import-products.ts` y conectarlo al script de `back/package.json`; propagar código de salida y nunca exponer credenciales de conexión.

## Phase 6: US4 — Repetir la carga de forma segura (P1)

**Criterio independiente**: dos ejecuciones del mismo archivo dejan la misma cardinalidad y datos; una recarga actualiza valores vigentes según UPC.

- [X] T023 [P] [US4] Crear prueba de integración que importa dos veces y compara conteos y valores por clave de negocio en `back/test/catalog-idempotency.e2e-spec.ts`.
- [X] T024 [US4] Implementar upserts por `Category.code`, `(Subcategory.categoryId, Subcategory.code)` y `Product.upc`, y conteo real de creados/actualizados/sin cambios en `back/src/modules/catalog/infrastructure/prisma-catalog.repository.ts`, respetando definiciones de `data-model.md`.
- [X] T025 [US4] Ejecutar y ajustar la prueba de idempotencia con PostgreSQL en `back/test/catalog-idempotency.e2e-spec.ts`.

## Phase 7: US5 — Dejar disponibles usuarios de prueba (P2)

**Criterio independiente**: las dos cuentas existen con roles fijados; volver a ejecutar no duplica cuentas y sigue el requisito de credenciales de la prueba.

- [X] T026 [P] [US5] Crear prueba de integración para upsert de cuentas por email y roles permitidos en `back/test/test-users.e2e-spec.ts`.
- [X] T027 [US5] Implementar el upsert de `User` por email y los roles `admin`/`manager` en `back/prisma/seed.ts`, siguiendo `data-model.md` para `User.email`, `User.password`, `User.role` y campos de auditoría; utilizar solo credenciales confirmadas por la consigna y no versionar secretos ajenos a la prueba.
- [X] T028 [US5] Ejecutar prueba de seed repetido y verificar cuentas y roles en `back/test/test-users.e2e-spec.ts`.

## Phase 8: Polish y validación transversal

- [X] T029 Documentar instalación, migraciones, preparación, aprobación del informe y carga en `back/README.md` y actualizar ejemplos de entorno en `back/.env.example` solo si es necesario.
- [X] T030 Ejecutar formato Prisma, build y pruebas unitarias/integración del backend, corregir fallos y registrar los resultados sin marcar como completa la carga real si mantiene filas pendientes.
- [X] T031 Revisar `ia/specs/001-base-catalogo-datos/quickstart.md` contra los comandos efectivamente implementados y actualizarlo para que cada instrucción sea ejecutable.

## Dependencias y orden

- Fase fundacional debe finalizar antes de las historias.
- US1 establece persistencia y mapeo usados por US3 y US4.
- US2 genera y valida los artefactos que consume US3; el paso T017 puede finalizar con pendientes documentados, pero en ese estado no satisface el criterio de una fuente lista para cargar.
- US3 precede la verificación de repetición de US4.
- US5 requiere el esquema y las rutas de persistencia fundacionales; su seed debe poder ejecutarse independientemente del CSV.
- Orden recomendado: Setup → Fundacional → US1 → US2 → US3 → US4 → US5 → Polish.

## Oportunidades de paralelismo

- T002 y T003 pueden avanzar en paralelo con T001 si no editan los mismos archivos.
- T006 puede avanzar en paralelo con T004/T005; T007 depende de T006.
- En cada historia, fixtures/pruebas pueden prepararse en paralelo con tareas de implementación si se coordinan archivos distintos.
- US5 puede desarrollarse después de la fundación en paralelo con US2/US3, evitando cambios simultáneos al esquema.

## Estrategia incremental

1. Completar Setup y fundación, aplicar migración y validar el esquema.
2. Entregar US1 como primer incremento verificable de integridad relacional.
3. Entregar US2 con fuente inmutable y bloqueos explícitos antes de aprobar datos.
4. Entregar US3/US4 para carga atómica e idempotente, verificadas con fixtures controlados.
5. Entregar US5 y cerrar con comandos/documentación.

La carga de los 120 registros reales solo se considera finalizada cuando todas las decisiones del informe están aprobadas y no quedan pendientes. No se debe alterar el original para forzar ese resultado.

## Ajustes tras revisión de las inconsistencias

- [X] T032 Documentar reglas específicas y verificables para la fuente recibida en `back/src/modules/catalog/import/approved-corrections.ts`, incluyendo consolidación del duplicado idéntico y reconstrucción de Id 118.
- [X] T033 Asignar UPC interno provisional a Id 101, Id 103 e Id 104, persistir la marca `upcProvisional` y reportar la cantidad en el resumen de importación.
- [X] T034 Agregar el flujo combinado `data:sync` que ejecuta corrección e importación e imprime ambos resultados, conservando `data:correct` y `data:import`.
- [X] T035 Excluir los archivos generados `back/data/corrected/` y `back/data/corrections/` del control de versiones; mantener `back/data/source/productos.csv` como fuente versionada.
- [X] T036 Actualizar README, contrato y quickstart con comandos, decisiones de datos y política de artefactos regenerables.
- [X] T037 Ejecutar corrección e importación repetible contra PostgreSQL y confirmar 119 productos, cero pendientes y sin cambios en la segunda ejecución.
