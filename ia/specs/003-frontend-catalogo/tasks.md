# Tareas: Frontend del catálogo UPC

**Documentos base**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/frontend-service-contract.md](contracts/frontend-service-contract.md), [quickstart.md](quickstart.md)

**Prerrequisitos**: plan.md y spec.md; base de datos y servicios backend implementados.

**Organización**: tareas ordenadas por historia para mantener incrementos demostrables. No se agregan tareas de pruebas automatizadas: no fueron solicitadas. Cada historia contiene un recorrido manual independiente para aceptación.

**Formato**: `- [ ] [ID] [P?] [Story?] Descripción con ruta de archivo`

## Fase 1: Preparación (infraestructura compartida)

**Propósito**: dejar configuración segura y estilos base listos para las historias.

- [X] T001 Crear `front/.env.example` con `BACKEND_URL` y un valor de ejemplo para `JWT_SECRET`, y ajustar `front/.gitignore` para versionar solo el ejemplo y mantener ignorado el `.env` local.
- [X] T002 [P] Establecer tokens CSS globales para color, tipografía, espacio, foco y superficie en `front/src/app/globals.css`.

---

## Fase 2: Fundamentos (bloqueantes)

**Propósito**: definir tipos compartidos, transporte de servicios y manejo común de sesión antes de construir las vistas.

- [X] T003 [P] Definir los tipos de sesión en `front/src/lib/auth/types.ts`, siguiendo `data-model.md` para `Sesión.accessToken`, `Sesión.userId`, `Sesión.email` y `Sesión.role`.
- [X] T004 [P] Definir los tipos JSON compartidos en `front/src/lib/api/types.ts`, siguiendo `data-model.md` para `Producto.id`, `Producto.upcCode`, `Producto.upcProvisional`, `Producto.upcDescription`, `Producto.category`, `Producto.subcategory`, `Producto.dateAdded`, `Producto.updatedDate`, `Producto.addedBy`, `Producto.modifiedBy`, `Producto.sourceId`, `Producto.createdAt`, `Producto.updatedAt`, `Categoría.id`, `Categoría.code`, `Categoría.name`, `Subcategoría.id`, `Subcategoría.code`, `Subcategoría.name` y `Subcategoría.categoryCode`.
- [X] T005 [P] Crear el cliente de servicios exclusivo del servidor en `front/src/lib/api/server.ts`, leer `BACKEND_URL` y `JWT_SECRET` solo desde el entorno servidor, limitar destinos a las operaciones documentadas y traducir fallos de red sin exponer trazas.
- [X] T006 [P] Crear el cliente del navegador hacia endpoints del mismo Front en `front/src/lib/api/client.ts`, adjuntar el token de sesión en Bearer, enviar JSON y normalizar los estados de error descritos en `contracts/frontend-service-contract.md`.
- [X] T007 [P] Crear utilidades de sesión en `front/src/lib/auth/session.ts` para leer/escribir/borrar el token en `localStorage`, extraer `sub`, `email` y `role` para presentación, y rechazar claims/roles desconocidos.
- [X] T008 [P] Crear comprobaciones de presentación de permisos en `front/src/lib/auth/permissions.ts`, limitadas a decidir si se muestran acciones admin; el backend sigue siendo la autoridad de autorización.

**Punto de control**: los clientes comparten tipos; el secreto solo existe en ejecución servidor; sesión y permisos de presentación pueden ser consumidos por cualquier historia.

---

## Fase 3: Historia 1 — Iniciar sesión y acceder al catálogo (Prioridad: P1, MVP)

**Objetivo**: permitir login, reconocer el rol para la interfaz, persistir la sesión de prueba y cerrar sesión.

**Prueba independiente**: iniciar sesión con admin y manager; acceder al área privada con rol visible; recargar y conservar la sesión; cerrar sesión y verificar que una ruta privada vuelve a login. Probar credenciales erróneas y backend inaccesible.

### Implementación

