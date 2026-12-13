# Práctica 8: RAG sobre una base de datos relacional (PostgreSQL)

**Objetivo:** que la base de conocimiento del RAG sean **tablas SQL** en lugar de documentos.

**Duración estimada:** 60 minutos.
**Requisitos:** [Práctica 7](../03-openrouter/GUIA-07-consulta-openrouter.md) terminada (credencial de OpenRouter en n8n y chat funcionando).

> **Privacidad:** el texto de las filas que indexes **sale de tu PC** hacia OpenRouter. No envíes datos personales ni confidenciales. Selecciona en el `SELECT` solo las columnas necesarias.

---

## Cómo funciona

Una base relacional busca bien por **valores exactos** (`WHERE categoria = 'Red'`), pero no por **significado** ("no me carga ninguna página"). Para eso se añade un índice vectorial:

| Componente | Papel |
|---|---|
| **PostgreSQL** | Fuente de verdad: aquí se crean y editan los artículos |
| **Qdrant** | Índice de búsqueda: guarda un vector por artículo y su `id` |
| **OpenRouter** | Genera los vectores y redacta la respuesta |

```text
INDEXAR     Postgres (JOIN) → Armar texto → Embedding → Qdrant

CONSULTAR   Pregunta → Embedding → Qdrant (devuelve ids) → Postgres (datos actuales) → Contexto → LLM
```

### Diferencias con los documentos

| Con documentos (Prácticas 2 y 6) | Con tablas SQL |
|---|---|
| Hay que leer y cortar archivos | Cada registro ya está separado: **una fila (con sus relaciones) = un punto** |
| Los metadatos se extraen del texto | Ya son columnas |
| Saber qué cambió es difícil | Basta una columna `actualizado_en` |
| El texto se copia en Qdrant | Qdrant puede guardar solo el `id` y leer lo demás de Postgres |

---

## Paso 1. Añadir PostgreSQL al entorno

En tu `docker-compose.yml`, añade este servicio dentro de `services:`

```yaml
  postgres:
    image: postgres:17
    container_name: rag-postgres
    restart: unless-stopped
    ports:
      - "127.0.0.1:5432:5432"
    environment:
      POSTGRES_USER: rag
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: soporte
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

El puerto se publica solo en `127.0.0.1`, para conectarte desde tu PC (DBeaver, pgAdmin o `psql`) sin exponer la base a la red. El formato es `PC:contenedor`: si el `5432` de tu PC ya está ocupado, usa `"127.0.0.1:5433:5432"`. n8n sigue entrando por `postgres:5432`.

Añade el volumen dentro de `volumes:`

```yaml
  postgres_data:
```

Define la contraseña en el archivo `.env` (no la escribas en el compose):

```bash
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" >> .env
docker compose up -d postgres
docker compose ps postgres
```

## Paso 2. Crear las tablas y los datos

Crea el archivo `soporte.sql`:

```sql
CREATE TABLE categorias (
  id     SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
);

CREATE TABLE articulos (
  id             SERIAL PRIMARY KEY,
  categoria_id   INT  NOT NULL REFERENCES categorias(id),
  titulo         TEXT NOT NULL,
  problema       TEXT NOT NULL,
  activo         BOOLEAN NOT NULL DEFAULT true,
  verificado     BOOLEAN NOT NULL DEFAULT false,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  indexado_en    TIMESTAMPTZ            -- NULL = nunca indexado
);

CREATE TABLE pasos_solucion (
  articulo_id INT  NOT NULL REFERENCES articulos(id) ON DELETE CASCADE,
  orden       INT  NOT NULL,
  descripcion TEXT NOT NULL,
  PRIMARY KEY (articulo_id, orden)
);

-- Marca el artículo como modificado cuando cambia su contenido
CREATE FUNCTION marcar_articulo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.actualizado_en := now();
  RETURN NEW;
END $$;

CREATE TRIGGER trg_articulo
BEFORE UPDATE OF categoria_id, titulo, problema, activo, verificado ON articulos
FOR EACH ROW EXECUTE FUNCTION marcar_articulo();

