import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { instalarApi } from './helpers/api-simulada.js';

const filas = (page) => page.locator('tbody tr');

test.describe('Historia 3: categorías', () => {
  test('lista nombre y descripción de cada categoría', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/categorias');
    await expect(page.getByRole('heading', { level: 1, name: 'Categorías' })).toBeVisible();
    await expect(filas(page)).toHaveCount(4);
    await expect(filas(page).filter({ hasText: 'Conectividad' })).toContainText('Red e internet');
  });

  test('crear y editar con nombre válido se refleja en la lista', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/categorias/nueva');
    await page.getByLabel(/^Nombre/).fill('Seguridad');
    await page.getByLabel('Descripción').fill('Incidentes de seguridad');
    await page.getByRole('button', { name: 'Crear categoría' }).click();
    await expect(page.getByText('Categoría creada')).toBeVisible();
    await expect(filas(page).filter({ hasText: 'Seguridad' })).toBeVisible();

    await page.getByRole('link', { name: 'Editar Seguridad' }).click();
    await expect(page.getByLabel(/^Nombre/)).toHaveValue('Seguridad');
    await page.getByLabel(/^Nombre/).fill('Seguridad TI');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(filas(page).filter({ hasText: 'Seguridad TI' })).toBeVisible();
  });

  test('nombre duplicado muestra un mensaje claro junto al campo', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/categorias/nueva');
    await page.getByLabel(/^Nombre/).fill('software');
    await page.getByRole('button', { name: 'Crear categoría' }).click();
    await expect(page.locator('.campo__error', { hasText: "Ya existe una categoría con el nombre 'software'" })).toBeVisible();
    await expect(page.getByLabel(/^Nombre/)).toBeFocused();
  });

  test('validación: nombre vacío o de más de 100 caracteres y descripción de más de 500', async ({ page }) => {
    const api = await instalarApi(page);
    await page.goto('/#/categorias/nueva');
    await page.getByRole('button', { name: 'Crear categoría' }).click();
    await expect(page.getByText('El nombre es obligatorio').first()).toBeVisible();
    await page.getByLabel(/^Nombre/).fill('n'.repeat(101));
    await page.getByLabel('Descripción').fill('d'.repeat(501));
    await page.getByRole('button', { name: 'Crear categoría' }).click();
    await expect(page.getByText('Máximo 100 caracteres').first()).toBeVisible();
    await expect(page.getByText('Máximo 500 caracteres').first()).toBeVisible();
    expect(api.llamadas.filter((l) => l.metodo === 'POST')).toHaveLength(0);
  });

  test('eliminar una categoría sin uso pide confirmación; cancelar con Esc la conserva', async ({ page }) => {
    const api = await instalarApi(page);
    await page.goto('/#/categorias');
    await page.getByRole('button', { name: 'Eliminar Hardware' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Eliminar categoría' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toContainText('Hardware');
    await page.keyboard.press('Escape');
    await expect(dialogo).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Eliminar Hardware' })).toBeFocused();
    expect(api.llamadas.filter((l) => l.metodo === 'DELETE')).toHaveLength(0);

    await page.getByRole('button', { name: 'Eliminar Hardware' }).click();
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(page.getByText('Categoría «Hardware» eliminada')).toBeVisible();
    await expect(filas(page)).toHaveCount(3);
  });

  test('eliminar una categoría en uso muestra el motivo y la conserva', async ({ page }) => {
    const api = await instalarApi(page);
    api.sembrarIncidente({ categoriaId: 2 });
    await page.goto('/#/categorias');
    await page.getByRole('button', { name: 'Eliminar Hardware' }).click();
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'está en uso' })).toBeVisible();
    await expect(filas(page)).toHaveCount(4);
  });

  test('categoría inexistente al editar muestra mensaje y enlace', async ({ page }) => {
    await instalarApi(page);
    await page.goto('/#/categorias/999/editar');
    await expect(page.getByText('Categoría no encontrada: 999')).toBeVisible();
  });

  test('accesibilidad: lista, formulario y modal sin violaciones críticas ni serias', async ({ page }) => {
    await instalarApi(page);
    const revisar = async () => {
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(r.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id)).toEqual([]);
    };
    await page.goto('/#/categorias');
    await expect(filas(page)).toHaveCount(4);
    await revisar();
    await page.getByRole('button', { name: 'Eliminar Hardware' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await revisar();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab'); // el foco no sale del diálogo
    expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true);
    await page.keyboard.press('Escape');
    await page.goto('/#/categorias/nueva');
    await expect(page.getByLabel(/^Nombre/)).toBeVisible();
    await revisar();
  });
});
