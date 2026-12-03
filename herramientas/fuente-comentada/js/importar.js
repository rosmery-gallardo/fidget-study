// Lee un archivo de preguntas (.json o .csv), lo revisa y devuelve un tema
// listo para usar o una lista de errores explicados en español. Se usa para
// tus archivos y también para los temas incluidos en la app.

// Los supuestos prácticos (prueba escrita) se revisan en su propio módulo.
import { revisarSupuestos } from './importar-supuestos.js';

// En el archivo la respuesta correcta es una letra (más fácil de escribir a mano),
// pero por dentro usamos su posición: A=0, B=1... porque así se buscan las opciones.
export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

// Convierte una posición del texto en número de línea (para los mensajes de error)
function lineaDe(texto, posicion) {
  return texto.slice(0, posicion).split('\n').length;
}

// Intenta leer el JSON y, si falla, explica el error de forma clara
// JSON.parse da errores en inglés y poco claros. Aquí detectamos los
// fallos más típicos al escribir a mano y los explicamos con la línea exacta.
function leerJSON(texto) {
  try {
    return { datos: JSON.parse(texto) };
  } catch (e) {
    // Error típico: una coma de más antes de ] o }
    const coma = /,\s*[\]}]/.exec(texto);
    if (coma) {
      return { error: `Hay una coma de más en la línea ${lineaDe(texto, coma.index)}. En JSON no puede haber una coma justo antes de ] o }.` };
    }
    // Comillas tipográficas copiadas de Word
    const comillas = /[“”]/.exec(texto);
    if (comillas) {
      return { error: `En la línea ${lineaDe(texto, comillas.index)} hay comillas “curvas”. JSON solo acepta comillas rectas (").` };
    }
    const pos = /position (\d+)/.exec(e.message);
    const donde = pos ? ` (cerca de la línea ${lineaDe(texto, Number(pos[1]))})` : '';
    return { error: `El archivo no es un JSON válido${donde}. Revisa que no falten comillas, comas o llaves.` };
  }
}

// CSV separado por punto y coma (como lo exporta Excel en español):
// pregunta;A;B;C;D;correcta;explicacion;truco
// Para tarjetas: deja A-D vacías y pon la respuesta en "explicacion".
function leerCSV(texto, nombreArchivo) {
  const filas = texto.split(/\r?\n/).filter((f) => f.trim() !== '');
  if (filas.length < 2) return { error: 'El CSV necesita una fila de títulos y al menos una pregunta.' };
  const sep = filas[0].includes(';') ? ';' : ',';
  const preguntas = filas.slice(1).map((fila, i) => {
    const c = fila.split(sep).map((v) => v.trim().replace(/^"|"$/g, ''));
    const opciones = c.slice(1, 5).filter(Boolean);
    if (opciones.length === 0) {
      return { id: `csv-${i + 1}`, tipo: 'tarjeta', pregunta: c[0], respuesta: c[6] || '', truco: c[7] || '' };
    }
    return { id: `csv-${i + 1}`, tipo: 'test', pregunta: c[0], opciones, correcta: (c[5] || '').toUpperCase(), explicacion: c[6] || '', truco: c[7] || '' };
  });
  return { datos: { meta: { nombre: nombreArchivo.replace(/\.[^.]+$/, '') }, preguntas } };
}

// Revisa cada pregunta y devuelve la unidad o los errores
// Revisamos TODO antes de aceptar el archivo y juntamos todos los errores a la vez:
// es mejor ver "faltan 3 cosas" de golpe que arreglar una, subir y descubrir otra.
// Acepta también los nombres en inglés (question, options, answer...) para
// poder importar mazos del proyecto mamrehn/flashcards.
function revisar(datos) {
  const errores = [];
  if (!datos || typeof datos !== 'object') return { errores: ['El archivo está vacío.'] };
  const meta = datos.meta || {};
  // También acepta el formato de mamrehn/flashcards ("cards"). Un archivo puede
  // tener solo "supuestos" (para la prueba escrita), por eso la lista puede estar vacía.
  const lista = datos.preguntas || datos.cards || [];
  if (!meta.nombre) errores.push('Falta "meta.nombre": el nombre del tema.');
  const supuestos = datos.supuestos ? revisarSupuestos(datos.supuestos, errores) : [];
  if (!Array.isArray(lista) || (lista.length === 0 && supuestos.length === 0)) {
    errores.push('Falta la lista "preguntas" (o "supuestos") o está vacía.');
    return { errores };
  }

  const ids = new Set();
  const preguntas = lista.map((q, i) => {
    const n = `Pregunta ${i + 1}`;
    const id = q.id || `${(meta.nombre || 'tema').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i + 1}`;
    if (ids.has(id)) errores.push(`${n}: el id "${id}" está repetido.`);
    ids.add(id);
    const texto = q.pregunta || q.question;
    if (!texto) errores.push(`${n}: falta el texto de "pregunta".`);

    const opciones = q.opciones || q.options;
    const tipo = q.tipo || (opciones ? 'test' : 'tarjeta');

    if (tipo === 'test') {
      if (!Array.isArray(opciones) || opciones.length < 2) {
        errores.push(`${n}: un test necesita al menos 2 "opciones".`);
      } else if (opciones.length > LETRAS.length) {
        errores.push(`${n}: como máximo ${LETRAS.length} opciones.`);
      }
      let correcta = q.correcta ?? q.correct;
      if (typeof correcta === 'number') correcta = LETRAS[correcta];
      correcta = String(correcta || '').trim().toUpperCase();
      const indice = LETRAS.indexOf(correcta);
      if (indice === -1 || (opciones && indice >= opciones.length)) {
        errores.push(`${n}: "correcta" debe ser una letra entre A y ${LETRAS[(opciones || []).length - 1] || 'D'}.`);
      }
      return { id, tipo, pregunta: texto, opciones, correcta: indice, explicacion: q.explicacion || q.explanation || '', truco: q.truco || '' };
    }
    if (tipo === 'tarjeta') {
      const respuesta = q.respuesta || q.answer;
      if (!respuesta) errores.push(`${n}: una tarjeta necesita "respuesta".`);
      return { id, tipo, pregunta: texto, respuesta, truco: q.truco || '' };
    }
    errores.push(`${n}: "tipo" debe ser "test" o "tarjeta".`);
    return null;
  });

  if (errores.length) return { errores };
  return {
    unidad: {
      id: (meta.nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'),
      meta,
      preguntas,
      supuestos,
    },
  };
}

// Función principal: recibe el texto del archivo y su nombre
// \uFEFF es una marca invisible (BOM) que algunos programas, como el Bloc de
// notas, ponen al principio del archivo. Si no la quitamos, JSON.parse falla.
export function procesar(texto, nombreArchivo = 'archivo.json') {
  const esCSV = /\.(csv|txt)$/i.test(nombreArchivo);
  const leido = esCSV ? leerCSV(texto, nombreArchivo) : leerJSON(texto.replace(/^\uFEFF/, ''));
  if (leido.error) return { errores: [leido.error] };
  return revisar(leido.datos);
}

