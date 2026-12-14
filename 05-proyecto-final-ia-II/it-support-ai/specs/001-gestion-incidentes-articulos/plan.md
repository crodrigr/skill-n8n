# Plan técnico: Gestión de incidentes y artículos técnicos (MVP Backend)

**Spec**: [spec.md](spec.md) | **Constitución**: [constitution.md](../../.specify/memory/constitution.md) | **Fecha**: 2026-11-24

## 1. Verificación contra la constitución

| Principio | Cumplimiento |
|-----------|--------------|
| I. Frontend HTML/CSS/JS | `frontend/` solo se reserva (con `.gitkeep`); sin código. |
| II. Spring Boot único punto de entrada | Se establece la API REST; sin integraciones con n8n, Qdrant ni OpenRouter. |
| III. RAG con fuentes activas/verificadas | Se preparan `active` y `verified` e índices; la lógica RAG queda para etapas futuras. |
| V. Modelo íntegro | FKs, restricciones únicas, checks e índices en migraciones. |
| VI. Seguridad/config | Credenciales por variables de entorno; validación con Bean Validation. |

Sin violaciones que justificar.

## 2. Decisiones técnicas

| Tema | Decisión | Motivo |
|------|----------|--------|
| Lenguaje/build | Java 21, Maven (wrapper `mvnw`) | Requerido |
| Framework | Spring Boot 4.2 (Spring Framework 7) | Requerido. Verificar al generar el proyecto que 4.2 esté disponible en start.spring.io; los starters de test de Boot 4 están modularizados (p. ej. `spring-boot-starter-webmvc-test`). |
| Persistencia | Spring Data JPA + Hibernate, PostgreSQL | Requerido por la constitución |
| Esquema | **Flyway** con migraciones SQL; `spring.jpa.hibernate.ddl-auto=validate` | Esquema versionado y reproducible, con índices y checks explícitos |
| Enums | `@Enumerated(EnumType.STRING)` + `CHECK` en BD | Legibles y seguros ante reordenamientos |
| Mapeo | Adaptadores de persistencia y métodos `from(...)` en las respuestas | Mantiene separados dominio, JPA y DTO REST sin dependencias adicionales |
| Filtros | Objeto de filtro del dominio traducido a `Specification` de Spring Data en infraestructura | Filtros combinables y opcionales sin explosión de métodos |
| Paginación | `Pageable` de Spring, tamaño máximo 100 (`spring.data.web.pageable.max-page-size`) | Cumple la spec |
| Errores | `@RestControllerAdvice` con `ErrorResponse` propio | Formato uniforme definido en la spec |
| Concurrencia | `@Version` en Incidente y Articulo | Evita sobrescrituras silenciosas (409 en conflicto) |
| Pruebas | JUnit 5, Mockito, `@WebMvcTest` (controladores), Testcontainers PostgreSQL (repositorios e integración) | Cobertura por capa con BD real |
| Configuración | `application.yml` con `${DB_URL}`, `${DB_USERNAME}`, `${DB_PASSWORD}`, `${APP_DEFAULT_USER_ID:1}` | Sin secretos en el repositorio |

## 3. Estructura del repositorio (arquitectura limpia + DDD)

Enmienda 2026-11-24: se reorganizó el backend por contextos delimitados y capas (constitución, principio IX).

```
proyecto-ia-II/it-support-ai/
├── backend/
│   ├── pom.xml, mvnw, .env.example, docker-compose.yml, README.md
│   └── src/main/java/com/soporteia/
│       ├── SoporteIaApplication.java
│       ├── shared/
│       │   ├── domain/            # excepciones de dominio, Pagina/PaginaSolicitud/Orden, Validaciones
│       │   ├── infrastructure/    # AppProperties, JpaConfig, PaginacionJpa
│       │   └── presentation/      # GlobalExceptionHandler, ErrorResponse, PageResponse, PaginacionRest
│       ├── categoria/   ┐
│       ├── incidente/   ├─ cada contexto:
│       └── articulo/    ┘
│           ├── domain/            # agregado raíz, enums/VO, filtro, puerto *Repository
│           ├── application/       # *Service (casos de uso), *Command, *Detalle
│           ├── infrastructure/persistence/  # *JpaEntity, *JpaRepository, *Specifications, *RepositoryAdapter
│           └── presentation/      # *Controller, *Request, *Response
└── frontend/                      # .gitkeep
```

