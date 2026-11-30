# Investigación y decisiones: Puntos extra UPC

**Fecha**: 2026-11-30
**Fuentes principales**: código y documentación del repositorio, historias HU-E1–HU-E3 en `tmp/PruebaTecnica_Productos_UPC.md`, constitución del proyecto.

## Decisiones

### D1. Reutilizar Jest y cubrir las reglas en sus límites existentes

**Decisión**: Mantener `back/package.json` con Jest 29 y el comando `npm test`. Agregar unidades para `ProductsWriteService` (campos requeridos donde sean responsabilidad de servicio, UPC único/duplicado), `LoginUseCase` y `RolesGuard`; verificar la validación DTO por separado en el límite HTTP donde importa.

**Rationale**: Jest y `ts-jest` ya están instalados. Actualmente `back/test/` cubre importación CSV, relaciones, idempotencia y usuarios, pero no reglas de productos ni login/roles. Aislar repositorios/token como dependencias mockeadas permite probar las reglas sin hacer depender las unidades de PostgreSQL.

**Alternativas consideradas**:
- Incorporar otra biblioteca de pruebas: descartada porque duplicaría la infraestructura existente.
- Usar solo pruebas E2E: descartada porque resulta más lenta y no aísla bien las reglas de aplicación pedidas como unitarias.
- Modificar nombres de scripts de package: innecesario; `npm test` ya es el comando general y `npm run test:integration` existe para PostgreSQL.

### D2. Exponer salud con estado parcial y respuesta HTTP no saludable

**Decisión**: Implementar `GET /health` público. Responder con un estado global y estados diferenciados de API y base de datos. Respuesta HTTP satisfactoria solo si Prisma puede ejecutar una comprobación breve; si falla, devolver estado no saludable sin detalles sensibles. Compose evalúa el código HTTP.

**Rationale**: La consigna pide saber el estado de API y conexión DB, y que el endpoint sirva como healthcheck. Un HTTP no exitoso cuando DB falla permite a Compose clasificar correctamente la API como no saludable. `PrismaService` ya centraliza la conexión y `AppController`/`AppService` son puntos de extensión existentes.

**Alternativas consideradas**:
- Devolver siempre HTTP 200 con un campo interno `status=unhealthy`: descartada porque un healthcheck HTTP genérico podría interpretar el servicio como sano sin procesar el cuerpo.
- Exponer el error DB completo: descartada porque el endpoint debe ser público y no debe filtrar configuración interna.

### D3. Añadir la API al Compose de backend

**Decisión**: Agregar un servicio API local al `back/docker-compose.yml`, construirlo desde `back/`, publicarlo en el puerto 3000, conectarlo a `db` mediante la red interna y configurar su healthcheck con `GET /health`. Ordenar inicio usando la salud del servicio `db`. Mantener las formas de arranque existentes en host.

**Rationale**: El Compose actual solo define `db` y `adminer`. La historia HU-E2 pide usar el endpoint como healthcheck de Compose; para representar la salud de la aplicación, tiene que existir un servicio API en ese Compose. En contenedor, PostgreSQL se alcanza mediante `db`, mientras que la API iniciada en host usa `localhost`.

**Alternativas consideradas**:
- Configurar `/health` como healthcheck de PostgreSQL: descartada porque comprobaría la DB, no el estado agregado de API y DB que exige HU-E2.
- Dejar la API fuera de Compose: descartada porque no se podría asignar el endpoint al healthcheck del contenedor de API.
- Reemplazar el arranque de host: descartado para preservar los comandos y el flujo local actualmente documentados.

### D4. Cerrar la carrera en selección dependiente con el mínimo cambio

**Decisión**: Asegurar que solo la respuesta de subcategorías para la categoría actualmente seleccionada puede actualizar las opciones; limpiar selección al cambiar y comunicar carga, lista vacía y error/reintento en el formulario.

**Rationale**: `ProductForm` ya filtra al cargar la categoría, limpia subcategoría en `changeCategory` y desactiva el selector sin categoría. La respuesta directa en `changeCategory` carece de una protección ante respuestas fuera de orden. La consulta proxy existente ya recibe la categoría y no requiere cambios de contrato.

**Alternativas consideradas**:
- Agregar un gestor de estado o librería de consultas: descartada para un formulario y carga simple.
- Cambiar el contrato API o filtrar toda la lista en cliente: innecesario porque backend ya expone subcategorías por categoría.

## Restricciones conocidas

- `/health` y la interfaz agregada no son cambios al esquema persistente.
- La disponibilidad de DB se verifica con consulta real, no solo con la existencia de un cliente Prisma inicializado.
- El indicador de salud no necesita métricas, trazas, autenticación ni SLA de producción.
- La carga fallida de clasificaciones no debe permitir enviar un producto con una clasificación no confirmada.
