# Investigación y decisiones: Frontend del catálogo UPC

**Fecha**: 2026-11-30  
**Feature**: [spec.md](spec.md)

## Decisiones

### 1. Mantener el Front en el App Router existente

**Decisión**: Extender el esqueleto `front/src/app` con páginas para login, catálogo, detalle, alta y edición; conservar CSS Modules y las hojas globales para estilos y tokens. No añadir un framework visual ni una biblioteca de formularios.

**Motivo**: `front/package.json` ya contiene Next.js 16.4.6, React 19.3.0 y TypeScript; el árbol actual es el starter y no hay componentes de negocio que mantener. La constitución recomienda componentes reutilizables y tokens, pero también simplicidad. La documentación de la versión instalada describe organización por rutas y segmentos de la carpeta App Router.

**Alternativas consideradas**: Introducir Tailwind/shadcn o una biblioteca de formularios. Se descartan para este alcance porque no hay necesidades de interacción que requieran dependencias nuevas y la base CSS ya existe. Se pueden reevaluar si la implementación descubre una necesidad concreta.

### 2. Usar una frontera de servidor para las llamadas a NestJS

**Decisión**: El navegador llama a Route Handlers del mismo Front; esos handlers validan la operación permitida, leen la URL de backend y el secreto de `front/.env` del entorno servidor, y llaman a los servicios NestJS. No declarar el secreto como `NEXT_PUBLIC_*` ni construir rutas upstream a partir de una URL arbitraria enviada por el cliente.

**Motivo**: La aclaración del usuario pide la configuración local en el Front. La guía instalada de Next indica que `.env*` se carga en `process.env`, que valores sin prefijo público solo están en Node, y que `NEXT_PUBLIC_*` se inserta en el bundle del navegador. La guía oficial BFF recomienda Route Handlers al validar solicitudes, autenticarse con el backend o transformar respuestas; también advierte que son endpoints públicos que deben validar acceso y exponer solo destinos controlados. Esto mantiene el secreto fuera del navegador a la vez que satisface el contrato específico del ejercicio.

**Alternativas consideradas**: Llamar a Nest directamente desde el navegador y exponer el secreto como `NEXT_PUBLIC_*`. Aunque sería algo más sencillo y el backend permite CORS, publicaría el valor de configuración en el bundle y contradice el límite de seguridad establecido por la constitución. Usar un rewrite simple no permite validar/inyectar la cabecera en el mismo punto.

**Límite**: El secreto que firma tokens en este ejercicio sigue siendo un requisito de demostración, no una credencial de producción. El BFF reduce exposición accidental, pero no convierte ese esquema de token compartido en una identidad de producción.

### 3. La API backend existente es la fuente de verdad

**Decisión**: Consumir los endpoints y cuerpos ya definidos, con una capa pequeña de mapeo en los Route Handlers. No crear otro modelo de negocio ni duplicar reglas de unicidad, relaciones o permisos en el Front.

**Motivo**: `back/src/modules` ya implementa login, lectura y escritura; Prisma garantiza restricciones y la API devuelve identificadores y clasificaciones necesarias. Se mantiene la autorización del backend incluso cuando la UI oculta controles por rol.

**Alternativas consideradas**: Reimplementar validación de negocio en el Front o cambiar contratos para estandarizarlos. Se descartan porque duplican reglas y la compatibilidad con la prueba requiere conservar los contratos actuales.

### 4. Interpretar el rol para presentación, nunca como autorización

**Decisión**: El login devuelve únicamente `accessToken`; el Front extrae del claim `role` lo necesario para mostrar las acciones del admin o manager. La autorización efectiva y la identidad se siguen validando en cada petición protegida del backend. Si el token no se puede leer o su rol no es uno de los conocidos, la sesión no habilita vistas de escritura.

**Motivo**: `JwtTokenService` firma `sub`, `email` y `role`, mientras que `AuthController` solo devuelve el token. No existe un endpoint de perfil actual. El rol de un JWT leído en cliente no se considera verificado hasta que el servidor backend valida su firma.

**Alternativas consideradas**: Añadir endpoint de perfil backend o confiar en el rol guardado en el navegador. No se necesita el endpoint para cumplir el alcance y el estado del cliente nunca debe sustituir autorización de servidor.

### 5. Conservar el comportamiento de sesión de la guía del proyecto

**Decisión**: Guardar el token en `localStorage` para que persista después de recargar y borrarlo al cerrar sesión; no persistir la contraseña ni el secreto. La UI usa el token para construir peticiones al BFF.

**Motivo**: `tmp/PLAN-GLOBAL.md` fijó esa conducta como criterio de salida de la etapa Front y la especificación exige continuidad al recargar y logout. El token carece de expiración por la consigna. Es una solución específica de esta prueba.

**Alternativas consideradas**: Cookie HTTP-only administrada por el servidor. Sería preferible para una aplicación de producción, pero añade sesión proxy y mecanismos de logout que no exige el backend de prueba ni la preparación Front ya aceptada. No se presenta `localStorage` como recomendación para producción.

### 6. Respetar los payloads y errores heterogéneos del backend

**Decisión**: Para lecturas, el BFF envía `Authorization: Bearer <token>` y `X-Jwt-Secret`; para escrituras añade `token` al cuerpo además del secreto. El borrado usa `DELETE /products/:id`. La interfaz transforma errores HTTP conocidos a mensajes y errores de campo comprensibles y no devuelve trazas técnicas al usuario.

**Motivo**: Los controladores backend especifican esos formatos. El borrado GET heredado no acepta el cuerpo `token` en el controlador y no es práctico desde navegador; la API ya provee DELETE. El filtro de errores del backend entrega detalles para soporte, que no se deben mostrar sin sanitizar en UI.

**Alternativas consideradas**: Enviar token siempre como Bearer o usar GET para eliminar. Ambas opciones rompen el contrato backend actual o fallan para navegador.

## Fuentes

- Código existente: `front/package.json`, `front/src/app/`, `front/AGENTS.md` y documentación instalada en `front/node_modules/next/dist/docs/01-app/`.
- Código backend: `back/src/modules/auth/presentation/auth.controller.ts`, `back/src/modules/auth/infrastructure/jwt-token.service.ts`, `back/src/modules/auth/presentation/jwt-auth.guard.ts`, `back/src/modules/products/presentation/`, `back/src/modules/products/infrastructure/prisma-catalog-read.repository.ts` y `back/src/main.ts`.
- Contratos del proyecto: `ia/specs/002-servicios-backend/spec.md` y `back/README.md`.
- Documentación oficial vigente de [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers), [variables de entorno](https://nextjs.org/docs/app/guides/environment-variables) y [Next.js como BFF](https://nextjs.org/docs/app/guides/backend-for-frontend). Route Handlers aceptan GET/POST/PUT/PATCH/DELETE; las variables sin `NEXT_PUBLIC_` solo están disponibles en servidor; un handler que conecta a backend permite validar la solicitud y adjuntar credenciales.
