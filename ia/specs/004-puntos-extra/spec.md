# Feature Specification: Puntos extra de la prueba UPC

**Feature Branch**: `004-puntos-extra`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Quiero crear la especificación para avanzar con las tareas que dan puntos extras. Ya tengo la BD, back y front con el primer alcance."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Verificar reglas del catálogo automáticamente (Priority: P1)

Como responsable del producto, quiero ejecutar pruebas automatizadas de las reglas de productos y autenticación para detectar regresiones en los flujos ya entregados.

**Why this priority**: La verificación automatizada cubre reglas críticas existentes y da confianza para evolucionar el proyecto; es el primer extra sugerido por la consigna.

**Independent Test**: Ejecutar el comando de pruebas documentado y comprobar que los casos de campos obligatorios, UPC único, login y permisos por rol se reportan correctamente.

**Acceptance Scenarios**:

1. **Given** las reglas de producto implementadas, **When** se ejecuta la verificación automatizada, **Then** hay casos que comprueban el rechazo de campos obligatorios ausentes y de UPC duplicados.
2. **Given** las cuentas y permisos definidos, **When** se ejecuta la verificación de autenticación y autorización, **Then** se comprueban login válido e inválido y los permisos de admin y manager.
3. **Given** que alguna regla deja de cumplirse, **When** se ejecuta el comando documentado, **Then** la ejecución informa el fallo y termina con resultado fallido.

---

### User Story 2 - Consultar la salud del servicio (Priority: P2)

Como operador, quiero consultar un indicador de salud que incluya la API y la conexión a la base de datos para detectar rápidamente si el sistema está disponible.

**Why this priority**: Facilita la operación local del sistema y permite que el entorno de contenedores detecte cuándo la aplicación está lista.

**Independent Test**: Consultar el indicador con la base de datos disponible y no disponible, y verificar tanto su respuesta como el resultado del healthcheck del servicio correspondiente.

**Acceptance Scenarios**:

1. **Given** que la API y la base de datos están disponibles, **When** se consulta `/health`, **Then** la respuesta informa que ambos componentes están saludables.
2. **Given** que la base de datos no está disponible, **When** se consulta `/health`, **Then** la respuesta identifica la dependencia no saludable y el resultado no indica salud completa.
3. **Given** el entorno iniciado mediante Compose, **When** el servicio de API supera o falla la comprobación de salud configurada, **Then** Compose lo informa como saludable o no saludable según el resultado.

---

### User Story 3 - Elegir subcategorías según categoría (Priority: P3)

Como administrador, quiero que al elegir una categoría se muestren únicamente sus subcategorías para clasificar productos correctamente.

**Why this priority**: Reduce errores de clasificación en el formulario existente y completa el extra de experiencia de usuario sin ampliar el catálogo administrable.

**Independent Test**: Abrir el formulario de producto, elegir distintas categorías y verificar las opciones disponibles y el estado de la selección anterior.

**Acceptance Scenarios**:

1. **Given** que el administrador abre el formulario, **When** selecciona una categoría, **Then** puede elegir solamente una subcategoría perteneciente a ella.
2. **Given** una categoría con una subcategoría seleccionada, **When** el administrador cambia la categoría, **Then** se recargan las subcategorías correspondientes y se limpia la selección anterior.
3. **Given** que la categoría elegida no tiene subcategorías o la consulta falla, **When** se actualiza el formulario, **Then** no se ofrece una subcategoría inválida y se comunica el estado al administrador.

### Edge Cases