Reglas de dependencia: `presentation → application → domain ← infrastructure`. El dominio no importa Spring, JPA ni Jackson.

### Decisiones DDD
- **Agregados**: `Categoria`, `Incidente` (ciclo de vida y transiciones de estado), `Articulo` (activar/desactivar, `esFuenteValida()`). Se construyen con fábricas (`crear`) que validan invariantes y `reconstruir` para persistencia.
- **Referencia por id**: `Incidente` y `Articulo` guardan `categoriaId`; la categoría se resuelve en la capa de aplicación (`IncidenteDetalle`, `ArticuloDetalle`).
- **Puertos y adaptadores**: `*Repository` (dominio) lo implementa `*RepositoryAdapter` (infraestructura). `CategoriaUsoPort` consulta si otros contextos usan una categoría; `UsuarioActual` aísla el usuario fijo de prueba; `Clock` se inyecta para fechas testeables.
- **Concurrencia**: la versión viaja en el agregado y el adaptador la pasa a `@Version`; una edición sobre una versión obsoleta produce 409.
- **Verificación**: `ArquitecturaTest` (ArchUnit) falla si el dominio depende de frameworks o se rompe la regla de capas.

## 5. Base de datos (Flyway)

- **V1**: tabla `categoria` (`nombre` UNIQUE).
- **V2**: tabla `incidente`, FK `categoria_id` (ON DELETE RESTRICT), `CHECK` en prioridad/estado, índices en `categoria_id`, `estado`, `prioridad`, `fecha_creacion`.
- **V3**: tabla `articulo_conocimiento`, `codigo` UNIQUE, FK `categoria_id`, índices en `categoria_id`, `active`, `verified`.
- Datos semilla mínimos de categorías (Software, Hardware, Conectividad, Aplicaciones) en una migración aparte (`V4__seed_categorias.sql`). Los datos masivos para analítica quedan fuera de esta etapa.

## 6. Estrategia de pruebas

| Nivel | Herramienta | Qué cubre |
|-------|-------------|-----------|
| Unitarias de servicio | JUnit 5 + Mockito | Transiciones de estado, fechas, unicidad, categoría en uso, activar/desactivar |
| Controlador | `@WebMvcTest` + `MockMvc` | Códigos HTTP, validaciones, formato de error, paginación y parámetros de filtro |
| Repositorio/integración | Testcontainers PostgreSQL + `@SpringBootTest` | Migraciones, restricciones únicas/FK, filtros con Specifications, flujo completo por recurso |
| Arranque | Prueba de contexto | Criterios 1 y 2 de la spec |

Cada endpoint tiene al menos un caso exitoso y uno de error. Los 10 criterios de aceptación se trazan a pruebas concretas en `tasks.md`.

## 7. Configuración y ejecución local

- `.env.example` con `DB_URL=jdbc:postgresql://localhost:5432/soporte_ia`, `DB_USERNAME`, `DB_PASSWORD`, `APP_DEFAULT_USER_ID`. El `.env` real se excluye en `.gitignore`.
- `docker-compose.yml` en `backend/` levanta solo PostgreSQL para desarrollo (el compose actual de `n8n/` no se modifica).
- Ejecución: `./mvnw spring-boot:run`; pruebas: `./mvnw verify`.

## 8. Fases de implementación

1. **Cimientos**: generar proyecto Maven, dependencias, `application.yml`, Flyway, `docker-compose`, prueba de arranque.
2. **Transversal**: enums, `ErrorResponse`, excepciones y `GlobalExceptionHandler`, `PageResponse`, auditing.
3. **Categorías** (HU1): entidad, repositorio, servicio, controlador, pruebas.
4. **Incidentes** (HU2): CRUD, filtros, máquina de estados, pruebas.
5. **Artículos** (HU3): CRUD, filtros, activar/desactivar, pruebas.
6. **Cierre**: pruebas de integración end-to-end, revisión contra criterios de aceptación, README del backend.

## 9. Riesgos

| Riesgo | Mitigación |
|--------|-----------|
| Spring Boot 4.2 con cambios respecto a 3.x (módulos de test, paquetes) | Generar el proyecto con Initializr y consultar las notas de migración antes de escribir pruebas |
| Testcontainers requiere Docker | Documentarlo en el README; Docker ya se usa en el proyecto (n8n/Qdrant) |
| Diferencias respecto al texto original (MySQL) | Registrado en la spec; el plan usa PostgreSQL |
