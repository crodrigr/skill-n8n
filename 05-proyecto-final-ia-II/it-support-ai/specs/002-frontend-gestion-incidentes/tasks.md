---

description: "Lista de tareas: Frontend de gestión de incidentes y artículos técnicos (MVP)"
---

# Tareas: Frontend de gestión de incidentes y artículos técnicos (MVP)

**Entrada**: documentos de diseño en `specs/002-frontend-gestion-incidentes/`

**Prerrequisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Pruebas**: incluidas. El plan define pruebas unitarias (`node --test`), E2E con Playwright y accesibilidad con axe (SC-007), por lo que las tareas de prueba son parte de cada fase.

**Organización**: agrupadas por historia de usuario. Las historias se numeran como en la spec (US1 incidentes P1, US2 artículos P2, US3 categorías P3, US4 navegación y experiencia P2); las fases siguen el orden de prioridad: US1 → US2 → US4 → US3.

## Formato: `[ID] [P?] [Historia] Descripción con ruta`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[USn]**: historia a la que pertenece (solo en fases de historia)
- Rutas relativas a la raíz `it-support-ai/`. Código en `frontend/`; único cambio de backend en `backend/`.

## Convenciones transversales (aplican a todas las tareas)

- Solo HTML, CSS y JavaScript con módulos ES; **sin frameworks ni dependencias en tiempo de ejecución**.
- Todo dato del servidor se pinta con `textContent`/atributos mediante `h()`; **nunca** `innerHTML`, `outerHTML` ni `insertAdjacentHTML`.
- Toda llamada de red pasa por `frontend/js/api/client.js`; ninguna referencia a n8n, Qdrant ni OpenRouter.
- Texto de la interfaz en español. Estados y prioridades siempre con texto, no solo color.
- Dependencias permitidas: `views → ui, api, domain`; `ui → domain`; `api → domain`; `domain` no importa nada ni usa DOM.

---

## Fase 1: Preparación (infraestructura compartida)

**Propósito**: estructura del proyecto, herramientas de prueba y hojas de estilo base.

- [X] T001 Crear `frontend/package.json` sin `dependencies`; `devDependencies`: `@playwright/test` y `@axe-core/playwright`; scripts: `serve` (`python3 -m http.server 5173`), `test` (`node --test tests/unit`), `e2e` (`playwright test`)
- [X] T002 [P] Crear `frontend/.gitignore` con `node_modules/`, `test-results/`, `playwright-report/`
- [X] T003 [P] Crear `frontend/index.html`: `lang="es"`, enlace "Saltar al contenido", `<header>` con `<nav aria-label="Principal">` (Incidentes, Artículos, Categorías) y botón de menú con `aria-expanded`/`aria-controls`, `<main id="app" tabindex="-1">`, región `<div id="avisos" aria-live="polite">`, carga `js/main.js` como `type="module"` y las tres hojas CSS
- [X] T004 [P] Crear `frontend/css/base.css`: variables de color con contraste AA (texto ≥ 4.5:1), tipografía, reset, `:focus-visible` con contorno claro, `@media (prefers-reduced-motion: reduce)`, clase `.solo-lectores`
- [X] T005 [P] Crear `frontend/css/layout.css`: contenedor, cabecera y menú (horizontal ≥ 640 px, plegable < 640 px), rejilla de formularios en una columna, sin desplazamiento horizontal desde 360 px
- [X] T006 [P] Crear `frontend/css/components.css`: botones, campos con estado de error, `.badge` (estado/prioridad con texto), tabla que pasa a tarjetas apiladas < 640 px, paginación, indicador de carga, avisos/toast, modal
- [X] T007 [P] Crear `frontend/playwright.config.js`: proyecto Chromium, `webServer` que sirve `frontend/` en `http://localhost:5173`, `baseURL` igual, trazas solo en fallo

---

## Fase 2: Fundamentos (bloquea todas las historias)

