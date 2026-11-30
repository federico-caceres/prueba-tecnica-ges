---
description: "Tareas de implementación para servicios backend del catálogo UPC"
---

# Tareas: Servicios backend del catálogo UPC

**Documentos base**: [plan](plan.md), [spec](spec.md), [investigación](research.md), [modelo de datos](data-model.md), [contrato HTTP](contracts/api-backend.md), [quickstart](quickstart.md)

**Pruebas**: No se incluyen tareas de pruebas automatizadas porque el spec no las solicita explícitamente. Cada historia incluye un criterio independiente de validación manual; el proyecto mantiene Jest para verificaciones que se acuerden durante implementación.

**Organización**: Tareas agrupadas por historia de usuario del spec. Rutas relativas a la raíz del repositorio.

## Fase 1: Preparación

**Propósito**: Añadir las dependencias de aplicación que requiere el diseño.

- [X] T001 Agregar `@nestjs/jwt`, `class-validator`, `class-transformer` y `@nestjs/swagger` compatibles con NestJS 11 en `back/package.json` y actualizar `back/package-lock.json`.

---

## Fase 2: Base compartida

**Propósito**: Preparar configuración HTTP y errores antes de implementar rutas.

- [X] T002 [P] Configurar `ValidationPipe` global, CORS para cualquier origen y Swagger en `/docs`, incluyendo `Authorization`, `X-Jwt-Secret`, `Content-Type` y métodos requeridos, en `back/src/main.ts`.
- [X] T003 [P] Crear y registrar `ApiExceptionFilter` en `back/src/shared/http/api-exception.filter.ts` y `back/src/app.module.ts`; mapear errores esperados a 400/401/403/404/409 y responder fallas inesperadas con detalle saneado, sin registrar credenciales, tokens o secretos.

**Punto de control**: El backend arranca con CORS, validación, documentación y formato de error compartido.

---

## Fase 3: US1 — Iniciar sesión y proteger el catálogo (P1, MVP de autenticación)

**Objetivo**: Permitir login con cuentas existentes, emitir JWT HS256 con rol y validar peticiones protegidas según la ubicación del token definida por la consigna.

**Criterio de validación independiente**: Login admin y manager devuelve JWT con el rol correcto y sin expiración; usuario inexistente y contraseña incorrecta devuelven 401 con mensajes distinguibles; ausencia o alteración de secreto/firma en una ruta protegida devuelve 401 cuando estén disponibles las rutas de catálogo.

- [X] T004 [P] [US1] Crear DTO de login y `AuthController` para `GET /auth/login` con `username`, `password` y `X-Jwt-Secret` en `back/src/modules/auth/presentation/auth.controller.ts` y `back/src/modules/auth/presentation/dto/login-query.dto.ts`.
- [X] T005 [P] [US1] Implementar consulta de cuenta por correo y lectura de rol/contraseña para login en `back/src/modules/auth/infrastructure/prisma-user-auth.repository.ts` y `back/src/modules/auth/application/login.use-case.ts`; resolver por [data-model.md: `User.id`, `User.email`, `User.password`, `User.role`](data-model.md) y conservar sin cambios los campos de auditoría `User.createdAt` y `User.updatedAt`.
- [X] T006 [US1] Implementar firma/verificación JWT HS256 sin claim de expiración y autenticación con secreto por petición en `back/src/modules/auth/infrastructure/jwt-token.service.ts` y `back/src/modules/auth/presentation/jwt-auth.guard.ts`; usar los claims de sesión definidos en [data-model.md: `Session.id`, `Session.email`, `Session.role`](data-model.md), aceptar Bearer en GET y `body.token` en escrituras.
- [X] T007 [US1] Crear el decorador y guard de roles en `back/src/modules/auth/presentation/roles.decorator.ts` y `back/src/modules/auth/presentation/roles.guard.ts`; exigir rol permitido explícitamente en cada controlador y devolver 403 cuando no coincida.
- [X] T008 [US1] Registrar controladores, casos de uso, guardas, JWT y Prisma en `back/src/modules/auth/auth.module.ts` y `back/src/app.module.ts`; mantener login público y exigir `X-Jwt-Secret` en las solicitudes de autenticación requeridas.

