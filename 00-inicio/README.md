# Proyectos con n8n

Repositorio de prácticas con n8n y modelos locales (Ollama + Qdrant).

## Guías

| Guía | Tema | Workflow |
|---|---|---|
| [01](01-ollama-docker/GUIA-01-ollama-docker.md) | Ollama con Docker Compose | — |
| [02](02-rag-documentos/GUIA-02-indexar-documentos.md) | RAG con documentos: indexar | [JSON](02-rag-documentos/workflows/guia-02-indexar-documentos.json) |
| [03](02-rag-documentos/GUIA-03-consultar-documentos.md) | RAG con documentos: consultar | [JSON](02-rag-documentos/workflows/guia-03-consultar-documentos.json) |
| [04](02-rag-documentos/GUIA-04-api-documentos.md) | RAG con documentos: API | [JSON](02-rag-documentos/workflows/guia-04-api-documentos.json) |
| [05](03-openrouter/GUIA-05-conexion-openrouter.md) | OpenRouter: conexión y prueba | [JSON](03-openrouter/workflows/guia-05-conexion-openrouter.json) |
| [06](03-openrouter/GUIA-06-indexacion-openrouter.md) | OpenRouter: indexar base de conocimiento | [JSON](03-openrouter/workflows/guia-06-Indexación-open-router.json) |
| [07](03-openrouter/GUIA-07-consulta-openrouter.md) | OpenRouter: consultar (RAG) | [JSON](<03-openrouter/workflows/guia-07-RAG - open-router.json>) |

## Estructura

```text
01-ollama-docker/     Guía 1
02-rag-documentos/    Guías 2 a 4, con sus workflows/ e img/
03-openrouter/        Guías 5 a 7
documentos/           Archivos que indexa n8n
scripts/              Utilidades
docker-compose.yml    Entorno compartido (Ollama, Qdrant, n8n)
```

## Convención de nombres

- Carpeta de proyecto: `NN-tema/`
- Guía: `GUIA-NN-tema.md`
- Workflow: `guia-NN-tema.json`
- Imagen: `guia-NN-orden-tema.png`

La numeración de guías es continua en todo el repositorio.

# Entorno compartido

## Requisitos
Ubuntu 22.04+, Docker Engine y Docker Compose. Recomendado 8 GB RAM como punto de partida; 16 GB ofrece más margen. Esta configuración inicia en CPU y no presupone soporte ROCm para la GPU AMD integrada.

## 1. Preparar
```bash
cp .env.example .env
openssl rand -hex 32
nano .env
```
Pega el valor generado en `N8N_ENCRYPTION_KEY`. Conserva esa clave: n8n la utiliza para cifrar credenciales.

## 2. Iniciar servicios
```bash
docker compose up -d
docker compose ps
```
- n8n: http://localhost:5678
- Qdrant: http://localhost:6333/dashboard
- Ollama API: http://localhost:11434

Los puertos se enlazan a `127.0.0.1` para no publicarlos en la red local.

## 3. Descargar modelos
```bash
docker exec -it rag-ollama ollama pull qwen2.5:3b
docker exec -it rag-ollama ollama pull nomic-embed-text
docker exec -it rag-ollama ollama list
```
`qwen2.5:3b` es el modelo de chat inicial. `nomic-embed-text` genera embeddings de 768 dimensiones. Usa el mismo modelo de embeddings al indexar y consultar.

## 4. Probar Ollama
```bash
docker exec rag-ollama ollama run qwen2.5:3b "Responde en español: ¿qué es RAG?"
curl http://localhost:11434/api/tags
```

## 5. Credenciales en n8n
Abre http://localhost:5678 y crea el usuario propietario.

**Ollama**
- Base URL: `http://ollama:11434`
- Ollama Chat Model: `qwen2.5:3b`
- Embeddings Ollama: `nomic-embed-text`

Dentro del contenedor n8n no uses `localhost` para Ollama; `localhost` apuntaría al propio contenedor n8n.

**Qdrant**
- URL: `http://qdrant:6333`
- API key: vacía para este laboratorio local.
- Colección sugerida: `base_conocimiento`.

## Comandos útiles
```bash
docker compose ps
docker compose logs -f ollama
docker compose logs -f n8n
docker compose logs -f qdrant
docker compose down       # apaga, conserva datos
docker compose up -d      # vuelve a iniciar
# docker compose down -v  # BORRA también los volúmenes y datos
```

Este proyecto es para desarrollo local. Antes de exponerlo a Internet, configura autenticación, TLS, firewall y seguridad de Qdrant/Ollama.
