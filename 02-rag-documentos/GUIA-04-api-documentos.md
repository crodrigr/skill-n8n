# Práctica 4: publicar el RAG como API

**Objetivo:** consultar tus documentos con una petición HTTP, protegida con una clave.

**Requisitos:** Práctica 3 terminada.

## Paso 1. Importar el workflow

1. **Workflows → Create workflow**.
2. Menú `⋯ → Import from file` y elige [workflows/guia-04-api-documentos.json](workflows/guia-04-api-documentos.json).

Es el workflow de consulta con dos cambios: un nodo **Webhook** en lugar del Chat Trigger, y la cadena toma la pregunta de `{{ $json.body.pregunta }}`.

![Workflow de la API recién importado](img/guia-04-01-workflow-api.png)

## Paso 2. Crear la clave de la API

Genera una clave:

```bash
openssl rand -hex 32
```

Abre el nodo **Webhook** y, en *Credential for Header Auth*, crea una credencial nueva:

![Configuración del nodo Webhook](img/guia-04-02-nodo-webhook.png)

| Campo | Valor |
|---|---|
| Name | `X-API-Key` |
| Value | la clave generada |

![Credencial Header Auth](img/guia-04-03-credencial-api-key.png)

No guardes la clave en archivos que vayas a compartir.

## Paso 3. Asignar credenciales y publicar

1. Asigna `Ollama local` a *Ollama Chat Model* y *Embeddings Ollama*.
2. Asigna `Qdrant local` a *Qdrant Vector Store*.
3. Pulsa **Publish**. Sin publicar, la URL responde 404.

![Botón Publish](img/guia-04-04-publicar.png)

## Paso 4. Probar

Usa la **Production URL** (`/webhook/rag`). La *Test URL* (`/webhook-test/rag`) solo funciona mientras el nodo está escuchando un evento de prueba.

```bash
curl -X POST http://localhost:5678/webhook/rag \
  -H 'Content-Type: application/json' \
  -H 'X-API-Key: TU_CLAVE' \
  -d '{"pregunta":"¿Cuál es el horario de atención?"}'
```

Respuesta:

```json
{"response":"La mesa de ayuda atiende de lunes a viernes, de 8:00 a. m. a 5:00 p. m."}
```

Las ejecuciones se ven en la pestaña **Executions**, no en el lienzo.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| 404 `webhook "POST rag" is not registered` | Workflow sin publicar | Pulsa **Publish**. |
| 403 `Authorization data is wrong!` | Clave o nombre de cabecera distintos | Revisa la credencial y `X-API-Key`. |
| Tarda mucho | El modelo corre en CPU y atiende una petición a la vez | Usa un tiempo de espera amplio en el cliente. |

## Límites

La API solo responde desde tu PC (`127.0.0.1`) y no recuerda preguntas anteriores. Para abrirla a otros equipos añade HTTPS con un proxy inverso y no expongas Qdrant ni Ollama.