-- Lo mismo cuando cambian sus pasos
CREATE FUNCTION marcar_por_paso() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE articulos SET actualizado_en = now()
  WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.articulo_id ELSE NEW.articulo_id END;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_paso
AFTER INSERT OR UPDATE OR DELETE ON pasos_solucion
FOR EACH ROW EXECUTE FUNCTION marcar_por_paso();

INSERT INTO categorias (nombre) VALUES ('Red'), ('Impresoras'), ('Cuentas');

INSERT INTO articulos (categoria_id, titulo, problema, verificado) VALUES
  (1, 'Wi-Fi conectado sin Internet', 'El equipo muestra la red Wi-Fi conectada pero ninguna página carga.', true),
  (2, 'La impresora no imprime', 'Los trabajos quedan en la cola de impresión y no salen.', true),
  (3, 'Cuenta bloqueada', 'El usuario no puede iniciar sesión tras varios intentos fallidos.', true),
  (1, 'VPN lenta', 'La conexión por VPN funciona muy despacio.', false);

INSERT INTO pasos_solucion (articulo_id, orden, descripcion) VALUES
  (1, 1, 'Comprobar la dirección IP del equipo.'),
  (1, 2, 'Probar con ping a 8.8.8.8 y revisar el DNS.'),
  (1, 3, 'Renovar la IP o reiniciar el router.'),
  (2, 1, 'Cancelar los trabajos de la cola.'),
  (2, 2, 'Reiniciar el servicio de impresión.'),
  (3, 1, 'Verificar la identidad del usuario.'),
  (3, 2, 'Desbloquear la cuenta y forzar el cambio de contraseña.'),
  (4, 1, 'Revisar el servidor VPN seleccionado.');
```

Cárgalo:

```bash
docker exec -i rag-postgres psql -U rag -d soporte < soporte.sql
docker exec rag-postgres psql -U rag -d soporte -c "SELECT id, titulo, verificado FROM articulos;"
```

## Paso 3. Crear la credencial y la colección

En n8n: **Credentials → Add credential → Postgres**.

| Campo | Valor |
|---|---|
| Host | `postgres` (nombre del servicio, no `localhost`) |
| Database | `soporte` |
| User | `rag` |
| Password | el valor de `.env` |
| Port | `5432` |
| SSL | Disable |

Crea una colección propia en Qdrant (1024 dimensiones, como `baai/bge-m3`):

```bash
curl -s -X PUT http://localhost:6333/collections/base_conocimiento_bd \
  -H 'content-type: application/json' \
  -d '{"vectors":{"size":1024,"distance":"Cosine"}}'
```

---

## Paso 4. Workflow de indexación

Crea el workflow `08a - Indexar desde Postgres`:

```text
Trigger → Leer artículos → If publicable ─ true ─→ Embedding → Armar punto → Guardar ─┐
                                         └ false → Borrar de Qdrant ──────────────────┴→ Marcar indexado
```

### 4.1 Trigger

Usa **Manual Trigger** para practicar. En producción, cámbialo por **Schedule Trigger** (por ejemplo, cada 5 minutos).

### 4.2 Leer artículos (Postgres)

**Operation:** `Execute Query`. El `JOIN` junta las tablas en **una fila por artículo**, y el `WHERE` trae solo lo nuevo o modificado.

```sql
SELECT a.id,
       a.titulo,
       a.problema,
       c.nombre AS categoria,
       (a.activo AND a.verificado) AS publicable,
       COALESCE(string_agg(p.orden || '. ' || p.descripcion, E'\n' ORDER BY p.orden), '') AS solucion
FROM articulos a
JOIN categorias c          ON c.id = a.categoria_id
LEFT JOIN pasos_solucion p ON p.articulo_id = a.id
WHERE a.indexado_en IS NULL OR a.actualizado_en > a.indexado_en
GROUP BY a.id, c.nombre
ORDER BY a.id;
```

### 4.3 If publicable

Condición: `{{ $json.publicable }}` → **Boolean → is true**.

### 4.4 Embedding (HTTP Request, salida true)

Igual que el nodo `DataEmbeddings` de la Práctica 6, cambiando `input`.

| Parámetro | Valor |
|---|---|
| Method | `POST` |
| URL | `https://openrouter.ai/api/v1/embeddings` |
| Authentication | Predefined Credential Type → **OpenRouter** |
| `model` | `baai/bge-m3` |
| `input` | la expresión de abajo |