- [X] T009 [P] [US1] Implementar `POST /api/auth/login` en `front/src/app/api/auth/login/route.ts`, validar el JSON de entrada, llamar al login backend con `X-Jwt-Secret`, devolver solo el token y evitar registrar credenciales o URL upstream.
- [X] T010 [P] [US1] Implementar el estado cliente de autenticación en `front/src/components/auth/auth-provider.tsx` usando `front/src/lib/auth/session.ts`, sin persistir contraseña ni secreto.
- [X] T011 [P] [US1] Crear el formulario accesible de login en `front/src/components/auth/login-form.tsx`, enviar credenciales al endpoint interno, mostrar error genérico comprensible y mantener la contraseña solo en memoria.
- [X] T012 [US1] Crear la página de acceso en `front/src/app/login/page.tsx` y conectarla con `front/src/components/auth/login-form.tsx`.
- [X] T013 [US1] Actualizar `front/src/app/layout.tsx` y crear `front/src/app/(private)/layout.tsx` y `front/src/components/layout/app-shell.tsx` para idioma español, navegación privada, rol actual, cierre de sesión y redirección de sesión ausente.
- [X] T014 [US1] Implementar el destino inicial en `front/src/app/page.tsx` y una vista privada mínima en `front/src/app/(private)/products/page.tsx` para demostrar llegada autenticada hasta que la Historia 2 incorpore los datos reales.

**Punto de control**: la sesión de prueba funciona después de recargar; logout borra el token; visitante sin sesión no ve la zona privada.

---

## Fase 4: Historia 2 — Consultar productos y clasificaciones (Prioridad: P1)

**Objetivo**: mostrar el catálogo, detalle, clasificación y auditoría a ambos roles.

**Prueba independiente**: con admin o manager autenticado, cargar el listado, abrir un detalle y volver; comprobar estado vacío/error, UPC con ceros iniciales, fechas y clasificación; probar un identificador inexistente y pérdida de sesión.

### Implementación

- [X] T015 [P] [US2] Implementar `GET /api/products` en `front/src/app/api/products/route.ts`, reenviar el Bearer y añadir `X-Jwt-Secret` al `GET /products` upstream.
- [X] T016 [P] [US2] Implementar `GET /api/products/:id` en `front/src/app/api/products/[id]/route.ts` y traducir 401/403/404/502 según `contracts/frontend-service-contract.md`.
- [X] T017 [P] [US2] Crear el listado accesible en `front/src/components/products/product-table.tsx`, mostrando los datos de producto, UPC provisional, clasificación y estados de carga/vacío/error.
- [X] T018 [P] [US2] Crear la presentación de detalle en `front/src/components/products/product-detail.tsx`, incluyendo auditoría y navegación de regreso al catálogo.
- [X] T019 [US2] Reemplazar la vista mínima de `front/src/app/(private)/products/page.tsx` por carga y presentación de datos usando `front/src/lib/api/client.ts` y `front/src/components/products/product-table.tsx`.
- [X] T020 [US2] Crear `front/src/app/(private)/products/[id]/page.tsx` para cargar un producto y presentarlo con `front/src/components/products/product-detail.tsx`, incluyendo salida clara ante 404 y sesión inválida.

**Punto de control**: admin y manager consultan listado/detalle; la interfaz conserva formato UPC y significado temporal recibido.

---

## Fase 5: Historia 3 — Mantener productos como administrador (Prioridad: P1)

**Objetivo**: permitir a admin crear, editar y eliminar productos con clasificación válida y errores recuperables.

**Prueba independiente**: como admin, crear, editar y eliminar producto; cambiar categoría y comprobar que se limpia la subcategoría anterior; probar datos inválidos, UPC duplicado, cancelación de borrado y error temporal conservando el formulario.

### Implementación

- [X] T021 [P] [US3] Implementar `GET /api/categories` en `front/src/app/api/categories/route.ts` con autenticación upstream para obtener categorías de formularios.
- [X] T022 [P] [US3] Implementar `GET /api/categories/:categoryCode/subcategories` en `front/src/app/api/categories/[categoryCode]/subcategories/route.ts` para cargar únicamente subcategorías de la categoría elegida.
- [X] T023 [P] [US3] Añadir `POST /api/products` en `front/src/app/api/products/route.ts`, validar cuerpo, tomar el token de Bearer, añadirlo como `body.token` upstream y traducir validación/conflicto sin perder el estado.
- [X] T024 [P] [US3] Añadir `PUT` y `DELETE` a `front/src/app/api/products/[id]/route.ts`; enviar `body.token` y `X-Jwt-Secret` al backend, usando DELETE para el borrado del navegador.
- [X] T025 [P] [US3] Crear `front/src/components/products/product-form.tsx` para alta/edición, consultando categorías, filtrando subcategorías por categoría y presentando los campos de escritura definidos en `data-model.md` para `Producto.upcCode`, `Producto.upcDescription`, `Producto.category`, `Producto.subcategory`, `Producto.dateAdded`, `Producto.updatedDate`, `Producto.addedBy` y `Producto.modifiedBy`.
- [X] T026 [US3] Crear `front/src/app/(private)/products/new/page.tsx` y `front/src/app/(private)/products/[id]/edit/page.tsx` para enviar alta/edición desde `front/src/components/products/product-form.tsx`, precargar edición y preservar fechas/auditoría de origen.
- [X] T027 [P] [US3] Crear `front/src/components/products/product-actions.tsx` con controles de escritura solo para rol admin y confirmación antes de eliminar.
- [X] T028 [US3] Integrar `front/src/components/products/product-actions.tsx` en `front/src/components/products/product-table.tsx` y `front/src/components/products/product-detail.tsx`, refrescando la información después de las operaciones exitosas.

