import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { leerArchivo, reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx } from '../js/estado.js';
import { procesar } from '../js/importar.js';
import {
  NIVELES, NOTA, comprobarOrden, crearCaso, mover, nivelSiguiente, ocultosPara,
  pendientesSupuestos, progresoDe, recomendado, terminarCaso, todosLosApartados,
} from '../js/supuestos.js';
import { pantallas } from '../js/pantallas/index.js';

// Pruebas de la prueba escrita: el formato del archivo, los 4 niveles y sus
// pantallas. K es el apartado A del supuesto de ejemplo.
const K = 'sp-ayudas/a';
const ordenar = () => { ctx.caso.orden.sort((a, b) => a - b); };
const marcarTodo = (nota) => { for (const i of ctx.caso.ap.pasos.keys()) ctx.caso.evaluacion[i] = nota; };

// Que el archivo de ejemplo se lea y que los errores se expliquen.
describe('Supuestos: formato del archivo', () => {
  test('el archivo de ejemplo se lee sin errores y no se mezcla con los temas de test', () => {
    const r = procesar(leerArchivo('preguntas/supuestos.json'), 'supuestos.json');
    assert.equal(r.errores, undefined);
    assert.equal(r.unidad.supuestos.length, 2);
    reiniciar();
    assert.ok(ctx.unidades.every((u) => u.preguntas.length > 0));
    assert.equal(todosLosApartados().length, 5);
  });

  test('explica en lenguaje claro lo que falta', () => {
    const malo = { meta: { nombre: 'x' }, supuestos: [{ id: 's', apartados: [{ pregunta: '¿?', pasos: [{ etiqueta: 'a', texto: 't' }] }] }] };
    const r = procesar(JSON.stringify(malo), 'x.json');
    assert.ok(r.errores.some((e) => e.includes('"titulo"')));
    assert.ok(r.errores.some((e) => e.includes('"enunciado"')));
    assert.ok(r.errores.some((e) => e.includes('entre 3 y 8 "pasos"')));
  });

  test('ids repetidos de supuestos se detectan', () => {
    const paso = { etiqueta: 'e', texto: 't' };
    const sp = { id: 'x', titulo: 't', enunciado: 'e', apartados: [{ pregunta: 'p', pasos: [paso, paso, paso] }] };
    const r = procesar(JSON.stringify({ meta: { nombre: 'n' }, supuestos: [sp, sp] }), 'n.json');
    assert.ok(r.errores.some((e) => e.includes('repetido')));
  });
});

