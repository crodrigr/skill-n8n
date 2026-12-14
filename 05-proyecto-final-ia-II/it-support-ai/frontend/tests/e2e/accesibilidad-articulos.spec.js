import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

async function sinViolaciones(page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const graves = resultado.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
  expect(graves.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.describe('Accesibilidad: artículos', () => {
  test('listado, formulario y detalle sin violaciones críticas ni serias', async ({ page }) => {
    const api = await instalarApi(page);
    const a = api.sembrarArticulo({ titulo: 'Accesible', verified: true });
    await page.goto('/#/articulos');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await sinViolaciones(page);
    await page.goto('/#/articulos/nuevo');
    await expect(page.getByLabel(/^Código/)).toBeVisible();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Crear artículo' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Revisa el formulario' })).toBeVisible();
    await sinViolaciones(page);
    await page.goto(`/#/articulos/${a.id}/editar`);
    await expect(page.getByLabel('Verificado')).toBeVisible();
    await sinViolaciones(page);
    await page.goto(`/#/articulos/${a.id}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Accesible' })).toBeVisible();
    await sinViolaciones(page);
  });

  test('activar/desactivar y filtros operables con teclado', async ({ page }) => {
    const api = await instalarApi(page);
    const a = api.sembrarArticulo({ titulo: 'Teclado' });
    await page.goto(`/#/articulos/${a.id}`);
    const boton = page.getByRole('button', { name: 'Desactivar' });
    await boton.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('dd .badge', { hasText: 'Inactivo' })).toBeVisible();

    await page.goto('/#/articulos');
    await page.getByLabel('Título o código contiene').focus();
    await page.keyboard.type('tecla');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/q=tecla/);
  });
});
