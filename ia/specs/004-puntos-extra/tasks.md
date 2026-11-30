# Tasks: Puntos extra de la prueba UPC

**Input**: Design documents from `ia/specs/004-puntos-extra/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: HU-E1 solicita explícitamente pruebas Jest para reglas de productos, login y permisos. Se incluyen pruebas automatizadas de salud para cubrir el nuevo comportamiento backend. Las pruebas HU-E1 son de regresión/caracterización para reglas ya implementadas y deben pasar con el comportamiento existente; T006 define comportamiento nuevo y se escribe antes de T007. La validación de selección dependiente se hace con los escenarios manuales de `quickstart.md`, ya que el Front no tiene infraestructura de pruebas UI configurada.

**Organization**: Tareas agrupadas por historia para permitir implementación y validación incremental.

## Fase 1: Preparación

**Propósito**: El monorepo, Jest y las aplicaciones ya están inicializados. No se requiere crear proyectos ni instalar dependencias antes de empezar.

## Fase 2: Fundamentos compartidos

**Propósito**: No hay bloqueos compartidos nuevos. Las tres historias reutilizan el backend, Compose, el Front y la configuración de pruebas existentes; pueden empezar de forma independiente.

---

## Fase 3: HU-E1 — Verificar reglas del catálogo automáticamente (P1)

**Objetivo**: Probar automáticamente los campos obligatorios, la unicidad de UPC, login y permisos por rol, conservando el comando Jest existente.

**Prueba independiente**: Desde `back/`, `npm test -- --runInBand` termina con código 0 cuando pasan las reglas y distinto de cero al introducir una regresión en un caso cubierto.

### Pruebas e implementación de HU-E1

- [X] T001 [P] [US1] Agregar pruebas de validación de `Producto.upcCode`, `Producto.categoryCode` y `Producto.subCategoryCode` requeridos en `back/test/product-write.dto.spec.ts`, usando las reglas de `ia/specs/004-puntos-extra/data-model.md`.
- [X] T002 [P] [US1] Agregar pruebas de alta y actualización para UPC duplicado y disponible sobre `ProductsWriteService` en `back/test/products-write.service.spec.ts`; citar la regla canónica `Producto.upcCode` de `ia/specs/004-puntos-extra/data-model.md`.
- [X] T003 [P] [US1] Agregar pruebas de login válido, usuario inexistente, contraseña incorrecta y secreto ausente para `LoginUseCase` en `back/test/login.use-case.spec.ts`, usando `Cuenta.username` y `Cuenta.password` de `ia/specs/004-puntos-extra/data-model.md`.
- [X] T004 [P] [US1] Agregar pruebas de acceso admin/manager para `RolesGuard` en `back/test/roles.guard.spec.ts`, usando los permisos de `Cuenta.role` definidos en `ia/specs/004-puntos-extra/data-model.md`.
- [X] T005 [US1] Ejecutar `npm test -- --runInBand` desde `back/` y corregir cualquier regresión demostrada en `back/src/modules/products/application/products-write.service.ts`, `back/src/modules/auth/application/login.use-case.ts` o `back/src/modules/auth/presentation/roles.guard.ts`, sin cambiar los contratos existentes.

**Checkpoint**: Los cuatro casos mínimos exigidos por HU-E1 (campos, UPC único, login y permisos) se ejecutan con Jest y el comando retorna el resultado correcto.

---

## Fase 4: HU-E2 — Consultar la salud del servicio (P2)

**Objetivo**: Exponer `/health` con estado API/DB y ejecutar la API en Compose para que el endpoint sea el healthcheck del servicio.

**Prueba independiente**: Con Compose, la API alcanza estado saludable cuando PostgreSQL responde; al detener DB, `/health` responde no saludable y Compose lo refleja. El payload cumple `ia/specs/004-puntos-extra/contracts/health.md`.

### Pruebas e implementación de HU-E2

- [X] T006 [P] [US2] Agregar pruebas unitarias de `AppService` para DB disponible y error de conectividad, comprobando `Estado de salud.status`, `Estado de salud.checks.api` y `Estado de salud.checks.database` según `ia/specs/004-puntos-extra/data-model.md`, en `back/test/app-health.spec.ts`.
- [X] T007 [US2] Implementar `GET /health` público en `back/src/app.controller.ts` y la comprobación API/Prisma en `back/src/app.service.ts`; responder según el contrato `ia/specs/004-puntos-extra/contracts/health.md` y los campos `Estado de salud.status`, `Estado de salud.checks.api` y `Estado de salud.checks.database` de `ia/specs/004-puntos-extra/data-model.md`, sin incluir errores internos ni configuración sensible.
- [X] T008 [P] [US2] Crear `back/Dockerfile` para compilar y ejecutar la API Nest existente en producción local, incluyendo generación de Prisma Client y puerto 3000, sin copiar `.env` ni credenciales locales a la imagen.
- [X] T009 [US2] Agregar el servicio API a `back/docker-compose.yml`, publicar el puerto 3000, configurar `DATABASE_URL` con el hostname de servicio `db`, esperar a que DB esté saludable y configurar el healthcheck HTTP de `/health`; conservar el servicio DB y el perfil Adminer existentes.
- [X] T010 [US2] Documentar en `back/README.md` cómo iniciar y detener API+DB con Compose, consultar `/health`, interpretar el estado no saludable y continuar usando `npm run start:dev` desde host; alinear comandos y resultados con `ia/specs/004-puntos-extra/quickstart.md`.

**Checkpoint**: `/health` distingue API y DB, no revela secretos, y Compose informa la salud real del servicio API.

---

## Fase 5: HU-E3 — Elegir subcategorías según categoría (P3)

**Objetivo**: Completar el formulario existente para que las opciones y el valor elegido siempre correspondan a la categoría vigente, incluidos cambios rápidos, vacío y error.

**Prueba independiente**: Seguir los recorridos del Front en `ia/specs/004-puntos-extra/quickstart.md`; al cambiar categorías, solo aparecen sus subcategorías, una respuesta obsoleta se ignora y no se puede guardar sin una subcategoría válida.

### Implementación de HU-E3

- [X] T011 [US3] Actualizar `ProductForm` en `front/src/components/products/product-form.tsx` para ignorar respuestas de categorías anteriores, limpiar la subcategoría al cambiar categoría, y bloquear selección/envío mientras carga, si la lista está vacía o si falla la consulta; mostrar vacío/error y reintento según `ia/specs/004-puntos-extra/contracts/seleccion-dependiente.md`, respetando `Estado del formulario.categoryCode`, `Estado del formulario.subCategoryCode`, `Estado del formulario.subcategories` y `Estado del formulario.queryStatus` de `ia/specs/004-puntos-extra/data-model.md`.
- [ ] T012 [US3] Ejecutar los escenarios de selección, cambio rápido con respuestas fuera de orden, lista vacía, error/reintento y rol manager de `ia/specs/004-puntos-extra/quickstart.md`; actualizar ese documento si los controles visibles o pasos del formulario difieren.

**Checkpoint**: El formulario nunca ofrece ni envía una subcategoría de una categoría distinta y comunica estados de carga, vacío y error.

---

## Fase 6: Pulido y validación integral

**Propósito**: Confirmar que las tres ampliaciones conviven con el alcance obligatorio.

- [X] T013 Ejecutar `npm test -- --runInBand` y `npm run build` desde `back/`, además de `npm run lint` y `npm run build` desde `front/`; corregir solo fallos relacionados con HU-E1–HU-E3 sin cambiar el comportamiento obligatorio de HU-01–HU-04, en los proyectos `back/` y `front/`.

---

## Dependencias y orden de ejecución

### Dependencias por fase

- **Preparación**: completada por la estructura y paquetes existentes; no bloquea trabajo adicional.
- **Fundamentos compartidos**: no requiere tareas nuevas.
- **HU-E1**: independiente; las pruebas T001–T004 pueden escribirse en paralelo. T005 depende de ellas.
- **HU-E2**: independiente de HU-E1 y HU-E3. T006 valida el comportamiento; T008 puede avanzar en paralelo. T007 precede a T009; T009 requiere tanto el endpoint de T007 como la imagen de T008. T010 documenta el servicio ya integrado.
- **HU-E3**: independiente de HU-E1 y HU-E2. T012 depende de T011.
- **Pulido**: T013 depende de las historias que se decida incluir en la entrega.

### Orden entre historias

```text
HU-E1 (P1) ──┐
HU-E2 (P2) ──┼──> Validación integral (T013)
HU-E3 (P3) ──┘
```

Las historias no tienen dependencias funcionales entre sí y pueden desarrollarse en paralelo si hay capacidad. El orden sugerido para una sola persona es HU-E1 → HU-E2 → HU-E3.

### Oportunidades de paralelismo

- **HU-E1**: T001, T002, T003 y T004 trabajan en archivos diferentes y se pueden abordar en paralelo; T005 integra el resultado.
- **HU-E2**: T006 y T008 se pueden abordar en paralelo; T007 depende de T006 si se sigue TDD; T009 depende de T007 y T008; T010 depende de la integración Compose.
- **HU-E3**: T011 y T012 son secuenciales porque T012 valida el comportamiento implementado.
- **Entre historias**: HU-E1, HU-E2 y HU-E3 se pueden asignar a personas distintas después de revisar límites de archivos y coordinar cambios de README/Compose.

## Ejemplos de ejecución en paralelo

### HU-E1

```text
T001 → back/test/product-write.dto.spec.ts
T002 → back/test/products-write.service.spec.ts
T003 → back/test/login.use-case.spec.ts
T004 → back/test/roles.guard.spec.ts
```

### HU-E2

```text
T006 → back/test/app-health.spec.ts
T008 → back/Dockerfile
```

### Historias independientes

```text
Developer A: HU-E1 (T001–T005)
Developer B: HU-E2 (T006–T010)
Developer C: HU-E3 (T011–T012)
```

## Estrategia de implementación

### MVP de puntos extra

1. Completar T001–T005 (HU-E1), el primer extra y la prioridad P1.
2. Detenerse y verificar el comando Jest y la cobertura mínima antes de seguir.
3. Completar HU-E2 para sumar monitoreo operativo y estado de Compose.
4. Completar HU-E3 para cerrar el comportamiento ya empezado del formulario.
5. Ejecutar T013 y los escenarios documentados de cada historia.

HU-E1 es el MVP incremental del alcance extra, pero la puntuación adicional total depende de completar los extras que se decida entregar.