**Propósito**: configuración, lógica pura, cliente HTTP, enrutador, componentes compartidos y CORS. **Ninguna historia puede empezar hasta terminar esta fase.**

### Configuración y lógica pura

- [X] T008 Crear `frontend/js/config.js` exportando `API_BASE_URL = "http://localhost:8080/api/v1"` (único lugar de la URL base), `PAGE_SIZES = [10, 20, 50]` (por defecto 20; el servidor acota a 100) y `REQUEST_TIMEOUT_MS = 10000`
- [X] T009 [P] Crear `frontend/js/domain/estados.js`: etiquetas de `Prioridad` (BAJA→Baja, MEDIA→Media, ALTA→Alta, CRITICA→Crítica) y `EstadoIncidente` (ABIERTO→Abierto, EN_PROCESO→En proceso, RESUELTO→Resuelto, CERRADO→Cerrado); `TRANSICIONES` = ABIERTO→[EN_PROCESO, CERRADO], EN_PROCESO→[RESUELTO], RESUELTO→[CERRADO, EN_PROCESO], CERRADO→[]; `destinosPermitidos(estado)` y `esEditable(estado)` (falso solo si CERRADO)
- [X] T010 [P] Crear `frontend/js/domain/formato.js`: formateo de instantes ISO-8601 a fecha/hora local en español (nulo → "—") y `recortar(texto, max)` con puntos suspensivos
- [X] T011 [P] Crear `frontend/js/domain/validadores.js` con reglas por recurso que devuelven `[{campo, mensaje}]`: categoría `nombre` obligatorio ≤ 100 y `descripcion` ≤ 500; incidente `titulo` obligatorio ≤ 200, `descripcion` obligatoria, `categoriaId` obligatoria, `prioridad` obligatoria (BAJA, MEDIA, ALTA, CRITICA); artículo `codigo` obligatorio ≤ 50 (solo al crear), `titulo` obligatorio ≤ 200, `categoriaId` obligatoria, `problema` y `solucion` obligatorios; mensajes iguales a los del backend ("El título es obligatorio", "Máximo 200 caracteres", …); texto en blanco cuenta como vacío
- [X] T012 [P] Crear `frontend/js/domain/consultas.js`: convertir filtros ⇄ parámetros de hash/API para incidentes (`estado, prioridad, categoriaId, q, desde, hasta, page, size, sort`) y artículos (`categoriaId, active, verified, q, page, size, sort`); omitir vacíos; `desde`/`hasta` en `YYYY-MM-DD`; validar `desde ≤ hasta`; valores por defecto `page=0`, `size=20`, incidentes `sort=fechaCreacion,desc`; normalizar a página 0 al cambiar filtros

### Cliente HTTP

- [X] T013 Crear `frontend/js/api/client.js` (depende de T008): `request(method, ruta, {query, body})` con `fetch`, `Content-Type: application/json`, `AbortController` con `REQUEST_TIMEOUT_MS`; clases `ApiError {status, error, message, path, errors[{campo,mensaje}]}` y `NetworkError`; 204 devuelve `null`; respuesta no JSON en error → `ApiError` con mensaje genérico; mapeo de presentación según la tabla de errores de [contracts/api-consumida.md](contracts/api-consumida.md)
- [X] T014 [P] Crear `frontend/js/api/categorias.js`: `listar`, `obtener`, `crear`, `actualizar`, `eliminar` sobre `/categorias` (necesario para los selectores de incidentes y artículos)

### Componentes de interfaz y enrutador