// Que cada nivel se desbloquee solo cuando toca y que lo pendiente vuelva.
describe('Supuestos: los 4 niveles', () => {
  test('se empieza en Ver y los niveles se desbloquean en orden', () => {
    reiniciar();
    assert.equal(nivelSiguiente(K), 0);
    crearCaso(K);
    assert.equal(ctx.caso.nivel, 'ver');
    terminarCaso();
    assert.equal(progresoDe(K).nivel, 1);
    assert.equal(NIVELES[nivelSiguiente(K)], 'ordenar');
  });

  test('Ordenar: los pasos empiezan desordenados y se pueden mover', () => {
    reiniciar();
    crearCaso(K, 'ordenar', () => 0);
    assert.ok(ctx.caso.orden.some((v, i) => v !== i));
    assert.equal(mover(0, -1), false);
    const antes = [...ctx.caso.orden];
    assert.equal(mover(0, 1), true);
    assert.deepEqual(ctx.caso.orden, [antes[1], antes[0], ...antes.slice(2)]);
  });

  test('Ordenar: acertar desbloquea Completar; ver la solución no', () => {
    reiniciar();
    crearCaso(K, 'ordenar');
    ordenar();
    assert.equal(comprobarOrden(), true);
    terminarCaso();
    assert.equal(progresoDe(K).nivel, 2);

    reiniciar();
    crearCaso(K, 'ordenar');
    ordenar();
    ctx.caso.ordenVisto = true;
    terminarCaso();
    assert.equal(progresoDe(K).nivel, 0);
  });

  test('Completar: cada vez se ocultan más pasos, empezando por el final', () => {
    assert.deepEqual(ocultosPara(5, 0), [4]);
    assert.deepEqual(ocultosPara(5, 1), [3, 4]);
    assert.deepEqual(ocultosPara(5, 9), [1, 2, 3, 4]);
  });

  test('Completar: lo marcado como "me faltó" queda pendiente de repaso', () => {
    reiniciar();
    crearCaso(K, 'completar');
    const hueco = ctx.caso.ocultos[0];
    ctx.caso.evaluacion[hueco] = NOTA.falta;
    const r = terminarCaso();
    assert.deepEqual(progresoDe(K).faltan, [hueco]);
    assert.equal(r.faltan, 1);
    assert.equal(pendientesSupuestos()[0].clave, K);
    assert.equal(recomendado().clave, K);
  });

  test('Resolver: todo bien programa el repaso espaciado y no deja pendientes', () => {
    reiniciar();
    crearCaso(K, 'resolver');
    assert.equal(ctx.caso.minutos, 10);
    marcarTodo(NOTA.bien);
    const xpAntes = ctx.estado.xp;
    const r = terminarCaso();
    const p = progresoDe(K);
    assert.equal(p.nivel, NIVELES.length);
    assert.deepEqual(p.faltan, []);
    assert.ok(new Date(p.tarjeta.due).getTime() > Date.now());
    assert.equal(r.xp, CONFIG.xpSupuesto + ctx.caso.ap.pasos.length * CONFIG.xpPaso);
    assert.equal(ctx.estado.xp, xpAntes + r.xp);
  });

  test('el recomendado intercala supuestos: primero el apartado A de cada caso', () => {
    reiniciar();
    crearCaso(K, 'ver');
    terminarCaso();
    assert.equal(recomendado().clave, 'sp-ransomware/a');
  });

  test('el progreso se guarda en el móvil y sobrevive a recargar', () => {
    const { almacen } = reiniciar();
    crearCaso(K, 'ver');
    terminarCaso();
    reiniciar(almacen);
    assert.equal(progresoDe(K).nivel, 1);
  });
});

// Seguridad y accesibilidad de lo que se dibuja.
describe('Supuestos: pantallas', () => {
  test('lo que escribes se muestra escapado (sin inyectar HTML)', () => {
    reiniciar();
    crearCaso(K, 'resolver');
    ctx.caso.escrito.todo = '<img src=x onerror=alert(1)>';
    ctx.caso.comparando = true;
    ctx.vista = { pantalla: 'caso' };
    const html = pantallas.caso();
    assert.ok(!html.includes('<img src=x'));
    assert.ok(html.includes('&lt;img'));
  });

  test('Terminar está desactivado hasta marcar todos los puntos', () => {
    reiniciar();
    crearCaso(K, 'resolver');
    ctx.caso.comparando = true;
    ctx.vista = { pantalla: 'caso' };
    assert.match(pantallas.caso(), /data-accion="caso-terminar" disabled/);
    marcarTodo(NOTA.medias);
    assert.match(pantallas.caso(), /data-accion="caso-terminar" disabled/, 'faltan los criterios del tribunal');
    Object.assign(ctx.caso.criterios, { analisis: NOTA.bien, sistematica: NOTA.bien, expresion: NOTA.medias });
    assert.doesNotMatch(pantallas.caso(), /data-accion="caso-terminar" disabled/);
  });

  test('las flechas tienen nombre accesible y no se puede salir de la lista', () => {
    reiniciar();
    crearCaso(K, 'ordenar');
    ctx.vista = { pantalla: 'caso' };
    const html = pantallas.caso();
    assert.match(html, /aria-label="Subir «/);
    assert.match(html, /data-valor="0\|-1"[^>]*disabled/);
  });
});
