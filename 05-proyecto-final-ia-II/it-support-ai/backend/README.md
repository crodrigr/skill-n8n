# Backend — Soporte TI (MVP: categorías, incidentes y artículos)

Spring Boot 4.2 · Java 21 · Maven · PostgreSQL · Flyway.

## Requisitos
- Java 21 o superior y Docker (para PostgreSQL local y para las pruebas con Testcontainers).

## Configuración
Copia `.env.example` a `.env` y ajusta los valores. Variables:

| Variable | Descripción |
|----------|-------------|
| `DB_URL` | JDBC de PostgreSQL, p. ej. `jdbc:postgresql://localhost:5432/soporte_ia` |
| `DB_USERNAME` / `DB_PASSWORD` | Credenciales de la base |
| `APP_DEFAULT_USER_ID` | ID fijo del usuario creador de incidentes (por defecto `1`) |
| `APP_CORS_ALLOWED_ORIGINS` | Orígenes del frontend permitidos por CORS, separados por comas (por defecto `http://localhost:5173,http://127.0.0.1:5173`) |

## Ejecución
```bash
set -a; source .env; set +a
docker compose up -d        # PostgreSQL local
./mvnw spring-boot:run      # las migraciones Flyway se aplican al arrancar
./mvnw verify               # pruebas (requiere Docker)
```

## Endpoints (`/api/v1`)
- **Categorías**: `POST/GET /categorias`, `GET/PUT/DELETE /categorias/{id}`
- **Incidentes**: `POST/GET /incidentes`, `GET/PUT /incidentes/{id}`, `PATCH /incidentes/{id}/estado` (acepta `solucion` opcional al pasar a RESUELTO)
  - Asistente (**simulado**): `POST /incidentes/{id}/asistente` propone una solución; `POST /incidentes/{id}/solucion-ia` registra la aceptada y deja el incidente RESUELTO
  - Filtros: `estado`, `prioridad`, `categoriaId`, `q`, `desde`, `hasta` (YYYY-MM-DD) + `page`, `size`, `sort`
- **Artículos**: `POST/GET /articulos`, `GET/PUT /articulos/{id}`, `GET /articulos/codigo/{codigo}`, `PATCH /articulos/{id}/activar|desactivar`
  - Filtros: `categoriaId`, `active`, `verified`, `q`

Transiciones de estado: ABIERTO→EN_PROCESO|CERRADO, EN_PROCESO→RESUELTO, RESUELTO→CERRADO|EN_PROCESO. CERRADO es final.

Errores: JSON con `timestamp`, `status`, `error`, `message`, `path` y `errors` (por campo, en validaciones).

## Arquitectura
Clean Architecture + DDD por contextos (`categoria`, `incidente`, `articulo`), cada uno con `domain`, `application`, `infrastructure` y `presentation`. El dominio es Java puro; la regla se verifica con ArchUnit (`ArquitecturaTest`). Detalle en `specs/001-gestion-incidentes-articulos/plan.md`.

## Datos de ejemplo (`db/import.sql`)
Script SQL independiente con **1000 incidentes (todos RESUELTO)** y 24 artículos técnicos, útil para probar filtros, paginación y, más adelante, la analítica. No es una migración de Flyway a propósito (no debe correr en las pruebas ni en cada arranque).

```bash
# PostgreSQL del compose de n8n/ (contenedor soporte-postgres), tras arrancar la aplicación una vez
docker exec -i soporte-postgres psql -U soporte -d soporte_ia -v ON_ERROR_STOP=1 < db/import.sql
```
Es determinista (sin `random()`), transaccional e idempotente (si ya se aplicó, no inserta nada). Las instrucciones para verificar y para deshacerlo están al final del propio archivo.
