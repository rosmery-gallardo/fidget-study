import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const formas = ['visc', 'vius', 'viu', 'vivim', 'viviu', 'viuen'];
const LECCIONES = {
  app: 'fidget-idiomas',
  verbos: [['viure', 'vivir', formas, 'vivo'], ['moure', 'mover', ['moc', 'mous', 'mou', 'movem', 'moveu', 'mouen'], 'movo']],
  banco: [],
  lecciones: [{ id: 'l1', n: 'Viure i moure', s: 'Dos verbos', semana: true, p: ['Jo ___ aquí.', ['visc', 'vivo'], 'Acaba en -c.'], r: 'Regla.', t: ['viure', 'moure'], d: 'viure', it: ['viure:0', 'viure:1', 'moure:0', 'moure:3'] }],
  temas: [['Del B1 al B2', 'Base', [['t1', 'Subjuntivo', 'a', 'B 101', 'b', 'c', 'd']]]],
  cienciaNota: 'Nota.', ciencia: [['Espaciar', 'dato', 'aquí', 'Fuente', 'https://example.org/']],
};
const cargar = async (page) => {
  await page.goto('/idiomas/index.html');
  await page.locator('[data-ir=copia]').click();
  await page.setInputFiles('#lecciones', { name: 'lecciones.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(LECCIONES)) });
  await expect(page.locator('[role=status] .posit')).toContainText('cargadas');
  await page.locator('#volver').click();
};
const sinFallos = async (page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('h1').count()).toBe(1);
};

test('la pestaña Idiomas solo aparece en el móvil que la ha abierto', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-accion="siguiente-paso"]').waitFor();
  await expect(page.locator('.espacios')).toHaveCount(0);
  await page.goto('/idiomas/index.html');
  await page.getByRole('link', { name: 'Oposición' }).click();
  await expect(page.locator('.espacios a')).toHaveCount(2);
});

for (const tema of ['light', 'dark']) {
  test(`una lección entera, accesible y a 320 px (${tema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await page.setViewportSize({ width: 320, height: 720 });
    await cargar(page);
    await sinFallos(page);
    await page.locator('[data-ir=principal]').click();
    await sinFallos(page);
    await page.locator('.opts button').first().click();
    await page.locator('#seguir').click();
    await sinFallos(page);
    await page.locator('#seguir').click();
    await page.locator('.decir button').first().click();
    await sinFallos(page);
    await page.locator('#seguir').click();
    for (let i = 0; i < 12 && !(await page.locator('#frase').count()); i++) {
      if (await page.locator('#respuesta').count()) { await page.fill('#respuesta', i === 2 ? 'moc' : 'xx'); if (i === 2) await sinFallos(page); await page.locator('#comprobar').click(); } else await page.locator('.opts [data-i="0"]').click();
      await sinFallos(page);
      await page.locator('#seguir').click();
    }
    await page.fill('#frase', 'Jo visc aquí');
    await page.locator('#seguir').click();
    await expect(page.locator('h1')).toContainText('Parada completada');
    await sinFallos(page);
    await page.reload();
    await expect(page.locator('.done')).toHaveCount(1);
    for (const ir of ['semana', 'ciencia', 'copia', 'vocabulario']) {
      await page.locator(`[data-ir=${ir}]`).click();
      await sinFallos(page);
      await page.locator('#volver').click();
    }
  });
}

test('pegar una clase crea tarjetas, vocabulario y una parada', async ({ page }) => {
  await cargar(page);
  await page.locator('[data-ir=clase]').click();
  await page.fill('#texto', 'Poder: puc, pots, pot, podem, podeu, poden\nMigdiada: siesta\nllegir, servir, conduir');
  await expect(page.locator('[data-n]')).toHaveCount(5);
  await sinFallos(page);
  await page.locator('#crear').click();
  await expect(page.locator('h1')).toContainText('Clase del');
  await page.locator('#salir').click();
  await expect(page.locator('.map details').first()).toContainText('7 tarjetas');
  await page.locator('[data-ir=vocabulario]').click();
  await expect(page.locator('.entrada')).toHaveCount(5);
  await page.locator('[data-es]').first().fill('leer');
  await page.locator('[data-es]').first().blur();
  await expect(page.locator('[data-crear]')).toHaveCount(1);
  await sinFallos(page);
});

test('un texto con HTML se muestra como texto', async ({ page }) => {
  await cargar(page);
  await page.locator('[data-ir=clase]').click();
  await page.fill('#texto', '<img src=x onerror=alert(1)>: hola');
  await expect(page.locator('#hallado')).toContainText('<img src');
  await expect(page.locator('#hallado img')).toHaveCount(0);
});
