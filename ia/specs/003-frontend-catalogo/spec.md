# Especificación: Frontend del catálogo UPC

**Rama de feature**: `main` (sin rama de feature dedicada)

**Creada**: 2026-11-30

**Estado**: Draft

**Entrada**: Descripción del usuario: "Necesito crear la especificación para avanzar con la creación de los componentes del frontend, vistas, login e integración con servicios. La base de datos y los servicios backend ya están preparados; revisar tmp/."

## Aclaraciones

### Sesión 2026-11-30

- Q: ¿Cómo debe obtener el Front ese secreto para las cuentas de prueba? → A: Desde un archivo `.env` local del Front; no se solicita en el formulario de login.

## Escenarios de usuario y pruebas

### Historia 1 — Iniciar sesión y acceder al catálogo (Prioridad: P1)

Como administrador o manager, quiero iniciar sesión y llegar al catálogo para trabajar con las funciones permitidas para mi cuenta.

**Por qué tiene esta prioridad**: El inicio de sesión habilita todos los flujos privados y determina qué acciones muestra la aplicación.

**Prueba independiente**: Probar acceso con las dos cuentas disponibles, credenciales inválidas, recarga de página y cierre de sesión.

**Escenarios de aceptación**:

1. **Dadas** credenciales válidas, **cuando** el usuario inicia sesión, **entonces** accede al catálogo y la interfaz refleja su rol.
2. **Dadas** credenciales incorrectas o un servicio de autenticación no disponible, **cuando** intenta iniciar sesión, **entonces** permanece en el formulario y ve un mensaje comprensible sin perder los datos no sensibles ya ingresados.
3. **Dada** una sesión válida, **cuando** el usuario recarga la aplicación, **entonces** continúa autenticado.
4. **Dado** un usuario autenticado, **cuando** cierra sesión, **entonces** la sesión termina y las vistas privadas dejan de estar disponibles.
5. **Dada** una sesión ausente o inválida, **cuando** el usuario intenta abrir una vista privada, **entonces** se le dirige al inicio de sesión.

---

### Historia 2 — Consultar productos y clasificaciones (Prioridad: P1)

Como administrador o manager autenticado, quiero consultar el catálogo, el detalle de un producto y sus clasificaciones para encontrar y revisar la información disponible.

**Por qué tiene esta prioridad**: La consulta del catálogo es el flujo central para ambos roles y constituye la experiencia mínima de valor.

**Prueba independiente**: Iniciar sesión con cualquiera de los roles, abrir el listado, consultar un producto y observar las clasificaciones disponibles.

**Escenarios de aceptación**:

1. **Dado** un usuario autenticado, **cuando** abre el catálogo, **entonces** ve los productos con UPC, descripción, categoría, subcategoría y datos de auditoría disponibles.
2. **Dado** un producto del listado, **cuando** el usuario abre su detalle, **entonces** ve sus datos completos y puede volver al listado.
3. **Dado** que el catálogo está cargando, vacío o no se puede consultar, **cuando** se muestra la vista, **entonces** la interfaz comunica el estado y ofrece una acción adecuada para continuar o reintentar.
4. **Dado** un error de autenticación durante una consulta, **cuando** la sesión ya no es válida, **entonces** la aplicación solicita iniciar sesión de nuevo.
5. **Dado** que el servicio no encuentra el producto solicitado, **cuando** se abre su detalle, **entonces** la interfaz explica que el registro ya no está disponible y permite volver al catálogo.
6. **Dado** que existen más de cinco productos, **cuando** el usuario recorre el listado, **entonces** se muestran cinco registros por página y puede cambiar de página mediante controles accesibles.
7. **Dado** que el usuario quiere revisar más resultados a la vez, **cuando** elige 5, 10, 25 o 50 registros, **entonces** la tabla solicita esa cantidad al servicio y reinicia la navegación a la primera página.

---

### Historia 3 — Mantener productos como administrador (Prioridad: P1)

Como administrador, quiero crear, editar y eliminar productos desde vistas claras para mantener el catálogo actualizado.

**Por qué tiene esta prioridad**: La administración del catálogo es el flujo de escritura obligatorio y debe ser usable sin operar directamente sobre los servicios.

