# Plan de implementación: Puntos extra de la prueba UPC

**Rama actual**: `004-puntos-extra` | **Fecha**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificación de las historias extra HU-E1 (pruebas automatizadas), HU-E2 (salud de API y base de datos) y HU-E3 (selección dependiente Categoría → SubCategoría).

## Resumen

Completar los tres extras sobre la solución existente. HU-E1 agrega cobertura Jest unitaria para las reglas de producto y autenticación que hoy no tienen pruebas, conservando el comando `npm test`. HU-E2 incorpora `GET /health`, una comprobación real de Prisma/PostgreSQL y un servicio API en el Compose existente para asociar el endpoint como healthcheck; hoy Compose solo contiene PostgreSQL y Adminer. HU-E3 cierra brechas del formulario Next.js existente: evitar que respuestas de subcategorías de una categoría anterior reemplacen las opciones actuales y comunicar estados de carga, vacío y error. Las historias obligatorias y el modelo persistente no se rediseñan.

## Contexto técnico

**Lenguaje/versión**: TypeScript 5.7 en backend y TypeScript 5 en frontend; Node.js 22 LTS según la guía del proyecto.

**Dependencias principales**: NestJS 11, Prisma Client 6.19, PostgreSQL 16, Jest 29 y `ts-jest`; Next.js 16.4.6 y React 19.3.0. No se prevén dependencias nuevas.

**Almacenamiento**: PostgreSQL existente en `back/docker-compose.yml`; no se requieren cambios de esquema ni nuevos datos persistentes.

**Pruebas**: Jest ya está instalado y `back/package.json` define `npm test` y `npm run test:integration`. Actualmente las pruebas se enfocan en importación, relaciones, idempotencia y usuarios; se agregarán pruebas unitarias de reglas de escritura/login/roles y pruebas de salud en los límites adecuados.

**Plataforma objetivo**: Desarrollo local con servicios Node.js en contenedores Docker Compose; el Front puede continuar ejecutándose en el host en el puerto 3001 y consumir la API por el puerto publicado 3000.

**Tipo de proyecto**: Monorepo web con API NestJS/Express, Front Next.js App Router y PostgreSQL.

**Objetivos de rendimiento**: Sin SLA nuevo. `/health` debe completar la comprobación de conectividad en el plazo del `timeout` configurado para el healthcheck y no bloquear el servicio si PostgreSQL no responde.

**Restricciones**: Mantener contratos de HU-01–HU-04; `/health` será público y no devolverá secretos ni detalles de conexión. El endpoint reportará API y base de datos y usará una respuesta no saludable cuando la dependencia no responda. La API se agregará al Compose actual, que hoy solo ejecuta DB/Adminer; se mantendrá posible ejecutar API en el host. Mantener PostgreSQL y autenticación como responsabilidades backend. No se agregan dependencias del Front ni CRUD de clasificaciones.

**Escala/alcance**: Catálogo de evaluación local, dos roles (`admin`, `manager`), una API y un formulario existente. El trabajo se limita a HU-E1–HU-E3 y a los cambios operativos mínimos para que el healthcheck de la API sea ejecutable desde Compose.

## Verificación de constitución

*Puerta: debe pasar antes de investigar y nuevamente al concluir el diseño.*

| Principio / restricción | Estado | Evidencia de alineación |
|---|---|---|
| I. Requisitos guiados por especificación | Cumple | Cada decisión de diseño deriva de FR y escenarios de HU-E1–HU-E3; tareas y validaciones se detallarán después con Spec Kit. |
| II. Arquitectura hexagonal pragmática | Cumple | Las pruebas unitarias se ubican junto a los límites de aplicación existentes y aíslan dependencias; la salud reutiliza PrismaService y no crea una capa genérica de monitoreo. |
| III. Integridad y seguridad en servidor | Cumple | `/health` solo informa estados, no expone secretos ni credenciales; Prisma sigue siendo el camino para verificar conectividad. Compose consume el endpoint publicado internamente. |
| IV. Experiencia responsive, accesible y reutilizable | Cumple | HU-E3 conserva el formulario actual y presenta estados de clasificación en controles comprensibles y accesibles; no agrega un sistema visual. |
| V. Calidad verificable e incremental | Cumple | Se reutiliza Jest, se agregan casos para reglas críticas y se describen validaciones de salud y de selección dependiente. |
| Restricciones técnicas y documentación en español | Cumple | Se mantienen NestJS, Next.js, PostgreSQL y Prisma; documentación y comandos se registran en español y dentro de `ia/`. |

**Puerta inicial**: Aprobada. No se detectan violaciones a la constitución.

## Estructura del proyecto

### Documentación de esta feature

```text
ia/specs/004-puntos-extra/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── health.md
│   └── seleccion-dependiente.md
└── quickstart.md
```

### Código fuente objetivo

