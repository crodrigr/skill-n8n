# Tareas: Gestión de incidentes y artículos técnicos (MVP Backend)

**Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

Convenciones: `[P]` = puede hacerse en paralelo con otras tareas `[P]` de la misma fase (archivos distintos). `HU1/HU2/HU3` = historia de usuario de la spec. Paquete base `com.soporteia` bajo `backend/src/main/java/com/soporteia/`. Cada fase termina con `./mvnw verify` en verde.

## Fase 1 — Cimientos

- [X] T001 Verificar disponibilidad de Spring Boot 4.2 en Initializr; generar proyecto Maven en `backend/` (Java 21; Web, Data JPA, Validation, PostgreSQL Driver, Flyway, Test, Testcontainers). Si 4.2 no existe, confirmar versión con el usuario.
- [X] T002 Crear `frontend/.gitkeep` y `.gitignore` raíz (`.env`, `target/`, IDE).
- [X] T003 [P] Crear `backend/docker-compose.yml` (solo PostgreSQL) y `backend/.env.example` (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `APP_DEFAULT_USER_ID`).
- [X] T004 [P] Configurar `application.yml`: datasource por variables de entorno, `ddl-auto=validate`, Flyway, `max-page-size=100`, `app.default-user-id`.
- [X] T005 [P] Crear `config/AppProperties` (`@ConfigurationProperties`) y habilitar JPA auditing.
- [X] T006 Prueba de contexto con Testcontainers PostgreSQL (`SoporteIaApplicationTests`): la app arranca y conecta a la BD. **Criterios 1 y 2.**

## Fase 2 — Transversal (bloquea las fases 3–5)

- [X] T007 [P] Enums `Prioridad` y `EstadoIncidente` (con mapa de transiciones y método `puedePasarA`).
- [X] T008 [P] Excepciones: `RecursoNoEncontradoException`, `ConflictoException`, `TransicionInvalidaException`, `OperacionNoPermitidaException`.
- [X] T009 [P] DTOs `ErrorResponse` (con lista de errores por campo) y `PageResponse<T>`.
- [X] T010 `GlobalExceptionHandler` según tabla del plan (404/400/409/500, sin trazas internas). Depende de T008, T009.
- [X] T011 Pruebas unitarias de `EstadoIncidente` (todas las transiciones válidas e inválidas).
- [X] T012 Prueba `@WebMvcTest` del handler con un controlador de prueba: formato de error y cada código. **Criterio 9.**

## Fase 3 — HU1: Categorías

- [X] T013 Migraciones `V1__categorias.sql` y `V4__seed_categorias.sql` (Software, Hardware, Conectividad, Aplicaciones).
- [X] T014 [P] Entidad `Categoria` y `CategoriaRepository` (`existsByNombre`, `existsByNombreAndIdNot`).
- [X] T015 [P] DTOs `CategoriaRequest` (nombre `@NotBlank @Size(100)`, descripción `@Size(500)`) y `CategoriaResponse`; `CategoriaMapper`.
- [X] T016 `CategoriaService` + impl: crear, listar paginado, obtener, actualizar, eliminar (409 si nombre duplicado o categoría en uso; la comprobación de uso se completa en T029/T037).
- [X] T017 `CategoriaController` con los 5 endpoints y códigos 200/201/204.
- [X] T018 [P] Pruebas Mockito de `CategoriaService`.
- [X] T019 [P] Pruebas `@WebMvcTest` de `CategoriaController` (éxito, 400, 404, 409).
- [X] T020 Prueba de integración: crear → listar → actualizar → duplicado → eliminar. **Criterio 3.**

## Fase 4 — HU2: Incidentes