Las filas se convierten en **texto con etiquetas**: el modelo entiende mucho mejor esto que columnas sueltas.

```js
{{ "Título: " + $json.titulo + "\nCategoría: " + $json.categoria + "\nProblema: " + $json.problema + "\nSolución:\n" + $json.solucion }}
```

### 4.5 Armar punto (Code, *Run Once for Each Item*)

El `payload` es mínimo: el texto se leerá de Postgres al consultar.

```js
const articulo = $('Leer artículos').item.json;
const vector = $json.data?.[0]?.embedding;

if (!Array.isArray(vector) || vector.length !== 1024) {
  throw new Error('No se recibió un embedding de 1024 dimensiones');
}

return {
  json: {
    points: [{
      id: articulo.id,
      vector,
      payload: { categoria: articulo.categoria }
    }]
  }
};
```

### 4.6 Guardar (HTTP Request)

| Parámetro | Valor |
|---|---|
| Method | `PUT` |
| URL | `http://qdrant:6333/collections/base_conocimiento_bd/points?wait=true` |
| Body | JSON → *Using JSON* → `{{ $json }}` |

### 4.7 Borrar de Qdrant (HTTP Request, salida false)

Un artículo desactivado o sin verificar no debe aparecer en las respuestas.

| Parámetro | Valor |
|---|---|
| Method | `POST` |
| URL | `http://qdrant:6333/collections/base_conocimiento_bd/points/delete?wait=true` |
| Body | JSON → *Using JSON* → `{{ { "points": [$json.id] } }}` |

### 4.8 Marcar indexado (Postgres)

Conecta aquí las salidas de **Guardar** y de **Borrar de Qdrant**.

**Operation:** `Execute Query`

```sql
UPDATE articulos SET indexado_en = now() WHERE id = $1;
```

**Options → Query Parameters:** `{{ [ $('Leer artículos').item.json.id ] }}`

> Usa siempre parámetros (`$1`) y nunca concatenes valores dentro del SQL: así evitas la inyección SQL.

### 4.9 Probar

Ejecuta. Deben guardarse **3 puntos** (el artículo 4 no está verificado). Al ejecutar otra vez, **Leer artículos** no devuelve filas: no hay cambios ni gasto de créditos.

---

## Paso 5. Workflow de consulta

Duplica el workflow `07 - Consulta RAG OpenRouter` y llámalo `08b - Consulta RAG Postgres`. Cambian tres cosas:

```text
Chat → Preparar pregunta → Embedding → Buscar en Qdrant → Leer de Postgres → Armar contexto → Generar → Formatear
```

### 5.1 SearchQdrant

Cambia la URL a `http://qdrant:6333/collections/base_conocimiento_bd/points/search`.

### 5.2 Leer de Postgres (nodo nuevo)

Va entre `SearchQdrant` y `PrepareContext`. Con los `id` encontrados trae los datos **actuales**.

```sql
SELECT a.id,
       a.titulo,
       a.problema,
       c.nombre AS categoria,
       COALESCE(string_agg(p.orden || '. ' || p.descripcion, E'\n' ORDER BY p.orden), '') AS solucion
FROM articulos a
JOIN categorias c          ON c.id = a.categoria_id
LEFT JOIN pasos_solucion p ON p.articulo_id = a.id
WHERE a.id = ANY(string_to_array($1, ',')::int[])
  AND a.activo AND a.verificado
GROUP BY a.id, c.nombre
ORDER BY array_position(string_to_array($1, ',')::int[], a.id);
```

- **Query Parameters:** `{{ [ $json.result.map(r => r.id).join(',') ] }}`
- **Settings → Always Output Data:** activado, para que el flujo siga aunque no haya filas.

