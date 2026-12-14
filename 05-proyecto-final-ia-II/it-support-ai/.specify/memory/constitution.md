# Constitución del Proyecto — Plataforma de Soporte TI con IA (RAG)

**Versión**: 1.1.0 | **Ratificada**: 2026-11-24 | **Última enmienda**: 2026-11-24 (arquitectura limpia con DDD en el backend)

## Propósito

Aplicación web para gestionar incidentes tecnológicos, analizar datos históricos y ofrecer asistencia inteligente mediante embeddings, búsqueda semántica y arquitectura RAG.

## Stack tecnológico (obligatorio)

| Capa | Tecnología | Alcance |
|------|-----------|---------|
| Frontend | **HTML, CSS y JavaScript (vanilla)** | Sin frameworks SPA (React, Angular, Vue). Librerías de gráficos permitidas solo para el dashboard (p. ej. Chart.js) y cargadas como dependencia estática. |
| Backend | Spring Boot | API REST, validaciones, DTO, JPA |
| Base relacional | PostgreSQL | Datos transaccionales y análisis SQL |
| Orquestación IA | n8n | Flujo 1 (indexación) y Flujo 2 (RAG) |
| Base vectorial | Qdrant | Embeddings de artículos |
| Modelos | OpenRouter | Embeddings y generación |

## Principios

### I. Frontend en HTML, CSS y JavaScript puro
- Páginas HTML semánticas, estilos en CSS propio y lógica en JavaScript (módulos ES).
- Sin paso de build obligatorio; debe poder servirse como archivos estáticos.
- Accesible y responsive (etiquetas en formularios, contraste, navegación por teclado).
- El frontend no contiene claves ni credenciales.

### II. Spring Boot es el único punto de entrada (NO NEGOCIABLE)
- El frontend consume **únicamente** la API REST de Spring Boot.
- El frontend **nunca** llama directamente a n8n, Qdrant ni OpenRouter.
- Spring Boot invoca a n8n; n8n usa Qdrant y OpenRouter.

### III. Respuestas respaldadas por fuentes (RAG fiable)
- La IA responde **exclusivamente** con los documentos recuperados.
- Se recuperan entre 3 y 5 soluciones con similitud y metadatos, con umbral configurable y justificado.
- Sin resultados suficientemente relevantes: informar la ausencia de información; nunca inventar soluciones.
- Las fuentes deben existir en la base relacional y estar **activas y verificadas**. Un artículo desactivado no puede volver a usarse como fuente.

### IV. Analítica verificable
- Todo indicador se calcula con consultas reales a la base de datos; la IA nunca produce cifras.
- El dashboard debe coincidir con las consultas SQL y permitir filtros por fechas, categorías y prioridades.
- Indicadores mínimos: tendencias, distribuciones, % de resolución, tiempo promedio de atención y categorías con más problemas.
- Los datos sintéticos deben estar documentados y ser reproducibles, con fechas coherentes de resolución.

### V. Modelo de datos íntegro
- Entidades mínimas: Usuario, Categoria, Incidente, ArticuloConocimiento, ConsultaIA, RespuestaIA, FuenteRespuesta, Calificacion.
- Relaciones JPA, claves foráneas, restricciones de integridad e índices definidos explícitamente.
- Estados de ConsultaIA: **Pendiente, Respondida, Sin resultados, Error**.

### VI. Seguridad y configuración
- Claves de API y credenciales solo en variables de entorno; nunca en el repositorio.
- Validar entradas en el backend (p. ej. descripción vacía no ejecuta el flujo inteligente).
- Errores de servicios externos (embeddings, n8n) se manejan y se reflejan con estado `Error`.

### VII. Historial y evaluación
- Cada consulta inteligente guarda pregunta, respuesta, fuentes, estado y fecha.
- El usuario puede calificar la respuesta de 1 a 5 con comentario opcional; la calificación se persiste.

### IX. Arquitectura limpia con DDD (backend)
- El backend se organiza por **contextos delimitados** (`categoria`, `incidente`, `articulo`) y cada uno en cuatro capas: `domain`, `application`, `infrastructure`, `presentation`.
- **Regla de dependencia**: `presentation` y `infrastructure` dependen de `application` y `domain`; `application` depende solo de `domain`; `domain` es Java puro (sin Spring, JPA ni Jackson).
- El **dominio** contiene agregados con comportamiento e invariantes (p. ej. transiciones de estado del incidente), objetos de valor y **puertos** (interfaces de repositorio). Las entidades JPA viven solo en `infrastructure` y se traducen mediante adaptadores.
- Los agregados se referencian entre sí por **identificador**, no por objeto.
- La capa `application` expone casos de uso (servicios con comandos) y no conoce DTO REST ni JPA.
- Estas reglas se verifican automáticamente con ArchUnit (`ArquitecturaTest`).

### VIII. Indexación idempotente
- El Flujo 1 de n8n evita duplicados y permite actualizar vectores (ID determinista por artículo).

## Pruebas de aceptación

Se deben cumplir las 10 pruebas funcionales del enunciado: conectividad vía RAG, error de aplicación, caso sin conocimiento, filtro por categoría, evolución semanal vs SQL, desactivación de artículo, descripción vacía, fallo de embeddings, historial por incidente y persistencia de calificación.

## Gobernanza

Esta constitución prevalece sobre otras prácticas. Cualquier enmienda requiere documentar el motivo y actualizar la versión (semver). Todo plan y toda revisión deben verificar el cumplimiento de los principios I–IX.