- [X] T015 [P] Crear `frontend/js/ui/dom.js`: `h(tag, attrs, ...hijos)` que usa `createElement`/`textContent`/`setAttribute`; `limpiar(nodo)`; sin `innerHTML`
- [X] T016 Crear `frontend/js/router.js` (depende de T015): enrutador por hash con rutas parametrizadas (`/incidentes/:id`), parte de consulta (`?a=b`), carga de vistas con `import()` dinámico, actualiza `document.title`, enfoca el `h1` (o `#app`) tras cada cambio de vista, ruta desconocida → vista "no encontrado"; marca el enlace de navegación activo con `aria-current="page"`
- [X] T017 [P] Crear `frontend/js/ui/aviso.js`: `avisar(tipo, texto)` (éxito/error/info) en `#avisos` (`aria-live="polite"`; errores con `role="alert"`), desaparece solo en éxito
- [X] T018 [P] Crear `frontend/js/ui/estados-vista.js`: `mostrarCargando(contenedor)`, `mostrarVacio(contenedor, mensaje)`, `mostrarError(contenedor, error, onReintentar)` distinguiendo `NetworkError` ("No se pudo conectar con el servidor") de `ApiError`; 5xx → "Error del servidor. Inténtalo de nuevo." sin detalles técnicos
- [X] T019 [P] Crear `frontend/js/ui/campo.js`: campo (input, textarea o select) con `<label for>` real, texto de ayuda y contenedor de error vinculados con `aria-describedby`; `marcarError(campo, mensaje)` pone `aria-invalid="true"`; indicador de obligatorio en texto
- [X] T020 Crear `frontend/js/ui/formulario.js` (depende de T013, T019, T017): envío con validación previa (T011), bloqueo de doble envío (botón deshabilitado y guarda mientras hay una petición), mapeo de `ApiError.errors` a campos, resumen en `role="alert"`, foco al primer campo con error; ante `NetworkError` conserva lo escrito y ofrece reintentar
- [X] T021 [P] Crear `frontend/js/ui/tabla.js`: tabla accesible (`<caption>`, `<th scope>`) que en < 640 px se muestra como tarjetas con `data-label`; columnas y acciones configurables
- [X] T022 [P] Crear `frontend/js/ui/paginacion.js`: anterior/siguiente, indicador "Página X de Y", selector de tamaño (`PAGE_SIZES`), total de elementos; `<nav aria-label="Paginación">`
- [X] T023 [P] Crear `frontend/js/ui/modal-confirmar.js`: diálogo accesible (`role="dialog"`, `aria-modal`, título y descripción), foco atrapado, Esc cancela, devuelve el foco al elemento que lo abrió; devuelve una promesa booleana
- [X] T024 [P] Crear `frontend/js/views/no-encontrado.js`: mensaje "Página no encontrada" con enlace a `#/incidentes`
- [X] T025 Crear `frontend/js/main.js` (depende de T016): registra todas las rutas de [contracts/ui-rutas.md](contracts/ui-rutas.md) con carga diferida, `#/` redirige a `#/incidentes`, controla el botón de menú móvil (`aria-expanded`), inicia el enrutador

### Backend: CORS (único cambio permitido)

- [X] T026 Crear `backend/src/main/java/com/soporteia/shared/infrastructure/web/CorsConfig.java` (`WebMvcConfigurer`): mapeo `/api/**`, métodos GET, POST, PUT, PATCH, DELETE, OPTIONS, cabecera `Content-Type`, orígenes desde `app.cors.allowed-origins` con valor por defecto `http://localhost:5173,http://127.0.0.1:5173`; añadir esa propiedad a `backend/src/main/resources/application.yml` y a `backend/.env.example`
- [X] T027 Crear `backend/src/test/java/com/soporteia/integration/CorsIntegrationTest.java`: una petición `OPTIONS /api/v1/incidentes` con `Origin: http://localhost:5173` y `Access-Control-Request-Method: PATCH` responde con `Access-Control-Allow-Origin`; un origen no permitido no lo recibe; verificar que `ArquitecturaTest` sigue en verde

### Pruebas de fundamentos

