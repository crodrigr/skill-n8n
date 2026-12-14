# Frontend — Soporte TI (incidentes, artículos técnicos y categorías)

Aplicación web estática hecha **solo con HTML, CSS y JavaScript** (módulos ES nativos). Sin framework, sin dependencias en producción y sin paso de build. Consume únicamente la API REST del backend (`/api/v1`).

## Requisitos
- Backend en ejecución (ver `backend/README.md`), por defecto en `http://localhost:8080`.
- Python 3 (o cualquier servidor de archivos estáticos) para servir la carpeta.
- Node.js 20+ solo para las pruebas.

## Ejecución
```bash
cd frontend
npm run serve            # python3 -m http.server 5173
```
Abrir <http://localhost:5173>. Los módulos ES requieren HTTP (no funciona abriendo `index.html` con `file://`).

## Configuración
Un único archivo: [`js/config.js`](js/config.js). Cambia `API_BASE_URL` si el backend no está en `http://localhost:8080/api/v1`. El backend debe permitir el origen del frontend (CORS): variable `APP_CORS_ALLOWED_ORIGINS`, por defecto `http://localhost:5173,http://127.0.0.1:5173`.

## Estructura
```text
index.html          shell: cabecera, navegación, <main>, región aria-live
css/                base, layout y componentes (responsive desde 360 px)
js/
  config.js         URL base de la API, tamaños de página, tiempo de espera
  main.js, router.js    arranque y enrutador por hash (#/incidentes, #/articulos, #/categorias)
  api/              cliente HTTP único (client.js) y un módulo por recurso
  domain/           lógica pura sin DOM: estados y transiciones, validadores, consultas, formato, errores
  ui/               componentes reutilizables (campo, formulario, tabla, paginación, modal, avisos…)
  views/            pantallas por recurso (lista, formulario, detalle)
tests/unit          node --test
tests/e2e           Playwright (+ axe-core) con la API simulada
```
Dependencias permitidas: `views → ui, api, domain`; `ui → domain`; `api → domain`; `domain` no importa nada. Lo verifica `tests/unit/guardas.test.js`.

## Reglas de seguridad de render
Todo dato del servidor se pinta con `textContent`/atributos mediante `ui/dom.js`. **Está prohibido** usar `innerHTML`, `outerHTML` o `insertAdjacentHTML` (una prueba falla si aparecen). Toda llamada de red pasa por `api/client.js`; el frontend nunca habla con n8n, Qdrant ni OpenRouter.

## Pruebas
```bash
npm install              # solo herramientas de prueba
npm test                 # unitarias (node --test)
npx playwright install chromium   # una vez
npm run e2e              # E2E + accesibilidad (axe) con la API simulada
```

## Accesibilidad
HTML semántico, etiquetas asociadas, errores vinculados con `aria-describedby`/`aria-invalid`, foco al `h1` en cada vista, avisos en región `aria-live`, modal con foco atrapado, estados con texto además de color y operación completa con teclado.
