import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

const filas = (page) => page.locator('tbody tr');

async function rellenarMinimos(page, codigo = 'kb-wifi-01') {
  await page.getByLabel(/^Código/).fill(codigo);
  await page.getByLabel(/^Título/).fill('Wifi sin conexión');
  await page.getByLabel(/^Categoría/).selectOption({ label: 'Conectividad' });
  await page.getByLabel(/^Problema/).fill('El wifi no conecta');
  await page.getByLabel(/^Solución/).fill('Reiniciar el router');
}

test.describe('Historia 2: artículos técnicos', () => {
  test('lista con código, título, categoría, activo y verificado', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarArticulo({ codigo: 'KB-001', titulo: 'VPN no conecta', categoriaId: 3, active: true, verified: true });
    api.sembrarArticulo({ codigo: 'KB-002', titulo: 'Impresora atascada', categoriaId: 2, active: false, verified: false });
    await page.goto('/#/articulos');
    await expect(page.getByRole('heading', { level: 1, name: 'Artículos técnicos' })).toBeVisible();
    await expect(filas(page)).toHaveCount(2);
    for (const col of ['Código', 'Título', 'Categoría', 'Activo', 'Verificado']) await expect(page.getByRole('columnheader', { name: col })).toBeVisible();
    await expect(filas(page).filter({ hasText: 'KB-001' })).toContainText('Verificado');
    await expect(filas(page).filter({ hasText: 'KB-002' })).toContainText('Inactivo');
    await expect(filas(page).filter({ hasText: 'KB-002' })).toContainText('No verificado');
  });

  test('filtros combinados por categoría, activo, verificado y texto', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarArticulo({ codigo: 'KB-001', titulo: 'VPN no conecta', categoriaId: 3, active: true, verified: true });
    api.sembrarArticulo({ codigo: 'KB-002', titulo: 'VPN lenta', categoriaId: 3, active: false, verified: true });
    api.sembrarArticulo({ codigo: 'KB-003', titulo: 'Impresora atascada', categoriaId: 2, active: true, verified: false });
    await page.goto('/#/articulos');
    await expect(filas(page)).toHaveCount(3);

    await page.getByLabel('Activo', { exact: true }).selectOption('true');
    await page.getByRole('button', { name: 'Filtrar' }).click();
    await expect(filas(page)).toHaveCount(2);

    await page.getByLabel('Verificado', { exact: true }).selectOption('true');
    await page.getByLabel('Categoría', { exact: true }).selectOption('3');
    await page.getByLabel('Título o código contiene').fill('kb-00');
    await page.getByLabel('Título o código contiene').press('Enter');
    await expect(filas(page)).toHaveCount(1);
    await expect(filas(page).first()).toContainText('KB-001');
    await expect(page).toHaveURL(/active=true/);

    await page.getByLabel('Título o código contiene').fill('impresora');
    await page.getByRole('button', { name: 'Filtrar' }).click();
    await expect(page.getByText('No hay artículos que coincidan con los filtros.')).toBeVisible();

    await page.getByRole('link', { name: 'Limpiar' }).click();
    await expect(filas(page)).toHaveCount(3);
  });

  test('crear un artículo lo deja activo y no verificado, con el código en mayúsculas', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/articulos/nuevo');
    await rellenarMinimos(page);
    await page.getByRole('button', { name: 'Crear artículo' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Wifi sin conexión' })).toBeVisible();
    await expect(page.getByText('Artículo creado')).toBeVisible();
    await expect(page.locator('dd', { hasText: 'KB-WIFI-01' })).toBeVisible();
    await expect(page.locator('dd .badge', { hasText: /^Activo$/ })).toBeVisible();
    await expect(page.locator('dd .badge', { hasText: 'No verificado' })).toBeVisible();
  });

  test('campos obligatorios vacíos muestran errores por campo', async ({ page }) => {
    const api = await instalarApi(page);
    await page.goto('/#/articulos/nuevo');
    await page.getByRole('button', { name: 'Crear artículo' }).click();
    for (const msg of ['El código es obligatorio', 'El título es obligatorio', 'La categoría es obligatoria', 'El problema es obligatorio', 'La solución es obligatoria']) {
      await expect(page.getByText(msg).first()).toBeVisible();
    }
    await expect(page.getByLabel(/^Código/)).toBeFocused();
    expect(api.llamadas.filter((l) => l.metodo === 'POST')).toHaveLength(0);
  });

  test('límites de longitud: código ≤ 50 y título ≤ 200', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/articulos/nuevo');
    await rellenarMinimos(page, 'k'.repeat(51));
    await page.getByLabel(/^Título/).fill('t'.repeat(201));
    await page.getByRole('button', { name: 'Crear artículo' }).click();
    await expect(page.getByText('Máximo 50 caracteres').first()).toBeVisible();
    await expect(page.getByText('Máximo 200 caracteres').first()).toBeVisible();
  });

  test('un código duplicado muestra el mensaje junto al campo y conserva lo escrito', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarArticulo({ codigo: 'KB-WIFI-01' });
    await page.goto('/#/articulos/nuevo');
    await rellenarMinimos(page);
    await page.getByLabel(/^Síntomas/).fill('Se conserva este texto');
    await page.getByRole('button', { name: 'Crear artículo' }).click();
    await expect(page.locator('.campo__error', { hasText: "Ya existe un artículo con el código 'KB-WIFI-01'" })).toBeVisible();
    await expect(page.getByLabel(/^Código/)).toBeFocused();
    await expect(page.getByLabel(/^Título/)).toHaveValue('Wifi sin conexión');
    await expect(page.getByLabel(/^Síntomas/)).toHaveValue('Se conserva este texto');
  });

  test('en edición el código es de solo lectura y se puede marcar como verificado', async ({ page }) => {
    const api = await instalarApi(page);
    const a = api.sembrarArticulo({ codigo: 'KB-EDIT', titulo: 'Original' });
    await page.goto(`/#/articulos/${a.id}/editar`);
    await expect(page.getByLabel(/^Código/)).toHaveAttribute('readonly', '');
    await expect(page.getByLabel(/^Código/)).toHaveValue('KB-EDIT');
    await page.getByLabel(/^Título/).fill('Título nuevo');
    await page.getByLabel('Verificado').check();
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Título nuevo' })).toBeVisible();
    await expect(page.locator('dd .badge', { hasText: /^Verificado$/ })).toBeVisible();

    await page.getByRole('link', { name: 'Editar' }).click();
    await page.getByLabel('Verificado').uncheck();
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.locator('dd .badge', { hasText: 'No verificado' })).toBeVisible();
  });

  test('activar y desactivar actualiza de inmediato y repetir no da error', async ({ page }) => {
    const api = await instalarApi(page);
    const a = api.sembrarArticulo({ titulo: 'Alternar' });
    await page.goto(`/#/articulos/${a.id}`);
    await page.getByRole('button', { name: 'Desactivar' }).click();
    await expect(page.locator('dd .badge', { hasText: 'Inactivo' })).toBeVisible();
    await expect(page.getByText('Artículo desactivado')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Activar' })).toBeVisible();
    // Repetir la operación desde otra pestaña/sesión es idempotente en el servidor
    a.active = false;
    await page.getByRole('button', { name: 'Activar' }).click();
    await expect(page.locator('dd .badge', { hasText: /^Activo$/ })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('textos largos completos en el detalle y recortados en el listado', async ({ page }) => {
    const api = await instalarApi(page);
    const largo = 'palabra '.repeat(60).trim();
    const a = api.sembrarArticulo({ titulo: largo, solucion: `${largo}\nsegunda línea` });
    await page.goto('/#/articulos');
    const enlace = filas(page).first().getByRole('link');
    expect((await enlace.textContent()).length).toBeLessThanOrEqual(80);
    expect(await enlace.textContent()).toMatch(/…$/);
    await page.goto(`/#/articulos/${a.id}`);
    await expect(page.locator('dd', { hasText: 'segunda línea' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(largo);
  });

  test('artículo inexistente muestra mensaje y enlace al listado', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/articulos/9999');
    await expect(page.getByText('Artículo no encontrado: 9999')).toBeVisible();
    await page.getByRole('link', { name: 'Volver al listado' }).last().click();
    await expect(page).toHaveURL(/#\/articulos$/);
  });
});
