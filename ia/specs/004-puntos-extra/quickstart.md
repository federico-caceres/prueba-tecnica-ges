# Quickstart: Validar puntos extra UPC

La guía asume que las historias obligatorias están disponibles. Ejecuta los comandos desde la carpeta indicada.

## Prerrequisitos

- Node.js 22 LTS y npm.
- Docker Desktop/Engine con Compose v2.
- Dependencias de backend instaladas (`npm ci` desde `back/`).
- Para pruebas de integración existentes, PostgreSQL configurado según `back/.env`.

## 1. Ejecutar pruebas de backend

Desde `back/`:

```powershell
npm test -- --runInBand
```

**Resultado esperado**: Jest termina con código 0 si las verificaciones de importación, producto, login y roles pasan; un caso fallido produce código no cero e identifica la prueba fallida.

Las pruebas unitarias de reglas no requieren PostgreSQL. Las pruebas E2E de persistencia que ya existen requieren la base de datos disponible.

## 2. Validar salud con Compose

Desde `back/`, preparar el entorno, instalar las dependencias y aplicar las migraciones (si aún no se aplicaron). Detén primero una API iniciada en el host si ocupa el puerto 3000:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
docker compose up -d db
npx prisma migrate deploy
docker compose up --build -d

docker compose ps
Invoke-RestMethod -Uri 'http://localhost:3000/health'
```

**Resultado esperado**: `db` alcanza `healthy`; la API se inicia después, responde HTTP 200 y el cuerpo informa `api=healthy` y `database=healthy`. `docker compose ps` informa la API como saludable.

### Simular base no disponible

Detener temporalmente PostgreSQL:

```powershell
docker compose stop db
try { Invoke-RestMethod -Uri 'http://localhost:3000/health' } catch { $_.Exception.Response.StatusCode.value__ }
```

**Resultado esperado**: la API permanece en ejecución, `/health` responde HTTP 503 con `status=unhealthy` y `checks.database=unhealthy`; no se exponen valores de configuración. Compose marca la API `unhealthy` tras sus reintentos.

Restaurar los servicios:

```powershell
docker compose start db
docker compose ps
```

Para detener el entorno al finalizar:

```powershell
docker compose down
```

No utilizar `docker compose down -v`, que eliminaría el volumen local de datos.

## 3. Validar selección dependiente en el Front

Con DB y API disponibles, inicia el Front desde `front/`:

```powershell
npm run dev -- --port 3001
```

Abre `http://localhost:3001`, inicia sesión como `admin@prueba.local` y abre el alta o edición de producto.

1. Selecciona una categoría y confirma que solo aparecen sus subcategorías.
2. Elige una subcategoría y cambia a otra categoría; confirma que el valor anterior se limpia.
3. Cambia rápidamente entre dos categorías (o ralentiza la red) y confirma que opciones tardías de la categoría previa se ignoran.
4. Con una categoría sin subcategorías, confirma que se muestra estado vacío y no se puede guardar.
5. Interrumpe temporalmente la consulta de subcategorías; confirma que se informa el error y que reintentar carga la categoría vigente.
6. Inicia sesión como manager; confirma que las pantallas de escritura siguen bloqueadas por HU-04.

**Resultado esperado**: la categoría visible y la subcategoría seleccionada siempre corresponden; el formulario no permite una combinación inválida.

Los contratos detallados están en [health.md](contracts/health.md) y [seleccion-dependiente.md](contracts/seleccion-dependiente.md); los estados transitorios se describen en [data-model.md](data-model.md).
