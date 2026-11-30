# Especificación: Base de datos del catálogo y carga inicial

**Rama de feature**: `main` (sin rama de feature dedicada)

**Creada**: 2026-11-30

**Estado**: Implementación técnica lista; carga real pendiente de aprobar 23 filas

**Entrada**: Descripción del usuario: "Iniciar la especificación para la etapa de base de datos: preparar la estructura del catálogo, cargar los datos recibidos y resolver las dudas necesarias antes de implementar."

## Clarificaciones

### Sesión 2026-11-30

- Q: ¿Necesitas consultar desde la aplicación o API el historial de cargas y las correcciones aplicadas, o basta con conservar el CSV corregido y su informe versionados como archivos? → A: Basta con conservar el CSV corregido y el informe como archivos versionados; no se persistirá historial de cargas ni de correcciones en el catálogo.

## Escenarios de usuario y pruebas

### Historia 1 — Organizar el catálogo (Prioridad: P1)

Como responsable del catálogo, quiero que los productos estén organizados por categoría y subcategoría para consultar y mantener correctamente su clasificación.

**Por qué tiene esta prioridad**: Es la estructura que permite cargar y consultar el catálogo sin perder sus relaciones de negocio.

**Prueba independiente**: Se puede comprobar una categoría con sus subcategorías y recorrer desde una subcategoría hasta sus productos y la categoría correspondiente.

**Escenarios de aceptación**:

1. **Dado** el catálogo preparado, **cuando** consulto una categoría, **entonces** puedo identificar sus subcategorías.
2. **Dado** un producto clasificado, **cuando** reviso su categoría y subcategoría, **entonces** el producto pertenece a una subcategoría y esta pertenece a la categoría indicada.
3. **Dado** un producto con fechas de auditoría, **cuando** reviso su información, **entonces** las fechas mantienen el valor UTC ISO 8601 de origen.

---

### Historia 2 — Corregir y validar el archivo de origen (Prioridad: P1)

Como responsable del catálogo, quiero preparar una copia validada del archivo recibido y revisar los cambios aplicados para corregir las inconsistencias sin perder la trazabilidad del origen.

**Por qué tiene esta prioridad**: El archivo recibido contiene inconsistencias que impiden cargarlo directamente sin vulnerar la unicidad del UPC o perder información.

**Prueba independiente**: Se revisan la copia corregida y el informe de cambios, se compara la cantidad de filas de origen con las filas contabilizadas y se confirma que el archivo original permanece intacto.

**Escenarios de aceptación**:

1. **Dado** el archivo de origen, **cuando** se prepara una versión corregida, **entonces** se genera un CSV corregido separado y versionado, el original no se modifica y todas sus filas quedan contabilizadas.
2. **Dado** un valor corregido, **cuando** reviso el informe, **entonces** puedo identificar la fila, el valor original, el valor corregido y el motivo de la decisión.
3. **Dada** una fila sin decisión de corrección aprobada, **cuando** se valida el archivo, **entonces** no se declara listo para la carga y se informa el problema y su ubicación.
4. **Dado** un archivo corregido, **cuando** lo valido, **entonces** no quedan UPC inválidos o repetidos, campos de clasificación incompletos ni relaciones ambiguas.

---

### Historia 3 — Cargar el archivo validado (Prioridad: P1)

Como responsable del catálogo, quiero cargar el archivo corregido y validado para disponer de los productos y su clasificación en el sistema.

**Por qué tiene esta prioridad**: La carga de datos prepara el catálogo inicial requerido para las consultas y la gestión posterior.

**Prueba independiente**: Se carga el archivo validado y se comparan sus registros con los productos, categorías, subcategorías y resumen resultantes.

**Escenarios de aceptación**:

1. **Dado** un archivo que pasó la validación, **cuando** se realiza la carga inicial, **entonces** cada producto válido queda disponible con su clasificación y datos de auditoría.
2. **Dada** una carga finalizada, **cuando** reviso el resultado, **entonces** obtengo las cantidades de categorías, subcategorías y productos incorporados.
3. **Dado** un archivo no validado o con errores pendientes, **cuando** se solicita cargarlo, **entonces** la carga se rechaza sin dejar un resultado parcial.

---

### Historia 4 — Repetir la carga de forma segura (Prioridad: P1)

Como responsable del catálogo, quiero volver a ejecutar la carga para mantener la información alineada con el archivo de origen sin duplicar productos, categorías, subcategorías ni cuentas.

**Por qué tiene esta prioridad**: La consigna exige que la carga se pueda repetir y que el catálogo conserve una identidad única por UPC.

**Prueba independiente**: Se carga dos veces el mismo archivo y se comparan los productos antes y después de la segunda ejecución.

**Escenarios de aceptación**:

1. **Dado** un archivo corregido ya cargado, **cuando** se vuelve a procesar, **entonces** no se duplican productos, categorías, subcategorías ni cuentas de prueba.
2. **Dado** que el archivo de origen sigue siendo la fuente oficial, **cuando** se vuelve a cargar un registro válido ya existente, **entonces** el catálogo queda alineado con los valores vigentes de ese archivo.

---

### Historia 5 — Dejar disponibles los usuarios de prueba (Prioridad: P2)

Como evaluador, quiero que existan las dos cuentas indicadas por la prueba para poder iniciar y demostrar las historias de autenticación y permisos.

**Por qué tiene esta prioridad**: Las cuentas son necesarias para HU-03 y HU-04, aunque la implementación del inicio de sesión corresponde a una etapa posterior.

**Prueba independiente**: Se verifica la existencia de ambas cuentas, sus roles y la posibilidad de consultar sus credenciales según la consigna.

**Escenarios de aceptación**:

1. **Dada** la carga inicial finalizada, **cuando** reviso las cuentas de prueba, **entonces** existen `admin@prueba.local` con rol `admin` y `manager@prueba.local` con rol `manager`.
2. **Dada** una cuenta de prueba, **cuando** el soporte necesita verificar su contraseña, **entonces** puede consultarla según el requisito específico de esta prueba.

### Casos límite

- El archivo está vacío, no tiene encabezados esperados o no puede leerse.
- Hay campos incompletos, fechas inválidas, códigos con formato inesperado o espacios sobrantes.
- Se repite una fila idéntica, un identificador del archivo o un UPC.
- Un mismo UPC identifica descripciones distintas.
- La subcategoría no tiene categoría válida o aparece asociada con más de una categoría.
- Un UPC comienza con cero y debe conservar su representación de 12 dígitos al consultarlo.
- La carga se interrumpe o se repite después de una ejecución parcial o completa.

### Inconsistencias identificadas en el archivo recibido

- El archivo tiene 120 filas. `Id` 2 se repite con una fila idéntica; `Id` 50 se repite para dos productos distintos.
- El UPC `778100434956` aparece dos veces con los mismos datos; el UPC `731135748917` aparece para dos descripciones distintas (`Id` 9 y `Id` 101).
- `Id` 103 tiene un UPC de 11 dígitos que al recuperar el cero inicial colisiona con el UPC del Id 102; `Id` 104 contiene `4.24E+11`; `Id` 105 contiene la letra `O` en `32871O122691`; `Id` 107 tiene espacios sobrantes alrededor del UPC.
- La fila `Id` 118 contiene una coma sin escapar en la descripción, lo que desplaza las columnas al leer el CSV.
- `Id` 111 no tiene descripción; `Id` 113 no tiene categoría; `Id` 114 no tiene subcategoría; `Id` 115 tiene la fecha imposible `2026-02-30T10:00:00Z`; `Id` 116 tiene `DateAdded` con formato `15/03/2026 10:00` en vez de UTC ISO 8601.
- La fuente se corrige con reglas explícitas: `Id` 112 se clasifica como `LAC`; `Id` 113 hereda `LIM` por la asociación única de `LIM-PAP`; `Id` 114 usa `SNK-PAP` para nachos; `Id` 111 recibe una descripción que señala que falta el dato; `Id` 115 se ajusta al último día válido de febrero y `Id` 116 se interpreta como fecha UTC `DD/MM/YYYY`.
- `Id` 101, 103 y 104 reciben UPC internos provisionales únicos, marcados en la base. Son códigos de prueba y deben reemplazarse por GTIN confirmados antes de uso comercial. `Id` 9 y `Id` 102 conservan los UPC de origen.
- La fila `Id` 118 se recompone uniendo los fragmentos de descripción desplazados por la coma sin escapar. La fila idéntica duplicada del Id 2 se consolida; el Id 50 no es único y se conserva para ambos productos.

## Requisitos

### Requisitos funcionales

