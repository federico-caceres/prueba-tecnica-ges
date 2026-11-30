# Contrato de selección dependiente

Este contrato deriva de HU-E3 y FR-007–FR-010 de [spec.md](../spec.md), y se aplica al formulario de producto ya existente.

## Entrada de datos

- Categorías: consulta existente de categorías autenticada por el proxy Next.
- Subcategorías: consulta existente para el código de categoría seleccionado.
- Admin puede crear/editar productos. Manager mantiene el acceso de solo lectura definido por HU-04.

## Transiciones visibles

| Situación | Comportamiento del formulario |
|---|---|
| Sin categoría | Selector de subcategoría deshabilitado y sin valor seleccionado. |
| Cambio de categoría | Limpiar la subcategoría y las opciones anteriores; iniciar una carga para la categoría nueva. |
| Carga en curso | Mantener bloqueada la selección y el envío mientras no existan opciones confirmadas para la categoría activa. |
| Carga satisfactoria con opciones | Mostrar solamente las subcategorías devueltas para la categoría activa y permitir elegir una. |
| Carga satisfactoria vacía | Mostrar un mensaje de que no hay subcategorías; no permitir enviar el formulario. |
| Carga fallida | Mostrar un error y ofrecer reintentar; no permitir guardar con clasificación sin confirmar. |
| Respuesta obsoleta | Ignorarla: no debe alterar opciones, mensajes ni selección de la categoría actual. |

## Regla de consistencia antes de guardar

El valor `subCategoryCode` debe ser una opción de la lista confirmada para el `categoryCode` vigente. Un cambio de categoría siempre deja `subCategoryCode` vacío hasta que el usuario elija una opción válida.

## Validación de aceptación

Cambiar entre al menos dos categorías, simular respuestas en orden inverso, probar categoría sin subcategorías y fallo de consulta/reintento. Confirmar que la opción habilitada y el valor enviado corresponden siempre a la categoría visible actual.
