# Backend y carga inicial

API construida con NestJS y TypeScript. PostgreSQL se ejecuta con Docker Compose y Prisma administra el esquema y sus migraciones.

## Preparar el entorno

Desde esta carpeta (`back/`), en PowerShell:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d db
npm ci
npx prisma migrate deploy
```

El `.env.example` incluye la cadena local de PostgreSQL para el Compose del proyecto. No reemplaces un `.env` local existente sin conservar tus valores.

Para aplicar migraciones antes del primer arranque de la API:

```powershell
npm ci
npx prisma migrate deploy
```

### Iniciar API y base de datos con Compose

Desde `back/`, después de configurar `.env` y aplicar las migraciones:

```powershell
docker compose up --build -d
docker compose ps
Invoke-RestMethod -Uri 'http://localhost:3000/health'
```

Antes de iniciar el servicio API de Compose, detén una instancia de `npm run start:dev` si ya ocupa el puerto 3000. No ejecutes ambas instancias en el mismo puerto; puedes publicar Compose en otro puerto con `API_PORT` y ajustar `BACKEND_URL` del Front.

Compose inicia la API después de que PostgreSQL esté saludable. `DATABASE_URL_DOCKER` usa el servicio `db` como host y `DATABASE_URL` conserva `localhost` para ejecutar la API desde el host. Ambas deben usar las credenciales con las que se inicializó el volumen PostgreSQL; cambiar `POSTGRES_PASSWORD` en `.env` no modifica una contraseña guardada en un volumen existente. Si `.env` ya existía al agregar `DATABASE_URL_DOCKER`, copia la credencial actual de `DATABASE_URL` y cambia solo el host `localhost` por `db`. El healthcheck de la API consulta `/health`, que devuelve estados separados para API y base de datos. Si PostgreSQL deja de responder, `/health` devuelve HTTP 503 y Compose marca la API como `unhealthy`.

Para detener API y DB sin borrar el volumen persistente:

```powershell
docker compose down
```

Adminer sigue siendo opcional: `docker compose --profile tools up -d` habilita su servicio.

Para ejecutar la API:

```powershell
npm run start:dev
```

## Corregir y cargar el catálogo

La fuente oficial está versionada sin cambios en `data/source/productos.csv`. Los archivos generados en `data/corrected/` y `data/corrections/` se ignoran en Git. Las decisiones aprobadas para esta fuente están documentadas junto a cada regla en `src/modules/catalog/import/approved-corrections.ts`.

Para corregir e importar de una vez:

```powershell
npm.cmd run data:sync -- --version v1
```

El comando imprime en consola el resultado de corrección e importación. Si aparecen pendientes, no conecta ni modifica la base; revisa el informe generado.

Primero genera el informe:

```powershell
npm.cmd run data:correct -- --version v1
```

El informe queda en `data/corrections/productos-v1-report.csv`. Si quedan filas pendientes, el comando termina con error y no genera una nueva copia cargable. Las decisiones actuales están en el código y validan los valores de origen antes de aplicarse. El formato de informe se describe en [el contrato de importación](../ia/specs/001-base-catalogo-datos/contracts/importacion-datos.md).

Cuando el informe no tenga pendientes y se haya generado `data/corrected/productos-v1.csv`, carga la versión validada:

```powershell
npm.cmd run data:import -- --version v1
```

La importación comprueba de nuevo el CSV y el informe antes de conectarse a PostgreSQL. Las escrituras de categorías, subcategorías, productos y cuentas se realizan en una transacción; repetir el mismo archivo alinea los valores por sus claves únicas sin duplicarlos. El resumen distingue registros creados, actualizados y sin cambios.

La fuente contiene 120 filas. La política aprobada carga 119 productos y consolida una fila duplicada idéntica. Tres UPC se asignan como números internos provisionales porque el original está en conflicto o perdió precisión; quedan marcados en la BD como `upcProvisional` y deben reemplazarse por códigos confirmados por el proveedor antes de un uso comercial.

## Cuentas de prueba

La carga inicial y `npm.cmd run db:seed` crean o actualizan por correo estas cuentas, cuyas contraseñas deben poder leerse según la consigna:

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@prueba.local` | `Admin123!` | `admin` |
| `manager@prueba.local` | `Manager123!` | `manager` |

La contraseña legible es una excepción específica de la prueba; no debe trasladarse a un sistema real.

## Servicios HTTP

La API escucha en `http://localhost:3000` por defecto. La documentación interactiva de rutas, parámetros, encabezados, cuerpos y respuestas está en [Swagger](http://localhost:3000/docs) (`/docs`).

| Método y ruta | Acceso |
|---|---|
| `GET /auth/login?username=...&password=...` | Login; requiere `X-Jwt-Secret` |
| `GET /products`, `GET /products/:id` | Admin y manager |
| `GET /categories`, `GET /categories/:categoryCode/subcategories` | Admin y manager |
| `POST /products`, `PUT /products/:id`, `PATCH /products/:id` | Admin |
| `GET /products/:id/delete`, `DELETE /products/:id` | Admin; token en el cuerpo |
| `GET /health` | Público; devuelve estado de API y base de datos |

Todas las peticiones envían el encabezado `X-Jwt-Secret`. La API usa exactamente el valor recibido en esa petición para firmar o verificar el JWT; no sustituye el header por una clave de servidor. Para GET de lectura, el token va en `Authorization: Bearer <accessToken>`. En POST, PUT, PATCH y borrado, va en el campo `token` del JSON.

El borrado `GET /products/:id/delete` se conserva para la consigna, pero los navegadores no envían cuerpo en GET. Para el Front, usa el alias `DELETE /products/:id`, que acepta el mismo `body.token`.

### Ejemplo de login y consulta

El ejemplo toma `JWT_SECRET` de `.env.example` como secreto de demostración que el cliente envía en `X-Jwt-Secret`. El token no expira según la consigna; `JWT_EXPIRES_IN` no se aplica a este servicio.

```powershell
$base = 'http://localhost:3000'
$jwtSecret = 'cambia-este-secreto'
$username = [uri]::EscapeDataString('admin@prueba.local')
$password = [uri]::EscapeDataString('Admin123!')
$loginUri = "$base/auth/login?username=$username&password=$password"
$login = Invoke-RestMethod -Method Get -Uri $loginUri -Headers @{ 'X-Jwt-Secret' = $jwtSecret }
$headers = @{ 'X-Jwt-Secret' = $jwtSecret; Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod -Method Get -Uri "$base/products" -Headers $headers
```

Las credenciales viajan en la query del login por compatibilidad con la prueba; no registres la URL ni el encabezado secreto. Las solicitudes inválidas devuelven 400, las no autenticadas 401, las operaciones no permitidas 403, los productos inexistentes 404 y los UPC duplicados 409. Los errores inesperados incluyen detalle técnico saneado.

Para escenarios detallados de alta, edición, borrado, validaciones y permisos de manager, sigue el [quickstart de servicios backend](../ia/specs/002-servicios-backend/quickstart.md).

## Validación

```powershell
npm.cmd test -- --runInBand
npm.cmd run build
```

Las pruebas de integración usan PostgreSQL. Inicia el servicio `db` y configura `DATABASE_URL` antes de ejecutarlas.
