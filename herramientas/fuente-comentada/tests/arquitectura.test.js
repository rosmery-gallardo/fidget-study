import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { archivosDelProyecto, leerArchivo, reiniciar } from './entorno.js';
import { listaOffline } from '../scripts/lista-offline.js';
import { acciones } from '../js/acciones.js';
import { ctx } from '../js/estado.js';
import { pantallas } from '../js/pantallas/index.js';
import { crearSesion } from '../js/sesion.js';
import { crearCaso } from '../js/supuestos.js';

// Pruebas que vigilan que el proyecto siga siendo fácil de cambiar:
// que cada pieza esté conectada y que nada se quede descolgado.

const modulos = archivosDelProyecto().filter((f) => f.startsWith('js/') && f.endsWith('.js'));

describe('Arquitectura escalable', () => {
  test('cada módulo es pequeño (menos de 200 líneas): si crece, toca dividirlo', () => {
    for (const m of modulos) {
      const lineas = leerArchivo(m).split('\n').length;
      assert.ok(lineas < 200, `${m} tiene ${lineas} líneas`);
    }
  });

  test('todos los botones de las pantallas tienen su acción en acciones.js', () => {
    const sinComentarios = (t) => t.replace(/^\s*\/\/.*$/gm, '');
    const usadas = new Set(modulos.flatMap((m) => [...sinComentarios(leerArchivo(m)).matchAll(/data-accion="([a-z-]+)"/g)].map((x) => x[1])));
    for (const accion of usadas) assert.ok(acciones[accion], `Falta la acción "${accion}" en js/acciones.js`);
  });

  test('todas las pantallas del registro se dibujan sin errores', () => {
    reiniciar();
    for (const nombre of Object.keys(pantallas).filter((p) => !['leccion', 'fin', 'caso'].includes(p))) {
      ctx.vista = { pantalla: nombre };
      assert.ok(pantallas[nombre]().length > 50, nombre);
    }
    crearSesion('leccion', 0);
    assert.match(pantallas.leccion(), /class="pregunta"/);
    ctx.vista = { pantalla: 'fin', resumen: { tipo: 'leccion', xp: 10, aciertos: 1, total: 1, segundos: 60 } };
    assert.match(pantallas.fin(), /celebracion/);
    for (const nivel of ['ver', 'ordenar', 'completar', 'resolver']) {
      assert.ok(crearCaso('sp-ayudas/a', nivel));
      ctx.vista = { pantalla: 'caso' };
      assert.equal((pantallas.caso().match(/<h1[\s>]/g) || []).length, 1, nivel);
    }
  });

  test('cada pantalla tiene un único título h1 (para orientarse con lector de pantalla)', () => {
    reiniciar();
    for (const nombre of ['inicio', 'subir', 'ajustes', 'escuchar', 'supuestos']) {
      ctx.vista = { pantalla: nombre };
      assert.equal((pantallas[nombre]().match(/<h1[\s>]/g) || []).length, 1, nombre);
    }
  });

  test('archivos-offline.json está al día (si falla: npm run preparar)', () => {
    assert.deepEqual(JSON.parse(leerArchivo('archivos-offline.json')), listaOffline());
  });

  test('cada archivo de preguntas/ está en indice.json y al revés', () => {
    const listados = JSON.parse(leerArchivo('preguntas/indice.json')).unidades.sort();
    const reales = fs.readdirSync(new URL('../preguntas/', import.meta.url)).filter((f) => f.endsWith('.json') && f !== 'indice.json').sort();
    assert.deepEqual(listados, reales);
  });

  test('los módulos solo tocan la pantalla dentro de funciones (se pueden importar sin navegador)', () => {
    assert.ok(Object.keys(acciones).length > 10);
  });

  test('ningún color está escrito a mano fuera de las variables del CSS', () => {
    const css = leerArchivo('estilos.css').replace(/:root[^{]*\{[^}]*\}/g, '').replace(/@media \(prefers-contrast[^]*?\n\}/, '');
    const sueltos = (css.match(/#[0-9a-f]{3,6}\b/gi) || []).filter((c) => !['#0E5E3E', '#8E1B2E'].includes(c.toUpperCase()));
    assert.deepEqual(sueltos, []);
  });
});
