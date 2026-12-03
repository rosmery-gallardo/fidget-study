import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx } from '../js/estado.js';
import { gruposDeTemas } from '../js/organizacion.js';
import { diasHasta, marcarHito, planSemana, recordatorioICS } from '../js/plan.js';
import { DIA_MS, fecha } from '../js/utilidades.js';
import { temasFlojos } from '../js/progreso.js';
import { crearSesion } from '../js/sesion.js';
import { leccionesDe } from '../js/temas.js';
import { corregir, crearSimulacro, marcar, notaDe, irA } from '../js/simulacro.js';
import { importarTextos } from '../js/subir-varios.js';
import { NOTA, crearCaso, notaEstimada } from '../js/supuestos.js';
import { pantallas } from '../js/pantallas/index.js';

// Pruebas de lo añadido para preparar el examen: orden de los temas, subir
// varios archivos, simulacro con penalización, progreso y nota estimada.
const examen = (anio, turno) => JSON.stringify({
  meta: { nombre: `Examen ${anio} ${turno}`, grupo: 'examen', anio, turno },
  preguntas: [{ id: `e${anio}${turno}-1`, tipo: 'test', pregunta: '¿2+2?', opciones: ['3', '4', '5', '6'], correcta: 'B', explicacion: 'Suma.' }],
});

describe('Temas ordenados por prioridad y por año', () => {
  test('el temario va por bloques en orden de prioridad: I, IV, III, II', () => {
    reiniciar();
    const bloques = gruposDeTemas().filter((g) => g.tipo === 'bloque').map((g) => g.bloque);
    assert.deepEqual(bloques, ['I', 'IV', 'III', 'II']);
    const iv = gruposDeTemas().find((g) => g.bloque === 'IV').unidades.map((u) => u.meta.tema);
    assert.deepEqual(iv, [...iv].sort((a, b) => a - b));
    assert.equal(ctx.unidades[0].meta.nombre, 'Constitución Española');
  });

  test('los exámenes van del más reciente al más antiguo, y libre antes que promoción interna', () => {
    reiniciar();
    importarTextos([examen(2019, 'libre'), examen(2024, 'promocion'), examen(2024, 'libre'), examen(2022, 'libre')].map((texto, i) => ({ texto, nombre: `e${i}.json` })));
    const ex = gruposDeTemas().find((g) => g.tipo === 'examenes').unidades.map((u) => `${u.meta.anio}${u.meta.turno}`);
    assert.deepEqual(ex, ['2024libre', '2024promocion', '2022libre', '2019libre']);
  });

  test('se pueden subir varios archivos a la vez y los que fallan se explican', () => {
    reiniciar();
    const r = importarTextos([{ texto: examen(2024, 'libre'), nombre: 'a.json' }, { texto: '{"meta":{"nombre":"x"},"preguntas":[1,]}', nombre: 'malo.json' }]);
    assert.equal(r.anadidos.length, 1);
    assert.equal(r.errores[0].archivo, 'malo.json');
    assert.ok(ctx.estado.importadas.some((u) => u.meta.nombre === 'Examen 2024 libre'));
  });
});

describe('Simulacro con penalización', () => {
  test('la nota sigue la fórmula del examen: aciertos − fallos/3 sobre 50', () => {
    assert.deepEqual(notaDe(60, 30, 100), { neta: 50, nota: 25 });
    assert.equal(notaDe(10, 90, 100).nota, 0);
    assert.equal(notaDe(100, 0, 100).nota, CONFIG.notaMaxima);
  });

  test('el simulacro completo tiene 100 preguntas de test y el corto 25', () => {
    reiniciar();
    crearSimulacro('completo', () => 0.3);
    assert.equal(ctx.sim.cola.length, CONFIG.preguntasSimulacro);
    assert.ok(ctx.sim.cola.every(({ q }) => q.tipo === 'test'));
    crearSimulacro('corto');
    assert.equal(ctx.sim.cola.length, CONFIG.preguntasSimulacroCorto);
    assert.equal(ctx.sim.minutos, CONFIG.minutosSimulacroCorto);
  });

  test('corregir cuenta aciertos, fallos y blancos, guarda el resultado y manda los fallos a practicar', () => {
    reiniciar();
    crearSimulacro('corto');
    const [q0, q1] = [ctx.sim.cola[0].q, ctx.sim.cola[1].q];
    marcar(q0.correcta);
    irA(1); marcar((q1.correcta + 1) % 4);
    irA(2); marcar('blanco');
    const r = corregir();
    assert.equal(r.aciertos, 1);
    assert.equal(r.fallos, 1);
    assert.equal(r.blancos, CONFIG.preguntasSimulacroCorto - 2);
    assert.ok(ctx.estado.errores.includes(q1.id));
    assert.equal(ctx.estado.simulacros.at(-1).nota, r.nota);
  });

  test('tocar otra vez la misma opción la desmarca', () => {
    reiniciar();
    crearSimulacro('corto');
    marcar(2); marcar(2);
    assert.equal(ctx.sim.respuestas[0], null);
  });
});

