# Práctica 6: indexar una base de conocimiento con OpenRouter

**Objetivo:** convertir cada artículo de soporte en un punto de Qdrant, con un embedding generado en OpenRouter y sus campos separados (problema, causas, solución…).

**Duración estimada:** 45 minutos.
**Requisitos:** [Práctica 5](GUIA-05-conexion-openrouter.md) terminada (credencial de OpenRouter en n8n), contenedores en marcha y créditos en OpenRouter (el modelo de embeddings es de pago, con un coste muy bajo).

> **Privacidad:** el texto completo de cada artículo **sale de tu PC** hacia OpenRouter. No indexes datos personales, claves ni documentos confidenciales.

En la Práctica 2 los nodos de n8n cortaban el texto en fragmentos de tamaño fijo. Aquí controlas tú el proceso: **un artículo = un punto**, y llamas a las APIs con HTTP Request.

```text
Manual Trigger → Leer archivo → Extraer texto → Separar artículos → If (válido)
                                               → Embedding (OpenRouter) → Armar punto → Guardar (Qdrant)
```

---

## Paso 1. El documento

El workflow lee `documentos/documento-soporte.md` (en el contenedor, `/data/documentos/documento-soporte.md`). El repositorio trae un ejemplo con cinco artículos sobre problemas de esta misma práctica. Cada uno sigue este formato:

```markdown
## ART-001. La colección de Qdrant tiene otra dimensión

**ID:** 1
**Categoría:** Qdrant
**Activo:** true
**Verificado:** true

### Problema
...
### Síntomas
...
### Posibles causas
...
### Diagnóstico
...
### Solución
...
### Validación
...
### Prevención
...
```

Solo se indexan los artículos con `Activo` y `Verificado` en `true`, y con título, categoría, problema y solución. El `ID` debe ser un entero positivo y único: es el identificador del punto en Qdrant.

## Paso 2. Crear la colección

El workflow **no crea** la colección. Usarás una propia, `base_conocimiento_2`, porque el tamaño del vector debe coincidir con el modelo: aquí son **1024** dimensiones, mientras que `base_conocimiento` (Práctica 2) tiene 768. Así conservas ambas.

```bash
curl -s -X PUT http://localhost:6333/collections/base_conocimiento_2 \
  -H 'content-type: application/json' \
  -d '{"vectors":{"size":1024,"distance":"Cosine"}}'
```

Compruébala (debe mostrar `"size": 1024`):

```bash
curl -s http://localhost:6333/collections/base_conocimiento_2 | python3 -m json.tool
```

Si responde que ya existe y tiene 1024, continúa con el siguiente paso.

## Paso 3. Crear el workflow

**Workflows → Create workflow** y nómbralo `06 - Indexación OpenRouter`. Vas a construir este flujo, nodo por nodo:

![Workflow completo](img/guia-06-worlflow-completo.png)

> La captura muestra el último nodo en rojo: ocurrió al guardar en una colección de 768 dimensiones. Con `base_conocimiento_2` quedará en verde.

Después de configurar cada nodo pulsa **Execute step** y revisa el panel **Output** antes de seguir. Respeta los nombres de los nodos: el código los usa.

### 3.1 When clicking 'Execute workflow'

**Qué hace:** inicia el flujo cuando pulsas el botón. La indexación se lanza a mano, cada vez que cambia el documento.

Añade **Manual Trigger** (`Trigger manually`). No tiene parámetros.

### 3.2 Read/Write Files from Disk

**Qué hace:** lee el documento del disco y lo entrega como archivo **binario**; todavía no es texto utilizable.

| Parámetro | Valor |
|---|---|
| Operation | **Read File(s) From Disk** |
| File(s) Selector | `/data/documentos/documento-soporte.md` |

![Nodo Read/Write Files from Disk](img/guia-06-read-wrote-files.png)

**Salida:** 1 ítem con el campo binario `data` (nombre, tipo `text/markdown` y tamaño).

### 3.3 Extract from File

