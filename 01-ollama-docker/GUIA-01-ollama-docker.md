# Práctica 1: Ollama con Docker Compose

**Objetivo:** levantar Ollama en un contenedor, descargar un modelo y probarlo desde la terminal y la API HTTP.

**Duración estimada:** 30 minutos.
**Requisitos:** Docker y Docker Compose instalados, 8 GB de RAM libres y unos 4 GB de disco.

---

## Paso 1. Verificar el entorno

```bash
docker --version
docker compose version
```

Ambos comandos deben mostrar una versión. Si no, instala Docker antes de seguir.

Verifica también que el puerto 11434 está libre. Este comando no debe mostrar nada:

```bash
ss -ltn | grep 11434
```

> Si muestra una línea, ya tienes un Ollama instalado en el PC (servicio systemd). Páralo con `sudo systemctl stop ollama` o desinstálalo.

## Paso 2. Crear la carpeta del proyecto

```bash
mkdir -p ~/practica-ollama
cd ~/practica-ollama
```

## Paso 3. Crear el `docker-compose.yml`

Crea el archivo `docker-compose.yml` con este contenido:

```yaml
services:
  ollama:
    image: ollama/ollama:latest
    container_name: practica-ollama
    restart: unless-stopped
    ports:
      - "127.0.0.1:11434:11434"
    volumes:
      - ollama_data:/root/.ollama

volumes:
  ollama_data:
```

Qué hace cada parte:

| Línea | Función |
|---|---|
| `image` | Imagen oficial de Ollama. |
| `ports` | Publica la API en `localhost:11434`. Con `127.0.0.1` solo es accesible desde tu máquina. |
| `volumes` | Guarda los modelos en un volumen. Si recreas el contenedor, no se descargan otra vez. |

## Paso 4. Levantar el contenedor

```bash
docker compose up -d
docker compose ps
```

El estado de `practica-ollama` debe ser `running`.

Comprueba que la API responde:

```bash
curl http://localhost:11434
```

Resultado esperado: `Ollama is running`.

## Paso 5. Descargar un modelo

Usaremos `qwen2.5:3b`, un modelo pequeño (~1.9 GB) que funciona sin GPU y responde bien en español.

```bash
docker exec -it practica-ollama ollama pull qwen2.5:3b
```

Lista los modelos descargados:

```bash
docker exec practica-ollama ollama list
```

## Paso 6. Conversar con el modelo (terminal)

```bash
docker exec -it practica-ollama ollama run qwen2.5:3b
```

Escribe una pregunta y pulsa Enter, por ejemplo:

```
>>> Explica en dos frases qué es Docker.
```

Para salir, escribe `/bye`.

**Hacer una sola pregunta desde la terminal (sin modo interactivo)**

Pasa la pregunta como argumento. Ollama responde y vuelve al prompt de tu terminal:

```bash
docker exec practica-ollama ollama run qwen2.5:3b "¿Cuál es la capital de Colombia? Responde en una frase."
```

Otros ejemplos:

```bash
docker exec practica-ollama ollama run qwen2.5:3b "Explica qué es un contenedor en 2 frases."
docker exec practica-ollama ollama run qwen2.5:3b "Traduce al inglés: buenos días, ¿cómo estás?"
```

Para ver el tiempo y la velocidad de generación, añade `--verbose`:

```bash
docker exec practica-ollama ollama run qwen2.5:3b "Cuéntame un chiste corto." --verbose
```

Para guardar la respuesta en un archivo:

```bash
docker exec practica-ollama ollama run qwen2.5:3b "Dame 3 consejos para estudiar." > respuesta.txt
cat respuesta.txt
```

> Sin `-it`, el comando no abre sesión interactiva y se puede usar en scripts. Con `-it` y sin pregunta, entras al chat.

## Paso 7. Probar la API HTTP

Esta es la forma en que n8n u otras aplicaciones usarán el modelo.

**Prueba 1: generar texto**

```bash
curl http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:3b",
  "prompt": "¿Cuál es la capital de Colombia?",
  "stream": false
}'
```

**Prueba 2: formato chat**

```bash
curl http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:3b",
  "messages": [
    {"role": "user", "content": "Dame tres ventajas de usar contenedores."}
  ],
  "stream": false
}'
```

**Prueba 3: ver qué modelos hay y cuáles están cargados en memoria**

```bash
curl http://localhost:11434/api/tags
curl http://localhost:11434/api/ps
```

## Paso 8. Funcionalidades prácticas

Todos los ejemplos usan la API, que permite controlar el comportamiento del modelo.

### 8.1 Temperatura (creatividad)

La temperatura controla cuánto varía la respuesta. `0` es casi determinista; valores altos (`1.0` o más) son más creativos.

```bash
# Temperatura 0: repite la misma respuesta
curl -s http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:3b",
  "prompt": "Inventa un nombre para una cafetería.",
  "stream": false,
  "options": {"temperature": 0}
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['response'])"

# Temperatura 1.5: cambia en cada ejecución
curl -s http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:3b",
  "prompt": "Inventa un nombre para una cafetería.",
  "stream": false,
  "options": {"temperature": 1.5}
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['response'])"
```

Ejecuta cada uno 3 veces y compara.

### 8.2 Prompt de sistema (rol y reglas)

El mensaje `system` define cómo debe comportarse el modelo.

```bash
curl -s http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:3b",
  "stream": false,
  "messages": [
    {"role": "system", "content": "Eres un profesor de primaria. Explicas con palabras simples y un ejemplo. Máximo 3 frases."},
    {"role": "user", "content": "¿Qué es una base de datos?"}
  ]
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['message']['content'])"
```