- [X] T028 [P] Crear `frontend/tests/unit/estados.test.js` y `frontend/tests/unit/formato.test.js`: todas las transiciones válidas e inválidas, CERRADO sin destinos y no editable, etiquetas, formato de fechas nulas y recorte
- [X] T029 [P] Crear `frontend/tests/unit/validadores.test.js` y `frontend/tests/unit/consultas.test.js`: cada límite (≤ 100, ≤ 500, ≤ 200, ≤ 50), obligatorios con texto en blanco, serialización/lectura de filtros, `desde > hasta`, valores por defecto
- [X] T030 [P] Crear `frontend/tests/unit/client.test.js` con `fetch` simulado: éxito 200/201/204, 400 con `errors`, 404, 409, 500, cuerpo no JSON, fallo de red, tiempo agotado; construcción de URL y parámetros
- [X] T031 [P] Crear `frontend/tests/unit/guardas.test.js`: falla si en `frontend/js/` aparece `innerHTML`, `outerHTML` o `insertAdjacentHTML`; falla si aparece `n8n`, `qdrant`, `openrouter` (sin distinguir mayúsculas) o una URL distinta de `API_BASE_URL`; verifica la regla de dependencias entre carpetas (`domain` sin imports externos ni DOM, `ui` sin importar `views`/`api`, `api` solo importa `domain` y `config`)
- [X] T032 [P] Crear `frontend/tests/e2e/helpers/api-simulada.js`: instala `page.route('**/api/v1/**')` con un almacén en memoria de categorías (4 iniciales), incidentes y artículos que replica el contrato (paginación, filtros, validaciones 400 con `errors`, 404, 409 de transición/duplicado/en uso, 204), con opciones para forzar fallos (500, red caída, latencia) usadas por todas las historias

**Punto de control**: `npm test` en verde, `./mvnw verify` del backend en verde y la aplicación muestra el shell con navegación y "no encontrado"; ya se pueden construir las historias.

---

## Fase 3: Historia 1 — Gestionar incidentes (Prioridad: P1) 🎯 MVP

**Objetivo**: registrar, buscar, ver, editar y avanzar el estado de incidentes.

**Prueba independiente**: con el backend (o la API simulada) y al menos una categoría, crear un incidente, encontrarlo con filtros, editarlo y llevarlo de ABIERTO a CERRADO.

### Pruebas de US1

- [X] T033 [P] [US1] Crear `frontend/tests/e2e/incidentes.spec.js`: listado paginado con columnas título, categoría, prioridad, estado y fecha; filtros combinados por estado, prioridad, categoría, texto y fechas + "Limpiar"; `desde > hasta` bloquea la consulta con mensaje; alta válida → detalle ABIERTO con confirmación; alta vacía → errores por campo y foco en el primero; solo transiciones permitidas visibles (ABIERTO: En proceso/Cerrado; EN_PROCESO: Resuelto; RESUELTO: Cerrado/En proceso); fechas de resolución/cierre tras cambiar; CERRADO sin edición ni acciones; texto `%` y `<b>x</b>` se muestra literal; conflicto 409 muestra mensaje y refresca; doble clic en "Guardar" envía una sola vez; detalle inexistente → mensaje y enlace al listado
- [X] T034 [P] [US1] Crear `frontend/tests/e2e/accesibilidad-incidentes.spec.js`: axe sin violaciones críticas ni serias en listado, formulario, detalle y detalle CERRADO; recorrido solo con teclado (Tab, Enter, Esc)

### Implementación de US1

