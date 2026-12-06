# Práctica 2: Workflow 1 — indexar documentos en Qdrant

**Objetivo:** construir en n8n un workflow que lea los archivos de `documentos/`, los divida en fragmentos, genere sus embeddings con Ollama y los guarde en Qdrant.

**Duración estimada:** 40 minutos.
**Requisitos:** Práctica 1 terminada, los tres contenedores en marcha y los modelos `qwen2.5:3b` y `nomic-embed-text` descargados.

![Pipeline de indexación](img/guia-02-01-pipeline-indexacion.svg)

> Los comandos `docker compose` se ejecutan desde la raíz del repositorio. La carpeta `documentos/` también está en la raíz.

---

## Paso 1. Verificar el entorno

```bash
docker compose ps
docker exec rag-ollama ollama list
curl -s http://localhost:6333/collections
```

Debes ver `rag-n8n`, `rag-qdrant` y `rag-ollama` en estado `Up`, ambos modelos en `ollama list` y, en Qdrant, `{"result":{"collections":[]}...}` (aún sin colecciones).

## Paso 2. Permitir a n8n leer la carpeta de documentos

Desde n8n 2.x/3.x, el nodo de lectura de archivos **solo puede leer rutas autorizadas**. Si no, falla con `Access to the file is not allowed.`

En `docker-compose.yml`, servicio `n8n`, debe estar esta variable (ya incluida en el proyecto):

```yaml
      N8N_RESTRICT_FILE_ACCESS_TO: /data/documentos
```

Aplica el cambio:

```bash
docker compose up -d n8n
```

> Los volúmenes no se borran: conservas usuario y credenciales de n8n.

### Documentos permitidos

Copia en `documentos/` solo archivos de estos tipos:

| Tipo | ¿Permitido? | Observación |
|---|---|---|
| `.pdf` | Sí | Debe tener texto seleccionable; un PDF escaneado necesita OCR. |
| `.txt`, `.md` | Sí | |
| `.docx` | Sí | El `.doc` antiguo no: guárdalo como `.docx`. |
| `.csv`, `.json`, `.epub` | Sí | |
| `.xlsx`, `.xls` | No | Guarda cada hoja como `.csv`. |
| `.pptx`, imágenes | No | Expórtalos a PDF con texto o copia el contenido a un `.txt`. |

> Un archivo no compatible provoca el error `Unsupported mime type` y puede detener toda la indexación.

## Paso 3. Crear las credenciales

