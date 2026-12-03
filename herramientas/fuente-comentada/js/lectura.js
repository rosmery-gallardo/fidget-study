import { LETRAS } from './importar.js';
import { T } from './textos.js';

// Cómo se lee en voz alta una pregunta y su respuesta. Va aparte de voz.js
// porque también lo usa la pantalla Escuchar para enseñar el texto.

export function textoPregunta(q) {
  if (q.tipo !== 'test') return q.pregunta;
  return `${q.pregunta} ${q.opciones.map((o, i) => `${LETRAS[i]}: ${o}.`).join(' ')}`;
}

export function textoRespuesta(q) {
  const base = q.tipo === 'test' ? `${LETRAS[q.correcta]}: ${q.opciones[q.correcta]}.` : q.respuesta;
  return `${base}${q.truco ? ` ${T.escuchar.truco} ${q.truco}` : ''}`;
}
