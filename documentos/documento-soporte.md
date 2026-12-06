# Base de conocimiento: soporte de la indexación con OpenRouter

## ART-001. La colección de Qdrant tiene otra dimensión

**ID:** 1
**Categoría:** Qdrant
**Activo:** true
**Verificado:** true

### Problema
Al guardar un punto, Qdrant lo rechaza porque el vector no tiene el tamaño de la colección.

### Síntomas
- El nodo HTTP Request1 falla con "Vector dimension error".
- La colección muestra size 768.

### Posibles causas
- Se está usando la colección base_conocimiento, creada en la Práctica 2 con nomic-embed-text (768 dimensiones).
- El modelo de embeddings actual genera 1024 dimensiones.

### Diagnóstico
1. Consultar http://localhost:6333/collections/base_conocimiento_2.
2. Comparar el campo size con la longitud del embedding.

### Solución
1. Crear la colección base_conocimiento_2 con size 1024 y distancia Cosine.
2. Apuntar el nodo HTTP Request1 a esa colección.
3. Ejecutar de nuevo el workflow de indexación.

### Validación
La colección muestra size 1024 y points_count mayor que cero.

### Prevención
Usar el mismo modelo de embeddings al indexar y al consultar.

## ART-002. La colección no existe al guardar los puntos

**ID:** 2
**Categoría:** Qdrant
**Activo:** true
**Verificado:** true

### Problema
El workflow de indexación no puede guardar porque la colección base_conocimiento_2 no existe.

### Síntomas
- El nodo HTTP Request1 responde 404.

### Posibles causas
- No se creó la colección antes de ejecutar el workflow.
- El nombre de la colección en la URL está mal escrito.

### Diagnóstico
1. Listar las colecciones en http://localhost:6333/collections.
2. Revisar la URL del nodo HTTP Request1.

### Solución
1. Crear la colección base_conocimiento_2 con size 1024 y distancia Cosine.
2. Ejecutar de nuevo el workflow.

### Validación
El nodo responde con estado completed.

### Prevención
Crear la colección antes de la primera indexación.

## ART-003. OpenRouter rechaza la petición de embeddings

**ID:** 3
**Categoría:** OpenRouter
**Activo:** true
**Verificado:** true

### Problema
El nodo DataEmbeddings no obtiene el vector porque OpenRouter rechaza la petición.

### Síntomas
- Error 401 o 402 en el nodo DataEmbeddings.

### Posibles causas
- La clave de la API es incorrecta o se borró.
- La cuenta no tiene créditos o la clave alcanzó su límite.

### Diagnóstico
1. Un error 401 indica un problema con la clave.
2. Un error 402 indica un problema de saldo o de límite.

### Solución
1. Revisar la credencial de OpenRouter en n8n.
2. Añadir créditos o ampliar el límite de la clave.
3. Ejecutar de nuevo el workflow.

### Validación
El nodo DataEmbeddings devuelve data[0].embedding.

### Prevención
Vigilar el saldo y no escribir la clave dentro de los workflows.

## ART-004. n8n no puede leer el documento

**ID:** 4
**Categoría:** n8n
**Activo:** true
**Verificado:** true

### Problema
El nodo de lectura de archivos no entrega el documento de soporte.

### Síntomas
- Aparece "Access to the file is not allowed".
- El nodo no devuelve ningún elemento.

### Posibles causas
- La carpeta no está autorizada en N8N_RESTRICT_FILE_ACCESS_TO.
- Se usó la ruta del PC en lugar de la ruta del contenedor.

### Diagnóstico
1. Revisar el volumen y las variables del servicio n8n en docker-compose.yml.
2. Comprobar la ruta configurada en el nodo.

### Solución
1. Usar la ruta /data/documentos/documento-soporte.md.
2. Definir N8N_RESTRICT_FILE_ACCESS_TO como /data/documentos.
3. Aplicar el cambio con docker compose up -d n8n.

### Validación
El nodo muestra el archivo en la pestaña Binary.

### Prevención
Guardar los documentos en la carpeta documentos del repositorio.

## ART-005. El embedding falla por texto demasiado largo

**ID:** 5
**Categoría:** OpenRouter
**Activo:** true
**Verificado:** false

### Problema
El modelo de embeddings no admite el artículo completo.

### Solución
Borrador pendiente de revisión: usar un modelo con mayor límite de tokens, como baai/bge-m3.
