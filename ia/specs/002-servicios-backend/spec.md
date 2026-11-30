# Especificación: Servicios backend del catálogo UPC

**Rama de feature**: `main` (sin rama de feature dedicada)

**Creada**: 2026-11-30

**Estado**: Draft

**Entrada**: Descripción del usuario: "Necesito preparar el spec para avanzar con la creación de los servicios backend. Revisar archivo /tmp."

## Escenarios de usuario y pruebas

### Historia 1 — Iniciar sesión y proteger el catálogo (Prioridad: P1)

Como usuario del catálogo, quiero iniciar sesión con una de las cuentas de prueba para consultar los datos según mi rol.

**Por qué tiene esta prioridad**: La autenticación es el límite de acceso de todos los servicios del catálogo y habilita las historias de consulta y administración.

**Prueba independiente**: Enviar credenciales válidas e inválidas y usar el token obtenido en consultas protegidas, incluyendo solicitudes sin token y con token alterado.

**Escenarios de aceptación**:

1. **Dadas** credenciales válidas y una solicitud con el secreto compartido requerido, **cuando** el usuario inicia sesión mediante `GET /auth/login?username=...&password=...`, **entonces** recibe `{ "accessToken": "..." }` con un JWT HS256 que incluye su rol y no expira.
2. **Dado** un nombre de usuario inexistente o una contraseña incorrecta, **cuando** se intenta iniciar sesión, **entonces** la respuesta es 401 e identifica cuál de los dos datos no coincide.
3. **Dada** una petición a un servicio protegido sin token o con token inválido, **cuando** la API la procesa, **entonces** responde 401.
4. **Dada** una petición que requiere autenticación, **cuando** se verifica el token, **entonces** la API usa el valor recibido en `X-Jwt-Secret`; si falta el secreto o no valida la firma, la petición se rechaza.

---

### Historia 2 — Consultar el catálogo y sus clasificaciones (Prioridad: P1)

Como administrador o manager autenticado, quiero consultar los productos, su detalle y las clasificaciones existentes para revisar el catálogo y seleccionar categorías válidas.

**Por qué tiene esta prioridad**: La lectura es el flujo central del catálogo y es el único permiso de operación del rol manager.

**Prueba independiente**: Autenticarse con ambos roles, obtener listados y detalles, consultar categorías y subcategorías, y comprobar los casos de identificador inexistente.

**Escenarios de aceptación**:

1. **Dado** un admin o manager autenticado, **cuando** solicita `GET /products`, **entonces** recibe una página de productos (5 por defecto) con UPC, descripción, categoría, subcategoría, fechas y auditoría de origen, más los metadatos de paginación.
2. **Dado** un producto existente, **cuando** solicita `GET /products/:id`, **entonces** recibe toda la información del producto y su clasificación.
3. **Dado** un identificador inexistente, **cuando** consulta el detalle, **entonces** recibe 404 con un mensaje claro.
4. **Dado** un usuario autenticado, **cuando** consulta `GET /categories` o `GET /categories/:categoryCode/subcategories`, **entonces** recibe las categorías o las subcategorías correspondientes a la categoría indicada.
5. **Dada** cualquier consulta protegida, **cuando** el token se envía como `Authorization: Bearer <token>`, **entonces** la API acepta el formato y devuelve las fechas en UTC ISO 8601.
6. **Dado** un cliente autorizado desde el Front, **cuando** envía una solicitud desde su origen, **entonces** la API la acepta y sus contratos y respuestas están disponibles en la documentación consultable.

---

### Historia 3 — Mantener productos como admin (Prioridad: P1)

Como administrador del catálogo, quiero crear, editar y eliminar productos para mantener actualizada la información del negocio.

**Por qué tiene esta prioridad**: El CRUD de productos es el flujo operativo obligatorio para administrar el catálogo.

**Prueba independiente**: Crear un producto, leerlo, editarlo y eliminarlo con una sesión admin; repetir las operaciones con datos inválidos, UPC existente e identificador inexistente.

**Escenarios de aceptación**:

