# Soporte TI simple

Versión reducida de `it-support-ai`: registrar incidentes, pedir una solución a un flujo RAG en n8n y resolverlos.

```
frontend (9192)  →  backend (9191):  presentacion → negocio → persistencia  →  H2 y n8n
```

| Carpeta | Qué es |
|---|---|
| `backend` | API REST en Spring Boot, en tres capas |
| `frontend` | HTML, CSS y JavaScript sin frameworks |
| `n8n` | Workflow del asistente |
| `resumen-practico` | [Guía paso a paso](resumen-practico/index.html) |

## Ejecutar (dos terminales)
```bash
cd backend
./mvnw spring-boot:run                 # API en http://localhost:9191
```
```bash
cd frontend
python3 -m http.server 9192            # web en http://localhost:9192
```
Pruebas: `./mvnw test` dentro de `backend` (no necesitan n8n ni Docker).

Para el asistente, n8n debe estar en el puerto 5678 con `n8n/workflow-api-rag.json` publicado y la credencial Header Auth `api-key`.

| Variable del backend | Por defecto |
|---|---|
| `N8N_URL` | `http://localhost:5678/webhook/rag` |
| `N8N_API_KEY` | `123456` (clave de práctica) |
| `PUERTO` | `9191` |
| `CORS_ORIGENES` | `http://localhost:9192,http://127.0.0.1:9192` |

Si cambias el puerto del backend, cambia también `frontend/js/config.js`.
