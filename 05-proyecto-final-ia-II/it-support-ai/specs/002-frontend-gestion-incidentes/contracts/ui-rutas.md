# Contrato de interfaz: rutas y pantallas

Enrutamiento por hash. El estado de listados viaja en la parte de consulta del hash.

| Ruta | Pantalla | Historia |
|------|----------|----------|
| `#/` | Redirige a `#/incidentes` | — |
| `#/incidentes?estado&prioridad&categoriaId&q&desde&hasta&page&size` | Listado con filtros y paginación | 1 |
| `#/incidentes/nuevo` | Formulario de alta | 1 |
| `#/incidentes/{id}` | Detalle + acciones de estado | 1 |
| `#/incidentes/{id}/editar` | Formulario de edición (bloqueado si CERRADO) | 1 |
| `#/articulos?categoriaId&active&verified&q&page&size` | Listado con filtros y paginación | 2 |
| `#/articulos/nuevo` | Formulario de alta | 2 |
| `#/articulos/{id}` | Detalle + activar/desactivar | 2 |
| `#/articulos/{id}/editar` | Formulario de edición (código de solo lectura, casilla "verificado") | 2 |
| `#/categorias` | Listado + alta/edición en línea o formulario, eliminar con confirmación | 3 |
| `#/categorias/nueva`, `#/categorias/{id}/editar` | Formulario | 3 |
| cualquier otra | Pantalla "no encontrado" con enlace al inicio | 4 |

## Comportamientos transversales

- **Título y foco**: al cambiar de vista se actualiza `document.title` y se enfoca el `h1` de la vista.
- **Avisos**: confirmaciones y errores en una región `aria-live="polite"` (errores de formulario en `role="alert"`).
- **Carga**: indicador visible y controles dependientes deshabilitados; un formulario en envío no puede reenviarse.
- **Confirmación**: eliminar categoría usa un modal accesible (foco atrapado, Esc cancela, devuelve el foco).
- **Listados**: tabla ≥ 640 px, tarjetas apiladas < 640 px; contenido largo recortado con acceso al detalle completo.
- **Filtros**: se aplican con un botón "Filtrar" (y Enter en el campo de texto); "Limpiar" restablece; cambiar filtros vuelve a la página 0; validación `desde ≤ hasta` antes de consultar.
- **Acciones de estado** (incidente): botones solo para destinos permitidos (ver [data-model.md](../data-model.md)); ninguno si CERRADO.
