import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { leerArchivo } from './entorno.js';

// Comprueba que los textos siguen los lineamientos de LINEAMIENTOS.md.
// Cada regla dice qué evitar, por qué y qué usar en su lugar: si una prueba
// falla, el mensaje te dice cómo arreglarlo.

const REGLAS = {
  'masculino genérico para la persona': [
    /\b(usuari[oa]s?|bienvenid[oa]s|todos los usuarios|el opositor|los opositores|los alumnos|los estudiantes)\b/i,
    'Habla de tú o usa términos neutros: "tú", "quien estudia", "las personas que opositan", "te damos la bienvenida".',
  ],
  'adjetivo que da por hecho tu género': [
    /\b(cansad[oa]|preparad[oa]|segur[oa]|list[oa]|motivad[oa]|concentrad[oa]|agotad[oa]|nervios[oa]|bienvenid[oa])\s*[?!.,]/i,
    'Reformula sin adjetivo: "¿Empezamos?" en vez de "¿Lista?", "Toca otra vez para quitarlo" en vez de "¿Seguro?".',
  ],
  'trato infantil o paternalista': [
    /\b(chic[oa]s?|nena|cariño|guap[oa]|campeon[a]?|mi niña|bonita)\b/i,
    'Trata a la persona como adulta: sin diminutivos ni apodos.',
  ],
  'condescendencia (da por hecho que es fácil)': [
    /\b(fácil|facilísimo|simplemente|obviamente|solo tienes que|cualquiera puede|es muy sencillo)\b/i,
    'Explica el paso sin juzgar lo difícil que es: lo que es fácil para unas personas no lo es para otras.',
  ],
  'lenguaje capacitista': [
    /\b(loc[oa]s?|locura|tont[oa]s?|subnormal|retrasad[oa]|cojo|sufre de|padece)\b/i,
    'Evita usar discapacidades como insulto o metáfora. "Tiene TDAH", no "sufre de TDAH".',
  ],
  'culpa o castigo': [
    /\b(deberías|has fracasado|fracaso|perdiste tu racha|has perdido|vag[oa]|excusas?|no te esfuerzas)\b/i,
    'Fallar es parte de aprender: describe lo que pasa y el siguiente paso, sin reproches.',
  ],
};

// Solo las frases (lo que va entre comillas o acentos graves), no el código.
const frases = (codigo) => [...codigo.matchAll(/'([^'\n]*)'|`([^`]*)`|"([^"\n]*)"/g)].map((m) => m[1] ?? m[2] ?? m[3]);

const archivosDeTexto = [
  'js/textos.js', 'js/textos-supuestos.js', 'js/importar.js', 'js/importar-supuestos.js',
  ...fs.readdirSync(new URL('../js/pantallas/', import.meta.url)).map((f) => `js/pantallas/${f}`),
];

describe('Lenguaje inclusivo en la interfaz', () => {
  for (const [nombre, [patron, consejo]] of Object.entries(REGLAS)) {
    test(`sin ${nombre}`, () => {
      for (const archivo of archivosDeTexto) {
        for (const frase of frases(leerArchivo(archivo))) {
          assert.doesNotMatch(frase, patron, `${archivo}: «${frase}». ${consejo}`);
        }
      }
    });
  }

  test('el README y las explicaciones de las preguntas tampoco usan lenguaje capacitista, condescendiente ni de culpa', () => {
    const textos = [['README.md', leerArchivo('README.md')]];
    for (const f of JSON.parse(leerArchivo('preguntas/indice.json')).unidades) {
      const { preguntas = [], supuestos = [] } = JSON.parse(leerArchivo(`preguntas/${f}`));
      textos.push([f, preguntas.map((q) => `${q.explicacion || ''} ${q.truco || ''}`).join('\n')]);
      textos.push([f, supuestos.flatMap((sp) => [sp.enunciado, ...sp.apartados.flatMap((a) => [a.pregunta, ...a.pasos.map((x) => `${x.texto} ${x.porque}`)])]).join('\n')]);
    }
    for (const [archivo, texto] of textos) {
      for (const regla of ['condescendencia (da por hecho que es fácil)', 'lenguaje capacitista', 'culpa o castigo', 'trato infantil o paternalista']) {
        const [patron, consejo] = REGLAS[regla];
        const m = texto.match(patron);
        assert.equal(m, null, `${archivo}: «${m?.[0]}» (${regla}). ${consejo}`);
      }
    }
  });

  test('las pantallas no tienen frases escritas a mano: todas vienen de textos.js', () => {
    for (const archivo of archivosDeTexto.filter((f) => f.startsWith('js/pantallas/'))) {
      const sueltas = [...leerArchivo(archivo).matchAll(/>([^<>${}`'"();=]*[A-Za-zÁÉÍÓÚáéíóúñ]{3,}[^<>${}`'"();=]*)</g)]
        .map((m) => m[1].trim()).filter((t) => t && !/^(XP|min)$/.test(t));
      assert.deepEqual(sueltas, [], `${archivo} tiene texto fuera de textos.js`);
    }
  });
});
