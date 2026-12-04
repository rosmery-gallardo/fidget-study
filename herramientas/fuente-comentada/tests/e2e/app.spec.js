import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ORIGEN = 'http://localhost:4173';

function vigilar(page) {
  const errores = [];
  const externas = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(ORIGEN) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) externas.push(r.url()); });
  return { errores, externas };
}

async function responderLeccion(page) {
  while (await page.locator('.pregunta').count()) {
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[__fidget.ctx.sesion.indice].q);
    if (q.tipo === 'test') await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
    else { await page.click('[data-accion=revelar]'); await page.click('[data-accion=autoevaluar][data-valor="1"]'); }
    await page.click('[data-accion=siguiente]');
  }
}

// Subir está dentro de Ajustes, que se abre con el engranaje del inicio.
async function abrirSubir(page) {
  await page.click('nav [data-valor=inicio]');
  await page.click('[data-accion=ir][data-valor=ajustes]');
  await page.click('[data-accion=abrir-subir]');
}

test.describe('Funciona de principio a fin', () => {
  test('carga el inicio sin errores', async ({ page }) => {
    const v = vigilar(page);
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Hola');
    await expect(page.locator('.unidad')).toContainText('Constitución Española');
    expect(v.errores).toEqual([]);
  });

  test('una lección completa suma XP, racha y marca la lección como hecha', async ({ page }) => {
    const v = vigilar(page);
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await responderLeccion(page);
    await expect(page.locator('.celebracion h1')).toHaveText('¡Lección completada!');
    await expect(page.locator('.estadistica').first()).toContainText('+110');
    await page.click('[data-accion=ir][data-valor=inicio]');
    await expect(page.locator('.chip-racha')).toContainText('1 día');
    await expect(page.locator('.pip-hecho')).toHaveCount(1);
    expect(v.errores).toEqual([]);
  });

  test('una respuesta fallada aparece en "Practicar errores"', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
    await expect(page.locator('.panel-mal')).toBeVisible();
    await page.click('[data-accion=salir]');
    await expect(page.locator('.accion-siguiente')).toContainText('Lección 1');
    await page.click('nav [data-valor=practicar]');
    await expect(page.locator('.accion-errores')).toContainText('1 pregunta que fallaste');
  });

  test('el progreso sigue ahí al recargar', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=una]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    if (q.tipo === 'test') await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
    else { await page.click('[data-accion=revelar]'); await page.click('[data-accion=autoevaluar][data-valor="1"]'); }
    await page.reload();
    await expect(page.locator('.chip-xp')).toHaveText('10 XP');
  });

  test('la espiral se llena con el tiempo y gira al tocarla', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await page.evaluate(() => { __fidget.ctx.sesion.inicio = Date.now() - 5 * 60 * 1000; });
    await page.waitForTimeout(1200);
    await expect(page.locator('#anillo')).toHaveAttribute('stroke-dashoffset', '0.0');
    await expect(page.locator('.aviso-tiempo')).toBeVisible();
    await page.click('[data-accion=girar]');
    await expect(page.locator('#giro')).toHaveAttribute('style', /rotate\(720deg\)/);
  });
});

