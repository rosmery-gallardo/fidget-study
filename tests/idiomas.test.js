import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import vm from 'node:vm';
import { leerArchivo } from './entorno.js';
import { anadir } from '../idiomas/js/clase.js';
import { cargar, ctx, iniciar } from '../idiomas/js/estado.js';
import { filas } from '../idiomas/js/archivos.js';
import { interpretar } from '../idiomas/js/interpretar.js';
import { grupos } from '../idiomas/js/linea.js';
import { calificar, corregir, pendientes, tarjeta } from '../idiomas/js/tarjetas.js';

vm.runInThisContext(leerArchivo('vendor/ts-fsrs.umd.js'));
const almacen = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), claves: () => [...m.keys()] }; };
const empezar = () => { const a = almacen(); iniciar(a); return a; };
const modulos = fs.readdirSync(new URL('../idiomas/js/', import.meta.url)).map((f) => `idiomas/js/${f}`);

const LECCIONES = {
  app: 'fidget-idiomas',
  verbos: [['viure', 'vivir', ['visc', 'vius', 'viu', 'vivim', 'viviu', 'viuen'], 'vivo']],
  lecciones: [{ id: 'l1', n: 'Una', s: 'x', semana: true, it: ['viure:0'] }],
};

describe('Idiomas: lo que entiende de una clase', () => {
  test('un verbo con seis formas y una palabra con traducción', () => {
    const r = interpretar("Profe\n21:16\nPoder: puc, pots, pot, podem, podeu, poden\nProfe\n21:27\nMigdiada: siesta\nHola! demà no pot ser la veritat perquè està tot ple");
    assert.deepEqual(r.map((x) => [x.tipo, x.verbo || x.cat]), [['verbo', 'poder'], ['palabra', 'Migdiada']]);
  });

  test('una tabla de conjugación con el tiempo en el título', () => {
    const r = interpretar("Imperfet\n | Cantar | Perdre\nJo | cantava | perdia\nTu | cantaves | perdies\nEll/Ella | cantava | perdia\nNosaltres | cantàvem | perdíem\nVosaltres | cantàveu | perdíeu\nElls/Elles | cantaven | perdien");
    assert.deepEqual(r.map((x) => [x.verbo, x.tiempo, x.formas[3]]), [['cantar', 'imperfet', 'cantàvem'], ['perdre', 'imperfet', 'perdíem']]);
  });

  test('dos tablas seguidas no mezclan el nombre del verbo', () => {
    const tabla = (n, a) => `${n}\n${['Jo', 'Tu', 'Ell', 'Nosaltres', 'Vosaltres', 'Ells'].map((p, i) => `${p} | ${a}${i}`).join('\n')}`;
    assert.deepEqual(interpretar(`${tabla('Llegir', 'l')}\n${tabla('Cantar', 'c')}`).map((x) => x.verbo), ['llegir', 'cantar']);
  });

  test('una lista separada por comas entra sin traducción, y un CSV con ella', () => {
    assert.deepEqual(interpretar('llegir, servir, conduir,').map((x) => x.es), ['', '', '']);
    assert.deepEqual(interpretar('endreçar;ordenar').map((x) => [x.cat, x.es]), [['endreçar', 'ordenar']]);
  });

  test('las columnas de un PDF se separan por la distancia', () => {
    const it = (str, x, y, width) => ({ str, width, transform: [10, 0, 0, 10, x, y] });
    assert.deepEqual(filas([it('corro', 200, 700, 25), it('Jo', 50, 700, 10), it('treballo', 100, 701, 40), it('Títol', 50, 740, 20)]), ['Títol', 'Jo | treballo | corro']);
  });
});

describe('Idiomas: tarjetas y vocabulario', () => {
  test('crear tarjetas añade una parada a la lección de esta semana y no repite', () => {
    empezar();
    const r = interpretar('Moure: moc, mous, mou, movem, moveu, mouen');
    assert.ok(anadir(r, 'Clase del 3', true));
    assert.equal(grupos()[0][0], 'Lección de esta semana');
    assert.equal(grupos()[0][2][0].it.length, 6);
    assert.equal(anadir(r, 'Otra', true), null);
  });

  test('solo vocabulario guarda sin crear tarjetas', () => {
    empezar();
    anadir(interpretar('Migdiada: siesta'), 'Clase', false);
    assert.equal(Object.keys(ctx.estado.items).length, 1);
    assert.equal(grupos().length, 0);
  });

  test('lo nuevo vuelve a la mañana siguiente, también si estudias de noche', () => {
    empezar();
    cargar(JSON.stringify(LECCIONES));
    calificar('viure:0', true, new Date(2027, 0, 1, 23, 30));
    assert.deepEqual(pendientes(new Date(2027, 0, 1, 23, 50)), []);
    assert.deepEqual(pendientes(new Date(2027, 0, 2, 7, 0)), ['viure:0']);
  });

  test('ignora mayúsculas y sujeto, pero los acentos cuentan', () => {
    assert.equal(corregir('Jo VISC', { a: 'visc' }), 'bien');
    assert.equal(corregir('cantavem', { a: 'cantàvem' }), 'acento');
    assert.equal(corregir('vivo', { a: 'visc' }), 'mal');
  });

  test('cargar lecciones conserva el progreso y rechaza otros archivos', () => {
    empezar();
    anadir(interpretar('Migdiada: siesta'), 'Clase', true);
    assert.equal(cargar(JSON.stringify(LECCIONES)), 'contenido');
    assert.equal(Object.keys(ctx.estado.items).length, 1);
    assert.equal(tarjeta('viure:0').a, 'visc');
    assert.throws(() => cargar('{"tarjetas":{}}'));
  });
});

describe('Idiomas: privado y aparte', () => {
  test('usa su propia clave y no toca la de la oposición', () => {
    const a = empezar();
    anadir(interpretar('Migdiada: siesta'), 'Clase', true);
    assert.deepEqual(a.claves(), ['fidget-idiomas-v1']);
  });

  test('el código no apunta a otras webs, no pide nada a la red y no ejecuta texto', () => {
    for (const f of [...modulos, 'idiomas/index.html', 'idiomas/estilos.css']) {
      const c = leerArchivo(f);
      assert.doesNotMatch(c, /(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i, f);
      assert.doesNotMatch(c, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|\beval\s*\(|new Function|document\.write/, f);
    }
  });

  test('ni las lecciones ni las copias están en el repositorio', () => {
    assert.ok(leerArchivo('.gitignore').includes('fidget-idiomas-*.json'));
  });

  test('módulos de menos de 200 líneas y colores solo en variables', () => {
    for (const f of modulos) assert.ok(leerArchivo(f).split('\n').length < 200, f);
    assert.doesNotMatch(leerArchivo('idiomas/estilos.css').replace(/:root[^{]*\{[^}]*\}/g, ''), /#[0-9a-f]{3,6}\b/i);
  });

  test('los textos no dan por hecho tu género ni culpan', () => {
    assert.doesNotMatch(leerArchivo('idiomas/js/textos.js'), /\b(list[oa]|preparad[oa]|segur[oa])\s*[?!.,]|\b(fácil|simplemente|deberías|usuari[oa]s?|has perdido)\b/i);
  });
});
