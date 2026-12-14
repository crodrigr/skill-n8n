import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

async function sinViolaciones(page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const graves = resultado.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
  expect(graves.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.describe('Accesibilidad: incidentes', () => {
  test('listado, formulario y detalle sin violaciones críticas ni serias', async ({ page }) => {
    const api = await instalarApi(page);
    const abierto = api.sembrarIncidente({ titulo: 'Abierto' });
    const cerrado = api.sembrarIncidente({ titulo: 'Cerrado', estado: 'CERRADO', fechaCierre: new Date().toISOString() });

    await page.goto('/#/incidentes');
    await expect(page.locator('tbody tr')).toHaveCount(2);
    await sinViolaciones(page);

    await page.goto('/#/incidentes/nuevo');
    await expect(page.getByLabel(/^Título/)).toBeVisible();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Crear incidente' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Revisa el formulario' })).toBeVisible();
    await sinViolaciones(page);

    await page.goto(`/#/incidentes/${abierto.id}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Abierto' })).toBeVisible();
    await sinViolaciones(page);

    await page.goto(`/#/incidentes/${cerrado.id}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Cerrado' })).toBeVisible();
    await sinViolaciones(page);
  });

  test('flujo completo solo con teclado', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/incidentes/nuevo');
    await expect(page.getByRole('heading', { level: 1, name: 'Nuevo incidente' })).toBeVisible();
    await page.getByLabel(/^Título/).focus();
    await page.keyboard.type('Creado con teclado');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown'); // Categoría
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown'); // Prioridad
    await page.keyboard.press('Tab');
    await page.keyboard.type('Descripción escrita con teclado');
    await page.keyboard.press('Tab'); // botón Crear incidente
    await expect(page.getByRole('button', { name: 'Crear incidente' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Creado con teclado' })).toBeVisible();
    const foco = await page.evaluate(() => document.activeElement?.tagName);
    expect(foco).toBeTruthy();
  });
});
