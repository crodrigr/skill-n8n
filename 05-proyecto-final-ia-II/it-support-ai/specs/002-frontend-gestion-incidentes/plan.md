# Plan de implementación: Frontend de gestión de incidentes y artículos técnicos (MVP)

**Branch**: `002-frontend-gestion-incidentes` | **Fecha**: 2026-11-24 | **Spec**: [spec.md](spec.md)

**Entrada**: especificación de la feature en `specs/002-frontend-gestion-incidentes/spec.md`

## Resumen

Interfaz web estática para gestionar categorías, incidentes y artículos técnicos, construida solo con HTML, CSS y JavaScript (módulos ES nativos), sin framework ni paso de build. Se sirve como archivos estáticos desde `frontend/`, usa un enrutador por hash (`#/incidentes`, …) y consume exclusivamente la API REST del backend (`/api/v1`) mediante un único cliente HTTP con la URL base centralizada. La lógica pura (validación, transiciones de estado, construcción de consultas, mapeo de errores) vive en módulos sin DOM para probarla con el ejecutor de pruebas integrado de Node; el comportamiento de extremo a extremo y la accesibilidad se verifican con Playwright + axe-core como herramientas de desarrollo. El único cambio de backend es una configuración mínima de CORS para desarrollo.

## Contexto técnico

**Lenguaje/Versión**: JavaScript (ES2022, módulos ES), HTML5, CSS3 (variables, grid/flex, media queries)

**Dependencias principales (runtime)**: ninguna. Sin librerías de terceros en producción.

**Almacenamiento**: N/A (los datos se leen siempre del servidor; solo se usa la URL del navegador para el estado de filtros y paginación)

**Pruebas**: `node --test` (Node 20) para módulos puros; Playwright + `@axe-core/playwright` (solo `devDependencies` en `frontend/package.json`) para flujos E2E, teclado, responsive y accesibilidad

**Plataforma objetivo**: navegadores actuales (Chrome, Firefox, Edge, Safari) desde 360 px de ancho

**Tipo de proyecto**: aplicación web (frontend estático + backend existente)

**Objetivos de rendimiento**: acciones habituales visibles en < 2 s con el backend local (SC-005); carga inicial < 100 KB sin comprimir en total de HTML+CSS+JS

**Restricciones**: sin framework SPA ni build (constitución I); solo habla con el backend (constitución II); sin secretos en el cliente (constitución VI); todo dato del servidor se pinta como texto (FR-009)

**Escala/Alcance**: 3 recursos, ~9 pantallas (lista/formulario/detalle por recurso), 1 idioma (es)

## Verificación de la constitución

*Compuerta: debe pasar antes de la investigación. Se reevalúa tras el diseño.*

| Principio | Cumplimiento |
|-----------|--------------|
| I. Frontend en HTML/CSS/JS puro | ✅ Módulos ES nativos, sin framework ni build; servible como estáticos. Accesible y responsive (FR-023…FR-026). Sin claves en el cliente. |
| II. Spring Boot único punto de entrada | ✅ Solo `fetch` a `/api/v1`; la URL base está en `js/config.js`. Ninguna referencia a n8n, Qdrant ni OpenRouter (se verifica con una prueba). |
| III. RAG con fuentes activas | ➖ No aplica en esta etapa. La interfaz de artículos expone `active`/`verified`, base para etapas futuras. |
| IV. Analítica verificable | ➖ Fuera de alcance (dashboard en etapa posterior). |
| V. Modelo de datos íntegro | ➖ Backend; el frontend respeta los límites de longitud y enums del contrato. |
| VI. Seguridad y configuración | ✅ Sin credenciales; validación cliente + errores del servidor; texto de la API nunca como HTML. |
| VII. Historial y evaluación | ➖ Fuera de alcance. |
| VIII. Indexación idempotente | ➖ No aplica. |
| IX. Arquitectura limpia (backend) | ➖ Aplica al backend. En el frontend se adopta una separación equivalente ligera (`api` / `domain` / `ui` / `views`), verificada por prueba de dependencias. |

**Resultado**: sin violaciones; no se requiere seguimiento de complejidad. Reevaluado tras el diseño: sigue sin violaciones.

## Estructura del proyecto

### Documentación (esta feature)

```text
specs/002-frontend-gestion-incidentes/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api-consumida.md      # endpoints, parámetros y errores que usa el frontend
│   └── ui-rutas.md           # rutas, pantallas y contratos de interfaz
├── checklists/requirements.md
└── tasks.md                  # lo genera /speckit-tasks
```

### Código fuente (raíz del repositorio `it-support-ai/`)