- [X] T035 [P] [US1] Crear `frontend/js/api/incidentes.js`: `listar(filtro)` → `GET /incidentes`, `obtener(id)`, `crear({titulo, descripcion, categoriaId, prioridad})`, `actualizar(id, …)`, `cambiarEstado(id, estado)` → `PATCH /incidentes/{id}/estado` con `{estado}`
- [X] T036 [US1] Crear `frontend/js/views/incidentes/lista.js` (depende de T035, T012, T021, T022, T018): formulario de filtros (estado, prioridad, categoría cargada con `api/categorias.js`, texto del título, desde, hasta) con botón "Filtrar", "Limpiar" y Enter en el texto; estado en el hash; tabla con título (enlace al detalle), categoría, prioridad, estado, fecha de creación y recorte de títulos largos; paginación; carga/vacío/error con reintento; si la página queda fuera de rango vuelve a la 0; botón "Nuevo incidente"
- [X] T037 [US1] Crear `frontend/js/views/incidentes/formulario.js` (depende de T035, T020, T014): alta y edición; campos `titulo` (obligatorio, ≤ 200), `descripcion` (obligatoria), `categoriaId` (select obligatorio) y `prioridad` (select obligatorio: BAJA, MEDIA, ALTA, CRITICA); en edición precarga datos y, si el incidente está CERRADO, no muestra el formulario y explica que está cerrado; éxito → navega al detalle con aviso; errores mapeados por campo
- [X] T038 [US1] Crear `frontend/js/views/incidentes/detalle.js` (depende de T035, T009): muestra categoría, prioridad, estado, `creadoPor` y fechas de creación, actualización, resolución y cierre; botones solo para `destinosPermitidos(estado)` con etiqueta "Pasar a …"; ninguno ni "Editar" si CERRADO; tras éxito actualiza en pantalla con aviso; ante 409 muestra el mensaje y recarga el incidente; 404 → mensaje y enlace al listado

**Punto de control**: US1 completa y probada de forma independiente (T033–T034 en verde).

---

## Fase 4: Historia 2 — Gestionar artículos técnicos (Prioridad: P2)

**Objetivo**: mantener la base de conocimiento: listar, filtrar, crear, editar, activar/desactivar y verificar.

**Prueba independiente**: crear un artículo, filtrarlo por activo/verificado, desactivarlo y reactivarlo sin usar las pantallas de incidentes.

### Pruebas de US2

- [X] T039 [P] [US2] Crear `frontend/tests/e2e/articulos.spec.js`: listado con código, título, categoría, activo y verificado; filtros combinados por categoría, activo, verificado y texto (título o código); alta con campos obligatorios → activo y no verificado; código duplicado muestra mensaje y conserva lo escrito; código no editable en edición; marcar/desmarcar "verificado"; activar/desactivar con cambio inmediato y repetición sin error; campos largos completos en el detalle y recortados en el listado
- [X] T040 [P] [US2] Crear `frontend/tests/e2e/accesibilidad-articulos.spec.js`: axe sin violaciones críticas ni serias en listado, formulario y detalle; operación por teclado

### Implementación de US2

- [X] T041 [P] [US2] Crear `frontend/js/api/articulos.js`: `listar(filtro)`, `obtener(id)`, `crear(datos)`, `actualizar(id, datos)` (incluye `verified`), `activar(id)` → `PATCH /articulos/{id}/activar`, `desactivar(id)` → `PATCH /articulos/{id}/desactivar`
- [X] T042 [US2] Crear `frontend/js/views/articulos/lista.js` (depende de T041, T012, T021, T022): filtros categoría, activo (Todos/Sí/No), verificado (Todos/Sí/No) y texto; columnas código, título, categoría y badges "Activo/Inactivo" y "Verificado/No verificado" con texto; estado en el hash; paginación; carga/vacío/error; botón "Nuevo artículo"
- [X] T043 [US2] Crear `frontend/js/views/articulos/formulario.js` (depende de T041, T020, T014): alta con `codigo` (obligatorio, ≤ 50), `titulo` (obligatorio, ≤ 200), `categoriaId` (obligatoria), `problema` (obligatorio), `solucion` (obligatoria) y opcionales `sintomas`, `causas`, `diagnostico`, `validacion`, `prevencion`; en edición el código es de solo lectura (`readonly`, sin enviarse) y aparece la casilla "Verificado"; 409 por código duplicado se muestra junto al campo `codigo`
- [X] T044 [US2] Crear `frontend/js/views/articulos/detalle.js` (depende de T041): todos los campos con saltos de línea preservados (texto), badges de activo/verificado, botones "Activar"/"Desactivar" y "Editar"; el resultado se refleja de inmediato con aviso; 404 → mensaje y enlace al listado