**Qué hace:** convierte ese binario en una cadena de texto que el código puede procesar.

| Parámetro | Valor |
|---|---|
| Operation | **Extract From Text File** |
| Input Binary Field | `data` |
| Destination Output Field | `data` |

![Nodo Extract from File](img/guia-06-extrac-from-file.png)

**Salida:** 1 ítem cuyo campo `data` contiene todo el Markdown.

### 3.4 Code in JavaScript

**Qué hace:** convierte un documento en varios ítems, **uno por artículo**.

1. Corta el texto antes de cada encabezado `## ART-n`.
2. `obtenerMeta` lee las líneas `**ID:**`, `**Categoría:**`, `**Activo:**` y `**Verificado:**`.
3. `obtenerSeccion` lee el texto bajo cada `###`.
4. Devuelve cada artículo como objeto. `contenido` conserva el artículo completo: es lo que se convertirá en vector.

Añade un nodo **Code** con *Mode* = **Run Once for All Items** y *Language* = **JavaScript**:

```js
const entrada = $input.first().json;
const markdown = entrada.data;

if (typeof markdown !== 'string' || !markdown.trim()) {
  throw new Error('No se encontró el texto Markdown');
}

// Separar el documento en artículos
const bloques = markdown
  .split(/(?=^##\s+ART-\d+\b)/m)
  .filter(bloque => /^##\s+ART-\d+\b/m.test(bloque));

if (bloques.length === 0) {
  throw new Error('No se encontraron artículos');
}

// Extraer metadatos
function obtenerMeta(texto, nombre) {
  const prefijo = `**${nombre}:**`;
  const linea = texto.split('\n')
    .find(l => l.trim().startsWith(prefijo));

  return linea
    ? linea.trim().slice(prefijo.length).trim()
    : '';
}

// Extraer contenido de cada sección
function obtenerSeccion(texto, nombre) {
  const encabezado = nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const regex = new RegExp(
    '^###\\s+' + encabezado +
    '\\s*\\n([\\s\\S]*?)(?=^###\\s+|^##\\s+ART-\\d+\\b|(?![\\s\\S]))',
    'mi'
  );

  const coincidencia = texto.match(regex);
  return coincidencia ? coincidencia[1].trim() : '';
}

const resultado = bloques.map(bloque => {
  const encabezado = bloque.match(
    /^##\s+ART-(\d+)\.?\s*(.+)$/m
  );

  if (!encabezado) {
    throw new Error('Encabezado de artículo inválido');
  }

  const articulo = {
    id: Number(obtenerMeta(bloque, 'ID') || encabezado[1]),
    titulo: encabezado[2].trim(),
    categoria: obtenerMeta(bloque, 'Categoría'),
    activo: obtenerMeta(bloque, 'Activo').toLowerCase() === 'true',
    verificado: obtenerMeta(bloque, 'Verificado').toLowerCase() === 'true',
    problema: obtenerSeccion(bloque, 'Problema'),
    sintomas: obtenerSeccion(bloque, 'Síntomas'),
    causa: obtenerSeccion(bloque, 'Posibles causas'),
    diagnostico: obtenerSeccion(bloque, 'Diagnóstico'),
    solucion: obtenerSeccion(bloque, 'Solución'),
    validacion: obtenerSeccion(bloque, 'Validación'),
    prevencion: obtenerSeccion(bloque, 'Prevención'),
    contenido: bloque.trim()
  };

  return { json: articulo };
});

return resultado;
```

![Nodo Code in JavaScript](img/code-java-script-01.png)

**Salida:** 5 ítems.

> En la expresión regular, `(?![\s\S])` significa "fin del texto". No lo cambies por `$`: con la opción `m` significa "fin de línea" y cada sección quedaría cortada en su primera línea. La captura se tomó con esa versión, por eso `sintomas` o `solucion` muestran una sola línea; con este código verás todas.

### 3.5 If

**Qué hace:** control de calidad. Solo deja pasar artículos completos, activos y verificados, para no gastar créditos ni responder con borradores.

