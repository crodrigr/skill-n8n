import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

const RUTAS = [
  '/#/incidentes', '/#/incidentes/nuevo', '/#/articulos', '/#/articulos/nuevo', '/#/categorias', '/#/categorias/nueva', '/#/no-existe',
];

async function revisar(page, contexto) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const graves = r.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
  expect(graves.map((v) => `${v.id}: ${v.help}`), contexto).toEqual([]);
}

for (const [nombre, viewport] of [['escritorio', { width: 1280, height: 800 }], ['móvil 360 px', { width: 360, height: 740 }]]) {
  test.describe(`axe en ${nombre}`, () => {
    test.use({ viewport });

    test('todas las rutas principales sin violaciones críticas ni serias', async ({ page }) => {
      const api = await instalarApi(page);
      const inc = api.sembrarIncidente({ titulo: 'Para revisar' });
      const art = api.sembrarArticulo({ titulo: 'Artículo para revisar' });
      for (const ruta of [...RUTAS, `/#/incidentes/${inc.id}`, `/#/articulos/${art.id}`]) {
        await page.goto(ruta);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForLoadState('networkidle');
        await revisar(page, ruta);
      }
    });
  });
}

test('los estados y prioridades siempre incluyen texto (no solo color)', async ({ page }) => {
  const api = await instalarApi(page);
  api.sembrarIncidente({ estado: 'RESUELTO', prioridad: 'CRITICA' });
  await page.goto('/#/incidentes');
  const fila = page.locator('tbody tr').first();
  await expect(fila.locator('.badge')).toHaveText(['Crítica', 'Resuelto']);
});

test('el contenido de la página tiene un único h1 y landmarks', async ({ page }) => {
  await instalarApi(page);
  await page.goto('/#/incidentes');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(1);
});
