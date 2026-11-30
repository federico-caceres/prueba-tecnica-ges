# Prompts y extractos relevantes

Esta selección recoge instrucciones de la conversación disponibles durante el trabajo. No pretende ser una transcripción completa. Los resultados y decisiones técnicas están organizados por incremento en [`ia/specs/`](../specs/) y sus planes se enumeran en [`ia/planes/`](../planes/README.md).

## Puntos extra

> «Quiero crear la especificación para avanzar con las tareas que dan puntos extras […] Ya tengo la BD, back y front con el primer alcance».

Se utilizó el flujo de GitHub Spec Kit para preparar la [especificación](../specs/004-puntos-extra/spec.md), el [plan](../specs/004-puntos-extra/plan.md) y las [tareas](../specs/004-puntos-extra/tasks.md) de las historias extra de la prueba.

> «Queda alguna inconsistencia para aclarar?»

Se revisó la especificación y se registró en su [checklist](../specs/004-puntos-extra/checklists/requirements.md) que algunos detalles técnicos se conservan por exigencia de la consigna.

## Revisión y mejora del catálogo

> «Quiero que hagamos una revisión general entre los requerimientos y lo desarrollado en el proyecto […] toma como referencia PruebaTecnica_Productos_UPC.md en tmp/ PLAN-GLOBAL.md».

La revisión contrastó la consigna y el plan global con código y documentación. Entre sus hallazgos estuvo la ausencia de una comprobación previa de UPC duplicado en el Front.

> «Podría ser cuando el usuario completa el código ahí lanzamos la validación para avisar enseguida al usuario?»

Se implementó la consulta al completar los 12 dígitos, conservando la validación de unicidad del backend. La verificación visual quedó pendiente según lo informado durante la implementación.

## Documentación de entrega

> «Necesito que vuelvas a revisar el README raíz que sea sencillo y bien explicativo sobre cómo levantar el proyecto de cero, incluyendo la importación de datos».

Se actualizó el [README principal](../../README.md) y se creó el índice de [planes](../planes/README.md). A pedido del usuario, los ejemplos usan comandos comunes de terminal con `npm`, `npx` y `cp`.