Añade un nodo **If** con una sola condición. Cambia el campo izquierdo a modo **Expression**, pega esto y elige el operador **Boolean → is true**:

```js
{{
  Number.isInteger($json.id) &&
  $json.id > 0 &&
  typeof $json.titulo === 'string' &&
  $json.titulo.trim().length > 0 &&
  typeof $json.categoria === 'string' &&
  $json.categoria.trim().length > 0 &&
  typeof $json.problema === 'string' &&
  $json.problema.trim().length > 0 &&
  typeof $json.solucion === 'string' &&
  $json.solucion.trim().length > 0 &&
  typeof $json.contenido === 'string' &&
  $json.contenido.trim().length > 0 &&
  $json.activo === true &&
  $json.verificado === true
}}
```

Deja desactivado **Convert types where required**: así los tipos se comparan de forma estricta.

![Nodo If](img/guia-06-if.png)

**Salida:** 4 ítems por **true** y 1 por **false** (el borrador). La salida *false* se deja sin conectar.

### 3.6 DataEmbeddings

**Qué hace:** envía cada artículo a OpenRouter, que devuelve su **embedding**: una lista de 1024 números que representa el significado del texto. Los textos parecidos quedan cerca entre sí, y eso permite buscar por significado.

Añade **HTTP Request** en la salida **true** y renómbralo `DataEmbeddings`:

| Parámetro | Valor |
|---|---|
| Method | `POST` |
| URL | `https://openrouter.ai/api/v1/embeddings` |
| Authentication | **Predefined Credential Type** |
| Credential Type | **OpenRouter** |
| OpenRouter | tu credencial de la Práctica 5 |
| Send Body | activado |
| Body Content Type | JSON |
| Specify Body | Using Fields Below |
| Body → `model` | `baai/bge-m3` |
| Body → `input` | `{{ $json.contenido }}` (modo Expression) |
| Options → Batching → Items per Batch | `1` |
| Options → Batching → Batch Interval (ms) | `2000` |

![Nodo DataEmbeddings](img/guia-06-data-embeddings.png)

- La credencial predefinida evita escribir la clave en el workflow.
- El *Batching* envía un artículo cada 2 segundos para no superar los límites de peticiones.
- **Sobre el modelo:** `baai/bge-m3` admite unos 8000 tokens. El JSON de referencia usa `amazon/titan-embed-image-v1`, que según el catálogo de OpenRouter admite 128 tokens de texto: aunque responda sin error, no está pensado para artículos largos. La indexación y la consulta deben usar **el mismo modelo**.

**Salida:** 4 ítems con el vector en `data[0].embedding`.

### 3.7 code

**Qué hace:** une el vector con los datos del artículo y arma el **punto** en el formato que espera Qdrant.

- La respuesta del nodo anterior solo trae el vector, así que recupera el artículo con `$('Code in JavaScript').item.json`.
- Comprueba que haya 1024 dimensiones y detiene el flujo si no.
- `id` identifica el punto, `vector` sirve para buscar y `payload` es la información que se recupera al consultar.

Añade un nodo **Code**, llámalo exactamente `code`, con *Mode* = **Run Once for Each Item**:

```js
const respuesta = $json;

// Recuperar el artículo original
const articulo = $('Code in JavaScript').item.json;

// Obtener el embedding
const embedding = respuesta.data?.[0]?.embedding;

if (!Array.isArray(embedding)) {
  throw new Error('No se recibió un embedding válido');
}

if (embedding.length !== 1024) {
  throw new Error(
    `Dimensiones incorrectas: ${embedding.length}. Se esperaban 1024`
  );
}

return {
  json: {
    points: [
      {
        id: articulo.id,
        vector: embedding,
        payload: {
          articulo_id: articulo.id,
          titulo: articulo.titulo,
          categoria: articulo.categoria,
          problema: articulo.problema,
          sintomas: articulo.sintomas,
          causa: articulo.causa,
          diagnostico: articulo.diagnostico,
          solucion: articulo.solucion,
          validacion: articulo.validacion,
          prevencion: articulo.prevencion,
          contenido: articulo.contenido,
          activo: articulo.activo,
          verificado: articulo.verificado
        }
      }
    ]
  }
};
```