**Punto de control**: US2 completa y probada de forma independiente (T039–T040 en verde).

---

## Fase 5: Historia 4 — Navegación y experiencia general (Prioridad: P2)

**Objetivo**: navegación coherente, retroalimentación en todas las consultas, uso en móvil y con teclado.

**Prueba independiente**: recorrer toda la navegación solo con teclado y comprobar carga, vacío y error en cualquier listado, además de 360 px sin desplazamiento horizontal.

### Pruebas de US4

- [X] T045 [P] [US4] Crear `frontend/tests/e2e/experiencia.spec.js` (usa T032): menú principal lleva a Incidentes, Artículos y Categorías con `aria-current` en la activa; indicador de carga con latencia y controles dependientes deshabilitados; lista vacía muestra "sin resultados" distinto de un error; backend caído → "No se pudo conectar con el servidor", reintentar y formulario con datos conservados; error 500 → mensaje genérico sin detalles; ruta desconocida → "no encontrado"; viewport 360×740: `document.documentElement.scrollWidth <= clientWidth` en listados y formularios, tablas como tarjetas, menú plegable operable con teclado; foco en el `h1` tras cada navegación; modal con foco atrapado y Esc
- [X] T046 [P] [US4] Crear `frontend/tests/e2e/accesibilidad-global.spec.js`: axe en todas las rutas principales en escritorio y en 360 px; contraste y foco visible; ningún estado se transmite solo con color

### Implementación de US4

- [X] T047 [US4] Revisar y completar `frontend/css/components.css` y `frontend/css/layout.css` según T045: tablas→tarjetas bajo 640 px, menú plegable, tamaños de toque ≥ 44 px, badges con texto, estilos de carga/vacío/error, sin desbordamiento horizontal desde 360 px
- [X] T048 [US4] Completar `frontend/js/router.js`, `frontend/js/main.js` y `frontend/js/ui/estados-vista.js` según T045: gestión de foco y título por vista, `aria-current`, reintento que repite la última consulta, aviso de conexión no bloqueante, bloqueo de controles dependientes durante cargas
- [X] T049 [US4] Revisar `frontend/js/ui/formulario.js` y `frontend/js/ui/aviso.js` según T045: conservar datos ante `NetworkError`, `role="alert"` para errores, `aria-live` para éxitos, sin perder el foco tras un aviso

**Punto de control**: US4 verificada en todas las pantallas existentes (T045–T046 en verde).

---

## Fase 6: Historia 3 — Gestionar categorías (Prioridad: P3)

**Objetivo**: mantener el catálogo de categorías.

**Prueba independiente**: crear, renombrar y eliminar una categoría sin uso desde su pantalla.

### Pruebas de US3

- [X] T050 [P] [US3] Crear `frontend/tests/e2e/categorias.spec.js`: listado con nombre y descripción; crear y editar con nombre válido; nombre duplicado muestra mensaje claro; nombre vacío o > 100 y descripción > 500 muestran error; eliminar una categoría sin uso con confirmación (cancelar con Esc la conserva); eliminar una en uso muestra el motivo y la conserva; accesibilidad con axe sin violaciones críticas/serias

### Implementación de US3

- [X] T051 [US3] Crear `frontend/js/views/categorias/lista.js` (depende de T014, T021, T023): tabla con nombre, descripción y acciones "Editar" y "Eliminar"; botón "Nueva categoría"; eliminar abre `modal-confirmar` ("¿Eliminar la categoría «…»?"); 409 → aviso con el motivo (en uso) y la lista no cambia; carga/vacío/error
- [X] T052 [US3] Crear `frontend/js/views/categorias/formulario.js` (depende de T014, T020): alta y edición con `nombre` (obligatorio, ≤ 100) y `descripcion` (opcional, ≤ 500); 409 de nombre duplicado junto al campo `nombre`; éxito vuelve al listado con aviso

**Punto de control**: US3 completa y probada de forma independiente (T050 en verde).

---