describe('Progreso por tema', () => {
  test('los temas con más fallos salen primero para repasar', () => {
    reiniciar();
    const tema = ctx.unidades.find((u) => u.meta.bloque === 'IV');
    for (const q of tema.preguntas.slice(0, 6)) ctx.estado.tarjetas[q.id] = { due: new Date().toISOString() };
    ctx.estado.errores.push(...tema.preguntas.slice(0, 4).map((q) => q.id));
    assert.equal(temasFlojos()[0].unidad.id, tema.id);
    assert.ok(crearSesion('erroresTema', tema.id));
    assert.ok(ctx.sesion.cola.every(({ unidadId }) => unidadId === tema.id));
  });
});

describe('Nota estimada del supuesto con los criterios del tribunal', () => {
  test('todo bien da 50 y técnica a medias con criterios bien da 35', () => {
    reiniciar();
    crearCaso('sp-ayudas/a', 'resolver');
    ctx.caso.ap.pasos.forEach((_, i) => { ctx.caso.evaluacion[i] = NOTA.bien; });
    Object.assign(ctx.caso.criterios, { analisis: NOTA.bien, sistematica: NOTA.bien, expresion: NOTA.bien });
    assert.equal(notaEstimada(), 50);
    ctx.caso.ap.pasos.forEach((_, i) => { ctx.caso.evaluacion[i] = NOTA.medias; });
    assert.equal(notaEstimada(), 35);
  });
});

describe('Pantallas nuevas', () => {
  test('temas, simulacro y progreso tienen un único h1 y se dibujan sin errores', () => {
    reiniciar();
    for (const p of ['temas', 'simulacro', 'progreso']) {
      ctx.vista = { pantalla: p };
      assert.equal((pantallas[p]().match(/<h1[\s>]/g) || []).length, 1, p);
    }
    crearSimulacro('corto');
    ctx.vista = { pantalla: 'simulacro' };
    assert.match(pantallas.simulacro(), /data-accion="sim-marcar" data-valor="blanco"/);
    corregir();
    assert.match(pantallas.simulacro(), /celebracion/);
  });

  test('los archivos de exámenes del INAP no están en el repositorio', () => {
    const nombres = fs.readdirSync(new URL('../preguntas/', import.meta.url));
    assert.ok(nombres.every((n) => !/examen-gsi|oficiales/.test(n)));
  });
});

describe('Plan hasta el examen, hitos y recordatorio', () => {
  test('cuenta los días que faltan y reparte los temas sin dominar por semanas', () => {
    reiniciar();
    const hoy = new Date(2027, 0, 1, 9);
    assert.equal(diasHasta('2027-01-15', hoy), 14);
    assert.equal(diasHasta('', hoy), null);
    assert.equal(planSemana(hoy), null);
    ctx.estado.ajustes.fechaExamen = '2027-01-15';
    const plan = planSemana(hoy);
    assert.equal(plan.semanas, 2);
    assert.equal(plan.porSemana, Math.ceil(plan.pendientes / 2));
    assert.equal(plan.temas[0].meta.bloque, 'I');
  });

  test('cada hito de racha se celebra una sola vez', () => {
    reiniciar();
    [0, 1, 2].forEach((n) => { ctx.estado.dias[fecha(new Date(Date.now() - n * DIA_MS))] = { preguntas: 10, xp: 0 }; });
    assert.equal(marcarHito(), 3);
    assert.equal(marcarHito(), null);
  });

  test('el recordatorio es un evento diario válido para el calendario', () => {
    const ics = recordatorioICS('08:55', 'https://ejemplo.test/', new Date(2027, 0, 1));
    assert.match(ics, /DTSTART:20270101T085500/);
    assert.match(ics, /DTEND:20270101T090500/);
    assert.match(ics, /RRULE:FREQ=DAILY/);
    assert.match(ics, /BEGIN:VALARM/);
    assert.ok(ics.split('\r\n').length > 10);
  });
});

describe('Mapa del temario y cofres', () => {
  test('al terminar un tema la gata pasa al siguiente con lecciones pendientes', async () => {
    const { avanzarTema } = await import('../js/juego.js');
    reiniciar();
    const [primero, segundo] = ctx.unidades;
    assert.equal(avanzarTema(primero), false);
    ctx.estado.hechas[primero.id] = leccionesDe(primero).map((_, i) => i);
    assert.equal(avanzarTema(primero), true);
    assert.equal(ctx.estado.unidadActiva, segundo.id);
  });

  test('cada 3 lecciones nuevas se gana un comodín', async () => {
    const { contarLeccion, faltanParaCofre } = await import('../js/juego.js');
    reiniciar();
    assert.deepEqual([contarLeccion(), contarLeccion(), faltanParaCofre(), contarLeccion()], [false, false, 1, true]);
    assert.equal(ctx.estado.comodines, 1);
  });
});

describe('El mapa solo enseña el temario', () => {
  test('los exámenes subidos no cuentan como paradas del mapa', async () => {
    const { unidadesDelMapa } = await import('../js/organizacion.js');
    reiniciar();
    const antes = unidadesDelMapa().length;
    importarTextos([{ texto: examen(2024, 'libre'), nombre: 'e.json' }]);
    assert.equal(unidadesDelMapa().length, antes);
    assert.ok(unidadesDelMapa().every((u) => u.meta.bloque));
  });
});
