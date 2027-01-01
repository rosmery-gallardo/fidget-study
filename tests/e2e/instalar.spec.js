import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ANDROID = 'Mozilla/5.0 (Linux; Android 16; RMX5200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 EdgA/140.0.0.0';
const boton = (page) => page.locator('[data-accion="instalar"]');

test('si el navegador lo permite, el botón abre su ventana de instalar y luego desaparece', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-accion="siguiente-paso"]').waitFor();
  await expect(boton(page)).toHaveCount(0);
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = async () => { window.pedida = true; };
    dispatchEvent(e);
  });
  await boton(page).click();
  expect(await page.evaluate(() => window.pedida)).toBe(true);
  await page.evaluate(() => dispatchEvent(new Event('appinstalled')));
  await expect(boton(page)).toHaveCount(0);
});

test.describe('en un móvil sin ese aviso', () => {
  test.use({ userAgent: ANDROID, viewport: { width: 320, height: 700 } });
  test('el botón explica cómo instalarla desde el menú', async ({ page }) => {
    await page.goto('/');
    await boton(page).click();
    await expect(page.locator('.pasos-instalar')).toContainText('Añadir al teléfono');
    await expect(page.locator('.pasos-instalar strong')).toBeFocused();
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: '/tmp/instalar.png' });
    await page.locator('[data-valor="ajustes"]').click();
    await expect(boton(page)).toHaveCount(1);
  });
});