```text
back/
├── Dockerfile                         # Imagen local de la API para Compose
├── docker-compose.yml                 # DB existente + API y healthcheck
├── src/
│   ├── app.controller.ts              # Mantener ruta raíz; exponer /health
│   ├── app.service.ts                 # Estado de API y comprobación DB
│   ├── shared/database/prisma.service.ts
│   ├── modules/products/application/   # Regla UPC único
│   └── modules/auth/application/       # Login y autenticación
└── test/
    ├── products-write.service.spec.ts # Reglas de producto
    ├── login.use-case.spec.ts         # Login y token
    ├── roles.guard.spec.ts             # Autorización por rol
    └── health.e2e-spec.ts              # Contrato HTTP y estado DB

front/src/components/products/product-form.tsx # Estado dependiente con carreras cubiertas
```

**Decisión de estructura**: Reutilizar `AppController`, `AppService` y el `PrismaService` global para `/health`, evitando un módulo de monitoreo de una sola ruta. Mantener pruebas Jest bajo `back/test/`, con unidades aisladas para reglas de aplicación y una prueba de integración del endpoint. Agregar la API como servicio en el Compose de `back/`: de otro modo, la condición de HU-E2 no puede observar el endpoint como healthcheck de API, ya que actualmente solo está definido el contenedor de PostgreSQL. Conservar ejecución local de API mediante los scripts existentes. En el Front, ajustar `ProductForm` y su estado de carga sin reemplazar las rutas proxy de categorías/subcategorías.

## Fase 0: investigación y decisiones

La investigación está documentada en [research.md](research.md). No quedan decisiones bloqueantes.

- Jest y los comandos de backend ya están instalados; el hueco es de cobertura de dominio y autenticación, no de infraestructura de pruebas.
- La API ya usa PrismaService global y `AppController` para la raíz. La opción de mínimo cambio es exponer salud allí e inyectar PrismaService para una consulta de conectividad.
- Compose actualmente no ejecuta la API. Para cumplir que el estado del endpoint `/health` gobierne el estado del servicio API, se agregará un servicio local que construye la aplicación, espera a PostgreSQL saludable y realiza un healthcheck HTTP. Esto requiere que la URL de la base dentro del contenedor use el hostname `db`; el `.env` local para API ejecutada en host conserva `localhost`.
- El Front ya vuelve a consultar subcategorías y borra la selección anterior. La carga directa de `changeCategory` no está protegida contra respuestas fuera de orden, aunque el efecto de carga inicial sí cancela actualizaciones obsoletas. El diseño mantiene una sola fuente de opciones por categoría y asegura que una respuesta antigua no sobrescriba la lista actual.

## Fase 1: diseño y contratos

- [Modelo de datos](data-model.md): entidades persistentes existentes y estados efímeros de salud, pruebas y clasificación; no se agregan tablas.
- [Contrato de salud](contracts/health.md): método, ruta, estados HTTP y forma de respuesta para salud API/DB y healthcheck de Compose.
- [Contrato de selección dependiente](contracts/seleccion-dependiente.md): transiciones del formulario, estados de carga/vacío/error y política ante respuestas obsoletas.
- [Quickstart](quickstart.md): validar pruebas Jest, salud de API/DB con Compose y comportamiento del formulario con las dos cuentas.

## Puerta constitucional posterior al diseño

| Principio | Estado | Evidencia del diseño |
|---|---|---|
| Requisitos y flujo Spec Kit | Cumple | Cada contrato está trazado a una historia/FR; `tasks.md` será generado por `$speckit-tasks`. |
| Simplicidad | Cumple | Se amplían servicios Nest existentes y el formulario actual; no se incorpora biblioteca de pruebas, monitorización ni gestión de estado. |
| Integridad y seguridad | Cumple | Salud pública limitada a estado/indicador de base; no se exponen errores internos o configuración. JWT y permisos de productos no se cambian. |
| Responsive y accesibilidad | Cumple | Los cambios de estados mantienen etiquetas, disabled/loading y mensajes visibles en el formulario existente. |
| Verificación incremental | Cumple | Jest cubre reglas de negocio; quickstart contempla DB conectada/desconectada, API en Compose y cambios de categoría/error/vacío. |
| Restricciones técnicas | Cumple con excepción operativa acotada | Agregar API al Compose amplía el modo local de arranque para cumplir HU-E2; se preservan `npm run start:dev` y el Front fuera de Compose. |

**Puerta posterior al diseño**: Aprobada. La modificación de Compose es necesaria para satisfacer el criterio explícito de healthcheck y no cambia contratos obligatorios.

## Fase 2: implementación

Se desglosa en `$speckit-tasks`. Orden recomendado: pruebas de reglas y autenticación; endpoint y contrato de salud; empaquetado/healthcheck Compose; cierre de carreras y estados del formulario; actualización de guías; verificación integral de aceptación.
