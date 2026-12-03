import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { leerArchivo, reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx, diaDeHoy, iniciarEstado, normalizar, restaurar } from '../js/estado.js';
import { LETRAS, procesar } from '../js/importar.js';
import { calcularRacha, metaHoy } from '../js/racha.js';
import { avanzar, crearSesion, preguntaActual, registrar, siguienteRecomendada } from '../js/sesion.js';
import { aprendido, leccionesDe } from '../js/temas.js';
import { DIA_MS, esc, fecha, plural } from '../js/utilidades.js';

describe('Utilidades', () => {
  test('esc() convierte los caracteres peligrosos de HTML', () => {
    assert.equal(esc(`<b>"Hola" & 'adiós'</b>`), '&lt;b&gt;&quot;Hola&quot; &amp; &#39;adiós&#39;&lt;/b&gt;');
    assert.equal(esc(null), '');
  });
  test('fecha() usa la fecha local (a las 00:30 ya es el día nuevo)', () => {
    assert.equal(fecha(new Date(2027, 0, 5, 0, 30)), '2027-01-05');
  });
  test('plural() elige singular o plural', () => {
    assert.equal(plural(1, 'día', 'días'), '1 día');
    assert.equal(plural(3, 'día', 'días'), '3 días');
  });
});

describe('Racha, protector y día difícil', () => {
  const conDias = (dias, preguntas = 10) => {
    reiniciar();
    dias.forEach((n) => { ctx.estado.dias[fecha(new Date(Date.now() - n * DIA_MS))] = { preguntas, xp: 0 }; });
    return calcularRacha();
  };
  test('tres días seguidos con hoy incluido', () => assert.deepEqual(conDias([0, 1, 2]).dias, 3));
  test('hoy aún no cuenta, pero ayer sí: la racha sigue viva', () => {
    const r = conDias([1, 2]);
    assert.equal(r.dias, 2);
    assert.equal(r.hoyCumplido, false);
  });
  test('un día suelto sin estudiar lo salva el protector', () => assert.equal(conDias([0, 2, 3]).dias, 3));
  test('por la mañana también cuenta el primer día del historial', () => {
    reiniciar();
    const manana = new Date(2027, 0, 10, 8, 0);
    [0, 1, 2].forEach((n) => { ctx.estado.dias[fecha(new Date(2027, 0, 10 - n, 20))] = { preguntas: 10, xp: 0 }; });
    assert.equal(calcularRacha(manana).dias, 3);
  });
  test('sin estudiar desde hace días: racha a cero', () => assert.equal(conDias([10]).dias, 0));
  test('con menos del mínimo de preguntas el día no cuenta', () => assert.equal(conDias([0], 9).dias, 0));
  test('en un día difícil la meta baja y bastan 5 preguntas', () => {
    reiniciar();
    const dia = diaDeHoy();
    dia.dificil = true;
    dia.preguntas = CONFIG.minimoDiaDificil;
    assert.equal(metaHoy(), CONFIG.metaXPDiaDificil);
    assert.equal(calcularRacha().hoyCumplido, true);
  });
});

describe('Importar archivos de preguntas', () => {
  const valido = { meta: { nombre: 'Prueba' }, preguntas: [{ id: 'p1', tipo: 'test', pregunta: '¿2+2?', opciones: ['3', '4'], correcta: 'B' }] };
  test('acepta un archivo correcto y convierte la letra en posición', () => {
    const r = procesar(JSON.stringify(valido));
    assert.equal(r.errores, undefined);
    assert.equal(r.unidad.preguntas[0].correcta, 1);
  });
  test('explica una coma de más con su número de línea', () => {
    assert.match(procesar('{\n"meta": {"nombre": "x"},\n"preguntas": [1,]\n}').errores[0], /coma de más en la línea 3/);
  });
  test('avisa de las comillas curvas copiadas de Word', () => assert.match(procesar('{“meta”: 1}').errores[0], /comillas/));
  test('quita la marca invisible BOM del principio', () => assert.equal(procesar('﻿' + JSON.stringify(valido)).errores, undefined));
  test('detecta una respuesta correcta que no existe', () => {
    const malo = structuredClone(valido);
    malo.preguntas[0].correcta = 'D';
    assert.match(procesar(JSON.stringify(malo)).errores.join(' '), /"correcta" debe ser una letra/);
  });
  test('detecta ids repetidos y preguntas sin texto', () => {
    const malo = structuredClone(valido);
    malo.preguntas.push({ id: 'p1', tipo: 'tarjeta', respuesta: 'x' });
    const errores = procesar(JSON.stringify(malo)).errores.join(' ');
    assert.match(errores, /repetido/);
    assert.match(errores, /falta el texto/);
  });
  test('una tarjeta sin respuesta da error', () => {
    assert.match(procesar(JSON.stringify({ meta: { nombre: 'T' }, preguntas: [{ tipo: 'tarjeta', pregunta: '¿?' }] })).errores[0], /necesita "respuesta"/);
  });
  test('lee CSV de Excel con test y tarjetas', () => {
    const r = procesar('pregunta;A;B;C;D;correcta;explicacion;truco\n¿2+2?;3;4;5;6;B;Suma;\n¿Capital?;;;;;;Madrid;\n', 'mates.csv');
    assert.equal(r.unidad.meta.nombre, 'mates');
    assert.equal(r.unidad.preguntas[0].correcta, 1);
    assert.equal(r.unidad.preguntas[1].respuesta, 'Madrid');
  });
  test('acepta el formato en inglés de mamrehn/flashcards', () => {
    const r = procesar(JSON.stringify({ meta: { nombre: 'Deck' }, cards: [{ question: 'Q', options: ['a', 'b'], correct: 0 }] }));
    assert.equal(r.unidad.preguntas[0].correcta, 0);
  });
});