En n8n (http://localhost:5678) pulsa **`+` → New credential**.

![Menú para crear una credencial nueva](img/guia-02-02-credencial-nueva.png)

| Credencial | Campo | Valor |
|---|---|---|
| **Ollama** | Base URL | `http://ollama:11434` |
| **Qdrant API** | Qdrant URL | `http://qdrant:6333` |
| **Qdrant API** | API Key | *(vacío)* |

> Dentro de n8n **no uses `localhost`**: apuntaría al propio contenedor de n8n. Usa el nombre del servicio (`ollama`, `qdrant`).

Pulsa **Save** en cada una; deben mostrar "Connection tested successfully".

**Ollama** (`Ollama local`): Base URL `http://ollama:11434`, el resto por defecto.

![Credencial Ollama local](img/guia-02-03-credencial-ollama.png)

**Qdrant API** (`Qdrant local`): Qdrant URL `http://qdrant:6333`, API Key vacía.

![Credencial Qdrant local](img/guia-02-04-credencial-qdrant.png)

## Paso 4. Crear el workflow

**Workflows → Create workflow** y nómbralo `01 - Indexar documentos`.

> **Atajo:** puedes importar [workflows/guia-02-indexar-documentos.json](workflows/guia-02-indexar-documentos.json) con menú `⋯ → Import from file`, y luego solo asignar tus credenciales en los nodos de Ollama y Qdrant. Te recomendamos construirlo a mano la primera vez para entender cada pieza.

![Lienzo del workflow](img/guia-02-05-lienzo-indexacion.svg)

### 4.1 Manual Trigger
Añade **Manual Trigger** (`Trigger manually`). Sin parámetros.

### 4.2 Leer documentos
Añade **Read/Write Files from Disk**, operación **Read File(s) From Disk**:

| Parámetro | Valor |
|---|---|
| File(s) Selector | `/data/documentos/*` |

Conéctalo al Manual Trigger. Esta ruta es la del contenedor, no la de tu PC (`./documentos` ↔ `/data/documentos`).

Pulsa **Execute step**: debe salir un ítem por archivo, con la pestaña **Binary** rellena.

![Nodo Leer documentos con su salida Binary](img/guia-02-06-leer-documentos.png)

### 4.3 Qdrant Vector Store
Añade **Qdrant Vector Store**:

| Parámetro | Valor |
|---|---|
| Operation Mode | **Insert Documents** |
| Qdrant Credential | la creada en el Paso 3 |
| Qdrant Collection | *By ID* → `base_conocimiento` |

Conecta la salida de *Leer documentos* a su entrada principal. Deja *Embedding Batch Size* en `200` (valor por defecto).

![Nodo Qdrant Vector Store configurado](img/guia-02-07-qdrant-insertar.png)

### 4.4 Embeddings Ollama
Desde el conector **Embedding** (parte inferior del nodo Qdrant) pulsa `+` y elige **Embeddings Ollama**:

| Parámetro | Valor |
|---|---|
| Credential | Ollama |
| Model | `nomic-embed-text:latest` |

![Nodo Embeddings Ollama](img/guia-02-08-embeddings-ollama.png)

### 4.5 Default Data Loader
Desde el conector **Document**, añade **Default Data Loader**:

| Parámetro | Valor |
|---|---|
| Type of Data | **Binary** |
| Mode | Load All Input Data |
| Data Format | **Automatically Detect by Mime Type** |
| Text Splitting | **Custom** (para usar el splitter del paso 4.6; con `Simple` se ignora) |
| Options → Metadata | `origen` = `{{ $json.fileName }}` |

Con **Binary** el propio loader extrae el texto de PDF y Markdown, por lo que **no necesitas el nodo Extract From File**. El metadato `origen` te dirá luego de qué archivo salió cada respuesta.

![Nodo Default Data Loader](img/guia-02-09-data-loader.png)

### 4.6 Recursive Character Text Splitter
Desde el conector **Text Splitter** del Default Data Loader, añade **Recursive Character Text Splitter**:

| Parámetro | Valor |
|---|---|
| Chunk Size | `800` |
| Chunk Overlap | `120` |

![Nodo Recursive Character Text Splitter](img/guia-02-10-text-splitter.png)

> Mientras no esté conectado al Data Loader, n8n muestra el aviso *"This node must be connected to a document loader"* y la pestaña Input queda vacía. Es normal; desaparece al conectarlo.

![Fragmentos y solapamiento](img/guia-02-11-fragmentos-solapamiento.svg)

## Paso 5. Ejecutar

Pulsa **Execute workflow**. Todos los nodos se marcan en verde. En el nodo Qdrant verás el número de elementos insertados.

![Workflow terminado](img/guia-02-12-workflow-terminado.png)

## Paso 6. Verificar en Qdrant

```bash
curl -s http://localhost:6333/collections/base_conocimiento | python3 -m json.tool | head -30
```

Comprueba `points_count` > 0 y `"size": 768` en `vectors` (dimensión de `nomic-embed-text`).

Para ver el contenido guardado:

```bash
curl -s -X POST http://localhost:6333/collections/base_conocimiento/points/scroll \
  -H 'content-type: application/json' \
  -d '{"limit":3,"with_payload":true}' | python3 -m json.tool
```

Cada punto trae `content` (el fragmento) y `metadata.origen` (el archivo). También puedes verlo en http://localhost:6333/dashboard.

## Paso 7. Experimentos

1. Ejecuta el workflow **dos veces**. ¿Qué pasa con `points_count`? (Se duplican los fragmentos; ver *Problemas frecuentes*.)
2. Cambia *Chunk Size* a `200` y vuelve a indexar en una colección nueva. ¿Cuántos puntos hay ahora?
3. Añade un PDF a `documentos/` y reindexa. ¿Aparece su nombre en `origen`?
4. Prueba `Chunk Overlap` = `0` y compara los fragmentos: ¿se cortan frases a la mitad?

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `Access to the file is not allowed.` | n8n restringe las rutas legibles | Paso 2: `N8N_RESTRICT_FILE_ACCESS_TO` y `docker compose up -d n8n`. |
| `The file ... doesn't exist` | Ruta del PC en vez de la del contenedor | Usa `/data/documentos/*`. |
| `ECONNREFUSED 127.0.0.1:11434` | Credencial con `localhost` | Cambia a `http://ollama:11434`. |
| `model "nomic-embed-text" not found` | Modelo sin descargar o nombre distinto | `docker exec rag-ollama ollama pull nomic-embed-text`; usa `nomic-embed-text:latest`. |
| `Wrong input: Vector dimension error` | Colección creada con otro modelo de embeddings | Borra la colección (abajo) y reindexa. |
| `Unsupported mime type: ...` | Hay un archivo no permitido en `documentos/` | Quítalo o conviértelo (ver *Documentos permitidos*). |
| Fragmentos duplicados | Cada ejecución **añade** puntos | Borra la colección antes de reindexar. |

Borrar la colección para empezar limpio:

```bash
curl -X DELETE http://localhost:6333/collections/base_conocimiento
```

## Entregable

- Captura del lienzo con todos los nodos en verde.
- Salida de `points_count` y `size` del Paso 6.
- Un fragmento de ejemplo (`content` + `metadata.origen`).
- Respuestas a los 4 experimentos del Paso 7.

**Siguiente:** [Práctica 3 — Workflow 2, consultar el RAG](GUIA-03-consultar-documentos.md).
