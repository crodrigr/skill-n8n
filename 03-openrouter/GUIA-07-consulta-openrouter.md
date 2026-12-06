# Práctica 7: consultar la base de conocimiento con OpenRouter (RAG)

**Objetivo:** construir un chat que busque en Qdrant los artículos más parecidos a una pregunta y redacte la respuesta usando solo esa información.

**Duración estimada:** 45 minutos.
**Requisitos:** [Práctica 6](GUIA-06-indexacion-openrouter.md) terminada (colección `base_conocimiento_2` con puntos) y credencial de OpenRouter en n8n.

> **Privacidad:** tu pregunta y el contenido de los artículos recuperados **salen de tu PC** hacia OpenRouter y el proveedor del modelo. Los modelos gratuitos pueden registrar o usar esos datos. No uses información confidencial.

```text
Chat → Preparar pregunta → Embedding → Buscar en Qdrant → Armar contexto → Generar respuesta → Formatear
```

RAG (*Retrieval-Augmented Generation*) tiene dos momentos: en la Práctica 6 **indexaste** los artículos; aquí los **recuperas** y **generas** la respuesta.

---

## Paso 1. Verificar la colección

```bash
curl -s http://localhost:6333/collections/base_conocimiento_2 | python3 -m json.tool | head -30
```

Debe mostrar `"size": 1024` y `points_count` mayor que 0.

> **Mismo modelo al indexar y al consultar.** Esta guía usa `baai/bge-m3`. Si indexaste con otro modelo, cámbialo en el nodo `DataEmbeddings` de la Práctica 6 y ejecútala de nuevo. Dos modelos con 1024 dimensiones **no** son compatibles: no habrá error, pero la búsqueda devolverá resultados sin sentido.

## Paso 2. Crear el workflow

**Workflows → Create workflow** y nómbralo `07 - Consulta RAG OpenRouter`. Respeta los nombres de los nodos: el código los usa. Conecta cada nodo con el anterior.

![Workflow completo](img/guia-07-workflow-completo.png)

### 2.1 When chat message received

**Qué hace:** abre un chat y entrega lo que escribes en el campo `chatInput`.

Añade **Chat Trigger**:

| Parámetro | Valor |
|---|---|
| Make Chat Publicly Available | activado |
| Options → Response Mode | **When Last Node Finishes** |

El chat muestra lo que devuelva el último nodo. La opción pública solo tiene efecto cuando el workflow está publicado; para probar desde el editor basta **Open chat**.

### 2.2 Code in JavaScript

**Qué hace:** valida la pregunta, le quita espacios sobrantes y prepara el texto que se convertirá en vector.

Nodo **Code**, *Run Once for All Items*:

```js
const pregunta = $json.chatInput;

if (!pregunta || typeof pregunta !== 'string') {
  throw new Error('No se recibió una pregunta válida');
}

return {
  json: {
    pregunta: pregunta.trim(),
    texto_embedding: `Instruct: Given a technical support question, retrieve relevant troubleshooting articles.\nQuery: ${pregunta.trim()}`
  }
};
```

`texto_embedding` antepone una instrucción en inglés que describe la tarea. Algunos modelos de embeddings la aprovechan; otros no la necesitan (ver *Experimentos*).

![Nodo Code in JavaScript](img/guia-07-codejavascript-01.png)

### 2.3 HTTP Request

**Qué hace:** convierte la pregunta en un vector, para compararla con los vectores de los artículos.

| Parámetro | Valor |
|---|---|
| Method | `POST` |
| URL | `https://openrouter.ai/api/v1/embeddings` |
| Authentication | **Predefined Credential Type → OpenRouter** |
| Send Body | activado, JSON, *Using Fields Below* |
| `model` | `baai/bge-m3` |
| `input` | `{{ $json.texto_embedding }}` |

**Salida:** el vector en `data[0].embedding`.

![Nodo HTTP Request](img/guia-07-httpresquest-01.png)

### 2.4 SearchQdrant

**Qué hace:** busca los 3 artículos cuyo vector está más cerca del de la pregunta.

**HTTP Request** renombrado `SearchQdrant`:

| Parámetro | Valor |
|---|---|
| Method | `POST` |
| URL | `http://qdrant:6333/collections/base_conocimiento_2/points/search` |
| Authentication | None |
| Send Body | activado, JSON, *Using Fields Below* |
| `vector` | `{{ $json.data[0].embedding }}` |
| `limit` | `{{ 3 }}` |
| `with_payload` | `{{ true }}` |

Escribe los tres valores en modo **Expression**: así se envían como lista, número y booleano, no como texto.

**Salida:** `result`, una lista con `id`, `score` (parecido, mayor es mejor) y `payload`.

![Nodo SearchQdrant](img/guia-07-searchqdrant.png)

### 2.5 PrepareContext

**Qué hace:** convierte los resultados en un texto ordenado que el modelo pueda leer. Es la parte *aumentada* del RAG.

Nodo **Code**, *Run Once for All Items*:

```js
const pregunta = $('When chat message received').first().json.chatInput;

const resultados = $input.first().json.result || [];

const contexto = resultados.map((item, index) => {
  const p = item.payload;

  return `
ARTÍCULO ${index + 1}
ID: ${p.articulo_id}
TÍTULO: ${p.titulo}
CATEGORÍA: ${p.categoria}
RELEVANCIA: ${item.score}

