# Práctica 5: conectar y probar modelos con OpenRouter

**Objetivo:** usar modelos en la nube a través de OpenRouter, primero desde la terminal y luego desde n8n.

**Duración estimada:** 30 minutos.
**Requisitos:** `curl`, `python3` y n8n en marcha (`docker compose up -d` desde la raíz del repositorio).

OpenRouter ofrece muchos modelos de distintos proveedores con una sola API y una sola clave.

> **Privacidad:** a diferencia de Ollama, aquí tus preguntas **salen de tu PC** hacia OpenRouter y el proveedor del modelo. No envíes datos personales, claves ni documentos confidenciales.

---

## Paso 1. Crear la cuenta y la clave

1. Regístrate en https://openrouter.ai.
2. En https://openrouter.ai/settings/keys crea una clave. Ponle un nombre (`practica-n8n`) y, si vas a usar modelos de pago, un límite de crédito.
3. Cópiala en ese momento: no se vuelve a mostrar.

Guárdala en una variable de la terminal. `read -s` evita que quede en el historial:

```bash
read -rsp "Clave de OpenRouter: " OPENROUTER_API_KEY; echo
export OPENROUTER_API_KEY
```

La variable dura lo que dure esa terminal. No escribas la clave en guías, workflows ni capturas.

## Paso 2. Verificar la clave

```bash
curl -s https://openrouter.ai/api/v1/key \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" | python3 -m json.tool
```

| Campo | Significado |
|---|---|
| `limit` / `limit_remaining` | Tope de gasto de la clave y lo que queda (`null` = sin tope). |
| `usage` | Créditos consumidos. |
| `free_model_daily_requests` | Peticiones gratuitas usadas y disponibles hoy. |

## Paso 3. Elegir un modelo

Los modelos gratuitos terminan en `:free` y la lista cambia con frecuencia. Consúltala así (no requiere clave):

```bash
curl -s https://openrouter.ai/api/v1/models \
  | python3 -c "import sys,json; [print(m['id']) for m in json.load(sys.stdin)['data'] if m['id'].endswith(':free')]"
```

Para empezar usa `openrouter/free`, que elige automáticamente un modelo gratuito disponible.

**Límites de los modelos gratuitos:** 20 peticiones por minuto y 50 al día. Con 10 créditos comprados o más, sube a 1000 al día.

## Paso 4. Primera petición

```bash
curl -s https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openrouter/free",
    "messages": [
      {"role": "system", "content": "Responde en español y en máximo dos frases."},
      {"role": "user", "content": "¿Qué es un contenedor?"}
    ]
  }' | python3 -m json.tool
```

En la respuesta mira:

- `choices[0].message.content`: el texto generado.
- `model`: el modelo que respondió realmente.
- `usage`: tokens de entrada y salida.

## Paso 5. Comparar modelos

Elige dos identificadores de la lista del Paso 3 y reemplázalos:

```bash
for MODELO in "MODELO_1:free" "MODELO_2:free"; do
  echo "=== $MODELO"
  time curl -s https://openrouter.ai/api/v1/chat/completions \
    -H "Authorization: Bearer $OPENROUTER_API_KEY" \
    -H "Content-Type: application/json" \
    -d "{\"model\":\"$MODELO\",\"messages\":[{\"role\":\"user\",\"content\":\"Explica qué es RAG en dos frases.\"}]}" \
    | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['choices'][0]['message']['content'] if 'choices' in d else d)"
done
```

Anota calidad, idioma y tiempo de cada uno.

## Paso 6. Conectar n8n

En http://localhost:5678 pulsa **`+` → New credential → OpenRouter**:

| Campo | Valor |
|---|---|
| API Key | tu clave |

Nómbrala `OpenRouter` y pulsa **Save**. Debe indicar que la conexión fue exitosa.

## Paso 7. Workflow de prueba

Importa [workflows/guia-05-conexion-openrouter.json](workflows/guia-05-conexion-openrouter.json) con `⋯ → Import from file`, o constrúyelo:

1. **Chat Trigger**.
2. **Basic LLM Chain**, conectada al Chat Trigger.
3. **OpenRouter Chat Model**, en el conector **Model**, con Model = `openrouter/free`.

Asigna la credencial `OpenRouter`, guarda, pulsa **Open chat** y escribe `Preséntate en una frase`.

## Paso 8. Experimentos

1. Cambia el modelo en el nodo y repite la misma pregunta.
2. En *Options → Sampling Temperature* prueba `0` y `1`.
3. Compara la respuesta y el tiempo con `qwen2.5:3b` en Ollama (Práctica 1).

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `401` | Clave incorrecta, borrada o variable vacía | Repite el Paso 1 y revisa la credencial en n8n. |
| `402` | Sin saldo o límite de la clave agotado | Revisa el Paso 2 y tus créditos. |
| `403` | Presupuesto o restricción de la cuenta | Revisa los límites de la clave. |
| `429` | Demasiadas peticiones, tuyas o del proveedor | Espera o usa otro modelo. |
| Ningún proveedor disponible para el modelo | Tu configuración de privacidad lo excluye | Revisa https://openrouter.ai/settings/privacy. Algunos proveedores pueden usar tus datos para entrenar. |

## Entregable

- Salida del Paso 2 **sin mostrar la clave**.
- Tabla comparativa de los dos modelos del Paso 5.
- Captura del chat funcionando en n8n.

Documentación: https://openrouter.ai/docs
