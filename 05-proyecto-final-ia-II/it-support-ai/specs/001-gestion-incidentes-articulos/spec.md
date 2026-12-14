# Especificación: Gestión de incidentes y artículos técnicos (MVP Backend)

**Feature**: 001-gestion-incidentes-articulos | **Fecha**: 2026-11-24 | **Estado**: Borrador
**Constitución**: [.specify/memory/constitution.md](../../.specify/memory/constitution.md)

## 1. Objetivo

Backend Spring Boot que administre **categorías**, **incidentes** y **artículos técnicos de conocimiento**, persistidos en **PostgreSQL**. Es la base de etapas posteriores (IA/RAG), que quedan fuera de este alcance.

> Nota: la especificación original indicaba MySQL; se decidió usar PostgreSQL por coherencia con la constitución.

## 2. Alcance

**Incluido**: CRUD de categorías, incidentes y artículos; cambio de estado de incidentes; activar/desactivar artículos; paginación y filtros; validaciones; manejo global de errores; pruebas automatizadas.

**Excluido**: frontend (el directorio `frontend/` solo se reserva, vacío), autenticación, gestión de usuarios, IA, RAG, embeddings, Qdrant, OpenRouter, n8n, AI Agent, dashboard y analítica.

## 3. Estructura del repositorio

- `backend/`: proyecto Spring Boot (Maven).
- `frontend/`: reservado (HTML/CSS/JS en etapas futuras); sin código en esta etapa.

## 4. Tecnologías

Java 21, Spring Boot 4.2, Maven, Spring Web, Spring Data JPA/Hibernate, Bean Validation, PostgreSQL, JUnit 5 y Mockito.

Arquitectura por capas: `controller`, `service`, `repository`, `entity`, `dto`, `mapper`, `exception`, `enums`. Las entidades JPA no se exponen en la API.

## 5. Modelo de datos

### Categoria
| Campo | Tipo | Restricciones |
|-------|------|---------------|
| id | bigint | PK, generado |
| nombre | varchar(100) | obligatorio, **único** |
| descripcion | varchar(500) | opcional |

### Incidente
| Campo | Tipo | Restricciones |
|-------|------|---------------|
| id | bigint | PK, generado |
| titulo | varchar(200) | obligatorio |
| descripcion | text | obligatorio |
| categoria_id | bigint | FK → Categoria, obligatorio |
| prioridad | enum | BAJA, MEDIA, ALTA, CRITICA; obligatorio |
| estado | enum | ABIERTO, EN_PROCESO, RESUELTO, CERRADO; por defecto ABIERTO |
| creado_por | bigint | identificador fijo de prueba (configurable); sin tabla de usuarios ni FK |
| fecha_creacion | timestamp | automática, no modificable |
| fecha_actualizacion | timestamp | automática |
| fecha_resolucion | timestamp | nullable; se fija al pasar a RESUELTO |
| fecha_cierre | timestamp | nullable; se fija al pasar a CERRADO |

Índices: categoria_id, estado, prioridad, fecha_creacion.

### ArticuloConocimiento
| Campo | Tipo | Restricciones |
|-------|------|---------------|
| id | bigint | PK, generado |
| codigo | varchar(50) | obligatorio, **único** |
| titulo | varchar(200) | obligatorio |
| categoria_id | bigint | FK → Categoria, obligatorio |
| problema, sintomas, causas, diagnostico, solucion, validacion, prevencion | text | `problema` y `solucion` obligatorios; el resto opcional |
| active | boolean | por defecto `true` |
| verified | boolean | por defecto `false` |
| fecha_creacion / fecha_actualizacion | timestamp | automáticas |

Índices: codigo (único), categoria_id, active, verified.

## 6. Historias de usuario y requisitos

### HU1 — Gestionar categorías (P1)
- **RF-C1** Crear, listar (paginado), consultar por id y actualizar categorías.
- **RF-C2** Nombre único: duplicado → 409.
- **RF-C3** Eliminar una categoría en uso por incidentes o artículos → 409; sin uso → 204.

