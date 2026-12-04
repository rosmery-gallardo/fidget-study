import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Accesibilidad: axe-core revisa automáticamente las reglas de WCAG 2.2 AA
// (contraste, nombres de botones, etiquetas, estructura...) en cada pantalla
// y con cada combinación de ajustes. Lo que axe no puede ver (teclado, foco,
// tamaño de los botones, zoom) se comprueba a mano en las pruebas de abajo.

const ETIQUETAS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function revisar(page, contexto) {
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS_WCAG).analyze();
  const fallos = r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) → ${v.nodes[0]?.target}`);
  expect(fallos, contexto).toEqual([]);
}

async function ajustar(page, ajustes) {
  await page.evaluate((a) => {
    localStorage.setItem('fidget-study-v1', JSON.stringify({ tarjetas: {}, ajustes: a }));
  }, ajustes);
  await page.reload();
  await expect(page.locator('h1')).toBeVisible();
}

const COMBINACIONES = {
  'claro': { tema: 'claro' },
  'oscuro': { tema: 'oscuro' },
  'alto contraste claro': { tema: 'claro', contraste: true },
  'alto contraste oscuro': { tema: 'oscuro', contraste: true },
  'letra muy grande y espaciado amplio': { tema: 'claro', letra: 'muy-grande', espaciado: true },
};

for (const [nombre, ajustes] of Object.entries(COMBINACIONES)) {
  test.describe(`WCAG 2.2 AA · ${nombre}`, () => {
    test.beforeEach(async ({ page }) => { await page.goto('/'); await ajustar(page, ajustes); });

    test('inicio, practicar, ajustes, subir y escuchar', async ({ page }) => {
      await revisar(page, 'inicio');
      await page.click('nav [data-valor=practicar]');
      await revisar(page, 'practicar');
      await page.click('nav [data-valor=inicio]');
      await page.click('[data-accion=ir][data-valor=ajustes]');
      await revisar(page, 'ajustes');
      await page.click('[data-accion=abrir-subir]');
      await revisar(page, 'subir');
      await page.click('nav [data-valor=practicar]');
      await page.click('[data-accion=abrir-escuchar]');
      await revisar(page, 'escuchar');
    });

    test('lección antes y después de responder, acierto y fallo, y celebración', async ({ page }) => {
      await page.click('[data-accion=leccion][data-valor="0"]');
      await revisar(page, 'lección sin responder');
      const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
      await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
      await revisar(page, 'lección con fallo');
      await page.click('[data-accion=siguiente]');
      const q2 = await page.evaluate(() => __fidget.ctx.sesion.cola[1].q);
      await page.click(`[data-accion=responder][data-valor="${q2.correcta}"]`);
      await revisar(page, 'lección con acierto');
      await page.evaluate(() => { const s = __fidget.ctx.sesion; s.cola = s.cola.slice(0, s.indice + 1); });
      await page.click('[data-accion=siguiente]');
      await revisar(page, 'celebración');
    });

    test('temas, progreso y simulacro', async ({ page }) => {
      await page.click('nav [data-valor=temas]');
      await revisar(page, 'lista de temas');
      await page.click('nav [data-valor=progreso]');
      await revisar(page, 'progreso');
      await page.click('nav [data-valor=practicar]');
      await page.click('[data-accion=abrir-simulacro]');
      await revisar(page, 'elegir simulacro');
      await page.click('[data-accion=simulacro-corto]');
      await page.click('[data-accion=sim-marcar][data-valor="1"]');
      await revisar(page, 'simulacro con respuesta marcada');
      await page.click('[data-accion=sim-terminar]');
      await page.click('[data-accion=sim-terminar]');
      await revisar(page, 'resultado del simulacro');
    });

    test('prueba escrita: lista y los 4 niveles', async ({ page }) => {
      await page.click('nav [data-valor=practicar]');
      await page.click('[data-accion=prueba-escrita]');
      await revisar(page, 'lista de supuestos');
      await page.click('[data-accion=caso-recomendado]');
      await revisar(page, 'nivel ver');
      await page.click('[data-accion=caso-porque]');
      await revisar(page, 'nivel ver con el porqué');
      await page.evaluate(() => { __fidget.ctx.estado.supuestos['sp-ayudas/a'] = { nivel: 3, faltan: [], completados: 0, tarjeta: null }; });
      for (const nivel of ['1', '2', '3']) {
        await page.click('[data-accion=salir-caso]');
        await page.click(`[data-accion=caso][data-valor="sp-ayudas/a|${nivel}"]`);
        await revisar(page, `nivel ${nivel}`);
      }
      await page.click('[data-accion=caso-comparar]');
      await revisar(page, 'resolver comparando');
      for (const b of await page.locator('[data-accion=caso-nota][data-valor$="|2"]').all()) await b.click();
      for (const c of ['analisis', 'sistematica', 'expresion']) await page.click(`[data-accion=caso-criterio][data-valor="${c}|2"]`);
      await revisar(page, 'criterios del tribunal');
      await page.click('[data-accion=caso-terminar]');
      await revisar(page, 'fin del apartado');
    });
  });
}

test.describe('Teclado, foco y lectores de pantalla', () => {
  test('se puede hacer una pregunta entera solo con el teclado', async ({ page }) => {
    await page.goto('/');
    const leccion = page.locator('[data-accion=leccion][data-valor="0"]');
    await leccion.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.pregunta p')).toBeFocused();
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    for (let i = 0; i <= q.correcta + 3; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate((c) => document.activeElement?.dataset.valor === String(c) && document.activeElement?.dataset.accion === 'responder', q.correcta)) break;
    }
    await page.keyboard.press('Enter');
    await expect(page.locator('.panel h2')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-accion=siguiente]')).toBeFocused();
  });

  test('el resultado se anuncia al lector de pantalla', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
    await expect(page.locator('#anuncios')).toHaveText(/Correcto/);
  });

  test('el error no se indica solo con color: lleva icono y texto oculto', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
    await expect(page.locator('.opcion-fallada svg')).toHaveCount(1);
    await expect(page.locator('.opcion-fallada')).toContainText('(tu respuesta)');
    await expect(page.locator('.opcion-correcta')).toContainText('(correcta)');
  });

  test('el foco del teclado siempre se ve', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText(/Hola/);
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveCount(1);
    const contorno = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    expect(contorno).not.toBe('none');
  });

  test('la página está en español', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});

test.describe('Movilidad, visión y movimiento', () => {
  test('todos los botones miden al menos 44 × 44 px (fáciles de tocar)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    for (const pantalla of ['inicio', 'leccion']) {
      if (pantalla === 'leccion') await page.click('[data-accion=leccion][data-valor="0"]');
      const pequenos = await page.evaluate(() => [...document.querySelectorAll('button, a, label.interruptor')]
        .map((b) => [b.dataset.accion || b.textContent.trim().slice(0, 20), b.getBoundingClientRect()])
        .filter(([, r]) => r.width > 0 && (r.width < 44 || r.height < 44)).map(([n]) => n));
      expect(pequenos, pantalla).toEqual([]);
    }
  });

  test('con la letra al 200 % en 320 px nada se sale de la pantalla (WCAG 1.4.4 y 1.4.10)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    for (const p of ['inicio', 'ajustes', 'practicar']) {
      if (p === 'ajustes') await page.click('[data-accion=ir][data-valor=ajustes]');
      if (p === 'practicar') await page.click('nav [data-valor=practicar]');
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0);
    }
  });

  test('con "Animaciones" desactivado no se mueve nada', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto('/');
    await ajustar(page, { animaciones: false });
    const anim = await page.locator('.nodo-actual').evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe('none');
    await ctx.close();
  });

  test('con el modo de alto contraste del sistema (forced-colors) los botones tienen borde', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/');
    const borde = await page.locator('.accion-siguiente').evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(borde).toBe('solid');
  });

  test('los ajustes se aplican y se recuerdan al volver', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=ir][data-valor=ajustes]');
    await page.check('input[value=muy-grande]');
    await page.check('[data-ajuste=contraste]');
    await page.fill('#nombre', 'Ana');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-letra', 'muy-grande');
    await expect(page.locator('html')).toHaveAttribute('data-contraste', 'alto');
    await expect(page.locator('h1')).toHaveText('Hola, Ana');
  });

  test('el día difícil baja la meta sin pedir explicaciones', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=ir][data-valor=ajustes]');
    await page.click('[data-accion=dia-dificil]');
    await expect(page.locator('[data-accion=dia-dificil]')).toHaveAttribute('aria-pressed', 'true');
    await page.click('nav [data-valor=inicio]');
    await expect(page.locator('.meta-fila')).toContainText('día difícil');
    await expect(page.locator('.meta-fila')).toContainText('/ 20 XP');
  });
});
