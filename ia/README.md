# Uso de IA y GitHub Spec Kit

Esta carpeta registra el uso de inteligencia artificial en la prueba y conserva los documentos de trabajo de SDD.

## Herramientas

- OpenAI Codex: apoyo para revisar las indicaciones y preparar la estructura inicial.
- GitHub Spec Kit: flujo de desarrollo guiado por especificaciones (SDD).

## Registro

Guardar los prompts y decisiones relevantes en `prompts/`, los planes aceptados en `planes/` y las especificaciones generadas en `specs/`. Registrar qué sugerencias se aceptan, modifican o descartan, y por qué.

## Spec Kit

La infraestructura de Spec Kit está en `.specify/` y sus skills de Codex en `.agents/skills/`, ambas en la raíz del monorepo para que Codex las descubra al abrir el proyecto completo en VS Code. La constitución está en `.specify/memory/constitution.md`.

Invocar las skills desde el chat de Codex, por ejemplo `$speckit-specify` o `$speckit-plan`. Para que los documentos de cada feature queden dentro de esta carpeta, indicar `ia/specs/<nombre-de-feature>` como destino al iniciar esa feature. Después de mover las skills a la raíz, abrir una sesión nueva de Codex para que actualice el índice de skills.
