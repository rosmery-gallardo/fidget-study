import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx } from '../js/estado.js';
import { crearSimulacro } from '../js/simulacro.js';
import { siguientePaso } from '../js/siguiente-paso.js';
import { leccionesDe, unidadActiva } from '../js/temas.js';
import { pantallas } from '../js/pantallas/index.js';

// Pruebas de la estructura nueva: la barra Inicio · Temas · Practicar ·
// Progreso, el botón «Tu siguiente paso» y el simulacro con el tiempo de las
// bases (90 minutos).

describe('Tu siguiente paso', () => {
  test('sin nada hecho, toca la primera lección del tema', () => {
    reiniciar();
    assert.deepEqual({ tipo: siguientePaso().tipo, valor: siguientePaso().valor }, { tipo: 'leccion', valor: 0 });
  });

  test('si hay repaso pendiente, el repaso va antes que la lección', () => {
    reiniciar();
    const q = unidadActiva().preguntas[0];
    ctx.estado.tarjetas[q.id] = { due: new Date(Date.now() - 1000).toISOString() };
    assert.equal(siguientePaso().tipo, 'repaso');
  });

  test('con el tema terminado, tocan los errores y, si no hay, un simulacro corto', () => {
    reiniciar();
    const u = unidadActiva();
    ctx.estado.unidadActiva = u.id;
    ctx.estado.hechas[u.id] = leccionesDe(u).map((_, i) => i);
    ctx.estado.errores = [u.preguntas[0].id];
    assert.equal(siguientePaso().tipo, 'errores');
    ctx.estado.errores = [];
    assert.equal(siguientePaso().tipo, 'simulacro');
  });
});

describe('Barra y pantallas', () => {
  test('la barra es Inicio · Temas · Practicar · Progreso, sin Subir ni Ajustes', () => {
    reiniciar();
    const html = pantallas.inicio();
    const barra = html.slice(html.indexOf('<nav'));
    const destinos = [...barra.matchAll(/data-valor="([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(destinos, ['inicio', 'temas', 'practicar', 'progreso']);
  });

  test('el inicio tiene «Tu siguiente paso» y el engranaje de Ajustes, pero no la lista de atajos', () => {
    reiniciar();
    const html = pantallas.inicio();
    assert.match(html, /data-accion="siguiente-paso"/);
    assert.match(html, /data-accion="ir" data-valor="ajustes"/);
    assert.doesNotMatch(html, /data-accion="abrir-simulacro"/);
  });

  test('Practicar tiene todos los atajos de estudio', () => {
    reiniciar();
    const html = pantallas.practicar();
    for (const accion of ['una', 'abrir-ventanilla', 'abrir-escuchar', 'abrir-simulacro', 'prueba-escrita']) {
      assert.match(html, new RegExp(`data-accion="${accion}"`), accion);
    }
  });

  test('Ajustes tiene Subir y la copia de seguridad', () => {
    reiniciar();
    const html = pantallas.ajustes();
    assert.match(html, /data-accion="abrir-subir"/);
    assert.match(html, /data-accion="exportar"/);
    assert.match(html, /for="restaurar"/);
  });

  test('Subir vuelve a Ajustes', () => {
    reiniciar();
    assert.match(pantallas.subir(), /data-accion="ir" data-valor="ajustes"/);
  });

  test('la prueba escrita recuerda las reglas del examen', () => {
    reiniciar();
    assert.match(pantallas.supuestos(), /reglas-examen/);
  });
});

describe('Simulacro con el tiempo de las bases', () => {
  test('el simulacro completo dura 90 minutos', () => {
    reiniciar();
    crearSimulacro('completo', () => 0.3);
    assert.equal(ctx.sim.minutos, 90);
    assert.equal(CONFIG.minutosSimulacro, 90);
  });

  test('el simulacro enseña los minutos que quedan', () => {
    reiniciar();
    crearSimulacro('completo', () => 0.3);
    ctx.vista = { pantalla: 'simulacro' };
    assert.match(pantallas.simulacro(), /id="minutos-restantes">Quedan 90 minutos/);
  });
});
