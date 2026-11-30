# Catálogo UPC

Monorepo para la prueba técnica de catálogo de productos UPC.

## Estructura

- `back/`: API NestJS y configuración local de PostgreSQL.
- `front/`: aplicación Next.js.
- `.agents/skills/`: skills de GitHub Spec Kit para Codex, disponibles desde la raíz del monorepo.
- `.specify/`: configuración, plantillas, scripts y constitución de GitHub Spec Kit.
- `ia/`: registro de uso de IA, prompts, planes y especificaciones del proyecto.
- `tmp/`: archivos temporales con las indicaciones; Git los ignora.

El esquema inicial de la base de datos y la carga del catálogo están implementados en el backend. Las funcionalidades de negocio se desarrollarán en las siguientes etapas.

## Requisitos

- Node.js 20 o 22 y npm.
- Docker Desktop o Docker Engine con Compose v2.

## Desarrollo

En una terminal, iniciar la API:

```bash
cd back
npm install
npm run start:dev
```

En otra terminal, iniciar el Front:

```bash
cd front
npm install
npm run dev
```

## PostgreSQL

```bash
cd back
cp .env.example .env
docker compose up -d
```

Adminer es opcional: `docker compose --profile tools up -d` y abrir `http://localhost:8080`.

### Migraciones e importación inicial

Desde `back/`, preparar el archivo de entorno, iniciar PostgreSQL y aplicar las migraciones versionadas:

```bash
cp .env.example .env
docker compose up -d db
npm install
npx prisma migrate deploy
```

Para corregir e importar el catálogo en un solo comando:

```bash
npm run data:sync -- --version v1
```

El comando muestra en consola el resumen de corrección e importación. Los archivos generados quedan en `back/data/corrected/` y `back/data/corrections/` y no se versionan. Consulta [la guía del backend](back/README.md) para ejecutar cada etapa por separado.

