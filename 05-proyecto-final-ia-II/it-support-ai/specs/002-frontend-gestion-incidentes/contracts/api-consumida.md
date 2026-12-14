# Contrato: API consumida por el frontend

Base: `API_BASE_URL` (por defecto `http://localhost:8080/api/v1`). Formato JSON (`Content-Type: application/json`). Contrato definido por el backend de la especificación 001; el frontend no lo modifica.

## Categorías

| Operación | Método y ruta | Cuerpo | Éxito | Errores esperados |
|-----------|---------------|--------|-------|-------------------|
| Listar | `GET /categorias?page&size&sort` | — | 200 `Pagina<Categoria>` | 400 |
| Obtener | `GET /categorias/{id}` | — | 200 | 404 |
| Crear | `POST /categorias` | `{nombre, descripcion?}` | 201 + `Location` | 400 (campos), 409 (nombre duplicado) |
| Actualizar | `PUT /categorias/{id}` | `{nombre, descripcion?}` | 200 | 400, 404, 409 |
| Eliminar | `DELETE /categorias/{id}` | — | 204 | 404, 409 (en uso) |

## Incidentes

| Operación | Método y ruta | Cuerpo | Éxito | Errores esperados |
|-----------|---------------|--------|-------|-------------------|
| Listar | `GET /incidentes?estado&prioridad&categoriaId&q&desde&hasta&page&size&sort` | — | 200 `Pagina<Incidente>` | 400 (enum, fecha o `sort` inválidos) |
| Obtener | `GET /incidentes/{id}` | — | 200 | 404 |
| Crear | `POST /incidentes` | `{titulo, descripcion, categoriaId, prioridad}` | 201 | 400, 404 (categoría) |
| Actualizar | `PUT /incidentes/{id}` | `{titulo, descripcion, categoriaId, prioridad}` | 200 | 400, 404, 409 (cerrado / versión) |
| Cambiar estado | `PATCH /incidentes/{id}/estado` | `{estado}` | 200 | 400, 404, 409 (transición inválida) |

Filtros: `desde`/`hasta` en `YYYY-MM-DD` (el servidor trata `hasta` como inclusivo); `q` busca por título sin distinguir mayúsculas y trata `%`/`_` como texto literal; `size` máximo 100 (valores mayores se acotan); `sort=propiedad,asc|desc` (p. ej. `fechaCreacion,desc`).

## Artículos

| Operación | Método y ruta | Cuerpo | Éxito | Errores esperados |
|-----------|---------------|--------|-------|-------------------|
| Listar | `GET /articulos?categoriaId&active&verified&q&page&size&sort` | — | 200 `Pagina<Articulo>` | 400 |
| Obtener | `GET /articulos/{id}` | — | 200 | 404 |
| Crear | `POST /articulos` | `{codigo, titulo, categoriaId, problema, solucion, sintomas?, causas?, diagnostico?, validacion?, prevencion?}` | 201 | 400, 404, 409 (código duplicado) |
| Actualizar | `PUT /articulos/{id}` | igual sin `codigo`, más `verified?` | 200 | 400, 404, 409 |
| Activar | `PATCH /articulos/{id}/activar` | — | 200 (idempotente) | 404 |
| Desactivar | `PATCH /articulos/{id}/desactivar` | — | 200 (idempotente) | 404 |

`q` busca en título y código. `GET /articulos/codigo/{codigo}` existe pero esta etapa no lo usa.

## Formato de error

```json
{ "timestamp": "2026-11-24T15:00:00Z", "status": 400, "error": "Bad Request",
  "message": "Datos de entrada inválidos", "path": "/api/v1/incidentes",
  "errors": [ { "campo": "titulo", "mensaje": "El título es obligatorio" } ] }
```

`errors` solo aparece en validaciones (400). Mapeo en el cliente:

| Situación | Presentación |
|-----------|--------------|
| 400 con `errors` | Mensaje junto a cada campo + resumen; foco en el primero |
| 400 sin `errors` | Aviso con `message` |
| 404 | Mensaje "no encontrado" y enlace al listado |
| 409 | Aviso con `message`; se recarga la vista para mostrar el estado vigente |
| 5xx | "Error del servidor. Inténtalo de nuevo." (sin detalles técnicos) |
| Sin conexión / tiempo agotado | "No se pudo conectar con el servidor" + reintentar, sin perder lo escrito |

## Cambio requerido en el backend (único)

CORS habilitado para los orígenes de desarrollo (`http://localhost:5173`, `http://127.0.0.1:5173`) en `/api/**`, métodos `GET, POST, PUT, PATCH, DELETE, OPTIONS` y cabecera `Content-Type`. Configurable con `app.cors.allowed-origins`.
