import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

test.describe('Historia 4: navegación y experiencia', () => {
  test('el menú principal lleva a cada sección e indica la actual', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/');
    await expect(page).toHaveURL(/#\/incidentes$/);
    const nav = page.getByRole('navigation', { name: 'Principal' });
    await expect(nav.getByRole('link', { name: 'Incidentes' })).toHaveAttribute('aria-current', 'page');

    await nav.getByRole('link', { name: 'Artículos' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Artículos técnicos' })).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Artículos' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Incidentes' })).not.toHaveAttribute('aria-current', 'page');

    await nav.getByRole('link', { name: 'Categorías' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Categorías' })).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Categorías' })).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveTitle(/Categorías/);
  });

  test('muestra un indicador de carga y deshabilita el filtro mientras consulta', async ({ page }) => {
    await instalarApi(page, { latenciaMs: 600 });
    await page.goto('/#/incidentes');
    await expect(page.getByText('Cargando incidentes…')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filtrar' })).toBeDisabled();
    await expect(page.getByText('No hay incidentes que coincidan con los filtros.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filtrar' })).toBeEnabled();
  });

  test('una lista vacía se distingue de un error', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/articulos');
    await expect(page.getByText('No hay artículos que coincidan con los filtros.')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('sin conexión: mensaje claro, reintento y recuperación', async ({ page }) => {
    const api = await instalarApi(page, { fallo: 'red' });
    api.sembrarIncidente({ titulo: 'Disponible al volver' });
    await page.goto('/#/incidentes');
    await expect(page.getByRole('alert').filter({ hasText: 'No se pudo conectar con el servidor' })).toBeVisible();
    api.fallo = null;
    await page.getByRole('button', { name: 'Reintentar conexión' }).click();
    await expect(page.getByRole('link', { name: 'Disponible al volver' })).toBeVisible();
  });

  test('sin conexión al guardar conserva lo escrito y permite reintentar', async ({ page }) => {
    const api = await instalarApi(page);
    await page.goto('/#/incidentes/nuevo');
    await page.getByLabel(/^Título/).fill('No se pierde');
    await page.getByLabel(/^Categoría/).selectOption('1');
    await page.getByLabel(/^Prioridad/).selectOption('MEDIA');
    await page.getByLabel(/^Descripción/).fill('Texto importante');
    api.fallo = 'red';
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Tus datos se conservaron' })).toBeVisible();
    await expect(page.getByLabel(/^Título/)).toHaveValue('No se pierde');
    await expect(page.getByLabel(/^Descripción/)).toHaveValue('Texto importante');
    await expect(page.getByRole('button', { name: 'Crear incidente' })).toBeEnabled();
    api.fallo = null;
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'No se pierde' })).toBeVisible();
  });

  test('un error 500 muestra un mensaje genérico sin detalles internos', async ({ page }) => {
    await instalarApi(page, { fallo: 500 });
    await page.goto('/#/incidentes');
    const alerta = page.getByRole('alert');
    await expect(alerta).toContainText('Error del servidor. Inténtalo de nuevo.');
    await expect(alerta).not.toContainText('Detalle interno secreto');
  });

  test('una ruta desconocida muestra "no encontrado"', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/no-existe/nada');
    await expect(page.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
    await page.getByRole('link', { name: 'Ir a incidentes' }).click();
    await expect(page).toHaveURL(/#\/incidentes$/);
  });

  test('página fuera de rango vuelve a la primera', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarIncidente({ titulo: 'Único' });
    await page.goto('/#/incidentes?page=7');
    await expect(page.getByRole('link', { name: 'Único' })).toBeVisible();
    await expect(page).not.toHaveURL(/page=7/);
  });

  test('el botón atrás recupera el filtro anterior', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarIncidente({ titulo: 'Alta uno', prioridad: 'ALTA' });
    api.sembrarIncidente({ titulo: 'Baja uno', prioridad: 'BAJA' });
    await page.goto('/#/incidentes');
    await page.getByLabel('Prioridad', { exact: true }).selectOption('ALTA');
    await page.getByRole('button', { name: 'Filtrar' }).click();
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.goBack();
    await expect(page.locator('tbody tr')).toHaveCount(2);
    await expect(page.getByLabel('Prioridad', { exact: true })).toHaveValue('');
  });

  test.describe('móvil 360 px', () => {
    test.use({ viewport: { width: 360, height: 740 } });

    const sinDesbordamiento = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

    test('sin desplazamiento horizontal y con tablas como tarjetas', async ({ page }) => {
      const api = await instalarApi(page);
      api.sembrarIncidente({ titulo: 'Un título bastante largo para comprobar el ajuste en pantallas estrechas sin romper el diseño' });
      api.sembrarArticulo({ titulo: 'Artículo con título largo '.repeat(4), codigo: 'KB-LARGO-CODIGO-DE-PRUEBA-0001' });
      for (const ruta of ['/#/incidentes', '/#/incidentes/nuevo', '/#/articulos', '/#/articulos/nuevo', '/#/categorias', '/#/categorias/nueva']) {
        await page.goto(ruta);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForLoadState('networkidle');
        expect(await sinDesbordamiento(page), `desborda en ${ruta}`).toBe(true);
      }
      await page.goto('/#/incidentes');
      // La cabecera se oculta visualmente (1×1 px recortado) pero sigue disponible para lectores de pantalla
      const cabecera = await page.locator('thead').boundingBox();
      expect(cabecera.width).toBeLessThanOrEqual(1);
      expect(cabecera.height).toBeLessThanOrEqual(1);
      await expect(page.locator('tbody td').first()).toHaveCSS('display', 'block');
    });

    test('el menú se pliega, se opera con teclado y se cierra al elegir', async ({ page }) => {
      await instalarApi(page);
      await page.goto('/#/incidentes');
      await expect(page.getByRole('heading', { level: 1, name: 'Incidentes' })).toBeVisible();
      const boton = page.getByRole('button', { name: 'Menú' });
      const nav = page.getByRole('navigation', { name: 'Principal' });
      await expect(nav).toBeHidden();
      await boton.focus();
      await page.keyboard.press('Enter');
      await expect(boton).toHaveAttribute('aria-expanded', 'true');
      await expect(nav).toBeVisible();
      await nav.getByRole('link', { name: 'Artículos' }).click();
      await expect(boton).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
      await expect(page.getByRole('heading', { level: 1, name: 'Artículos técnicos' })).toBeVisible();
    });

    test('los controles táctiles miden al menos 44 px', async ({ page }) => {
      await instalarApi(page);
      await page.goto('/#/incidentes');
      for (const nombre of ['Filtrar', 'Nuevo incidente']) {
        const caja = await page.getByRole(nombre === 'Filtrar' ? 'button' : 'link', { name: nombre }).boundingBox();
        expect(caja.height).toBeGreaterThanOrEqual(44);
      }
    });
  });

  test('el modal atrapa el foco y Esc lo cierra devolviendo el foco', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/categorias');
    const origen = page.getByRole('button', { name: 'Eliminar Software' });
    await origen.focus();
    await page.keyboard.press('Enter');
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByRole('button', { name: 'Cancelar' })).toBeFocused();
    for (let n = 0; n < 5; n++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialogo).toHaveCount(0);
    await expect(origen).toBeFocused();
  });

  test('el foco visible es evidente al navegar con teclado', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes');
    await expect(page.getByRole('heading', { level: 1, name: 'Incidentes' })).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab'); // primer enlace del menú
    const estilo = await page.evaluate(() => {
      const e = getComputedStyle(document.activeElement);
      return { estilo: e.outlineStyle, ancho: Number.parseFloat(e.outlineWidth) };
    });
    expect(estilo.estilo).not.toBe('none');
    expect(estilo.ancho).toBeGreaterThanOrEqual(2);
  });

  test('en la carga inicial el primer Tab llega al enlace "Saltar al contenido"', async ({ page }) => {
    await instalarApi(page, { latenciaMs: 300 });
    await page.goto('/#/incidentes');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
  });

  test('"Saltar al contenido" mueve el foco al contenido sin cambiar la ruta', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/articulos');
    await expect(page.getByRole('heading', { level: 1, name: 'Artículos técnicos' })).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('#app')).toBeFocused();
    await expect(page).toHaveURL(/#\/articulos$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Artículos técnicos' })).toBeVisible();
  });

  test('al navegar entre secciones el foco pasa al título de la nueva vista', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes');
    await expect(page.getByRole('heading', { level: 1, name: 'Incidentes' })).toBeVisible();
    await page.getByRole('link', { name: 'Nuevo incidente' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Nuevo incidente' })).toBeFocused();
  });
});
