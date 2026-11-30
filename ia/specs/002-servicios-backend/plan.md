# Plan de implementación: Servicios backend del catálogo UPC

**Rama actual**: `main` | **Fecha**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificación funcional de servicios backend para autenticación, consulta de catálogo y CRUD de productos.

## Resumen

Implementar los servicios HTTP requeridos para HU-02, HU-03 y HU-04 en el backend existente. La API reutiliza NestJS, PostgreSQL y el modelo Prisma ya creado; agrega módulos de autenticación, productos y consulta de clasificaciones, validación de entradas, controles de rol y documentación OpenAPI. Los contratos atípicos (credenciales en query, secreto enviado por el cliente, token en el body de escrituras y borrado por GET) se mantienen por compatibilidad con la consigna y se aíslan en el límite HTTP.

## Contexto técnico

**Lenguaje/versión**: TypeScript 5.7; Node.js 22 LTS, compatible con el entorno documentado del repo.

**Dependencias principales**: NestJS 11 con Express; Prisma Client 6.19; PostgreSQL 16; Jest 29. Agregar `@nestjs/jwt`, `class-validator`, `class-transformer` y `@nestjs/swagger` en versiones compatibles con NestJS 11.

**Almacenamiento**: PostgreSQL local iniciado mediante Docker Compose; el esquema existente contiene `Category`, `Subcategory`, `Product` y `User`.

**Pruebas**: Jest. Cubrir reglas y permisos con pruebas unitarias, y el contrato de rutas y persistencia con pruebas de integración contra PostgreSQL.

**Plataforma objetivo**: Servicio HTTP local en Node.js, puerto predeterminado 3000, consumido por el Front Next.js del mismo repositorio.

**Tipo de proyecto**: API web existente dentro del monorepo.

**Objetivos de rendimiento**: La prueba usa un catálogo pequeño (120 filas de origen; 119 productos según la política de importación existente); el listado se recorre mediante páginas para limitar cada respuesta. No se define SLA ni objetivo de latencia.

**Restricciones**: Conservar métodos, rutas, códigos de estado y ubicaciones de token establecidos por la consigna; JWT HS256 sin expiración; el secreto llega en `X-Jwt-Secret` por petición; datos de auditoría enviados por el cliente se preservan; CORS permite cualquier origen; errores inesperados incluyen detalle técnico utilizable, evitando registrar secretos. El listado de productos admite paginación; no ampliar a CRUD de categorías, búsqueda, usuarios administrables ni extras.

**Escala/alcance**: Un catálogo de prueba local con dos cuentas y los datos de origen; cuatro historias HU-02, HU-03 y HU-04 con HU-01 como dependencia.

## Verificación de constitución

*GATE: debe pasar antes de investigar y al terminar el diseño.*

| Principio / restricción | Estado | Evidencia de alineación |
|---|---|---|
| Requisitos guiados por especificación | Cumple | Cada módulo se vincula a escenarios y FR del spec; los contratos se registran antes de implementar. |
| Arquitectura hexagonal pragmática | Cumple | Separar transporte, casos de uso y persistencia solo donde protege reglas de producto y autenticación; no crear capas genéricas sin necesidad. |
| Integridad y seguridad en servidor | Cumple con excepción documentada | Unicidad/FK permanecen en PostgreSQL; API valida entradas y rol. El secreto del cliente y el JWT sin vencimiento son excepciones expresas de la prueba. |
| Stack y contrato obligatorio | Cumple | NestJS, TypeScript, PostgreSQL, Prisma, OpenAPI y rutas de la consigna se mantienen. |
| Calidad verificable e incremental | Cumple | Jest cubre reglas y rutas protegidas; la guía de inicio permite validar el flujo desde una instalación local. |
| Documentación en español | Cumple | Plan, contratos, modelo y quickstart se redactan en español; identificadores técnicos conservan sus nombres de API. |

No se identifican violaciones que requieran justificación ni cambios a la constitución. El requisito de revelar detalles técnicos de errores se limita a la respuesta de la API según el ejercicio; los secretos y contraseñas no se escriben en logs.

## Estructura del proyecto

### Documentación de esta feature

```text
ia/specs/002-servicios-backend/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── api-backend.md
└── quickstart.md
```

### Código fuente

```text
back/src/
├── modules/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── application/
│   │   ├── presentation/       # login controller, token/role guards y DTO
│   │   └── infrastructure/    # firma y verificación JWT
│   ├── products/
│   │   ├── products.module.ts
│   │   ├── application/       # listar, detalle, crear, editar y eliminar
│   │   ├── presentation/      # rutas, DTO y mapping HTTP
│   │   └── infrastructure/    # consultas y escrituras Prisma
│   └── catalog/               # importación existente; no duplicar
├── shared/
│   ├── database/              # Prisma existente
│   └── http/                  # formato de error compartido si hace falta
├── app.module.ts
└── main.ts
back/test/                     # pruebas existentes y de integración API
```