describe('Lecciones, XP y errores', () => {
  test('acertar suma 10 XP y cuenta para hoy', () => {
    reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), true);
    assert.deepEqual([ctx.estado.xp, diaDeHoy().preguntas, ctx.estado.errores.length], [10, 1, 0]);
  });
  test('fallar guarda el error y repite la pregunta al final de la lección', () => {
    reiniciar();
    crearSesion('leccion', 0);
    const q = preguntaActual();
    registrar(q, false);
    assert.deepEqual(ctx.estado.errores, [q.id]);
    assert.equal(ctx.sesion.cola.length, 11);
    assert.equal(ctx.sesion.cola.at(-1).q.id, q.id);
  });
  test('acertar después una pregunta fallada la quita de errores', () => {
    reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), false);
    registrar(preguntaActual(), true);
    assert.equal(ctx.estado.errores.length, 0);
  });
  test('el repaso espaciado programa la pregunta para más adelante', () => {
    reiniciar();
    crearSesion('leccion', 0);
    const q = preguntaActual();
    registrar(q, true);
    assert.ok(new Date(ctx.estado.tarjetas[q.id].due).getTime() > Date.now());
  });
  test('terminar una lección la marca como hecha, suma el bonus y cuenta en "aprendido"', () => {
    reiniciar();
    crearSesion('leccion', 0);
    let resumen = null;
    while (!resumen) { registrar(preguntaActual(), true); resumen = avanzar(); }
    assert.deepEqual(ctx.estado.hechas[ctx.unidades[0].id], [0]);
    assert.equal(ctx.estado.xp, 110);
    assert.equal(resumen.aciertos, 10);
    assert.equal(aprendido(ctx.unidades[0]), 40);
    assert.deepEqual(siguienteRecomendada('leccion'), ['leccion', 1]);
  });
  test('"Practicar errores" no empieza si no hay errores', () => {
    reiniciar();
    assert.equal(crearSesion('errores'), false);
  });
  test('el progreso se guarda y se recupera al volver a abrir la app', () => {
    const { almacen } = reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), true);
    iniciarEstado(almacen);
    assert.equal(ctx.estado.xp, 10);
  });
  test('una copia antigua sin ajustes se convierte al formato actual', () => {
    reiniciar();
    restaurar({ tarjetas: {}, xp: 30 });
    assert.equal(ctx.estado.xp, 30);
    assert.equal(ctx.estado.ajustes.letra, 'normal');
    assert.equal(normalizar(null).version, 2);
    assert.throws(() => restaurar({ hola: 1 }));
  });
  test('el tamaño de las lecciones sale de CONFIG', () => {
    reiniciar();
    assert.deepEqual(leccionesDe(ctx.unidades[0]).map((l) => l.length), [10, 10, 5]);
  });
});

describe('Preguntas incluidas en la app', () => {
  const indice = JSON.parse(leerArchivo('preguntas/indice.json'));
  const vistos = new Set();
  for (const archivo of indice.unidades) {
    test(`${archivo} es válido y no repite ids`, () => {
      const r = procesar(leerArchivo(`preguntas/${archivo}`), archivo);
      assert.equal(r.errores, undefined, (r.errores || []).join('\n'));
      for (const q of r.unidad.preguntas) {
        assert.ok(!vistos.has(q.id), `id repetido entre temas: ${q.id}`);
        vistos.add(q.id);
        if (q.tipo === 'test') {
          assert.equal(new Set(q.opciones).size, q.opciones.length, `${q.id}: opciones repetidas`);
          assert.ok(q.explicacion, `${q.id}: falta la explicación`);
          assert.ok(q.correcta < LETRAS.length);
        }
      }
    });
  }
});