## Fase 7: Pulido y verificación final

- [X] T053 [P] Crear `frontend/README.md`: requisitos, `npm install`, `npm run serve`, cambio de `API_BASE_URL` en `js/config.js`, estructura de carpetas, ejecución de pruebas y reglas de seguridad de render
- [X] T054 [P] Actualizar `backend/README.md`: documentar `app.cors.allowed-origins` y el origen de desarrollo del frontend
- [X] T055 Medir el peso total de `frontend/index.html`, `css/` y `js/` (< 100 KB sin comprimir, objetivo del plan) y revisar duplicación entre vistas; extraer a `ui/` lo repetido
- [X] T056 Ejecutar `cd frontend && npm test && npx playwright test` y `cd backend && ./mvnw verify`; todo en verde y 0 violaciones críticas/serias de axe
- [X] T057 Ejecutar el recorrido manual completo de [quickstart.md](quickstart.md) (15 pasos) contra el backend real con PostgreSQL y marcar cualquier discrepancia
- [X] T058 Revisión de alcance: confirmar que no hay autenticación, usuarios, dashboard, RAG, historial ni calificaciones; que no hay referencias a n8n, Qdrant ni OpenRouter; y que el único cambio de backend es CORS (T026–T027)

---

## Dependencias y orden de ejecución

### Dependencias entre fases

- **Fase 1** (T001–T007): sin dependencias.
- **Fase 2** (T008–T032): depende de la Fase 1 y **bloquea todas las historias**.
- **Fases 3–6**: dependen solo de la Fase 2; son independientes entre sí. Orden recomendado por prioridad: US1 → US2 → US4 → US3.
- **Fase 5 (US4)** verifica y completa transversalmente las pantallas ya construidas, por lo que conviene ejecutarla después de US1 y US2.
- **Fase 7**: tras las historias deseadas.

### Dependencias dentro de las fases

- Fase 2: T013←T008; T016←T015; T020←T013, T017, T019; T025←T016; T027←T026; T031 conviene tras terminar el código de `js/`.
- Cada historia: pruebas (marcadas `[P]`) antes o junto a la implementación; `api/*` → vistas; lista/formulario/detalle son archivos distintos pero comparten componentes de la Fase 2.
- Las pruebas E2E de cada historia dependen de T032.

### Oportunidades de paralelismo

- Fase 1: T002–T007 en paralelo tras T001.
- Fase 2: T009–T012, T014, T015, T017–T019, T021–T024 y todas las pruebas T028–T032 en paralelo (archivos distintos).
- Tras la Fase 2, un desarrollador por historia: US1, US2 y US3 pueden avanzar a la vez; US4 después.

### Ejemplo de ejecución en paralelo (Fase 2)

```text
T009 estados.js   T010 formato.js   T011 validadores.js   T012 consultas.js
T014 api/categorias.js   T015 ui/dom.js   T017 aviso.js   T018 estados-vista.js
T019 campo.js   T021 tabla.js   T022 paginacion.js   T023 modal-confirmar.js
```

---

## Estrategia de implementación

### MVP primero (solo Historia 1)

1. Fase 1 → Fase 2 → Fase 3.
2. **Detenerse y validar**: crear un incidente, filtrarlo, cambiar su estado hasta CERRADO (T033–T034 en verde y pasos 3–8 del quickstart).
3. Demostrar o publicar.

### Entrega incremental

1. Fundamentos listos → US1 (MVP) → US2 → US4 → US3 → Pulido.
2. Cada historia se prueba por separado antes de continuar y no rompe las anteriores (las pruebas de todas se ejecutan en cada punto de control).

### Notas

- `[P]` = archivos distintos y sin dependencias pendientes.
- Confirmar que cada prueba nueva falla antes de implementar cuando sea práctico.
- Hacer commit por tarea o grupo lógico; detenerse en cada punto de control para validar.
- Evitar: tareas vagas, conflictos en un mismo archivo, dependencias entre historias que rompan su independencia.