**Punto de control**: alta, edición y borrado funcionan para admin; validaciones backend se muestran sin perder los valores ingresados.

---

## Fase 6: Historia 4 — Consultar sin modificar como manager (Prioridad: P1)

**Objetivo**: asegurar que manager conserve lectura completa y no acceda a páginas ni acciones de escritura.

**Prueba independiente**: iniciar como manager, revisar listado/detalle, intentar abrir directamente las rutas de alta/edición y confirmar que no hay controles de escritura; comprobar manejo seguro de una respuesta 403.

### Implementación

- [X] T029 [P] [US4] Crear `front/src/components/auth/admin-route.tsx` y aplicarlo en `front/src/app/(private)/products/new/page.tsx` y `front/src/app/(private)/products/[id]/edit/page.tsx` para redirigir al manager a una vista de lectura segura.
- [X] T030 [P] [US4] Completar el manejo de 403 en `front/src/lib/api/client.ts` y `front/src/components/products/product-form.tsx` con mensaje de permiso insuficiente, sin reintento automático ni pérdida de la vista segura.

**Punto de control**: manager conserva las consultas y ningún camino de interfaz le habilita operaciones de escritura; la API sigue aplicando el rechazo definitivo.

---

## Fase 7: Pulido y preocupaciones transversales

**Propósito**: completar documentación local y consistencia responsive/accesible de las vistas.

- [X] T031 [P] Ajustar diseño responsive, focos y estados visibles en `front/src/components/auth/login-form.module.css`, `front/src/components/products/product-table.module.css`, `front/src/components/products/product-detail.module.css` y `front/src/components/products/product-form.module.css`.
- [X] T032 [P] Actualizar `front/README.md` con configuración de `.env`, arranque simultáneo en puertos 3000/3001, cuentas de prueba y enlace a la guía `ia/specs/003-frontend-catalogo/quickstart.md`.
- [X] T033 [P] Crear `front/src/components/ui/feedback.tsx` con presentación accesible y consistente de alertas, errores y estados vacíos, e integrarlo en `front/src/components/auth/login-form.tsx`, `front/src/components/products/product-table.tsx` y `front/src/components/products/product-form.tsx`.

---

## Dependencias y orden de ejecución

### Dependencias por fase

- **Preparación (Fase 1)**: sin dependencias; T001 y T002 pueden avanzar en paralelo.
- **Fundamentos (Fase 2)**: depende de Fase 1 y bloquea las historias. T003/T004 son independientes; T005 depende de T004; T006/T007 dependen de T003; T008 depende de T003.
- **Historia 1 (Fase 3)**: depende de fundamentos; entrega sesión autenticada y layout privado mínimos.
- **Historia 2 (Fase 4)**: depende de US1 para acceder al área privada y del cliente compartido; sus lecturas habilitan los tipos de consulta usados después.
- **Historia 3 (Fase 5)**: depende de US2 porque amplía sus Route Handlers de productos y conecta acciones a las vistas existentes.
- **Historia 4 (Fase 6)**: depende de US3 para proteger las rutas y acciones de escritura implementadas.
- **Pulido (Fase 7)**: depende de todas las historias seleccionadas.

### Dependencias entre historias

- **US1 (P1)**: tras preparación y fundamentos; puede demostrarse sin catálogo cargado mostrando acceso y rol en la vista privada mínima.
- **US2 (P1)**: tras US1; habilita lectura independiente para ambos roles.
- **US3 (P1)**: tras US2; usa formularios y agrega métodos de escritura a las rutas internas creadas por US2.
- **US4 (P1)**: tras US3; cierra el acceso visual y de navegación a las operaciones ya presentes.

### Oportunidades de paralelización