![Nodo code](img/guia-07-code-javascript.png)

**Salida:** 4 ítems, cada uno con un arreglo `points`.

### 3.8 HTTP Request1

**Qué hace:** guarda cada punto en Qdrant. Usa `PUT`, que **inserta o actualiza**: si el `id` ya existe, lo reemplaza en lugar de duplicarlo.

| Parámetro | Valor |
|---|---|
| Method | `PUT` |
| URL | `http://qdrant:6333/collections/base_conocimiento_2/points?wait=true` |
| Authentication | None |
| Send Body | activado |
| Body Content Type | JSON |
| Specify Body | **Using JSON** |
| JSON | `{{ $json }}` (modo Expression) |

![Nodo HTTP Request1](img/guia-07-http-requestt.png)

> La captura muestra la colección `base_conocimiento`; en tu URL escribe `base_conocimiento_2`.

- `qdrant` es el nombre del servicio en Docker; `localhost` no funcionaría desde n8n.
- `wait=true` hace que Qdrant responda cuando el punto ya está guardado.

**Salida:** 4 respuestas con `"status": "completed"`.

## Paso 4. Ejecutar

Pulsa **Execute workflow**. Con el documento de ejemplo debes ver:

- **Code in JavaScript:** 5 ítems.
- **If:** 4 por *true* y 1 por *false* (el borrador sin verificar).
- **HTTP Request1:** 4 respuestas con `"status": "completed"`.

## Paso 5. Verificar en Qdrant

```bash
curl -s http://localhost:6333/collections/base_conocimiento_2 | python3 -m json.tool | head -30

curl -s -X POST http://localhost:6333/collections/base_conocimiento_2/points/scroll \
  -H 'content-type: application/json' \
  -d '{"limit":5,"with_payload":true}' | python3 -m json.tool
```

Comprueba `points_count` = 4, `size` = 1024 y que `solucion` tenga **todos** sus pasos.

## Paso 6. Experimentos

1. Ejecuta dos veces. ¿Cambia `points_count`? Compáralo con la Práctica 2.
2. Marca ART-005 como `Verificado: true` y reindexa.
3. Pon ART-002 como `Activo: false` y reindexa. ¿Desaparece de Qdrant? ¿Por qué?
4. Añade un artículo nuevo con `ID: 6`.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `The file ... doesn't exist` o el nodo no devuelve datos | Falta el documento o la ruta es otra | Revisa `documentos/documento-soporte.md`. |
| `No se encontraron artículos` | Encabezados con otro formato | Usa `## ART-001. Título`. |
| `401` / `402` | Clave incorrecta o sin créditos | Ver Práctica 5. |
| `Dimensiones incorrectas` | Modelo que no genera 1024 | Usa `baai/bge-m3`. |
| `404` al guardar | La colección no existe | Paso 2. |
| `Vector dimension error` | La URL apunta a una colección de 768 | Usa `base_conocimiento_2` en el nodo 3.8. |
| Error de longitud o de tokens en el embedding | Modelo con límite bajo | Nodo 3.6: usa `baai/bge-m3`. |

> Los artículos descartados por el **If** no se borran de Qdrant si ya se habían indexado. Para limpiar, borra la colección con `curl -X DELETE http://localhost:6333/collections/base_conocimiento_2` y créala de nuevo (Paso 2).

## Entregable

- Captura del workflow ejecutado.
- `points_count` y `size` del Paso 5.
- Un punto de ejemplo con su `payload`.
- Respuestas a los experimentos.

Workflow de referencia para comparar: [guia-06-Indexación-open-router.json](workflows/guia-06-Indexación-open-router.json). Usa la misma colección, pero conserva el modelo y el lector de secciones originales.