---

## Fase 4: US2 — Consultar el catálogo y sus clasificaciones (P1)

**Objetivo**: Permitir a admin y manager listar productos, consultar detalles y obtener categorías/subcategorías existentes.

**Criterio de validación independiente**: Con token admin, `GET /products`, `GET /products/:id`, `GET /categories` y la consulta de subcategorías devuelven los datos relacionados; un UUID inexistente devuelve 404; UPC y fechas conservan el formato del contrato. La ampliación de lectura a manager se verifica en US4.

- [X] T009 [US2] Crear consultas Prisma de productos con categoría/subcategoría y serialización del detalle en `back/src/modules/products/infrastructure/prisma-catalog-read.repository.ts`; mapear los campos canónicos [data-model.md: `Product.id`, `Product.upc`, `Product.upcProvisional`, `Product.description`, `Product.subcategoryId`, `Product.sourceId`, `Product.dateAdded`, `Product.sourceUpdatedAt`, `Product.addedBy`, `Product.modifiedBy`, `Product.createdAt`, `Product.updatedAt`, `Category.id`, `Category.code`, `Category.name`, `Category.createdAt`, `Category.updatedAt`, `Subcategory.id`, `Subcategory.categoryId`, `Subcategory.code`, `Subcategory.name`, `Subcategory.createdAt`, `Subcategory.updatedAt`](data-model.md); exponer solamente los campos públicos definidos en el contrato.
- [X] T010 [US2] Implementar servicios de listado, detalle y consulta de categorías/subcategorías en `back/src/modules/products/application/products-read.service.ts` y `back/src/modules/products/application/categories-read.service.ts`; devolver 404 ante producto inexistente y conservar relaciones por código.
- [X] T011 [US2] Exponer `GET /products`, `GET /products/:id`, `GET /categories` y `GET /categories/:categoryCode/subcategories` en `back/src/modules/products/presentation/products-read.controller.ts`, `back/src/modules/products/presentation/categories.controller.ts` y `back/src/modules/products/products.module.ts`; proteger rutas con auth y declarar acceso admin, que US4 amplía a manager.

---

## Fase 5: US3 — Mantener productos como admin (P1)

**Objetivo**: Permitir alta, edición y eliminación de productos por admin con validaciones, integridad de categoría y UPC único.

**Criterio de validación independiente**: Admin crea, lee, edita y elimina un producto; campos obligatorios o relaciones inválidas dan 400, UPC repetido da 409, identificador inexistente da 404 y fechas/auditoría conservan lo enviado.

- [X] T012 [US3] Crear DTO completo de escritura con validación de UPC, descripción, códigos de clasificación, fechas, auditoría y token en `back/src/modules/products/presentation/dto/product-write.dto.ts`; aplicar las reglas de [data-model.md: `Product.upc`, `Product.description`, `Product.dateAdded`, `Product.sourceUpdatedAt`, `Product.addedBy`, `Product.modifiedBy`, `Category.code`, `Subcategory.code`](data-model.md).
- [X] T013 [US3] Implementar alta, edición y borrado en `back/src/modules/products/application/products-write.service.ts` y `back/src/modules/products/infrastructure/prisma-product-write.repository.ts`; validar relación `Category.code`/`Subcategory.categoryId`/`Subcategory.code`, persistir los campos canónicos [data-model.md: `Product.upc`, `Product.upcProvisional`, `Product.description`, `Product.subcategoryId`, `Product.dateAdded`, `Product.sourceUpdatedAt`, `Product.addedBy`, `Product.modifiedBy`](data-model.md), y mapear colisión de UPC a 409.
- [X] T014 [US3] Exponer `POST /products`, `PUT /products/:id`, `PATCH /products/:id`, `GET /products/:id/delete` y `DELETE /products/:id` en `back/src/modules/products/presentation/products-write.controller.ts` y `back/src/modules/products/products.module.ts`; usar el token de `body.token`, reservar las mutaciones a admin y mantener ambas rutas de borrado.

---

## Fase 6: US4 — Consultar sin modificar como manager (P1)

**Objetivo**: Hacer visible y verificable en el contrato que manager puede leer y no puede escribir.