**Prueba independiente**: Con una sesión de administrador, crear un producto, editarlo y eliminarlo; repetir una operación con datos inválidos o un UPC ya registrado.

**Escenarios de aceptación**:

1. **Dado** un administrador en el catálogo, **cuando** elige crear un producto, **entonces** puede completar los campos requeridos y seleccionar una categoría y una subcategoría válida para ella.
2. **Dada** una categoría seleccionada, **cuando** se cargan las subcategorías, **entonces** solo puede elegir una subcategoría correspondiente; al cambiar la categoría, la selección anterior deja de estar activa.
3. **Dado** un formulario incompleto o inválido, **cuando** intenta guardar, **entonces** se señalan los campos que debe corregir y no se envía una operación que no pueda ser aceptada.
4. **Dado** un producto con UPC duplicado u otro conflicto informado por el servicio, **cuando** intenta guardarlo, **entonces** ve el motivo y conserva los datos del formulario para corregirlos.
5. **Dado** un producto existente, **cuando** el administrador elige eliminarlo, **entonces** se solicita confirmación en un modal visible; al confirmarse la eliminación se muestra el resultado en un toast y se actualiza el listado o detalle.
6. **Dado** que una operación de escritura falla por un error de servicio, **cuando** se informa el fallo, **entonces** el usuario puede reintentar y sus datos ingresados se conservan cuando sea posible.
7. **Dado** que el administrador crea un producto, **cuando** el servicio confirma la operación, **entonces** ve un toast de confirmación reutilizable.

---

### Historia 4 — Consultar sin modificar como manager (Prioridad: P1)

Como manager, quiero consultar el catálogo y sus detalles sin que se me ofrezcan acciones de modificación para evitar cambios no autorizados.

**Por qué tiene esta prioridad**: La interfaz debe hacer clara la diferencia entre los permisos de consulta y administración.

**Prueba independiente**: Iniciar sesión como manager y revisar listado, detalle, navegación y controles disponibles.

**Escenarios de aceptación**:

1. **Dado** un manager autenticado, **cuando** consulta el catálogo y un producto, **entonces** dispone de las mismas vistas de lectura que el administrador.
2. **Dado** un manager, **cuando** recorre las vistas del catálogo, **entonces** no se muestran controles para crear, editar o eliminar.
3. **Dado** que el servicio rechaza una operación por falta de permisos, **cuando** la aplicación recibe esa respuesta, **entonces** informa que la acción no está permitida y conserva al usuario en una vista segura.

### Casos límite

- El servicio no está disponible al cargar la aplicación, iniciar sesión, consultar el catálogo o guardar cambios.
- La sesión expira o deja de ser válida mientras el usuario consulta o modifica información.
- El listado no tiene productos, un producto desaparece antes de abrirlo o una clasificación deja de estar disponible.
- No hay subcategorías para la categoría seleccionada o su consulta falla.
- Se envía dos veces una operación, el UPC ya está registrado o el servicio devuelve errores de validación, conflicto, permisos o registro inexistente.
- El usuario intenta navegar directamente a una vista privada o de edición sin sesión o con rol manager.
- La vista se utiliza en una pantalla pequeña, con teclado o con textos de error largos.

## Requisitos

### Requisitos funcionales