test.describe('Prueba escrita', () => {
  test('recorre los 4 niveles de un apartado y lo programa para repasar', async ({ page }) => {
    const { errores } = vigilar(page);
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=prueba-escrita]');
    await expect(page.locator('h1')).toHaveText('Prueba escrita');

    await page.click('[data-accion=caso-recomendado]');
    await expect(page.locator('h1')).toContainText('Ver');
    while (await page.locator('[data-accion=caso-porque], [data-accion=caso-paso]').count()) {
      await page.locator('[data-accion=caso-porque], [data-accion=caso-paso]').first().click();
    }
    await page.click('[data-accion=caso-terminar]');
    await expect(page.locator('h1')).toHaveText('¡Apartado trabajado!');

    await page.click('[data-accion=ir][data-valor=supuestos]');
    await page.click('[data-accion=caso][data-valor="sp-ayudas/a|1"]');
    const orden = await page.evaluate(() => __fidget.ctx.caso.orden);
    for (let destino = 0; destino < orden.length; destino++) {
      let pos = await page.evaluate((d) => __fidget.ctx.caso.orden.indexOf(d), destino);
      while (pos > destino) { await page.click(`[data-accion=caso-mover][data-valor="${pos}|-1"]`); pos--; }
    }
    await page.click('[data-accion=caso-comprobar]');
    await expect(page.locator('.panel h2')).toHaveText('¡Orden perfecto!');
    await page.click('[data-accion=caso-terminar]');

    await page.click('[data-accion=ir][data-valor=supuestos]');
    await page.click('[data-accion=caso][data-valor="sp-ayudas/a|2"]');
    await page.fill('textarea[data-escrito]', 'Mi respuesta');
    await page.click('[data-accion=caso-comparar]');
    await expect(page.locator('.escrito')).toContainText('Mi respuesta');
    await page.click('[data-accion=caso-nota][data-valor$="|0"]');
    await page.click('[data-accion=caso-terminar]');
    await expect(page.locator('.celebracion')).toContainText('volverá en el repaso');

    await page.click('[data-accion=ir][data-valor=supuestos]');
    await expect(page.locator('.pildora-repaso')).toHaveCount(1);
    const nivel = await page.evaluate(() => JSON.parse(localStorage.getItem('fidget-study-v1')).supuestos['sp-ayudas/a'].nivel);
    expect(nivel).toBe(2);
    expect(errores).toEqual([]);
  });

  test('se puede ordenar solo con el teclado y el foco sigue al paso', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('fidget-study-v1', JSON.stringify({ tarjetas: {}, supuestos: { 'sp-ayudas/a': { nivel: 1, faltan: [], completados: 0, tarjeta: null } } })));
    await page.reload();
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=prueba-escrita]');
    await page.click('[data-accion=caso][data-valor="sp-ayudas/a|1"]');
    await page.focus('[data-accion=caso-mover][data-valor="1|-1"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-accion=caso-mover][data-valor="0|1"]')).toBeFocused();
  });

  test('en un móvil pequeño los supuestos no se salen de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=prueba-escrita]');
    await page.click('[data-accion=caso-recomendado]');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('Simulacro, temas y progreso', () => {
  test('un simulacro corto se corrige con la penalización y queda en el progreso', async ({ page }) => {
    const { errores } = vigilar(page);
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=abrir-simulacro]');
    await page.click('[data-accion=simulacro-corto]');
    const q = await page.evaluate(() => __fidget.ctx.sim.cola[0].q);
    await page.click(`[data-accion=sim-marcar][data-valor="${q.correcta}"]`);
    await page.click('[data-accion=sim-ir][data-valor="1"]');
    const q2 = await page.evaluate(() => __fidget.ctx.sim.cola[1].q);
    await page.click(`[data-accion=sim-marcar][data-valor="${(q2.correcta + 1) % 4}"]`);
    await page.click('[data-accion=sim-terminar]');
    await expect(page.locator('.panel [role=status]')).toContainText('Toca otra vez');
    await page.click('[data-accion=sim-terminar]');
    await expect(page.locator('.nota-grande')).toContainText('1,33 / 50');
    await page.click('[data-accion=salir-simulacro]');
    await page.click('nav [data-valor=progreso]');
    await expect(page.locator('main, #app')).toContainText('1,33 / 50');
    expect(errores).toEqual([]);
  });

  test('elegir un tema desde la lista ordenada lo pone en el inicio', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=temas]');
    await expect(page.locator('h2.seccion').first()).toContainText('Bloque I');
    await page.locator('[data-accion=elegir-unidad]', { hasText: 'IV.8' }).click();
    await expect(page.locator('.unidad')).toContainText('IV.8 · Redes locales');
  });

  test('se pueden subir varios archivos a la vez', async ({ page }) => {
    await page.goto('/');
    await abrirSubir(page);
    const f = (n, t) => { const p = path.join(os.tmpdir(), n); fs.writeFileSync(p, t); return p; };
    const tema = (n) => JSON.stringify({ meta: { nombre: `Tema ${n}` }, preguntas: [{ tipo: 'tarjeta', pregunta: '¿Hola?', respuesta: 'Hola' }] });
    await page.setInputFiles('#archivo', [f('uno.json', tema(1)), f('dos.json', tema(2))]);
    await expect(page.locator('[role=status]').first()).toContainText('2 temas añadidos');
  });
});

test.describe('Barra, Practicar y Ajustes', () => {
  test('la barra es Inicio · Temas · Practicar · Progreso', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('nav button')).toHaveText(['Inicio', 'Temas', 'Practicar', 'Progreso']);
  });

  test('«Tu siguiente paso» abre la lección que toca', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=siguiente-paso]');
    expect(await page.evaluate(() => [__fidget.ctx.sesion.tipo, __fidget.ctx.sesion.leccion])).toEqual(['leccion', 0]);
  });

  test('desde Ajustes se llega a Subir y se vuelve a Ajustes', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=ir][data-valor=ajustes]');
    await expect(page.locator('[data-accion=exportar]')).toBeVisible();
    await page.click('[data-accion=abrir-subir]');
    await expect(page.locator('h1')).toHaveText('Añadir contenido');
    await page.click('.titulo-pantalla [data-valor=ajustes]');
    await expect(page.locator('h1')).toHaveText('Ajustes');
  });

  test('el simulacro enseña los minutos y avisa a mitad de tiempo y al final', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=abrir-simulacro]');
    await page.click('[data-accion=simulacro-completo]');
    await expect(page.locator('#minutos-restantes')).toHaveText('Quedan 90 minutos');
    await page.evaluate(() => { __fidget.ctx.sim.inicio = Date.now() - 46 * 60 * 1000; });
    await expect(page.locator('.aviso-tiempo')).toContainText('mitad del tiempo');
    await page.evaluate(() => { __fidget.ctx.sim.inicio = Date.now() - 81 * 60 * 1000; });
    await expect(page.locator('.aviso-tiempo')).toContainText('Quedan 9 minutos');
    await expect(page.locator('#minutos-restantes')).toHaveText('Quedan 9 minutos');
  });
});