- **FR-001**: El catálogo debe conservar para cada producto su código UPC, descripción, categoría, subcategoría, fechas de alta y modificación, y datos de auditoría disponibles en el archivo de origen.
- **FR-002**: Cada categoría debe poder relacionarse con sus subcategorías y cada producto debe pertenecer a una subcategoría asociada a la categoría indicada.
- **FR-003**: El UPC debe ser obligatorio, representar exactamente 12 dígitos en el catálogo y ser único entre los productos. La representación mostrada debe conservar los ceros iniciales.
- **FR-004**: El proceso de corrección debe conservar intacto el archivo original y producir un CSV corregido independiente junto con un informe de cambios que identifique cada fila, valor original, valor corregido y justificación. Los artefactos generados no se versionan en Git.
- **FR-005**: El proceso de corrección solo debe aplicar decisiones explícitas y documentadas, comprobando los valores de origen esperados. Los conflictos sin GTIN recuperable pueden recibir un UPC interno provisional claramente marcado; nunca se presenta como GTIN confirmado.
- **FR-006**: Cada fila del archivo oficial debe quedar contabilizada como corregida, como duplicado idéntico consolidado, o como pendiente de una decisión aprobada. Si hay filas pendientes, la copia no se declara lista para cargar.
- **FR-007**: La copia normalizada debe validarse antes de cargar. Debe cumplir los requisitos de UPC, campos de clasificación y relaciones categoría-subcategoría; si falla, el resultado debe identificar las filas y motivos.
- **FR-008**: La carga de catálogo debe leer únicamente el CSV corregido independiente que haya pasado la validación; debe incorporar sus productos y reportar las cantidades de categorías, subcategorías y productos resultantes.
- **FR-009**: Repetir la carga del mismo CSV corregido debe ser idempotente: no debe duplicar productos, categorías, subcategorías ni cuentas de prueba. Los datos existentes deben quedar alineados con los valores vigentes del archivo corregido.
- **FR-010**: La carga inicial debe dejar disponibles las cuentas `admin@prueba.local` y `manager@prueba.local` con los roles y credenciales establecidos por la consigna.
- **FR-011**: El identificador `Id` del archivo debe conservarse como dato de origen, sin asumir que es único, porque el archivo recibido contiene identificadores repetidos.
- **FR-012**: La carga no debe declarar éxito completo ni dejar un resultado parcial cuando el archivo no está validado o la operación no termina correctamente.
- **FR-013**: El sistema debe persistir y reportar cuáles UPC son provisionales para que puedan identificarse y reemplazarse por GTIN confirmados.

### Entidades principales

- **Categoría**: código que agrupa subcategorías.
- **Subcategoría**: código que pertenece a una categoría y clasifica productos.
- **Producto**: artículo identificado por un UPC único y relacionado con una subcategoría; conserva los datos descriptivos y de auditoría de origen.
- **Cuenta de prueba**: usuario inicial con correo, contraseña consultable según la consigna y rol asignado.
- **Registro de origen**: fila del archivo entregado, identificada por su posición y por el `Id` de origen, que puede repetirse; su trazabilidad se conserva en los archivos de corrección, sin crear una entidad persistente adicional en el catálogo.

## Criterios de éxito

### Resultados medibles

- **SC-001**: Las 120 filas de origen quedan contabilizadas; cada fila corregida o consolidada tiene un registro en el informe, y cualquier fila pendiente bloquea la carga.
- **SC-002**: El 100% de los productos del archivo normalizado tiene un UPC de 12 dígitos, único y representado con sus ceros iniciales cuando corresponda.
- **SC-003**: El 100% de los productos cargados pertenece a una subcategoría que corresponde a una sola categoría válida.
- **SC-004**: Tras procesar dos veces el mismo CSV corregido, no aumenta por duplicación la cantidad de productos, categorías, subcategorías ni cuentas; los datos quedan alineados con el archivo corregido.
- **SC-005**: Las cantidades del resumen de carga coinciden con las categorías, subcategorías y productos disponibles en el catálogo.
- **SC-006**: Las dos cuentas de prueba están disponibles con el correo y rol indicados por la consigna.

## Supuestos

- El archivo de referencia actual procede de `tmp/data/productos.csv` y está copiado intacto en `back/data/source/productos.csv`.
- El archivo de origen es la fuente oficial; una recarga válida alinea el catálogo con sus datos actuales.
- La corrección y la carga pueden ejecutarse por separado o juntas mediante un comando. El original queda intacto y versionado; el CSV corregido y el informe son artefactos locales regenerables ignorados por Git.
- Para esta etapa se persisten cuatro entidades: Categoría, Subcategoría, Producto y Cuenta de prueba. No se crea una entidad para roles fijos ni para el historial de carga/correcciones; el informe versionado y el resumen de cada ejecución cubren la trazabilidad requerida.
- Las reglas de corrección aprobadas se documentan en código junto con el motivo y verifican la fila original esperada. Los valores que no se pueden recuperar se sustituyen por UPC internos provisionales, indicados en la base y el resumen.
- El `Id` del archivo representa una referencia de origen, no una identidad única del producto; el archivo repite al menos los valores 2 y 50.
- Los códigos de categoría y subcategoría son las únicas etiquetas disponibles en el archivo y se usarán como sus nombres visibles hasta que exista un catálogo de nombres.
- El UPC debe conservar una forma visible de 12 dígitos, incluidos los ceros iniciales; el archivo contiene al menos uno con cero inicial.
- La contraseña consultable de las cuentas iniciales es una excepción exigida por la prueba y no se presenta como una práctica para producción.
