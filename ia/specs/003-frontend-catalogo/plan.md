# Plan de implementación: Frontend del catálogo UPC

**Rama**: `main` | **Fecha**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Entrada**: Feature specification from `ia/specs/003-frontend-catalogo/spec.md`

## Resumen

Construir en `front/` la experiencia web para login y catálogo de productos, con vistas privadas para admin y manager, detalle, mantenimiento de productos para admin y consulta de clasificaciones. La integración respetará los contratos existentes de `back/`. Una capa pequeña de rutas de servidor del Front actuará como intermediaria para que el valor de `X-Jwt-Secret` almacenado en la configuración local no se incluya en el JavaScript del navegador. El token de sesión persistirá al recargar conforme a la guía de preparación y los permisos se seguirán verificando en el backend.

## Contexto técnico

**Lenguaje/Versión**: TypeScript; Node.js 20 o 22 (alineado con README y proyecto existente).

**Dependencias principales**: Next.js 16.4.6, React 19.3.0; no se requiere añadir una biblioteca de componentes o de formularios para el alcance inicial.

**Almacenamiento**: PostgreSQL y Prisma ya pertenecen al backend. El Front conserva únicamente la sesión de usuario en el navegador según la decisión documentada; no persiste datos del catálogo.

**Verificación**: ESLint y build existentes (`npm run lint`, `npm run build` en `front/`), más recorridos manuales contra la API local. No hay infraestructura de pruebas de interfaz configurada todavía.

**Plataforma objetivo**: Aplicación web adaptable en navegadores modernos de escritorio y móvil; entorno local con Front y API ejecutándose por separado.

**Tipo de proyecto**: Frontend web con App Router y rutas de servidor para integrar los servicios backend.

**Metas de rendimiento**: Catálogo inicial de 119 productos del conjunto de prueba; el usuario debe acceder al catálogo dentro del minuto establecido en SC-001. El listado usa páginas remotas de cinco productos.

**Restricciones**: Mantener los contratos y códigos de respuesta backend; usar `DELETE` para el borrado del navegador; enviar el token en la forma que exige cada operación backend; preservar UPC como cadena de 12 dígitos y fechas UTC. El secreto local es solo de demostración y queda del lado servidor del Front. No añadir administración de categorías, usuarios, búsqueda ni PWA.

**Escala/alcance**: Dos roles, cuatro recorridos P1, cuatro vistas principales (login, listado, detalle y formulario alta/edición), sin despliegue productivo ni objetivos de disponibilidad de producción.

## Revisión de la constitución

| Principio | Estado | Decisión de diseño |
|---|---|---|
| I. Desarrollo guiado por requisitos | Cumple | El diseño deriva de `spec.md`; el desglose de tareas queda para `$speckit-tasks`. |
| II. Simplicidad y límites claros | Cumple | Separar páginas, componentes de UI y un cliente de servicios tipado; la capa intermediaria resuelve la necesidad concreta de mantener el secreto fuera del navegador. |
| III. Integridad y seguridad del servidor | Cumple | PostgreSQL y autorización continúan en backend. El secreto de ejercicio no se versiona ni se entrega al bundle del navegador; el token se considera sesión de prueba y el servidor verifica firma y rol. |
| IV. Experiencia responsive, accesible y reutilizable | Cumple | Diseño mobile-first, controles por teclado, estados de carga/error y tokens globales. Se reutilizan estilos CSS existentes y no se introduce un kit visual innecesario. |
| V. Calidad verificable e incremental | Cumple | Verificaciones disponibles de lint/build y recorridos manuales por cada historia, sin declarar implementadas pruebas inexistentes. |

**Puerta inicial**: Aprobada. No se detectan violaciones constitucionales ni aclaraciones pendientes que bloqueen el diseño.

## Estructura del proyecto

```text
ia/specs/003-frontend-catalogo/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── frontend-service-contract.md

front/
├── .env.example
├── src/
│   ├── app/
│   │   ├── login/page.tsx
│   │   ├── (private)/layout.tsx
│   │   ├── (private)/products/page.tsx
│   │   ├── (private)/products/new/page.tsx
│   │   ├── (private)/products/[id]/page.tsx
│   │   ├── (private)/products/[id]/edit/page.tsx
│   │   └── api/...
│   ├── components/
│   │   ├── layout/
│   │   ├── auth/
│   │   ├── products/
│   │   └── ui/
│   └── lib/
│       ├── api/
│       ├── auth/
│       └── products/
└── src/app/globals.css
```

**Decisión de estructura**: Conservar el proyecto Next App Router existente y organizar rutas privadas bajo un route group que no altere sus URL. Añadir los componentes compartidos bajo `src/components`, reglas de sesión/validación bajo `src/lib` y Route Handlers bajo `src/app/api` para las operaciones del backend. Mantener CSS Modules y variables CSS para los tokens globales. La estructura es objetivo de implementación; puede ajustarse a convenciones reales del Next instalado sin cambiar el contrato de usuario.

## Fase 0: investigación y decisiones

La investigación y las alternativas están en [research.md](research.md). Decisiones resueltas: usar los contratos backend existentes; intermediar las llamadas por rutas de servidor para proteger el secreto de entorno; mantener sesión de demostración en `localStorage`; leer el rol del claim JWT solo para presentar controles, dejando toda autorización al backend; usar formularios nativos/React y estilos del proyecto sin dependencias adicionales.

## Fase 1: diseño y contratos

- [Modelo de datos de interfaz](data-model.md): sesión, producto, clasificación y reglas de transformación/validación.
- [Contrato de integración Front/servicios](contracts/frontend-service-contract.md): pantallas, operaciones internas, mapeo hacia NestJS y errores visibles.
- [Guía de inicio y validación](quickstart.md): prerrequisitos, configuración local y recorridos de aceptación para las historias.

## Revisión de constitución posterior al diseño

| Principio | Estado | Evidencia del diseño |
|---|---|---|
| Requisitos y flujo Spec Kit | Cumple | Los contratos y recorridos trazan FR-001–FR-013 y las historias de `spec.md`. |
| Simplicidad | Cumple | Se usan capacidades existentes del Front; el BFF es una sola frontera para cumplir el requisito del secreto local. |
| Integridad y seguridad | Cumple | El secreto se usa solo en servidor, el token no concede permisos por decisión del cliente, y los roles se validan en backend. |
| Responsive y accesibilidad | Cumple | Los contratos exigen estados, adaptación a tamaños de pantalla y manejo por teclado; la guía incluye comprobación manual. |
| Verificación incremental | Cumple | Cada recorrido de quickstart es verificable con la API y los dos roles; lint/build son los únicos comandos automáticos actuales. |

**Puerta posterior al diseño**: Aprobada. No se agregan capas, servicios o datos duplicados sin un requisito. No se registra complejidad constitucional que justificar.