test.describe('Subir contenido', () => {
  const temporal = (nombre, texto) => { const f = path.join(os.tmpdir(), nombre); fs.writeFileSync(f, texto); return f; };

  test('un JSON con una coma de más muestra un error claro', async ({ page }) => {
    await page.goto('/');
    await abrirSubir(page);
    await page.setInputFiles('#archivo', temporal('malo.json', '{"meta":{"nombre":"x"},"preguntas":[1,]}'));
    await expect(page.locator('.errores-lista')).toContainText('coma de más');
  });

  test('un CSV correcto crea un tema nuevo', async ({ page }) => {
    await page.goto('/');
    await abrirSubir(page);
    await page.setInputFiles('#archivo', temporal('mates.csv', 'pregunta;A;B;C;D;correcta;explicacion;truco\n¿2+2?;3;4;5;6;B;Suma;\n'));
    await page.click('[data-accion=crear-unidad]');
    await expect(page.locator('.unidad')).toContainText('mates');
  });
});

test.describe('Seguridad y privacidad', () => {
  test('no hace ninguna petición a otras webs', async ({ page }) => {
    const v = vigilar(page);
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await responderLeccion(page);
    await page.click('[data-accion=ir][data-valor=inicio]');
    await abrirSubir(page);
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=abrir-escuchar]');
    expect(v.externas).toEqual([]);
  });

  test('una pregunta con código malicioso no se ejecuta', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { window.__atacado = false; });
    const ataque = '<img src=x onerror="window.__atacado=true">';
    const archivo = path.join(os.tmpdir(), 'ataque.json');
    fs.writeFileSync(archivo, JSON.stringify({ meta: { nombre: ataque }, preguntas: [{ tipo: 'test', pregunta: ataque, opciones: [ataque, 'b'], correcta: 'A', explicacion: ataque }] }));
    await abrirSubir(page);
    await page.setInputFiles('#archivo', archivo);
    await page.click('[data-accion=crear-unidad]');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await page.click('[data-accion=responder][data-valor="0"]');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__atacado)).toBe(false);
    await expect(page.locator('.pregunta p')).toHaveText(ataque);
  });

  test('funciona sin internet después de la primera visita', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('h1')).toContainText('Hola');
    await context.setOffline(false);
  });
});

test.describe('Responsive', () => {
  for (const [ancho, alto, nombre] of [[320, 568, 'móvil pequeño'], [390, 844, 'móvil'], [768, 1024, 'tablet'], [1280, 800, 'ordenador']]) {
    test(`${nombre} (${ancho} px): nada se sale de la pantalla y Continuar se ve`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto('/');
      const desborde = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(await desborde()).toBeLessThanOrEqual(0);
      await page.click('[data-accion=leccion][data-valor="0"]');
      const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
      await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
      expect(await desborde()).toBeLessThanOrEqual(0);
      await expect(page.locator('[data-accion=siguiente]')).toBeInViewport();
    });
  }

  test('en ordenador el inicio usa dos columnas', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const estado = await page.locator('.zona-estado').boundingBox();
    const camino = await page.locator('.zona-camino').boundingBox();
    expect(camino.x).toBeGreaterThan(estado.x + estado.width - 1);
  });

  test('en ordenador la columna izquierda se queda arriba al bajar por el mapa (sin hueco)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, 500));
    const estado = await page.locator('.zona-estado').boundingBox();
    expect(estado.y).toBeGreaterThanOrEqual(0);
    expect(estado.y).toBeLessThan(100);
  });
});

test.describe('Accesibilidad básica', () => {
  test('todos los botones tienen un nombre que se puede leer', async ({ page }) => {
    await page.goto('/');
    for (const pantalla of ['inicio', 'leccion']) {
      if (pantalla === 'leccion') await page.click('[data-accion=leccion][data-valor="0"]');
      const sinNombre = await page.evaluate(() => [...document.querySelectorAll('button')]
        .filter((b) => !(b.textContent.trim() || b.getAttribute('aria-label'))).length);
      expect(sinNombre).toBe(0);
    }
  });
});