Cambia el rol (por ejemplo, "Eres un ingeniero senior, responde técnico y breve") y compara.

### 8.3 Contexto: el modelo no tiene memoria

Cada llamada es independiente. Prueba esto:

```bash
# Llamada 1
curl -s http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:3b", "stream": false,
  "messages": [{"role": "user", "content": "Me llamo Carlos y vivo en Cali."}]
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['message']['content'])"

# Llamada 2: no recuerda nada
curl -s http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:3b", "stream": false,
  "messages": [{"role": "user", "content": "¿Cómo me llamo y dónde vivo?"}]
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['message']['content'])"
```

La segunda respuesta no sabrá tu nombre. Para dar memoria, envía **todo el historial** en cada llamada:

```bash
curl -s http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:3b", "stream": false,
  "messages": [
    {"role": "user", "content": "Me llamo Carlos y vivo en Cali."},
    {"role": "assistant", "content": "Mucho gusto, Carlos."},
    {"role": "user", "content": "¿Cómo me llamo y dónde vivo?"}
  ]
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['message']['content'])"
```

Ahora sí responde correctamente. Este es el principio de RAG: **darle al modelo el contexto que necesita dentro del prompt**.

### 8.4 Contexto propio (mini RAG manual)

Pásale un texto y pregunta sobre él:

```bash
curl -s http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:3b", "stream": false,
  "prompt": "Responde SOLO con la información del texto. Si no está, di: no lo sé.\n\nTexto: La biblioteca abre de lunes a viernes de 8am a 6pm y los sábados de 9am a 1pm. Cierra los domingos.\n\nPregunta: ¿A qué hora abre el sábado?"
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['response'])"
```

Cambia la pregunta por "¿Cuánto cuesta el carnet?" y comprueba que responde "no lo sé".

### 8.5 Limitar la longitud de la respuesta

```bash
curl -s http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:3b", "stream": false,
  "prompt": "Explica qué es la inteligencia artificial.",
  "options": {"num_predict": 40}
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['response'])"
```

`num_predict` es el máximo de tokens que generará (la respuesta puede quedar cortada).

### 8.6 Respuesta en formato JSON

```bash
curl -s http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:3b", "stream": false, "format": "json",
  "prompt": "Dame un JSON con nombre, edad y ciudad de una persona ficticia."
}' | python3 -c "import sys,json; print(json.load(sys.stdin)['response'])"
```

Útil para que n8n u otro programa procese la salida.

### 8.7 Streaming (ver la respuesta mientras se genera)

Quita `"stream": false` y la respuesta llega palabra por palabra:

```bash
curl http://localhost:11434/api/generate -d '{"model":"qwen2.5:3b","prompt":"Cuenta del 1 al 10 en palabras."}'
```

### Resumen de parámetros

| Parámetro | Dónde | Efecto |
|---|---|---|
| `temperature` | `options` | Creatividad: 0 = estable, >1 = variable. |
| `num_predict` | `options` | Máximo de tokens a generar. |
| `num_ctx` | `options` | Tamaño de la ventana de contexto (tokens que "recuerda"). |
| `seed` | `options` | Con la misma semilla y temperatura, el resultado se repite. |
| `system` / rol `system` | prompt / mensajes | Define el rol y las reglas. |
| `format` | raíz | `"json"` fuerza salida JSON. |
| `stream` | raíz | `false` devuelve la respuesta completa de una vez. |

## Paso 9. Experimentos

Anota el resultado de cada uno:

1. Repite la Prueba 1 con la misma pregunta tres veces. ¿La respuesta es idéntica?
2. Añade `"options": {"temperature": 0}` al JSON y repite. ¿Qué cambia?
3. Haz una pregunta en español y otra en inglés. ¿Cuál responde mejor?
4. Mide el tiempo con `time curl ...`. ¿Cuánto tarda la primera llamada frente a la segunda? (La primera carga el modelo en memoria.)
5. Pregunta algo que el modelo no pueda saber, como "¿Qué dice el documento X de mi PC?". Observa cómo inventa la respuesta. Este es el problema que resuelve RAG en las siguientes prácticas.

## Paso 10. Revisar logs y recursos

```bash
docker compose logs ollama --tail 20
docker stats practica-ollama --no-stream
```

## Paso 11. Detener y limpiar

Parar sin borrar los modelos:

```bash
docker compose down
```

Parar y borrar también los modelos descargados:

```bash
docker compose down -v
```

---

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `address already in use` en el puerto 11434 | Otro Ollama o contenedor usa el puerto | `ss -ltnp \| grep 11434`; para el servicio o cambia el puerto a `"127.0.0.1:11435:11434"`. |
| `curl: connection refused` | El contenedor no está corriendo | `docker compose ps` y `docker compose logs ollama`. |
| `pull` muy lento o falla | Conexión inestable | Repite el comando, continúa donde quedó. |
| Respuestas muy lentas | Sin GPU y modelo grande | Usa un modelo más pequeño (`qwen2.5:1.5b` o `qwen2.5:0.5b`). |
| El proceso se mata por memoria | RAM insuficiente | Cierra aplicaciones o usa un modelo más pequeño. |

## Entregable

Un documento con:
- El `docker-compose.yml` utilizado.
- Captura de `docker compose ps` y de `ollama list`.
- La salida de las pruebas del Paso 7.
- Las respuestas a los 5 experimentos del Paso 9.
