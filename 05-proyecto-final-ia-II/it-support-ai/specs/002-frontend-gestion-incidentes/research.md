# Investigación (Fase 0): Frontend de gestión de incidentes y artículos técnicos

No quedaron marcadores `NEEDS CLARIFICATION`. Se documentan las decisiones técnicas con sus alternativas.

## D1. Enrutamiento
- **Decisión**: enrutador propio por hash (`location.hash`) con rutas parametrizadas y parámetros de consulta.
- **Razón**: funciona con cualquier servidor estático sin reescrituras, no necesita dependencias y soporta botón atrás/compartir enlaces.
- **Alternativas**: History API (requiere configurar el servidor para devolver `index.html`); varias páginas HTML (duplica cabecera y recarga completa en cada navegación); biblioteca de enrutamiento (viola "sin dependencias").

## D2. Arquitectura del código
- **Decisión**: capas ligeras `api` / `domain` / `ui` / `views` con módulos ES; `domain` puro y sin DOM.
- **Razón**: permite probar la lógica con `node --test` sin navegador y mantiene vistas pequeñas.
- **Alternativas**: Web Components (más ceremonia para este tamaño); un solo archivo grande (difícil de mantener y probar).

## D3. Render seguro
- **Decisión**: helper `h()` que crea nodos con `createElement`/`textContent`; prohibido `innerHTML`/`outerHTML`/`insertAdjacentHTML`, con prueba que lo vigila.
- **Razón**: evita XSS por contenido de incidentes y artículos (FR-009).
- **Alternativas**: plantillas con sanitizador (dependencia y riesgo de omisión).

## D4. Cliente HTTP y errores
- **Decisión**: `fetch` nativo envuelto en `api/client.js`; `AbortController` para tiempo de espera (10 s); `ApiError` (con `status`, `message`, `errors[{campo,mensaje}]`) y `NetworkError`.
- **Razón**: el backend devuelve un formato de error uniforme (ver contrato); un solo punto facilita FR-005 y las pruebas.
- **Alternativas**: axios (dependencia innecesaria).

## D5. Configuración de la URL base
- **Decisión**: `js/config.js` exporta `API_BASE_URL` (por defecto `http://localhost:8080/api/v1`) y `PAGE_SIZES`; un único archivo a editar por entorno.
- **Razón**: FR-003; sin build no hay variables de entorno en tiempo de compilación.
- **Alternativas**: leer `window.__CONFIG__` inyectado por un `config.local.js` opcional (se descarta por ahora; se puede añadir sin cambiar la API de `config.js`).

## D6. Servir el frontend y CORS
- **Decisión**: servir `frontend/` en `http://localhost:5173` con un servidor estático (`python3 -m http.server 5173` o `npx serve`); el backend habilita CORS para ese origen mediante `CorsConfig` configurable.
- **Razón**: el frontend y la API están en orígenes distintos; CORS es el cambio mínimo permitido por el alcance.
- **Alternativas**: proxy inverso o servir el frontend desde Spring Boot (acopla despliegues y cambia el backend más de lo permitido); CORS abierto `*` (innecesariamente permisivo).

## D7. Estilos y responsive
- **Decisión**: CSS propio con variables, rejilla/flex y puntos de quiebre en 640 px y 1024 px; tablas que se muestran como tarjetas en pantallas estrechas.
- **Razón**: FR-026 sin frameworks CSS; contraste verificado con axe.
- **Alternativas**: Bootstrap/Tailwind (dependencia/herramienta de build).

## D8. Accesibilidad
- **Decisión**: semántica nativa, `label` asociado, `aria-invalid`/`aria-describedby` por campo, región `aria-live`, foco al `h1` en cada cambio de vista, modal con foco atrapado y cierre con Esc, estados con texto + color, `prefers-reduced-motion`.
- **Razón**: FR-023…FR-025 y SC-006/SC-007.
- **Alternativas**: `<dialog>` nativo para el modal (se evaluará en implementación; se acepta si pasa las pruebas de teclado en los navegadores objetivo).

## D9. Pruebas
- **Decisión**: `node --test` para lógica pura y cliente HTTP con `fetch` simulado; Playwright para E2E con la API simulada (`page.route`) y `@axe-core/playwright` para accesibilidad.
- **Razón**: rápido, sin servicios externos, y cubre FR/SC verificables automáticamente; Chromium ya está disponible en el entorno.
- **Alternativas**: jsdom (no valida foco, layout ni teclado reales); Cypress (más pesado); solo pruebas manuales (no repetibles).

## D10. Estado de listados en la URL
- **Decisión**: filtros, página, tamaño y orden en el hash.
- **Razón**: permite recargar y compartir una vista y evita estado global oculto.
- **Alternativas**: estado en memoria (se pierde al recargar); `localStorage` (persistencia innecesaria, contradice "los datos se leen siempre del servidor").
