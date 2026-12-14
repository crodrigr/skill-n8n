# Guía de validación rápida: Frontend

Guía para comprobar de extremo a extremo que la feature funciona. No contiene código de implementación; consulta los contratos para los detalles.

## Requisitos previos

- Backend de la especificación 001 ejecutándose (ver `backend/README.md`) con PostgreSQL y `DB_PASSWORD` definido; por defecto escucha en `http://localhost:8080`.
- Node.js 20+ (solo para pruebas) y Python 3 o `npx serve` (para servir estáticos).
- Cambio de CORS del backend aplicado (ver [contracts/api-consumida.md](contracts/api-consumida.md)).

## 1. Arrancar

```bash
# backend (en una terminal)
cd backend && ./mvnw spring-boot:run

# frontend (en otra terminal)
cd frontend && python3 -m http.server 5173
```

Abrir `http://localhost:5173`. Si el backend usa otra dirección, editar `frontend/js/config.js` (único lugar de configuración).

## 2. Recorrido de validación manual

| # | Acción | Resultado esperado | Historia/Requisito |
|---|--------|--------------------|--------------------|
| 1 | Abrir `#/categorias` | Se ven las 4 categorías iniciales | H3 / FR-021 |
| 2 | Crear categoría "Seguridad"; repetir el nombre | Se crea; el duplicado muestra mensaje claro | H3 / FR-021 |
| 3 | `#/incidentes/nuevo`: enviar vacío | Errores junto a cada campo, foco en el primero | H1 / FR-006 |
| 4 | Completar y enviar | Incidente ABIERTO con confirmación y detalle | H1 / FR-012 |
| 5 | En el detalle, ver acciones de estado | Solo "En proceso" y "Cerrado" | H1 / FR-015 |
| 6 | Pasar a En proceso → Resuelto → Cerrado | Estados y fechas de resolución/cierre se actualizan; al cerrar no hay edición ni acciones | H1 / FR-014, FR-015 |
| 7 | Listado: filtrar por estado, prioridad, categoría, texto y fechas | Solo resultados que cumplen todos los criterios; "Limpiar" restablece | H1 / FR-011 |
| 8 | Texto de búsqueda `%` o `<b>x</b>` | Se trata como texto, nada se interpreta como HTML | Casos límite / FR-009 |
| 9 | `#/articulos/nuevo`: crear artículo; repetir el código | Se crea activo y no verificado; duplicado muestra mensaje | H2 / FR-017 |
| 10 | Desactivar, desactivar de nuevo, activar | Indicador cambia; la repetición no da error | H2 / FR-020 |
| 11 | Editar artículo: código de solo lectura; marcar "verificado" | Cambios guardados | H2 / FR-019 |
| 12 | Eliminar una categoría en uso | Mensaje de que está en uso; sigue existiendo | H3 / FR-022 |
| 13 | Detener el backend y repetir una acción | Mensaje de conexión + reintentar; el formulario conserva los datos | H4 / FR-005 |
| 14 | Recorrer todo solo con teclado (Tab/Shift+Tab/Enter/Esc) | Todo operable con foco visible | H4 / FR-023 |
| 15 | Reducir a 360 px | Sin desplazamiento horizontal; tablas como tarjetas | H4 / FR-026 |

## 3. Pruebas automáticas

```bash
cd frontend
npm install                       # solo herramientas de prueba
npm test                          # node --test (lógica, cliente HTTP, guardas)
npx playwright test               # E2E con API simulada + axe (accesibilidad)
```

Resultado esperado: todas en verde; 0 violaciones críticas/serias de accesibilidad.

## 4. Comprobación de CORS en el backend

```bash
cd backend && ./mvnw verify       # incluye la prueba de integración de CORS
```