**Criterio de validación independiente**: Con credenciales manager, las cuatro consultas de catálogo responden 200; POST, PUT, PATCH y ambas rutas de borrado responden 403 y el catálogo permanece sin cambios.

- [X] T015 [US4] Ampliar los permisos de lectura para que manager use los mismos cuatro GET de productos/clasificaciones que admin, conservando admin-only en POST, PUT, PATCH y ambas rutas de borrado; declarar la respuesta 403 en Swagger en `back/src/modules/products/presentation/products-read.controller.ts`, `back/src/modules/products/presentation/categories.controller.ts` y `back/src/modules/products/presentation/products-write.controller.ts`.

---

## Fase 7: Documentación y cierre

**Propósito**: Dejar comandos de arranque y contratos disponibles para el equipo evaluador.

- [X] T016 Actualizar la guía de arranque de `back/README.md` con `/docs`, rutas protegidas, credenciales de prueba, encabezados/tokens requeridos y enlace a `ia/specs/002-servicios-backend/quickstart.md`.

---

## Dependencias y orden de ejecución

### Dependencias entre fases

- **Preparación (Fase 1)**: sin dependencias.
- **Base compartida (Fase 2)**: depende de T001; bloquea todas las historias.
- **US1 (Fase 3)**: depende de Fase 2 y de la carga/cuentas de la feature `001-base-catalogo-datos`.
- **US2 (Fase 4)**: depende de US1 para autenticación; también necesita el catálogo cargado.
- **US3 (Fase 5)**: depende de US1, el modelo/carga de datos y la consulta de clasificación disponible en US2.
- **US4 (Fase 6)**: integra el comportamiento de lectura de US2 y las rutas de escritura de US3.
- **Documentación (Fase 7)**: depende de las rutas y contratos implementados.

### Dependencias entre historias

```text
001-base-catalogo-datos ──> US1 ──> US2 ──> US3 ──> US4 ──> Documentación
                                  └───────────────┘
```

US3 consume categorías/subcategorías disponibles vía US2 para validar el formulario. Se mantiene el orden P1 del spec; las historias comparten módulo de productos y contratos.

### Oportunidades de paralelismo

- T002 y T003 pueden avanzar en paralelo tras T001 (archivos distintos).
- T004 y T005 pueden avanzar en paralelo tras Fase 2 (controller/DTO frente a consulta de usuario).
- Las tareas restantes de US1 son secuenciales por dependencia de token, guard y registro de módulos.
- No se recomiendan historias paralelas: comparten registro de módulos y validación de contratos.

### Ejemplos de ejecución por historia

- **US1**: ejecutar T004 y T005 en paralelo; después T006, T007 y T008 en ese orden.
- **US2**: ejecutar T009 → T010 → T011; las consultas comparten contratos y servicio.
- **US3**: ejecutar T012 → T013 → T014; DTO, persistencia y controlador dependen en ese orden.
- **US4**: ejecutar T015 después de US2 y US3, porque amplía lectura y documenta las mutaciones ya existentes.

## Estrategia de implementación

1. Completar dependencias de datos y configuración base.
2. Implementar login y proteger rutas como primer incremento.
3. **MVP funcional**: US1 + US2 para autenticarse y consultar el catálogo.
4. Agregar US3 para escritura de admin y US4 para dejar documentada y validada la lectura manager frente a escrituras prohibidas.
5. Completar la guía de instalación en README.

## Notas

- Cada tarea empieza con checkbox, ID secuencial y rutas de archivo; `[P]` aparece solo cuando puede trabajarse en paralelo y `[USn]` en fases de historias.
- El esquema Prisma existente no requiere migración para esta feature.
- Las verificaciones independientes están definidas, pero no se agregaron tareas de creación/ejecución de pruebas automatizadas porque el spec no las pidió expresamente.

## Fase 6: Paginación del catálogo

- [X] T017 Añadir `page` y `pageSize` a `GET /products`, con tamaño predeterminado 5, máximo 100 y respuesta con elementos y metadatos de total, mediante `products-read.controller.ts`, `products-read.service.ts` y `prisma-catalog-read.repository.ts`.
