# Constitución del proyecto Catálogo UPC

## Principios fundamentales

### I. Requisitos y desarrollo guiado por especificaciones

El documento de la prueba técnica define el alcance y los criterios de aceptación. Las historias HU-01 a HU-04 son obligatorias y tienen prioridad sobre HU-E1 a HU-E3. Cada incremento de trabajo debe partir de requisitos claros, producir una especificación y tareas revisables con GitHub Spec Kit, y verificarse contra sus criterios antes de considerarse completo. Las decisiones o ambigüedades se registran como supuestos; no se resuelven silenciosamente.

### II. Arquitectura hexagonal pragmática y simplicidad

El backend se construye con NestJS y TypeScript, aplicando principios de arquitectura hexagonal donde aporten límites claros entre dominio, aplicación e infraestructura. El dominio no debe depender de NestJS, Prisma ni detalles de transporte. Los módulos y puertos se crean para separar responsabilidades reales; se evitan capas, interfaces, fábricas o abstracciones sin un caso de uso que las justifique. Se prefiere el diseño más sencillo que mantenga el código legible, comprobable y fácil de explicar en la defensa técnica.

### III. Integridad de datos y seguridad en el servidor

PostgreSQL es la fuente persistente del catálogo y Prisma administra el acceso y las migraciones. Las reglas de unicidad, relaciones y campos obligatorios deben protegerse en la base de datos y validarse también en la API. La carga inicial debe importar todas las filas del CSV y poder repetirse sin duplicar información. Autenticación y permisos por rol se aplican en el backend; ocultar acciones en el Front nunca sustituye esa protección. Secretos y credenciales no se registran en logs ni se incluyen en el control de versiones como valores locales.

### IV. Experiencia responsive, accesible y reutilizable

El Front se construye con Next.js y React, priorizando primero los flujos funcionales de la prueba. Todas las pantallas se diseñan mobile-first y deben funcionar en tamaños de pantalla pequeños y grandes. Los componentes se reutilizan cuando representan comportamientos o patrones visuales comunes; los colores, tipografía, espacios y estados se gobiernan desde tokens globales. Se priorizan navegación clara, formularios comprensibles, estados de carga y error, y controles accesibles por teclado. La instalación como aplicación desde el navegador (PWA) es un objetivo opcional posterior a HU-01–HU-04 y no debe retrasar su entrega.

### V. Calidad verificable y mejora incremental

El código debe ser legible, tipado y coherente con las convenciones de cada proyecto. Cada historia se verifica en sus límites relevantes: reglas de dominio, persistencia, contrato HTTP y flujo visible en el Front. Las pruebas automatizadas se enfocan primero en reglas de negocio, autenticación, permisos, validación y carga idempotente; se agregan pruebas de integración o de extremo a extremo cuando validan flujos entre capas. Las verificaciones se ejecutan durante el desarrollo, no solo al final. Las mejoras visuales detalladas y las historias extra se priorizan después de completar y revisar los flujos obligatorios.

## Restricciones técnicas y de seguridad

- Backend obligatorio: Node.js, NestJS y TypeScript.
- Frontend obligatorio: Next.js, React y TypeScript.
- Persistencia obligatoria: PostgreSQL, levantado con Docker Compose; Prisma será el ORM del proyecto.
- La API debe documentarse con Swagger/OpenAPI y mantener los contratos y rutas de la prueba técnica.
- Los códigos y fechas deben conservar el formato y significado definido por la prueba; las fechas de API se manejan en UTC ISO 8601.
- La interfaz debe adaptarse a móviles desde el inicio. Tailwind CSS se recomienda para estilos y tokens globales. Tailwind es una herramienta de estilos, no una biblioteca de componentes; se recomienda incorporar componentes de shadcn/ui de forma selectiva para controles comunes, conservando el código dentro del proyecto y evitando añadir componentes que no se utilicen.
- El protocolo de autenticación exigido por la prueba (incluida la ubicación del secreto/token en las peticiones) se implementa para cumplir la evaluación y se documenta como una restricción específica de este ejercicio. Un secreto enviado o distribuido al código del navegador no se considera secreto válido para una aplicación de producción.
- El alcance obligatorio es el catálogo, autenticación y permisos descritos en HU-01 a HU-04. Funciones no solicitadas, como administración de usuarios o CRUD de categorías, no se añaden sin una decisión expresa de alcance.

## Flujo de trabajo y calidad

- La documentación, las especificaciones, los planes, las tareas, los prompts y los registros de decisiones del proyecto se redactan en español. Los identificadores del código pueden seguir las convenciones técnicas del stack.
- GitHub Spec Kit se ejecuta desde `ia/`. El flujo por incremento es especificar, planificar, desglosar tareas, implementar y revisar consistencia y criterios de aceptación.
- Cada tarea debe ser acotada y producir un cambio verificable. No se inicia una historia dependiente mientras sus contratos o requisitos críticos sigan sin aclarar.
- Los commits son pequeños, describen el cambio y usan Conventional Commits, por ejemplo `feat(auth): agrega inicio de sesión JWT` o `fix(products): valida UPC duplicado`.
- La guía de instalación debe permitir levantar la base de datos, API y Front, y explicar variables de entorno, credenciales de prueba y carga inicial conforme a la consigna.
- El uso de IA se documenta en `ia/`, incluyendo prompts o decisiones relevantes y qué resultados se aceptaron, modificaron o descartaron.

## Gobernanza

Esta constitución define los principios de arquitectura y trabajo del proyecto. Las especificaciones y planes pueden concretarlos, pero no contradecirlos sin una enmienda registrada. Antes de implementar una excepción, se debe documentar su motivo, alcance y efecto en los criterios de aceptación.

Las enmiendas se revisan con Spec Kit, incrementan la versión según su impacto (MAJOR para cambios incompatibles, MINOR para nuevos principios o requisitos sustanciales, PATCH para aclaraciones) y actualizan la fecha de última modificación. Antes de cerrar cada historia se revisa el cumplimiento de esta constitución y de los criterios de aceptación. La defensa técnica debe poder explicar las decisiones de arquitectura, las reglas de negocio y las excepciones aplicadas.

**Versión**: 1.0.0 | **Ratificada**: 2026-11-30 | **Última modificación**: 2026-11-30