- [X] T021 Migración `V2__incidentes.sql`: FK RESTRICT, checks de enum, índices (`categoria_id`, `estado`, `prioridad`, `fecha_creacion`), columna `version`.
- [X] T022 [P] Entidad `Incidente` (LAZY a `Categoria`, auditing, `@Version`) y `IncidenteRepository` + `JpaSpecificationExecutor`.
- [X] T023 [P] `IncidenteSpecifications`: `estado`, `prioridad`, `categoriaId`, `q` (título, sin distinguir mayúsculas), `desde`, `hasta`.
- [X] T024 [P] DTOs `IncidenteCreateRequest`, `IncidenteUpdateRequest`, `CambioEstadoRequest`, `IncidenteResponse`; `IncidenteMapper`.
- [X] T025 `IncidenteService` + impl: crear (estado ABIERTO, `creadoPor` desde `AppProperties`, 404 si categoría no existe), obtener, listar con filtros, actualizar (409 si CERRADO).
- [X] T026 En `IncidenteService`: `cambiarEstado` con validación de transición y fijado/limpieza de `fechaResolucion` y `fechaCierre`.
- [X] T027 `IncidenteController`: `POST`, `GET` (lista), `GET /{id}`, `PUT /{id}`, `PATCH /{id}/estado`.
- [X] T028 [P] Pruebas Mockito de `IncidenteService` (creación, edición de cerrado, todas las transiciones, fechas).
- [X] T029 Completar en `CategoriaService` la comprobación de uso por incidentes (`existsByCategoriaId`) y su prueba.
- [X] T030 [P] Pruebas `@WebMvcTest` de `IncidenteController` (validaciones, enum inválido → 400, paginación fuera de rango, estados).
- [X] T031 Prueba de integración: filtros combinados, paginación, orden, página vacía, flujo ABIERTO→EN_PROCESO→RESUELTO→CERRADO. **Criterios 4 y 5.**

## Fase 5 — HU3: Artículos técnicos

- [X] T032 Migración `V3__articulos.sql`: `codigo` UNIQUE, FK RESTRICT, índices (`categoria_id`, `active`, `verified`), columna `version`.
- [X] T033 [P] Entidad `ArticuloConocimiento` y `ArticuloRepository` + `JpaSpecificationExecutor` (`existsByCodigo`, `findByCodigo`).
- [X] T034 [P] `ArticuloSpecifications`: `categoriaId`, `active`, `verified`, `q` (título/código).
- [X] T035 [P] DTOs `ArticuloCreateRequest`, `ArticuloUpdateRequest` (sin código), `ArticuloResponse`; `ArticuloMapper`.
- [X] T036 `ArticuloService` + impl: crear (código normalizado con trim y mayúsculas, `active=true`, `verified=false`, 409 si duplicado), obtener por id y código, listar con filtros, actualizar, `activar`/`desactivar` idempotentes, `verified`.
- [X] T037 Completar en `CategoriaService` la comprobación de uso por artículos y su prueba.
- [X] T038 `ArticuloController`: `POST`, `GET`, `GET /{id}`, `GET /codigo/{codigo}`, `PUT /{id}`, `PATCH /{id}/activar`, `PATCH /{id}/desactivar`.
- [X] T039 [P] Pruebas Mockito de `ArticuloService` (código duplicado, normalización, idempotencia, categoría inexistente).
- [X] T040 [P] Pruebas `@WebMvcTest` de `ArticuloController`.
- [X] T041 Prueba de integración: crear, consultar por id/código, actualizar, desactivar, filtrar por `active`/`verified`, restricción única en BD. **Criterios 6, 7 y 8.**

## Fase 6 — Cierre

- [X] T042 Prueba de integración transversal: eliminar categoría en uso (por incidente y por artículo) → 409; conflicto de versión → 409.
- [X] T043 Revisión de trazabilidad: cada criterio 1–10 de la spec tiene al menos una prueba; cada endpoint tiene caso exitoso y de error. **Criterio 10.**
- [X] T044 `backend/README.md`: requisitos (Java 21, Docker), variables de entorno, arranque, pruebas, lista de endpoints.
- [X] T045 Verificar que no hay secretos en el repositorio ni código fuera de alcance (auth, usuarios, IA, n8n, Qdrant, OpenRouter, frontend).

## Dependencias

- Fase 1 → Fase 2 → Fases 3, 4, 5. HU1 debe existir antes de HU2 y HU3 porque ambas dependen de `Categoria`.
- HU2 y HU3 pueden avanzar en paralelo tras la fase 3.
- T029 depende de T022; T037 depende de T033.
- Fase 6 requiere las fases 3–5 completas.

## Trazabilidad de criterios de aceptación

| Criterio | Tareas |
|----------|--------|
| 1, 2 | T006 |
| 3 | T018–T020 |
| 4 | T028–T031 |
| 5 | T026, T028, T031 |
| 6, 7 | T036, T039–T041 |
| 8 | T012, T019, T030, T040, T041 |
| 9 | T010, T012 |
| 10 | T043 |

## MVP sugerido

Fases 1–3 entregan un servicio funcional de categorías; la fase 4 aporta el valor principal (incidentes), y la fase 5 completa el alcance.
