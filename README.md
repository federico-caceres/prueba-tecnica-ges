# Catálogo UPC

Monorepo para la prueba técnica de catálogo de productos UPC.

## Estructura

- `back/`: API NestJS y configuración local de PostgreSQL.
- `front/`: aplicación Next.js.
- `.agents/skills/`: skills de GitHub Spec Kit para Codex, disponibles desde la raíz del monorepo.
- `.specify/`: configuración, plantillas, scripts y constitución de GitHub Spec Kit.
- `ia/`: registro de uso de IA, prompts, planes y especificaciones del proyecto.
- `tmp/`: archivos temporales con las indicaciones; Git los ignora.

Los proyectos están en etapa de estructura inicial. La base de datos, la carga de datos y las funcionalidades de negocio se prepararán en etapas posteriores.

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

