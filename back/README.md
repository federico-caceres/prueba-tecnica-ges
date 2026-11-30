# Backend y carga inicial

API construida con NestJS y TypeScript. PostgreSQL se ejecuta con Docker Compose y Prisma administra el esquema y sus migraciones.

## Preparar el entorno

Desde esta carpeta (`back/`), en PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up -d db
npm ci
npx prisma migrate deploy
```

El `.env.example` incluye la cadena local de PostgreSQL para el Compose del proyecto. No reemplaces un `.env` local existente sin conservar tus valores.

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

## Validación

```powershell
npm.cmd test -- --runInBand
npm.cmd run build
```

Las pruebas de integración usan PostgreSQL. Inicia el servicio `db` y configura `DATABASE_URL` antes de ejecutarlas.