**Decisión de estructura**: Los controladores solo traducen HTTP a entradas de aplicación. La autenticación resuelve la extracción del token según el método; las reglas de producto y permisos no dependen del Front. La consulta de categorías/subcategorías puede permanecer en el módulo products si no justifica un módulo autónomo. Prisma sigue concentrado en infraestructura y reutiliza las entidades persistentes existentes.

## Diseño y secuencia de implementación

### Fase 0 — Investigación

Investigación terminada en [research.md](research.md). No quedan decisiones bloqueantes: los requisitos técnicos y contratos están fijados por la constitución y el PDF.

### Fase 1 — Modelo, contratos y guía

- [Modelo de datos](data-model.md): documenta las entidades actuales y su uso por la API; no requiere migración para el alcance aprobado.
- [Contrato HTTP](contracts/api-backend.md): fija rutas, autenticación, payloads, respuestas y errores.
- [Quickstart](quickstart.md): prepara PostgreSQL/API, login y escenarios observables de lectura, escritura y permisos.

### Fase 2 — Implementación (se desglosa en `$speckit-tasks`)

1. Configurar CORS, validación global, documentación OpenAPI y formato común de error; impedir que se registren credenciales de query o secretos.
2. Implementar login y autenticación: cargar usuario por email, emitir JWT HS256 sin `exp`, verificar exclusivamente HS256 con el secreto de `X-Jwt-Secret`, tomar token de Bearer en GET y de `body.token` en escrituras.
3. Implementar listado/detalle de productos y consultas de categorías/subcategorías para ambos roles.
4. Implementar creación, edición y borrado para admin; conservar `GET /products/:id/delete` para evaluación y agregar `DELETE /products/:id` con el mismo token en body para clientes web, ya que el navegador no admite un GET con cuerpo. Validar campos, fechas, clasificación y UPC; convertir colisión de unicidad concurrente en 409.
5. Documentar ejecución local y ejecutar verificaciones de build, reglas y contrato de extremo a extremo conforme a quickstart.

### Reevaluación de la constitución tras el diseño

| Principio | Estado | Revisión del diseño |
|---|---|---|
| Especificación antes de implementar | Cumple | El plan deriva del spec revisado y deja contratos y guía verificables para generar tareas. |
| Hexagonal pragmática | Cumple | Se mantienen límites de módulo y persistencia; no se agrega módulo de categoría ni abstracción genérica innecesaria. |
| Integridad/seguridad | Cumple con excepción de la prueba | PostgreSQL sigue protegiendo unicidad/FK; autenticación y autorización se ejecutan en servidor. No loggear credenciales. |
| Calidad incremental | Cumple | Verificaciones Jest/build e integración se definen por flujo; todavía no se ejecutaron durante la planificación. |
| Restricciones del stack y documentación | Cumple | Se reutilizan NestJS/Prisma/Postgres y se documenta el contrato OpenAPI y pasos locales en español. |

No hay violaciones abiertas. Las excepciones de JWT/no expiración, secreto enviado por cliente, GET de borrado y CORS abierto son requisitos expresos de la evaluación, no decisiones nuevas del diseño.

### Decisiones de errores y consistencia

- 400: entrada incompleta o inválida; 401: login o token inválido/ausente; 403: rol sin permiso; 404: producto no encontrado; 409: UPC duplicado; 500: error inesperado con detalle técnico exigido por la prueba.
- La validación de UPC previa al guardado puede mejorar el mensaje, pero la clave única de PostgreSQL es la garantía ante concurrencia. Mapear la colisión Prisma de clave única a 409.
- Resolver la categoría y la subcategoría por código y comprobar su pertenencia antes de escribir. Mantener FK y restricciones únicas como última defensa.
- Cada escritura de producto es atómica; no introducir transacciones interactivas si la operación es una única mutación. Las transacciones existentes de importación no se modifican.
- Los valores `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy` se reciben y persisten tal como llegan tras validar las fechas.
- El filtro HTTP satisface el detalle de error solicitado sin registrar query strings del login, contraseñas ni valores de `X-Jwt-Secret`.

## Complejidad

No se agregan proyectos ni servicios externos. Los guards y la separación por módulo corresponden a autenticación y permisos obligatorios; no se añade una capa de abstracción para CRUD de categorías.