El filtro `activo AND verificado` protege la respuesta aunque Qdrant aún no se haya actualizado.

### 5.3 PrepareContext

Reemplaza el código:

```js
const pregunta = $('When chat message received').first().json.chatInput;
const filas = $input.all().map(i => i.json).filter(f => f.id);

const contexto = filas.map(f =>
  `ID: ${f.id}
TÍTULO: ${f.titulo}
CATEGORÍA: ${f.categoria}
PROBLEMA: ${f.problema}
SOLUCIÓN:
${f.solucion}`
).join('\n-------------------------\n');

return [{
  json: {
    pregunta,
    contexto: contexto || 'No se encontraron artículos.',
    articulos_encontrados: filas.length
  }
}];
```

`GenerateAnswer` y `FormatResponse` quedan igual.

---

## Paso 6. Probar

| Pregunta | Qué esperar |
|---|---|
| `Tengo señal wifi pero no puedo navegar` | Cita el artículo 1 |
| `Mandé a imprimir y no sale nada` | Cita el artículo 2 |
| `No puedo entrar a mi usuario` | Cita el artículo 3 |
| `La VPN va muy lenta` | No usa el artículo 4 (sin verificar) |

Ahora publica el artículo 4, ejecuta `08a` y repite la última pregunta:

```bash
docker exec rag-postgres psql -U rag -d soporte -c "UPDATE articulos SET verificado = true WHERE id = 4;"
```

---

## Cuándo usar otra técnica

El RAG vectorial sirve para **texto descriptivo**. No sirve para contar, sumar ni filtrar con exactitud.

| Pregunta | Técnica adecuada |
|---|---|
| "¿Cómo soluciono el Wi-Fi?" | RAG (esta guía) |
| "¿Cuántos artículos de Red hay?" | **Consulta SQL** (una herramienta del AI Agent con SQL fijo, o *text-to-SQL*) |
| Ambas en el mismo chat | **AI Agent** con las dos herramientas |

Si usas *text-to-SQL*, conecta con un usuario de **solo lectura** limitado a las tablas necesarias: el SQL lo escribe un modelo y puede equivocarse.

### Alternativa sin Qdrant: pgvector

Con la extensión `pgvector` (imagen `pgvector/pgvector`) los vectores se guardan en el mismo PostgreSQL:

```sql
CREATE EXTENSION vector;
ALTER TABLE articulos ADD COLUMN embedding vector(1024);

-- Los 3 más parecidos al vector de la pregunta ($1)
SELECT id, titulo FROM articulos
WHERE activo AND verificado AND embedding IS NOT NULL
ORDER BY embedding <=> $1::vector
LIMIT 3;
```

| | Qdrant | pgvector |
|---|---|---|
| Servicios | Dos | Uno |
| Sincronización | Hay que mantenerla | El vector vive en la fila (igual hay que recalcularlo si cambia el texto) |
| Conviene | Muchos vectores o ya lo usas | Proyectos pequeños y medianos que ya usan Postgres |

## Limitaciones de esta versión

- **Filas borradas** (`DELETE`) quedan en Qdrant. Usa `activo = false` en lugar de borrar.
- **Renombrar una categoría** no marca sus artículos. Reindexa con `UPDATE articulos SET indexado_en = NULL;`.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `ECONNREFUSED` o `getaddrinfo ENOTFOUND postgres` | Contenedor apagado u otro Compose | `docker compose ps`; mismo archivo que n8n |
| `password authentication failed` | La contraseña cambió después de crear el volumen | Usa la original, o borra el volumen `postgres_data` (pierdes los datos) |
| `relation "articulos" does not exist` | No cargaste `soporte.sql` | Paso 2 |
| La indexación no trae filas | Todo está al día | `UPDATE articulos SET indexado_en = NULL;` |
| `Vector dimension error` | Colección o modelo distintos | Paso 3 |

## Entregable

- Captura de los dos workflows ejecutados.
- Respuesta del chat antes y después de publicar el artículo 4.
- Un artículo nuevo con sus pasos, insertado con SQL y consultado desde el chat.
