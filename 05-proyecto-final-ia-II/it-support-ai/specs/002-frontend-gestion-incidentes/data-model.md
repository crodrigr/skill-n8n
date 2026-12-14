# Modelo de datos del cliente (Fase 1)

El frontend no persiste datos. Estas son las formas que maneja, alineadas con las respuestas y solicitudes del backend (ver [contracts/api-consumida.md](contracts/api-consumida.md)).

## Enumeraciones

| Nombre | Valores | Etiqueta mostrada |
|--------|---------|-------------------|
| `Prioridad` | `BAJA`, `MEDIA`, `ALTA`, `CRITICA` | Baja, Media, Alta, Crítica |
| `EstadoIncidente` | `ABIERTO`, `EN_PROCESO`, `RESUELTO`, `CERRADO` | Abierto, En proceso, Resuelto, Cerrado |

Cada valor se muestra siempre con texto (y opcionalmente color/ícono), nunca solo con color.

## Transiciones de estado (espejo del backend)

| Desde | Hacia permitido |
|-------|-----------------|
| ABIERTO | EN_PROCESO, CERRADO |
| EN_PROCESO | RESUELTO |
| RESUELTO | CERRADO, EN_PROCESO |
| CERRADO | — (sin acciones; sin edición) |

## Entidades

### Categoria
| Campo | Tipo | Regla de formulario |
|-------|------|---------------------|
| id | número | solo lectura |
| nombre | texto | obligatorio, ≤ 100 |
| descripcion | texto o nulo | opcional, ≤ 500 |

`CategoriaResumen {id, nombre}` aparece anidada en incidentes y artículos.

### Incidente
| Campo | Tipo | Regla de formulario |
|-------|------|---------------------|
| id | número | solo lectura |
| titulo | texto | obligatorio, ≤ 200 |
| descripcion | texto | obligatoria |
| categoria | `CategoriaResumen` | obligatoria (se envía `categoriaId`) |
| prioridad | `Prioridad` | obligatoria |
| estado | `EstadoIncidente` | solo cambia por la acción de estado |
| creadoPor | número | solo lectura |
| fechaCreacion, fechaActualizacion | instante ISO-8601 | solo lectura |
| fechaResolucion, fechaCierre | instante ISO-8601 o nulo | solo lectura |

Editable solo si `estado ≠ CERRADO`.

### Articulo
| Campo | Tipo | Regla de formulario |
|-------|------|---------------------|
| id | número | solo lectura |
| codigo | texto | obligatorio al crear, ≤ 50; **no editable**; el servidor lo normaliza a mayúsculas |
| titulo | texto | obligatorio, ≤ 200 |
| categoria | `CategoriaResumen` | obligatoria (se envía `categoriaId`) |
| problema, solucion | texto | obligatorios |
| sintomas, causas, diagnostico, validacion, prevencion | texto o nulo | opcionales |
| active | booleano | por defecto `true`; cambia con activar/desactivar |
| verified | booleano | por defecto `false`; editable en la actualización (`verified`) |
| fechaCreacion, fechaActualizacion | instante | solo lectura |

## Objetos auxiliares

### Pagina<T>
`{ content: T[], page: número (base 0), size, totalElements, totalPages }`

### ErrorApi
`{ timestamp, status, error, message, path, errors?: [{campo, mensaje}] }`

Clases del cliente: `ApiError(status, message, errors)` para respuestas con error y `NetworkError` para fallos de conexión o tiempo agotado.

### FiltroIncidentes
`{ estado?, prioridad?, categoriaId?, q?, desde?, hasta?, page, size, sort }` — `desde`/`hasta` en `YYYY-MM-DD`; `hasta` inclusivo; validación: `desde ≤ hasta`.

### FiltroArticulos
`{ categoriaId?, active?, verified?, q?, page, size, sort }`

### Estado de vista
`cargando | listo | vacio | error` con mensaje y acción de reintento.
