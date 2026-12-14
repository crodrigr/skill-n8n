# Soporte TI con IA

Sistema para registrar **incidentes** de soporte técnico y resolverlos con ayuda de un **asistente de IA** que se apoya en una base de **artículos técnicos**.

## ¿Cómo funciona?

1. Una persona registra un incidente desde la web (título, descripción, categoría, prioridad).
2. Puede pedir una **solución al asistente**. Hoy el asistente es *simulado*: busca el artículo técnico más parecido de la misma categoría.
3. Si la solución sirve, la acepta y el incidente queda **RESUELTO**.
4. Más adelante el asistente simulado se reemplazará por un flujo **RAG** (n8n + Qdrant + LLM) que busca en documentos reales.

## Diagrama

```mermaid
flowchart LR
    U([Usuario]) --> F[Frontend<br/>HTML + JS]
    F -- "REST /api/v1" --> B[Backend<br/>Spring Boot]
    B --> DB[(PostgreSQL<br/>incidentes, artículos,<br/>categorías)]
    B -- "pide solución" --> A{{Asistente IA}}
    A -. "hoy" .-> S[Simulado<br/>busca artículos similares]
    A -. "futuro" .-> N[n8n<br/>flujo RAG]
    S --> DB
    N --> Q[(Qdrant<br/>vectores)]
    N --> D[/Documentos<br/>de soporte/]
```

## Piezas

| Carpeta | Qué es |
|---------|--------|
| `it-support-ai/frontend` | Interfaz web para gestionar incidentes, artículos y categorías |
| `it-support-ai/backend` | API REST (Spring Boot 4, Java 21, arquitectura limpia + DDD) |
| `it-support-ai/specs` | Especificaciones de cada funcionalidad |
| `n8n` | Docker Compose con n8n, Qdrant y PostgreSQL |

## Estado de los incidentes

`ABIERTO` → `EN_PROCESO` → `RESUELTO` → `CERRADO`

## Arranque rápido

```bash
# 1. Infraestructura (PostgreSQL, n8n, Qdrant)
cd n8n && docker compose up -d

# 2. Backend (puerto 8080)
cd it-support-ai/backend && ./mvnw spring-boot:run

# 3. Frontend: abrir it-support-ai/frontend/index.html
#    (o servirlo en http://localhost:5173)
```

Más detalle en [backend](it-support-ai/backend/README.md) y [frontend](it-support-ai/frontend/README.md).