1. **Dado** un admin autenticado y un producto válido, **cuando** envía `POST /products` o actualiza con `PUT` o `PATCH /products/:id`, **entonces** el producto queda guardado con la categoría y subcategoría coherentes y se devuelve una confirmación.
2. **Dado** un producto sin `upcCode`, `categoryCode` o `subCategoryCode`, **cuando** intenta guardarlo, **entonces** la API rechaza la operación con 400 e identifica los campos obligatorios.
3. **Dado** un UPC que ya pertenece a otro producto, **cuando** se intenta crear o actualizar un producto con ese UPC, **entonces** la API responde con un conflicto claro y no reemplaza el producto existente.
4. **Dada** una subcategoría que no pertenece a la categoría indicada, **cuando** se intenta guardar el producto, **entonces** la API rechaza la clasificación y no persiste el cambio.
5. **Dado** un producto inexistente, **cuando** se intenta consultar, editar o eliminar, **entonces** la API responde 404.
6. **Dado** un producto existente y un admin, **cuando** solicita su eliminación por `GET /products/:id/delete`, **entonces** la API lo elimina y confirma el resultado.
7. **Dado** un método de escritura, **cuando** la petición llega a la API, **entonces** contiene el token en el campo `token` del cuerpo junto con los datos del producto.
8. **Dado** un error inesperado, **cuando** falla una operación, **entonces** la respuesta incluye el detalle técnico completo disponible para que soporte lo diagnostique.
9. **Dado** un producto nuevo o editado, **cuando** se guarda, **entonces** la API conserva los valores enviados para `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy`.
10. **Dado** un cliente web que no puede enviar cuerpo en un GET, **cuando** un admin elimina un producto con `DELETE /products/:id` y token en el cuerpo, **entonces** la API realiza la misma eliminación que la ruta de compatibilidad.

---

### Historia 4 — Consultar sin modificar como manager (Prioridad: P1)

Como manager, quiero consultar el catálogo sin poder modificarlo para revisar la información sin riesgo de alterarla.

**Por qué tiene esta prioridad**: La separación entre lectura y escritura es un requisito explícito de permisos.

**Prueba independiente**: Con el usuario manager, leer productos y clasificaciones y probar cada operación de escritura directamente contra la API.

**Escenarios de aceptación**:

1. **Dado** un manager autenticado, **cuando** consulta productos, detalles, categorías o subcategorías, **entonces** obtiene el mismo acceso de lectura que un admin.
2. **Dado** un manager autenticado, **cuando** intenta crear, editar o eliminar un producto, **entonces** la API responde 403 y no cambia el catálogo.

### Casos límite

- Credenciales omitidas, usuario inexistente o contraseña incorrecta.
- Falta `X-Jwt-Secret`, falta el token o el token tiene firma, contenido o rol inválido.
- UPC mal formado o repetido; campos obligatorios ausentes; fechas inválidas o no expresadas en UTC ISO 8601.
- Categoría o subcategoría inexistentes, o una subcategoría que no corresponde a la categoría seleccionada.
- Identificador de producto inexistente en lectura, actualización o eliminación.
- Solicitudes de escritura de manager, incluso si el cliente omite o altera sus controles visuales.
- Solicitudes simultáneas que intenten registrar el mismo UPC: solo una puede completar el alta.
- Error inesperado durante la persistencia: no debe quedar una modificación parcial.

## Requisitos

### Requisitos funcionales