PROBLEMA:
${p.problema}

SÍNTOMAS:
${p.sintomas}

CAUSAS:
${p.causa}

DIAGNÓSTICO:
${p.diagnostico}

SOLUCIÓN:
${p.solucion}

VALIDACIÓN:
${p.validacion}

PREVENCIÓN:
${p.prevencion}
`;
}).join('\n-------------------------\n');

return [{
  json: {
    pregunta,
    contexto,
    articulos_encontrados: resultados.length
  }
}];
```

Recupera la pregunta original desde el primer nodo, porque en este punto los datos del ítem son la respuesta de Qdrant.

**Salida:** `pregunta`, `contexto` y `articulos_encontrados`.

![Nodo PrepareContext](img/guia-07-preparecontext.png)

### 2.6 GenerateAnswer

**Qué hace:** envía al modelo de lenguaje las instrucciones, el contexto y la pregunta, y recibe la respuesta redactada.

**HTTP Request** renombrado `GenerateAnswer`:

| Parámetro | Valor |
|---|---|
| Method | `POST` |
| URL | `https://openrouter.ai/api/v1/chat/completions` |
| Authentication | **Predefined Credential Type → OpenRouter** |
| Send Body | activado, JSON, *Using Fields Below* |
| `model` | `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `messages` | la expresión de abajo, en modo **Expression** |

```js
{{ [
  {
    role: "system",
    content: "Eres un asistente especializado en soporte técnico de TI. Responde en español. Utiliza exclusivamente la información del contexto proporcionado. No inventes procedimientos ni soluciones. Si el contexto no contiene información suficiente, indícalo claramente. Organiza las respuestas con problema, posibles causas, diagnóstico y solución. Cita los artículos utilizados mediante su ID y título."
  },
  {
    role: "user",
    content: "CONTEXTO DE LA BASE DE CONOCIMIENTO:\n\n" + $json.contexto + "\n\nPREGUNTA DEL USUARIO:\n" + $json.pregunta
  }
] }}
```

- El mensaje `system` fija las reglas: usar solo el contexto, no inventar y citar los artículos. Esto reduce las respuestas inventadas, pero no las elimina.
- El mensaje `user` lleva el contexto y la pregunta.
- La lista de modelos gratuitos cambia; si este desaparece, elige otro como en la [Práctica 5](GUIA-05-conexion-openrouter.md).

![Nodo GenerateAnswer](img/guia-07-generateansware.png)

### 2.7 FormatResponse

**Qué hace:** extrae solo el texto de la respuesta y descarta el resto (tokens, identificadores).

Nodo **Code**, *Run Once for All Items*:

```js
const respuesta = $json.choices?.[0]?.message?.content;

if (!respuesta) {
  throw new Error('El modelo no generó una respuesta');
}

return {
  json: {
    output: respuesta
  }
};
```

El campo se llama `output` porque es el que el chat muestra como texto.

![Nodo FormatResponse](img/guia-07-formatresponse.png)

> La captura devuelve el campo `respuesta`. Con el código de arriba verás `output`.

## Paso 3. Probar

Pulsa **Open chat** y pregunta:

| Pregunta | Qué esperar |
|---|---|
| `Qdrant rechaza mis puntos por la dimensión del vector` | Cita el artículo 1 |
| `OpenRouter me responde 402` | Cita el artículo 3 |
| `n8n dice que no tiene acceso al archivo` | Cita el artículo 4 |
| `¿Cómo configuro una impresora?` | Indica que no hay información suficiente |

En **Executions** abre la ejecución y revisa los `score` de `SearchQdrant` y el `contexto` de `PrepareContext`. Si la respuesta es mala, mira primero si se recuperaron los artículos correctos.

## Paso 4. Experimentos

1. Cambia `limit` a `1` y luego a `5`. ¿Cómo cambia la respuesta?
2. En `Code in JavaScript` usa `texto_embedding: pregunta.trim()`, sin la instrucción, y compara los `score`.
3. Añade `score_threshold` = `{{ 0.5 }}` en `SearchQdrant`. Prueba la pregunta de la impresora y ajusta el valor. En las capturas, una pregunta sin relación (`ho funciona la red`) obtuvo un `score` de 0.61: ese umbral no la habría descartado.
4. Cambia el modelo de chat y compara calidad y tiempo.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `Vector dimension error` | La URL apunta a `base_conocimiento` (768) | Usa `base_conocimiento_2`. |
| `404` en `SearchQdrant` | La colección no existe | Práctica 6, Paso 2. |
| Artículos que no tienen relación | Modelo distinto al indexar y consultar | Paso 1: unifica el modelo y reindexa. |
| `401` / `402` | Clave o saldo | Ver Práctica 5. |
| `429` | Límite de los modelos gratuitos | Espera o cambia de modelo. |
| `El modelo no generó una respuesta` | El proveedor devolvió un error | Revisa la salida de `GenerateAnswer`. |

## Entregable

- Captura del chat con una respuesta que cite artículos.
- Los `score` de una búsqueda.
- La respuesta a una pregunta fuera de la base de conocimiento.
- Resultados de los experimentos.

Workflow de referencia: [guia-07-RAG - open-router.json](<workflows/guia-07-RAG - open-router.json>). Usa la misma colección, pero conserva el modelo de embeddings original y devuelve `respuesta` en lugar de `output`.
