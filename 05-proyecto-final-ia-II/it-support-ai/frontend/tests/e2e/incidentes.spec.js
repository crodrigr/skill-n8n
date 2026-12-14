import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

const filas = (page) => page.locator('tbody tr');

test.describe('Historia 1: incidentes', () => {
  test('lista paginada con columnas y cambio de página y tamaño', async ({ page }) => {
    const api = await instalarApi(page);
    for (let n = 1; n <= 25; n++) api.sembrarIncidente({ titulo: `Incidente ${String(n).padStart(2, '0')}`, fechaCreacion: new Date(2026, 0, n, 10).toISOString() });
    await page.goto('/#/incidentes');
    await expect(page.getByRole('heading', { name: 'Incidentes', level: 1 })).toBeVisible();
    await expect(filas(page)).toHaveCount(20);
    for (const col of ['Título', 'Categoría', 'Prioridad', 'Estado', 'Creado']) await expect(page.getByRole('columnheader', { name: col })).toBeVisible();
    await expect(page.getByText('25 resultados · Página 1 de 2')).toBeVisible();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(filas(page)).toHaveCount(5);
    await expect(page).toHaveURL(/page=1/);
    await page.getByLabel('Por página').selectOption('10');
    await expect(filas(page)).toHaveCount(10);
    await expect(page.getByText('Página 1 de 3')).toBeVisible();
  });

  test('filtros combinados, limpiar y estado en la URL', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarIncidente({ titulo: 'Wifi caído oficina', categoriaId: 3, prioridad: 'ALTA', estado: 'ABIERTO', fechaCreacion: '2026-02-10T10:00:00Z' });
    api.sembrarIncidente({ titulo: 'Wifi lento', categoriaId: 3, prioridad: 'BAJA', estado: 'ABIERTO', fechaCreacion: '2026-03-10T10:00:00Z' });
    api.sembrarIncidente({ titulo: 'Impresora atascada', categoriaId: 2, prioridad: 'ALTA', estado: 'EN_PROCESO', fechaCreacion: '2026-02-12T10:00:00Z' });
    await page.goto('/#/incidentes');
    await expect(filas(page)).toHaveCount(3);

    await page.getByLabel('Prioridad', { exact: true }).selectOption('ALTA');
    await page.getByRole('button', { name: 'Filtrar' }).click();
    await expect(filas(page)).toHaveCount(2);

    await page.getByLabel('Categoría', { exact: true }).selectOption('3');
    await page.getByLabel('Título contiene').fill('wifi');
    await page.getByLabel('Creado desde').fill('2026-02-01');
    await page.getByLabel('Creado hasta').fill('2026-02-28');
    await page.getByLabel('Título contiene').press('Enter');
    await expect(filas(page)).toHaveCount(1);
    await expect(filas(page).first()).toContainText('Wifi caído oficina');
    await expect(page).toHaveURL(/prioridad=ALTA/);
    await expect(page).toHaveURL(/categoriaId=3/);

    await page.reload();
    await expect(filas(page)).toHaveCount(1);
    await expect(page.getByLabel('Prioridad', { exact: true })).toHaveValue('ALTA');

    await page.getByRole('link', { name: 'Limpiar' }).click();
    await expect(filas(page)).toHaveCount(3);
  });

  test('sin resultados muestra mensaje distinto de un error', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes?q=nada');
    await expect(page.getByText('No hay incidentes que coincidan con los filtros.')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('"desde" posterior a "hasta" bloquea la consulta', async ({ page }) => {
    const api = await instalarApi(page);
    await page.goto('/#/incidentes');
    await expect(page.getByText('Listado de incidentes')).toBeVisible().catch(() => {});
    const antes = api.llamadas.length;
    await page.getByLabel('Creado desde').fill('2026-05-01');
    await page.getByLabel('Creado hasta').fill('2026-04-01');
    await page.getByRole('button', { name: 'Filtrar' }).click();
    await expect(page.getByText('no puede ser posterior')).toBeVisible();
    expect(api.llamadas.length).toBe(antes);
  });

  test('crear incidente válido lo deja ABIERTO y muestra el detalle', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes/nuevo');
    await page.getByLabel(/^Título/).fill('Sin internet en sala 3');
    await page.getByLabel(/^Categoría/).selectOption({ label: 'Conectividad' });
    await page.getByLabel(/^Prioridad/).selectOption('ALTA');
    await page.getByLabel(/^Descripción/).fill('No hay acceso a internet desde esta mañana');
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Sin internet en sala 3' })).toBeVisible();
    await expect(page.getByText('Incidente creado')).toBeVisible();
    await expect(page.locator('dd', { hasText: 'Abierto' })).toBeVisible();
    await expect(page.locator('dd', { hasText: 'Conectividad' })).toBeVisible();
  });

  test('formulario vacío muestra errores por campo y enfoca el primero', async ({ page }) => {
    const api = await instalarApi(page);
    await page.goto('/#/incidentes/nuevo');
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByText('El título es obligatorio').first()).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'Revisa el formulario' })).toBeVisible();
    await expect(page.getByLabel(/^Título/)).toBeFocused();
    await expect(page.getByLabel(/^Título/)).toHaveAttribute('aria-invalid', 'true');
    expect(api.llamadas.filter((l) => l.metodo === 'POST')).toHaveLength(0);
  });

  test('título de más de 200 caracteres se rechaza en el cliente', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes/nuevo');
    await page.getByLabel(/^Título/).fill('a'.repeat(201));
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByText('Máximo 200 caracteres').first()).toBeVisible();
  });

  test('un error 400 del servidor se muestra junto al campo', async ({ page }) => {
    await instalarApi(page);
    await page.route('**/api/v1/incidentes', (route) => route.request().method() === 'POST'
      ? route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ status: 400, message: 'Datos de entrada inválidos', errors: [{ campo: 'descripcion', mensaje: 'Descripción rechazada por el servidor' }] }) })
      : route.fallback());
    await page.goto('/#/incidentes/nuevo');
    await page.getByLabel(/^Título/).fill('t');
    await page.getByLabel(/^Categoría/).selectOption('1');
    await page.getByLabel(/^Prioridad/).selectOption('BAJA');
    await page.getByLabel(/^Descripción/).fill('d');
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByText('Descripción rechazada por el servidor').first()).toBeVisible();
    await expect(page.getByLabel(/^Descripción/)).toBeFocused();
  });

  test('asistente: aceptar la propuesta registra la solución y resuelve el incidente', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ titulo: 'Sin Internet' });
    await page.goto(`/#/incidentes/${i.id}`);
    await page.getByRole('button', { name: 'Asistente IA' }).click();
    const ventana = page.getByRole('dialog', { name: 'Asistente IA' });
    await expect(ventana.getByText('Configuración DHCP incorrecta')).toBeVisible();
    await ventana.getByRole('button', { name: 'Sí, se solucionó' }).click();
    await expect(ventana).toHaveCount(0);
    await expect(page.getByText('Asistente IA, validada por el usuario')).toBeVisible();
    await expect(page.getByText('2. Renovar la dirección IP')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Asistente IA' })).toHaveCount(0);
  });

  test('asistente: rechazar la propuesta no modifica el incidente', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente();
    await page.goto(`/#/incidentes/${i.id}`);
    await page.getByRole('button', { name: 'Asistente IA' }).click();
    await page.getByRole('button', { name: 'No, continúa el problema' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Sin solución registrada')).toBeVisible();
    expect(i.estado).toBe('ABIERTO');
  });

  test('resolver manualmente guarda la solución escrita', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ estado: 'EN_PROCESO' });
    await page.goto(`/#/incidentes/${i.id}`);
    await page.getByRole('button', { name: 'Pasar a Resuelto' }).click();
    await page.getByLabel(/Cómo se solucionó/).fill('Se cambió el cable de red');
    await page.getByRole('button', { name: 'Marcar como resuelto' }).click();
    await expect(page.getByText('Se cambió el cable de red')).toBeVisible();
    await expect(page.getByText('Registro manual')).toBeVisible();
  });

  test('solo se ofrecen las transiciones permitidas y se actualizan las fechas', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ titulo: 'Flujo completo' });
    const botones = page.getByRole('group', { name: 'Acciones del incidente' }).getByRole('button', { name: /Pasar a/ });
    await page.goto(`/#/incidentes/${i.id}`);
    await expect(botones).toHaveText(['Pasar a En proceso', 'Pasar a Cerrado']);

    await page.getByRole('button', { name: 'Pasar a En proceso' }).click();
    await expect(page.locator('dd', { hasText: 'En proceso' })).toBeVisible();
    await expect(botones).toHaveText(['Pasar a Resuelto']);

    await page.getByRole('button', { name: 'Pasar a Resuelto' }).click();
    await page.getByRole('button', { name: 'Marcar como resuelto' }).click();
    await expect(botones).toHaveText(['Pasar a Cerrado', 'Pasar a En proceso']);
    await expect(page.locator('dt', { hasText: 'Fecha de resolución' }).locator('+ dd')).not.toHaveText('—');
    await expect(page.locator('dt', { hasText: 'Fecha de cierre' }).locator('+ dd')).toHaveText('—');

    await page.getByRole('button', { name: 'Pasar a Cerrado' }).click();
    await expect(page.getByText('Este incidente está cerrado: no admite cambios de estado ni edición.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Pasar a/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Editar' })).toHaveCount(0);
    await expect(page.locator('dt', { hasText: 'Fecha de cierre' }).locator('+ dd')).not.toHaveText('—');
  });

  test('un incidente cerrado no se puede editar por URL directa', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ estado: 'CERRADO' });
    await page.goto(`/#/incidentes/${i.id}/editar`);
    await expect(page.getByText('Este incidente está cerrado y ya no puede modificarse.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guardar cambios' })).toHaveCount(0);
  });

  test('editar un incidente abierto actualiza el detalle', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ titulo: 'Original' });
    await page.goto(`/#/incidentes/${i.id}/editar`);
    await expect(page.getByLabel(/^Título/)).toHaveValue('Original');
    await page.getByLabel(/^Título/).fill('Título corregido');
    await page.getByLabel(/^Prioridad/).selectOption('CRITICA');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Título corregido' })).toBeVisible();
    await expect(page.locator('dd', { hasText: 'Crítica' })).toBeVisible();
  });

  test('texto con caracteres especiales se muestra literal y no se interpreta como HTML', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ titulo: '<b>negrita</b> 100%_ok', descripcion: '<img src=x onerror="window.__xss=1">' });
    await page.goto(`/#/incidentes/${i.id}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('<b>negrita</b> 100%_ok');
    await expect(page.locator('dd', { hasText: '<img src=x' })).toBeVisible();
    expect(await page.locator('main img, main b').count()).toBe(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await page.goto('/#/incidentes?q=%25');
    await expect(page.getByLabel('Título contiene')).toHaveValue('%');
  });

  test('un conflicto 409 muestra el mensaje y refresca el estado vigente', async ({ page }) => {
    const api = await instalarApi(page);
    const i = api.sembrarIncidente({ estado: 'EN_PROCESO' });
    await page.goto(`/#/incidentes/${i.id}`);
    await expect(page.getByRole('button', { name: 'Pasar a Resuelto' })).toBeVisible();
    i.estado = 'CERRADO'; // otro usuario lo cerró mientras tanto
    await page.getByRole('button', { name: 'Pasar a Resuelto' }).click();
    await page.getByRole('button', { name: 'Marcar como resuelto' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Transición no permitida' })).toBeVisible();
    await expect(page.getByText('Este incidente está cerrado: no admite cambios de estado ni edición.')).toBeVisible();
  });

  test('doble clic en Guardar envía una sola petición', async ({ page }) => {
    const api = await instalarApi(page, { latenciaMs: 400 });
    await page.goto('/#/incidentes/nuevo');
    await page.getByLabel(/^Título/).fill('Una sola vez');
    await page.getByLabel(/^Categoría/).selectOption('1');
    await page.getByLabel(/^Prioridad/).selectOption('BAJA');
    await page.getByLabel(/^Descripción/).fill('desc');
    const boton = page.getByRole('button', { name: 'Crear incidente' });
    await boton.dblclick();
    await expect(page.getByRole('heading', { level: 1, name: 'Una sola vez' })).toBeVisible();
    expect(api.llamadas.filter((l) => l.metodo === 'POST' && l.ruta === '/incidentes')).toHaveLength(1);
  });

  test('detalle de un incidente inexistente muestra mensaje y enlace al listado', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes/9999');
    await expect(page.getByText('Incidente no encontrado: 9999')).toBeVisible();
    await page.getByRole('link', { name: 'Volver al listado' }).last().click();
    await expect(page).toHaveURL(/#\/incidentes$/);
  });
});