- **FR-001**: La aplicación debe permitir iniciar sesión con las cuentas de prueba existentes e informar de forma comprensible cuando las credenciales no sean aceptadas.
- **FR-002**: La aplicación debe mantener la sesión al recargar y permitir cerrarla explícitamente; al cerrar sesión o detectar una sesión inválida debe impedir el acceso a vistas privadas.
- **FR-003**: La aplicación debe identificar el rol autenticado y ofrecer navegación y acciones acordes con sus permisos.
- **FR-004**: La aplicación debe mostrar un listado de productos con UPC, descripción, categoría, subcategoría y campos de auditoría disponibles, además de una vista de detalle.
- **FR-005**: La aplicación debe consultar y presentar categorías y subcategorías disponibles para que un administrador asigne clasificaciones válidas a un producto.
- **FR-006**: La aplicación debe permitir al administrador crear y editar productos con los campos exigidos por los servicios existentes, incluyendo validación visible de los datos requeridos y del formato UPC de 12 dígitos.
- **FR-007**: Al crear o editar, la aplicación debe relacionar la subcategoría con la categoría seleccionada y mostrar errores de validación o conflicto devueltos por el servicio sin borrar los valores ingresados.
- **FR-008**: La aplicación debe permitir al administrador eliminar un producto después de solicitar confirmación y mostrar el resultado de la operación.
- **FR-009**: La aplicación debe permitir al manager consultar productos y clasificaciones, y no debe mostrar acciones de creación, edición o eliminación para ese rol.
- **FR-010**: La aplicación debe comunicar estados de carga, contenido vacío, éxito y error para las consultas y operaciones, con una opción para reintentar cuando corresponda.
- **FR-011**: La aplicación debe adaptar sus vistas a pantallas pequeñas y grandes, permitir la navegación mediante teclado y asociar los mensajes de validación con sus campos.
- **FR-012**: La aplicación debe presentar fechas de producto sin alterar el instante informado por los servicios y conservar el UPC como una cadena de 12 dígitos, incluidos ceros iniciales.
- **FR-013**: La aplicación debe obtener el secreto requerido para las peticiones autenticadas desde la configuración local del Front y enviarlo según el contrato backend; no debe solicitarlo al usuario durante el login.
- **FR-014**: El servicio y la tabla deben soportar paginación; el listado debe mostrar cinco productos por página de forma predeterminada y comunicar el total y la página actual.
- **FR-015**: Al crear un producto, la fecha de actualización de origen no debe ser editable ni mostrarse en el formulario; el Front debe completar el campo exigido por el servicio sin pedirlo al usuario.
- **FR-016**: Las operaciones deben comunicar éxito y error mediante un componente toast reutilizable, y las acciones de producto deben incluir iconos accesibles.

### Entidades principales

- **Cuenta de prueba**: identidad que inicia sesión y tiene un rol administrador o manager.
- **Sesión**: estado autenticado que habilita vistas privadas según la cuenta activa.
- **Producto**: artículo identificado por un UPC, con descripción, clasificación, fechas y datos de auditoría.
- **Categoría y subcategoría**: clasificaciones relacionadas que se consultan para mostrar el catálogo y completar formularios.

## Criterios de éxito

### Resultados medibles

- **SC-001**: Un usuario con credenciales válidas puede acceder al catálogo en menos de 1 minuto desde que abre la aplicación.
- **SC-002**: En las pruebas de aceptación, el 100% de los casos de credenciales inválidas, sesión vencida, errores de validación y permisos produce una explicación visible y una ruta segura para continuar.
- **SC-003**: En las pruebas de aceptación, admin puede completar creación, edición y eliminación de un producto sin usar herramientas externas a la aplicación.
- **SC-004**: En las pruebas de aceptación, manager puede completar las consultas de listado y detalle, y no encuentra controles de escritura en ninguna vista del catálogo.
- **SC-005**: En todos los tamaños de pantalla incluidos en la revisión, el usuario puede completar login, consulta de detalle y formulario de producto sin contenido ni controles inaccesibles.
- **SC-006**: El UPC y las fechas presentados en el Front conservan el valor y significado recibidos del servicio en el 100% de los registros revisados.
- **SC-007**: El listado consulta y muestra cinco registros por página de forma predeterminada, y permite recorrer páginas mientras comunica el total disponible.

## Supuestos

- Los servicios backend descritos en `ia/specs/002-servicios-backend/` y sus cuentas de prueba están disponibles para integración; sus contratos son la referencia para las solicitudes y respuestas del Front.
- La base de datos, los datos iniciales, la autenticación, la autorización por rol y las reglas de negocio son responsabilidad del backend y no se recrean en la interfaz.
- La sesión persiste al recargar según la guía de trabajo del Front. El secreto de demostración se configura localmente en el Front, no se solicita a cada usuario y no se comparte como secreto válido para producción.
- La aplicación tendrá una vista de login, un área privada de catálogo, listado y detalle, y formularios de alta y edición; no se incorpora administración de cuentas ni mantenimiento de categorías.
- El filtrado, la búsqueda y la instalación como PWA quedan fuera de esta entrega salvo que sean necesarios para satisfacer una historia obligatoria.
- Las operaciones del manager se protegen en el backend; ocultar controles en la interfaz es una medida de experiencia de usuario y no sustituye la autorización del servicio.