### HU2 — Gestionar incidentes (P1)
- **RF-I1** Crear incidente con título, descripción, categoría y prioridad. Estado inicial ABIERTO; `creado_por` toma el ID fijo de prueba.
- **RF-I2** Consultar por id y listar con paginación (`page`, `size`, `sort`).
- **RF-I3** Filtros combinables: `estado`, `prioridad`, `categoriaId`, texto en título (`q`) y rango de `fecha_creacion` (`desde`, `hasta`).
- **RF-I4** Actualizar título, descripción, categoría y prioridad.
- **RF-I5** Cambiar estado mediante endpoint dedicado. Transiciones permitidas: ABIERTO→EN_PROCESO, EN_PROCESO→RESUELTO, RESUELTO→CERRADO, RESUELTO→EN_PROCESO (reapertura), ABIERTO→CERRADO. Otras → 409. Las fechas de resolución y cierre se registran automáticamente.
- **RF-I6** Un incidente CERRADO no puede editarse (409).

### HU3 — Gestionar artículos técnicos (P1)
- **RF-A1** Crear artículo con código único; nace `active=true`, `verified=false`.
- **RF-A2** Consultar por id o código; listar paginado.
- **RF-A3** Filtros: `categoriaId`, `active`, `verified`, texto (`q`) en título/código.
- **RF-A4** Actualizar contenido (no el código).
- **RF-A5** Activar y desactivar mediante endpoints dedicados (idempotentes).
- **RF-A6** Marcar/desmarcar `verified` mediante actualización o endpoint dedicado.
- **RF-A7** Código duplicado → 409.

## 7. API REST (base `/api/v1`)

| Recurso | Endpoints |
|---------|-----------|
| Categorías | `POST /categorias`, `GET /categorias`, `GET /categorias/{id}`, `PUT /categorias/{id}`, `DELETE /categorias/{id}` |
| Incidentes | `POST /incidentes`, `GET /incidentes`, `GET /incidentes/{id}`, `PUT /incidentes/{id}`, `PATCH /incidentes/{id}/estado` |
| Artículos | `POST /articulos`, `GET /articulos`, `GET /articulos/{id}`, `GET /articulos/codigo/{codigo}`, `PUT /articulos/{id}`, `PATCH /articulos/{id}/activar`, `PATCH /articulos/{id}/desactivar` |

Respuestas paginadas con contenido, página, tamaño, total de elementos y total de páginas.

### Códigos HTTP
200 consulta/actualización · 201 creación · 204 eliminación · 400 validación o JSON inválido · 404 no encontrado · 409 conflicto (duplicado, transición inválida, categoría en uso) · 500 error inesperado.

### Formato de error
Cuerpo uniforme con `timestamp`, `status`, `error`, `message`, `path` y, en validaciones, lista de errores por campo. Sin exponer trazas internas.

## 8. Configuración

Credenciales y parámetros por variables de entorno: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`; ID de usuario de prueba configurable (por defecto `1`). Ningún secreto en el repositorio. El esquema se gestiona con migraciones o `ddl-auto` controlado, definido en el plan.

## 9. Criterios de aceptación

1. La aplicación inicia correctamente.
2. La conexión con PostgreSQL funciona.
3. Se crean, consultan y actualizan categorías.
4. Se registran y consultan incidentes con paginación y filtros.
5. Se cambia el estado de incidentes respetando las transiciones.
6. Se crean y consultan artículos.
7. Se actualizan, activan y desactivan artículos.
8. Las validaciones rechazan datos inválidos (título vacío, prioridad inexistente, código duplicado, categoría inexistente).
9. Los errores devuelven el código HTTP y el formato definidos.
10. Cada endpoint tiene pruebas automatizadas (JUnit 5 + Mockito para servicios; pruebas web/integración para controladores).

## 10. Casos límite

- Categoría inexistente al crear incidente/artículo → 404.
- Valor de enum inválido → 400.
- Parámetros de paginación fuera de rango → 400 o valores acotados (tamaño máximo 100).
- Desactivar un artículo ya inactivo → 200 sin cambios.
- Filtros sin resultados → 200 con página vacía.

## 11. Supuestos

- Sin autenticación: todos los endpoints son abiertos en esta etapa.
- Idioma de la API: nombres de campos en español, como el dominio.
- Los artículos inactivos o no verificados se conservan; su uso como fuente de IA se aplicará en etapas futuras.