- Una solicitud de comprobación de salud coincide con una interrupción o recuperación de la base de datos.
- El sistema de verificación no puede acceder a la base de datos y debe informar fallo sin reportar salud completa.
- No hay productos de prueba disponibles; las verificaciones deben preparar los escenarios necesarios sin depender de un orden entre casos.
- Un UPC duplicado aparece al actualizar un producto; la verificación distingue ese caso del alta válida.
- La consulta de subcategorías devuelve una lista vacía, falla o finaliza después de que el usuario ya cambió a otra categoría.
- El administrador cambia varias veces de categoría; una respuesta antigua no debe habilitar opciones de una categoría distinta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El proyecto debe ofrecer un comando documentado para ejecutar las pruebas automatizadas definidas para las reglas de negocio de productos y autenticación.
- **FR-002**: Las pruebas automatizadas deben comprobar al menos los campos obligatorios del producto, la unicidad del UPC, el inicio de sesión y los permisos por rol.
- **FR-003**: El resultado del comando debe permitir distinguir una ejecución satisfactoria de una ejecución con fallos.
- **FR-004**: La API debe exponer `/health` e informar por separado el estado de la API y la disponibilidad de la conexión a la base de datos.
- **FR-005**: La respuesta de `/health` debe indicar salud completa solo cuando la API y la base de datos estén disponibles; una dependencia no disponible debe reflejarse como resultado no saludable.
- **FR-006**: El servicio de API debe utilizar la comprobación de `/health` como healthcheck del entorno Docker Compose y reflejar su estado según las respuestas saludables y no saludables.
- **FR-007**: En el formulario existente de producto, la lista de subcategorías disponibles debe corresponder a la categoría seleccionada.
- **FR-008**: Cuando cambia la categoría, el formulario debe volver a consultar las subcategorías y limpiar cualquier subcategoría previamente seleccionada.
- **FR-009**: Si no hay subcategorías, si falla su consulta o si llega una respuesta de una categoría que ya no está seleccionada, el formulario no debe permitir guardar una combinación inválida y debe informar el estado correspondiente.
- **FR-010**: La selección dependiente debe respetar las reglas de acceso ya existentes: solo admin puede usar formularios de escritura; manager conserva acceso de consulta.
- **FR-011**: Esta feature debe partir del primer alcance ya implementado: reutilizar el catálogo, servicios, cuentas, permisos y formulario existentes, y no volver a especificar ni implementar el CRUD obligatorio como alcance nuevo.

### Key Entities

- **Resultado de prueba**: estado de ejecución y fallos detectados al verificar reglas de productos y autenticación.
- **Estado de salud**: disponibilidad observada de la API y de su conexión a la base de datos.
- **Categoría seleccionada**: clasificación elegida en el formulario, que determina las subcategorías válidas.
- **Subcategoría disponible**: clasificación que pertenece a la categoría actualmente seleccionada y puede asignarse al producto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un único comando documentado ejecuta el conjunto de pruebas automatizadas y devuelve resultado satisfactorio cuando todos sus casos pasan.
- **SC-002**: El conjunto de pruebas cubre el 100% de las áreas mínimas solicitadas: campos requeridos, UPC único, login y permisos por rol.
- **SC-003**: En las comprobaciones de aceptación, `/health` identifica correctamente la disponibilidad de API y base de datos en todos los estados disponibles y no disponibles probados.
- **SC-004**: La comprobación de salud del entorno de ejecución reporta el servicio como saludable únicamente cuando la API y la base de datos están disponibles.
- **SC-005**: En el 100% de los cambios de categoría del formulario, no queda seleccionada una subcategoría que pertenezca a la categoría anterior.
- **SC-006**: En el 100% de los escenarios de selección probados, el formulario impide enviar una subcategoría que no pertenezca a la categoría elegida.

## Assumptions

- Las historias HU-01 a HU-04 ya están implementadas y constituyen la base de esta ampliación; si una falla existente impide satisfacer un extra, se registrará como dependencia o corrección necesaria en la planificación.
- HU-E1 cubre pruebas unitarias de las reglas de negocio de productos y autenticación y sus permisos por rol; no pretende duplicar una suite completa de extremo a extremo.
- El servicio `/health` es una consulta operativa sin autenticación para que Compose y operadores puedan utilizarla sin credenciales.
- La dependencia de base de datos se evalúa mediante una comprobación real de conectividad, no solo por la disponibilidad del proceso de API.
- HU-E3 aprovecha la consulta existente de subcategorías por categoría y el formulario ya especificado; no incluye CRUD de categorías o subcategorías.
- Las verificaciones de salud, pruebas y selección dependiente no cambian los contratos funcionales obligatorios salvo la incorporación del endpoint `/health`.
- La implementación se priorizará tras confirmar que el primer alcance obligatorio continúa disponible, de acuerdo con la condición de evaluación de la prueba.
