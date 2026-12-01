# Catálogo de productos UPC

Aplicación para consultar y administrar productos por UPC. Usa NestJS para la API, Next.js para el Front y PostgreSQL como base de datos. El administrador puede crear, editar y eliminar productos; el manager tiene acceso de consulta.

## Requisitos

- Node.js 20 o 22 y npm.
- Docker Desktop o Docker Engine con Compose v2 en ejecución.
- Puertos disponibles: 5432 (PostgreSQL), 3000 (API) y 3001 (Front).

Ejecuta los siguientes comandos en una terminal, por ejemplo la terminal integrada de VS Code, desde la raíz del repositorio.

## 1. Preparar la base y cargar el catálogo

En una terminal, desde la raíz del proyecto:

```bash
cd back
cp .env.example .env
npm ci
docker compose up -d db
docker compose ps
```

Espera a que el servicio `db` aparezca como `healthy`. Luego, desde la misma carpeta `back/`, aplica las migraciones y ejecuta la carga inicial:

```bash
npx prisma migrate deploy
npm run data:sync -- --version v1
```

La carga corrige los casos identificados en el archivo fuente, importa el catálogo y prepara las dos cuentas de prueba. Muestra un resumen de categorías, subcategorías y productos; se puede repetir sin duplicar la información. Los informes se generan en `back/data/corrections/` y el CSV corregido en `back/data/corrected/`.

### Alternativa: cargar un CSV desde Swagger o Postman

Con la API iniciada, abre http://localhost:3000/docs y usa `POST /load`. Adjunta el archivo en el campo `file` como `multipart/form-data`; puedes indicar `version` como parámetro opcional (por defecto `v1`). El endpoint devuelve el resultado JSON de la corrección e importación. También puedes hacer lo mismo desde Postman con método `POST`, URL `http://localhost:3000/load` y en **Body → form-data** agregar una fila llamada `file` de tipo **File**. No configures autenticación. El archivo debe respetar las columnas y reglas del catálogo descritas en la [guía del backend](back/README.md#corregir-y-cargar-el-catálogo); se conserva el informe de corrección en `back/data/corrections/` y el CSV corregido en `back/data/corrected/`.

El CSV original está en `back/data/source/productos.csv`. Contiene 120 filas: una fila duplicada idéntica se consolida y se cargan 119 productos. Tres UPC se marcan como provisionales porque sus valores originales están en conflicto o perdieron precisión. Consulta las reglas y el proceso en la [guía del backend](back/README.md#corregir-y-cargar-el-catálogo).

## 2. Iniciar la API

En la misma terminal, desde `back/`:

```bash
npm run start:dev
```

Deja esta terminal abierta. La API queda disponible en http://localhost:3000; su documentación interactiva está en http://localhost:3000/docs y su estado en http://localhost:3000/health.

## 3. Iniciar el Front

Abre otra terminal en la raíz del repositorio:

```bash
cd front
cp .env.example .env
npm ci
npm run dev -- --port 3001
```

Abre http://localhost:3001 e inicia sesión con una de las cuentas cargadas:

| Usuario | Contraseña | Permisos |
|---|---|---|
| `admin@prueba.local` | `Admin123!` | Consultar, crear, editar y eliminar productos |
| `manager@prueba.local` | `Manager123!` | Consultar productos |

## Configuración

Los archivos `.env.example` incluyen valores de demostración para un entorno local nuevo. `back/.env` configura PostgreSQL y sus conexiones desde el host y Docker; `front/.env` configura `BACKEND_URL` y el secreto de demostración que el servidor del Front envía a la API. Los comandos `cp` son para la primera instalación: si ya tienes archivos `.env` configurados, omite esas copias para conservar tus valores.

Las credenciales de un volumen PostgreSQL existente no cambian al editar `.env`: si reutilizas uno, ajusta las URL a sus credenciales actuales. La guía del backend explica también cómo [ejecutar la API con Compose](back/README.md#iniciar-api-y-base-de-datos-con-compose); no la inicies en Compose y en el host simultáneamente en el puerto 3000.

## Ejemplo de login a la API

Con la API en ejecución, desde una terminal:

```bash
curl -H "X-Jwt-Secret: cambia-este-secreto" "http://localhost:3000/auth/login?username=admin%40prueba.local&password=Admin123%21"
```

La respuesta contiene `accessToken`. Para consultas protegidas, envíalo como `Authorization: Bearer <accessToken>` junto con `X-Jwt-Secret`. El detalle de rutas y escritura está en la [guía del backend](back/README.md#servicios-http).

## Pruebas y detención

Para ejecutar la suite del backend, con PostgreSQL en ejecución:

```bash
cd back
npm test -- --runInBand
```

La suite incluye pruebas unitarias y de integración; estas últimas necesitan la base configurada. Para detener las aplicaciones, usa `Ctrl+C` en sus terminales. Para detener PostgreSQL sin borrar sus datos:

```bash
cd back
docker compose down
```

## Supuestos y decisiones

- El UPC se conserva con 12 dígitos visibles, incluidos ceros iniciales. Los tres códigos provisionales deben confirmarse con el proveedor.
- Las cuentas y el protocolo de autenticación responden a la consigna de la prueba. Los valores de `.env.example` son de demostración.
- La API pagina el listado; el Front permite recorrerlo. La carga inicial y sus correcciones están detalladas en la guía del backend.
- El uso de IA, las especificaciones y los planes están documentados en [ia/](ia/README.md).