```text
frontend/
├── index.html                  # shell: cabecera, navegación, <main id="app">, región aria-live
├── package.json                # solo devDependencies de prueba y scripts (serve, test)
├── playwright.config.js
├── css/
│   ├── base.css                # variables (colores con contraste AA), reset, tipografía, foco visible
│   ├── layout.css              # rejilla, cabecera/menú responsive, contenedor
│   └── components.css          # tabla/tarjetas, formularios, badges, botones, modal, toast, paginación
├── js/
│   ├── main.js                 # arranque: registra rutas y navegación
│   ├── config.js               # ÚNICO lugar de la URL base de la API y tamaños de página
│   ├── router.js               # enrutador por hash con parámetros y foco/título por vista
│   ├── api/
│   │   ├── client.js           # fetch + JSON + normalización de errores (ApiError, NetworkError)
│   │   ├── categorias.js
│   │   ├── incidentes.js
│   │   └── articulos.js
│   ├── domain/                 # lógica pura, sin DOM
│   │   ├── estados.js          # transiciones permitidas, etiquetas de estado/prioridad
│   │   ├── validadores.js      # reglas de formulario (obligatorio, longitud) por recurso
│   │   ├── consultas.js        # filtros ⇄ parámetros de URL/API (fechas, página, tamaño)
│   │   └── formato.js          # fechas, recorte de texto
│   ├── ui/                     # componentes reutilizables (DOM seguro vía textContent)
│   │   ├── dom.js              # helper h(tag, attrs, ...children) sin innerHTML
│   │   ├── campo.js            # campo de formulario con etiqueta, ayuda y error asociados
│   │   ├── formulario.js       # envío con bloqueo de doble envío y mapeo de errores por campo
│   │   ├── tabla.js            # tabla en escritorio / tarjetas en móvil
│   │   ├── paginacion.js
│   │   ├── estados-vista.js    # cargando, vacío, error con reintento
│   │   ├── modal-confirmar.js  # confirmación accesible (foco atrapado, Esc)
│   │   └── aviso.js            # confirmaciones/errores en región aria-live
│   └── views/
│       ├── incidentes/{lista,formulario,detalle}.js
│       ├── articulos/{lista,formulario,detalle}.js
│       ├── categorias/{lista,formulario}.js
│       └── no-encontrado.js
└── tests/
    ├── unit/                   # node --test: domain/*, api/client (fetch simulado), guardas del repositorio
    └── e2e/                    # Playwright: flujos, teclado, responsive, axe; API simulada con page.route

backend/ (cambio mínimo)
└── src/main/java/com/soporteia/shared/infrastructure/web/CorsConfig.java   # CORS configurable para desarrollo
```

**Decisión de estructura**: aplicación web con `frontend/` estático junto al backend existente. Dependencias permitidas entre carpetas: `views → ui, api, domain`; `ui → domain`; `api → domain` (solo para tipos de error); `domain` no depende de nada ni del DOM. Se verifica con una prueba que analiza los `import`.

## Decisiones de diseño clave

1. **Enrutador por hash**: no requiere configuración del servidor estático (sin reescrituras) y funciona detrás de cualquier prefijo. Rutas en [contracts/ui-rutas.md](contracts/ui-rutas.md).
2. **Estado en la URL**: filtros, página, tamaño y orden se serializan en el hash (`#/incidentes?estado=ABIERTO&page=2`), de modo que se pueden compartir, recargar y usar el botón atrás.
3. **Un cliente HTTP**: toda llamada pasa por `api/client.js`, que añade la URL base, serializa JSON, aplica un tiempo de espera, y convierte respuestas no 2xx en `ApiError {status, message, errors[]}` y fallos de red en `NetworkError`.
4. **Errores por campo**: `ui/formulario.js` asigna `errors[].campo` al campo con `aria-invalid` y `aria-describedby`, enfoca el primero y muestra un resumen en una región `role="alert"`.
5. **Accesibilidad**: HTML semántico (`header`, `nav`, `main`), etiquetas reales, foco gestionado al cambiar de vista (se enfoca el `h1`), región `aria-live="polite"` para avisos, modal con foco atrapado, estados con texto además de color (FR-025).
6. **Responsive**: tablas que pasan a tarjetas bajo 640 px, formularios en una columna, menú plegable por CSS/atributo `aria-expanded`.
7. **Seguridad de render**: el helper `h()` solo usa `textContent`/atributos; una prueba falla si aparece `innerHTML`, `outerHTML` o `insertAdjacentHTML` en `js/`.
8. **Transiciones de estado**: tabla única en `domain/estados.js`, espejo de las reglas del backend; el servidor sigue siendo la autoridad (un 409 se muestra y la vista se refresca).
9. **Paginación y filtros**: el desplazamiento "página fuera de rango" se corrige volviendo a la página 0; "desde > hasta" se valida antes de consultar. El filtro `hasta` es inclusivo (el backend suma un día).
10. **CORS (único cambio de backend)**: `CorsConfig` en `shared/infrastructure/web`, orígenes permitidos configurables con `app.cors.allowed-origins` (por defecto `http://localhost:5173` y `http://127.0.0.1:5173`), métodos GET, POST, PUT, PATCH, DELETE y cabecera `Content-Type`. Con prueba de integración.

## Pruebas

| Nivel | Herramienta | Cobertura |
|-------|-------------|-----------|
| Unitarias | `node --test` | transiciones, validadores, conversión de consultas, formato, cliente HTTP (éxito, 4xx con errores por campo, 409, 404, 500, red, tiempo agotado), guardas (sin `innerHTML`, sin URLs de n8n/Qdrant/OpenRouter, regla de dependencias entre carpetas) |
| E2E | Playwright (Chromium) con `page.route` simulando la API | flujos de las 4 historias, errores de validación y conflicto, doble envío, estados de carga/vacío/error, teclado completo, viewport 360 px sin desplazamiento horizontal |
| Accesibilidad | `@axe-core/playwright` | cero violaciones críticas/serias en cada pantalla principal (SC-007) |
| Integración con backend real | Guía manual en [quickstart.md](quickstart.md) + prueba de backend para CORS | flujo real contra PostgreSQL |

## Riesgos

| Riesgo | Mitigación |
|--------|-----------|
| Los módulos ES requieren servirse por HTTP (no `file://`) | Script `npm run serve` / `python3 -m http.server`; documentado en el quickstart |
| Sin framework, el código de vistas puede duplicarse | Componentes `ui/` compartidos y helper `h()`; revisión en tareas |
| Deriva entre transiciones del frontend y del backend | Contrato documentado + el servidor es autoridad; prueba E2E con 409 |
| CORS mal configurado bloquea todo en desarrollo | Prueba de integración en backend y verificación en el quickstart |
| Playwright añade dependencia de desarrollo | Aislada en `devDependencies`; la aplicación no tiene dependencias runtime |
