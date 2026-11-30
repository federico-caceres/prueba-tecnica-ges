# Investigación: servicios backend

## Decisiones

### 1. Mantener el stack del repositorio

**Decisión**: Continuar con Node.js 22, TypeScript 5.7, NestJS 11, Express, Prisma Client 6 y PostgreSQL 16 que ya están configurados.

**Motivo**: Es el stack exigido por la prueba y está implementado en `back/`. El esquema existente ya representa productos, categorías, subcategorías y usuarios; las funcionalidades nuevas no necesitan un ORM ni una base de datos adicionales.

**Alternativas consideradas**: Cambiar framework/ORM o separar la API en otro servicio. Se descartan porque contradicen la constitución, la consigna y añaden complejidad sin valor para este alcance.

### 2. Autenticación JWT en un guard del servidor

**Decisión**: Añadir un servicio de autenticación con `@nestjs/jwt` compatible con NestJS 11 y un guard NestJS que autentique rutas protegidas. Firmar JWT con algoritmo HS256 sin `exp`; verificar fijando explícitamente HS256 y usando el secreto `X-Jwt-Secret` recibido para esa petición. El guard obtiene token de `Authorization: Bearer` en consultas GET y de `body.token` en escrituras. La autorización de rol deja las consultas a admin/manager y reserva escrituras a admin.

**Motivo**: NestJS documenta guards para autenticar y autorizar solicitudes y `@nestjs/jwt` permite integrarlos con módulos Nest. El punto de extracción por método se centraliza para respetar el contrato no convencional sin duplicar validación en cada ruta. No añadir un claim `exp` implementa el requisito explícito de sesión no expirable.

**Alternativas consideradas**: Passport con estrategia y configuración global fija del secreto, o verificar el token manualmente en cada controlador. Passport y un secreto fijo no encajan de forma directa con el secreto variable de cada petición; la verificación manual dispersa reglas y facilita omitir controles. Se prefiere el guard con la opción `secret` por solicitud.

**Restricción conocida**: Secreto compartido desde el navegador, credenciales en query string y JWT sin vencimiento son particularidades inseguras de esta prueba. No se modifican los contratos; no se deben registrar los valores del login ni el secreto.

El material de prueba exige contraseñas legibles desde la base y la carga inicial existente las guarda en claro. Para este ejercicio, comparar el valor recibido con el valor de la cuenta; no introducir hashing que impida cumplir el requisito. Esta excepción no debe extenderse a otro sistema.

Fuentes: [guards de NestJS](https://docs.nestjs.com/guards), [autenticación de NestJS](https://docs.nestjs.com/security/authentication), [autorización de NestJS](https://docs.nestjs.com/security/authorization), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken/blob/master/README.md).

### 3. Validación y documentación en el límite HTTP

**Decisión**: Instalar `class-validator` y `class-transformer` para DTO y un `ValidationPipe` global que transforme y rechace entradas inválidas como 400. Generar OpenAPI con `@nestjs/swagger`, describiendo query, headers, token en body, roles, respuestas y errores. Habilitar CORS para cualquier origen, como exige la consigna.

**Motivo**: Pipes de validación y los decoradores OpenAPI integran con controladores NestJS y permiten que la documentación refleje los DTO reales. CORS configurado en bootstrap aplica de forma uniforme.

**Alternativas consideradas**: Validar a mano en cada controlador o mantener documentación separada escrita manualmente. Ambas opciones duplican reglas y pueden desincronizar los contratos.

Fuentes: [validación NestJS](https://docs.nestjs.com/techniques/validation), [OpenAPI/Swagger NestJS](https://docs.nestjs.com/openapi/introduction), [CORS NestJS](https://docs.nestjs.com/security/cors).

### 4. Reutilizar el esquema y proteger unicidad y relaciones en PostgreSQL

**Decisión**: No añadir una migración por esta feature. Buscar categoría y subcategoría por códigos, comprobar que la subcategoría pertenece a la categoría indicada y asociar el producto por FK. Mantener el índice único de UPC; convertir Prisma `P2002` sobre UPC a conflicto 409, incluyendo la carrera concurrente entre la comprobación y la escritura.

**Motivo**: La base actual ya contiene las FK y restricciones necesarias. Una comprobación anticipada mejora el error pero no resuelve solicitudes simultáneas; la restricción de base de datos es la garantía final.

**Alternativas consideradas**: Añadir `categoryId` redundante a `Product`, una tabla de permisos, una transacción para una sola mutación o confiar solo en una búsqueda previa del UPC. Se descartan por duplicación, complejidad o falta de seguridad ante concurrencia.

**Transacciones**: Cada mutación individual ya es atómica. Si una operación llegara a afectar varias filas de negocio, envolver esas escrituras en una única transacción; no incluir llamadas externas ni trabajo lento dentro de ella. La importación actual conserva su transacción.

Fuentes: [transacciones Prisma](https://www.prisma.io/docs/orm/fundamentals/transactions), [manejo de errores Prisma](https://www.prisma.io/docs/orm/prisma-client/debugging-and-troubleshooting/handling-exceptions-and-errors), [relaciones Prisma](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations).

### 5. Errores HTTP uniformes y diagnóstico acotado

**Decisión**: Usar errores Nest estándar para 400/401/403/404/409 y un filtro compartido para dar forma a respuestas de error inesperado con el detalle técnico solicitado. Traducir errores de unicidad a 409. No incluir credenciales, secretos ni query string del login en logs.

**Motivo**: El contrato fija códigos y detalle para soporte. Un punto común conserva un formato coherente, mientras la constitución impide que secretos queden registrados.

**Alternativas consideradas**: Dejar errores de Prisma sin mapear, responder todos los errores como 500 genérico o devolver stack traces sin revisar. La primera alternativa rompe el contrato, la segunda elimina el detalle requerido y la tercera puede exponer secretos. El filtro debe entregar detalle útil del error con secretos saneados.

Fuente: [filtros de excepción NestJS](https://docs.nestjs.com/exception-filters).

### 6. Mantener la superficie del endpoint fijada por la consigna

**Decisión**: Implementar login por GET con parámetros `username` y `password`, rutas REST de lectura/escritura, token por header en GET y en body para métodos mutantes, y `GET /products/:id/delete` para borrar. Admitir `PUT` y `PATCH` como formas de edición compatibles con el contrato.

**Motivo**: La prueba define explícitamente estos nombres y ubicaciones; cambiar a un contrato más convencional produciría una solución incompatible con su evaluación. Sin embargo, el navegador no permite enviar cuerpo en GET; Fetch no acepta cuerpo GET/HEAD y XHR ignora ese cuerpo. Por ello, además del endpoint heredado, ofrecer `DELETE /products/:id` con `body.token` y las mismas reglas. Este alias permite cumplir el requisito de token en cuerpo y que el Front pueda ejecutar el borrado.

**Alternativas consideradas**: Login POST, token siempre en Authorization, sustituir por completo el GET de borrado, enviar token en query o crear un proxy intermedio. Se conserva el GET requerido y se agrega DELETE como alias directo; no se usa query para evitar poner el token en la URL.

Fuente: [MDN Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [MDN XMLHttpRequest.send](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/send).

## Decisiones aplazadas

- No se fija objetivo p95, concurrencia ni SLA: el alcance es una prueba local con aproximadamente 119 productos y la especificación no establece un umbral de rendimiento.
- No se añade paginación, búsqueda, healthcheck ni telemetría avanzada porque están fuera de las historias obligatorias.