- Preparación: T001 y T002.
- Fundamentos: T003 y T004; luego T006/T007 pueden avanzar en paralelo, y T005 es independiente de ellos una vez listos los tipos requeridos.
- US1: T009, T010 y T011 usan contratos estables y archivos distintos; después T012/T013/T014 se integran en ese orden.
- US2: T015/T016 y T017/T018 pueden avanzar en paralelo; T019/T020 integran las piezas correspondientes.
- US3: T021–T025 usan rutas/componentes separados; T026 y T027 pueden avanzar en paralelo tras definir ProductForm; T028 integra las acciones.
- US4: T029 y T030 tocan rutas/componentes distintos y pueden hacerse en paralelo una vez terminado US3.
- Pulido: T031/T032 son independientes; integrar T033 después de que estén creadas las vistas de cada historia.

## Ejemplos de trabajo paralelo

```text
US1: T009 login Route Handler | T010 auth provider | T011 login form
US2: T015 lista upstream | T016 detalle upstream | T017 tabla | T018 detalle UI
US3: T021 categorías | T022 subcategorías | T023 alta upstream | T024 edición/borrado upstream | T025 formulario
US4: T029 bloqueo de ruta | T030 manejo de 403
Pulido: T031 CSS responsive | T032 README
```

## Estrategia de implementación

### MVP por etapas

1. Completar preparación y fundamentos para configurar servicios, tipos y sesión.
2. Entregar **US1** como primer incremento demostrable: login, rol, protección de área privada y logout.
3. Incorporar **US2** para que el MVP práctico permita consultar datos reales del catálogo.
4. Entregar **US3** para el mantenimiento admin y **US4** para cerrar autorización de presentación manager.
5. Aplicar pulido transversal cuando los recorridos principales estén conectados.

**Alcance mínimo de demostración recomendado**: US1 + US2. US1 sola valida autenticación; US2 completa el primer flujo de negocio visible.

## Fase 9: Paginación y feedback de operaciones

- [X] T036 [US2] Añadir paginación al listado backend con tamaño predeterminado de cinco y metadatos de total/página en `back/src/modules/products/presentation/products-read.controller.ts`, `back/src/modules/products/application/products-read.service.ts` y `back/src/modules/products/infrastructure/prisma-catalog-read.repository.ts`.
- [X] T037 [US2] Integrar paginación remota de cinco registros por página en `front/src/app/api/products/route.ts`, `front/src/app/(private)/products/page.tsx` y `front/src/components/products/product-table.tsx`.
- [X] T038 [US3] Ocultar la fecha de actualización de origen en el formulario y derivarla sin intervención del usuario al crear en `front/src/components/products/product-form.tsx`.
- [X] T039 [US3] Crear toast reutilizable para éxito, error e información e integrarlo con las operaciones de alta, edición y borrado en `front/src/components/ui/toast.tsx` y componentes de productos.
- [X] T040 [US3] Añadir iconos accesibles a acciones de edición/borrado y mejorar el botón de nuevo producto.
- [X] T041 [US2] Quitar el contador duplicado de arriba de la tabla, convertir el enlace de detalle a icono accesible, agregar filas alternadas con hover y selector de 5/10/25/50 registros debajo de la tabla.
- [X] T042 [US3] Reemplazar el popover de confirmación de borrado por un modal centrado y accesible, y conservar la notificación de éxito mediante toast.
- [X] T043 [US2/US3] Agrupar detalle junto a las demás acciones, agregar tooltips visuales accesibles y mostrar el progreso de 12 dígitos UPC en el formulario.
- [X] T044 [US3] Rotular el botón de edición como «Actualizar productos», reorganizar el detalle para destacar la clasificación y normalizar colores de botones por tipo de acción.
- [X] T045 [US1] Mostrar el control de cierre de sesión solo como icono y explicar su función con tooltip accesible.

## Notas

- Las tareas originales de historias afectan archivos de `front/`; la Fase 9 amplía explícitamente el contrato de lectura backend para soportar paginación. No se modifica el esquema PostgreSQL.
- Los campos restringidos siguen las definiciones de `data-model.md`; los requisitos definitivos de escritura se validan también en NestJS.
- No se agregan pruebas automatizadas en esta lista. Los criterios independientes de cada historia derivan de los escenarios de aceptación y `quickstart.md`.


## Fase 8: Convergencia

- [X] T034 [US3] Actualizar el catálogo visible después de eliminar un producto desde la tabla, conforme a US3/AC5 (partial).
- [X] T035 [US3] Permitir reintentar la carga de categorías y subcategorías cuando falle, conforme a US3/casos límite (partial).

