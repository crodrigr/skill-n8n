# Práctica 3: Workflow 2 — consultar el RAG

**Objetivo:** construir en n8n un chat que busque en Qdrant los fragmentos relacionados con una pregunta y responda con ellos usando un modelo local.

**Duración estimada:** 30 minutos.
**Requisitos:** Práctica 2 terminada, con la colección `base_conocimiento` cargada y las credenciales `Ollama local` y `Qdrant local` creadas.

## Cómo funciona

1. Escribes una pregunta en el chat.
2. `nomic-embed-text` convierte la pregunta en un vector.
3. Qdrant devuelve los fragmentos más parecidos.
4. La cadena inserta esos fragmentos en las instrucciones del modelo.
5. `qwen2.5:3b` redacta la respuesta.

---

## Paso 1. Verificar el entorno

```bash
docker compose ps
docker exec rag-ollama ollama list
curl -s http://localhost:6333/collections/base_conocimiento | python3 -m json.tool | grep points_count
```

Los tres contenedores deben estar `Up`, ambos modelos en la lista y `points_count` mayor que 0. Si no, repite la Práctica 2.

## Paso 2. Crear el workflow

**Workflows → Create workflow** y nómbralo `02 - Consultar RAG`.

> **Atajo:** importa [workflows/guia-03-consultar-documentos.json](workflows/guia-03-consultar-documentos.json) con `⋯ → Import from file` y asigna tus credenciales en *Ollama Chat Model*, *Qdrant Vector Store* y *Embeddings Ollama*. Te recomendamos construirlo a mano la primera vez.

![Lienzo del workflow de consulta](img/guia-03-01-lienzo-consulta.svg)

### 2.1 Chat Trigger
Añade **Chat Trigger** (*On chat message*). Deja los valores por defecto.

![Nodo Chat Trigger](img/guia-03-02-chat-trigger.png)

### 2.2 Question and Answer Chain
Añade **Question and Answer Chain** y conéctala al Chat Trigger:

| Parámetro | Valor |
|---|---|
| Source for Prompt (User Message) | Connected Chat Trigger Node |
| Options → System Prompt Template | el texto de abajo |

```text
Responde en español usando únicamente el contexto recuperado.
Si el contexto no contiene la respuesta, responde: "No encontré información suficiente en los documentos."
No inventes datos.

Contexto:
{context}
```

> No borres `{context}`: ahí se insertan los fragmentos recuperados. Sin él, el modelo no ve tus documentos.

![Nodo Question and Answer Chain](img/guia-03-03-question-answer-chain.png)

### 2.3 Ollama Chat Model
Desde el conector **Model** de la cadena, añade **Ollama Chat Model**:

| Parámetro | Valor |
|---|---|
| Credential | Ollama local |
| Model | `qwen2.5:3b` |
| Options → Sampling Temperature | `0.1` |

Una temperatura baja hace que el modelo se ciña más al contexto.

![Nodo Ollama Chat Model](img/guia-03-04-ollama-chat-model.png)

### 2.4 Vector Store Retriever
Desde el conector **Retriever** de la cadena, añade **Vector Store Retriever**:

| Parámetro | Valor |
|---|---|
| Limit | `4` |

Es el número máximo de fragmentos que recibe el modelo.

![Nodo Vector Store Retriever](img/guia-03-05-vector-store-retriever.png)

### 2.5 Qdrant Vector Store
Desde el conector **Vector Store** del retriever, añade **Qdrant Vector Store**:

| Parámetro | Valor |
|---|---|
| Credential | Qdrant local |
| Operation Mode | Retrieve Documents (As Vector Store for Chain/Tool) |
| Qdrant Collection | *By ID* → `base_conocimiento` |

![Nodo Qdrant Vector Store en modo consulta](img/guia-03-06-qdrant-consultar.png)

### 2.6 Embeddings Ollama
Desde el conector **Embedding** del nodo Qdrant, añade **Embeddings Ollama**:

| Parámetro | Valor |
|---|---|
| Credential | Ollama local |
| Model | `nomic-embed-text:latest` |

> Debe ser **el mismo modelo** que usaste al indexar. Con otro, la búsqueda falla o devuelve resultados sin sentido.

![Nodo Embeddings Ollama](img/guia-03-07-embeddings-ollama.png)

## Paso 3. Probar

Guarda y pulsa **Open chat**. Haz estas preguntas:

| Pregunta | Respuesta esperada |
|---|---|
| ¿Cuál es el horario de atención? | Lunes a viernes, de 8:00 a. m. a 5:00 p. m. |
| ¿Qué datos debo indicar para registrar un incidente? | Nombre completo, servicio afectado, descripción y fecha/hora aproximada. |
| ¿Cuánto cuesta una licencia de Windows? | No encontré información suficiente en los documentos. |

La redacción puede variar. La primera respuesta tarda más porque Ollama carga el modelo en memoria.

![Workflow de consulta ejecutado](img/guia-03-08-workflow-terminado.png)

## Paso 4. Inspeccionar la recuperación

Abre la pestaña **Executions** (o los *Logs* del chat) y entra en **Qdrant Vector Store**. Verás los fragmentos recuperados y su `metadata.origen`. Si una respuesta es mala, mira aquí primero:

- **El dato no está en los fragmentos:** el problema es la recuperación (fragmentación, `Limit` o documentos sin indexar).
- **El dato está pero la respuesta es incorrecta:** el problema es el modelo o las instrucciones.

## Paso 5. Experimentos

1. Cambia *Limit* a `1`. ¿Empeora alguna respuesta?
2. Quita la frase "No inventes datos" y la de "No encontré información…". ¿Qué responde ahora sobre la licencia de Windows?
3. Sube la temperatura a `1` y repite tres veces la misma pregunta. ¿Cambia la respuesta?
4. Añade un documento a `documentos/`, borra la colección, reindexa con el workflow 1 y pregunta sobre él.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| Siempre dice que no encontró información | Colección vacía o falta `{context}` | Revisa `points_count` y el System Prompt Template. |
| `Not found: Collection ... doesn't exist` | No se ha indexado o el nombre difiere | Ejecuta el workflow 1; usa `base_conocimiento`. |
| `Wrong input: Vector dimension error` | Modelo de embeddings distinto al de indexación | Usa `nomic-embed-text:latest`. |
| `ECONNREFUSED 127.0.0.1:11434` | Credencial con `localhost` | Cambia a `http://ollama:11434`. |
| Responde con fragmentos repetidos | Se indexó varias veces | Borra la colección y reindexa una sola vez. |
| Respuestas muy lentas | El modelo corre en CPU | Es normal; cierra otras aplicaciones pesadas. |

## Entregable

- Captura del lienzo ejecutado sin errores (*Vector Store Retriever* puede quedar en gris; es normal).
- Captura del chat con las tres preguntas del Paso 3.
- Los fragmentos recuperados para una de ellas.
- Respuestas a los 4 experimentos del Paso 5.