- **FR-001**: La API debe aceptar el inicio de sesión en `GET /auth/login` con `username` y `password` como parámetros de consulta y `X-Jwt-Secret` como encabezado, y devolver un objeto con `accessToken` cuando las credenciales coincidan.
- **FR-002**: El token debe ser JWT firmado con HS256, incluir el rol (`admin` o `manager`), no expirar durante esta prueba y validarse usando el secreto recibido en cada petición mediante `X-Jwt-Secret`.
- **FR-003**: La API debe responder 401 ante credenciales incorrectas o ante ausencia o invalidez de autenticación en los servicios protegidos; el mensaje de login debe distinguir usuario inexistente de contraseña incorrecta.
- **FR-004**: La API debe permitir a admin y manager consultar el listado paginado y detalle de productos en `GET /products` y `GET /products/:id`; el listado admite `page` y `pageSize` (predeterminados 1 y 5, tamaño máximo 100) y responde 404 cuando el producto solicitado no exista.
- **FR-005**: La lista de productos debe incluir `upcCode`, `upcDescription`, categoría, subcategoría, `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy`; fechas de API en UTC ISO 8601 y UPC representado como 12 dígitos.
- **FR-006**: La API debe permitir a admin y manager consultar las categorías en `GET /categories` y las subcategorías de una categoría en `GET /categories/:categoryCode/subcategories`.
- **FR-007**: La API debe permitir a admin crear productos en `POST /products` y editar en `PUT` o `PATCH /products/:id`, requiriendo `upcCode`, `categoryCode` y `subCategoryCode` y validando que la subcategoría pertenezca a la categoría indicada.
- **FR-008**: La API debe garantizar la unicidad de `upcCode`, detectar duplicados también cuando hay solicitudes concurrentes y responder con un mensaje comprensible sin sobrescribir otro producto.
- **FR-009**: La API debe permitir a admin eliminar un producto mediante `GET /products/:id/delete`; cada método de escritura recibe el token en el campo `token` del cuerpo de la petición.
- **FR-010**: La API debe permitir a manager las consultas de productos y clasificaciones y rechazar con 403 toda creación, edición o eliminación, sin modificar datos.
- **FR-011**: Los errores de validación deben usar 400 e identificar los campos o relaciones inválidos; las operaciones sobre productos inexistentes deben usar 404; los errores de autenticación y permisos deben usar respectivamente 401 y 403.
- **FR-012**: Ante fallas inesperadas, la respuesta debe incluir el mensaje y detalle técnico disponibles para facilitar el diagnóstico de soporte.
- **FR-013**: La API debe aceptar solicitudes desde cualquier origen para permitir la integración con el Front del ejercicio.
- **FR-014**: La API debe documentar los servicios, entradas, encabezados, cuerpos, respuestas y códigos de error de forma consultable.
- **FR-015**: Al crear o editar un producto, la API debe aceptar y persistir los valores recibidos para `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy`, conservando las fechas en UTC ISO 8601.
- **FR-016**: Además de la ruta de borrado exigida `GET /products/:id/delete`, la API debe ofrecer `DELETE /products/:id` para clientes web; ambas rutas aplican los mismos permisos, usan `body.token` y producen el mismo resultado.

### Entidades principales

- **Producto**: artículo identificado por UPC único, descripción, subcategoría, fechas de origen y datos de auditoría.
- **Categoría**: agrupación de subcategorías, identificada por un código.
- **Subcategoría**: clasificación de productos que pertenece a una categoría.
- **Cuenta de prueba**: usuario con correo, contraseña definida por la consigna y rol admin o manager.
- **Sesión**: identidad autenticada representada por un token con el rol del usuario.

## Criterios de éxito

### Resultados medibles

- **SC-001**: El 100% de las operaciones listadas para login, lectura, escritura y consulta de clasificaciones responde con el resultado y el código esperado en sus escenarios válidos e inválidos.
- **SC-002**: En el 100% de las respuestas de producto, el UPC conserva 12 dígitos y las fechas de origen se pueden interpretar como UTC ISO 8601 sin cambiar el instante.
- **SC-003**: Al probar las 3 operaciones de escritura con manager, las 3 responden 403 y el catálogo mantiene exactamente los valores previos.
- **SC-004**: Ante 2 intentos concurrentes de crear el mismo UPC, queda como máximo un producto con ese UPC y el otro intento recibe un conflicto.
- **SC-005**: El conjunto de categorías y subcategorías consultado desde la API coincide íntegramente con las clasificaciones disponibles en el catálogo.
- **SC-006**: El 100% de los campos obligatorios y relaciones inválidas probados se rechaza sin persistir cambios parciales.

## Supuestos

- Esta feature cubre los servicios backend de HU-02, HU-03 y HU-04. El esquema y la carga inicial de HU-01 tienen su especificación en `ia/specs/001-base-catalogo-datos/` y son una dependencia.
- Las dos cuentas de prueba, sus roles y contraseñas son las definidas en la consigna y preparadas por la carga inicial.
- Se conservan las rutas, métodos y ubicaciones del token exigidos por la prueba, incluso cuando difieren de convenciones HTTP habituales; esto es una excepción de compatibilidad para el ejercicio.
- La ruta `DELETE /products/:id` es una alternativa aditiva para clientes web; la ruta `GET /products/:id/delete` permanece disponible para la evaluación.
- El parámetro `:id` identifica el producto persistido en la API; no se asume que el campo `Id` del CSV sea único, de acuerdo con la especificación previa de datos. El UPC sigue siendo el identificador comercial único.
- Los servicios deben funcionar dentro de la configuración local de PostgreSQL y aceptar peticiones desde el Front del proyecto.
- El alcance no incluye CRUD de categorías/subcategorías, administración de usuarios, paginación, búsqueda, ni los extras de salud y selección dependiente.
- El secreto suministrado por el Front y las contraseñas legibles responden a requisitos particulares de evaluación y no son una recomendación para sistemas en producción.
