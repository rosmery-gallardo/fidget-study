import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { gruposDeTemas } from './organizacion.js';

export function montarUnidades() {
  const conPreguntas = [...ctx.incluidas, ...ctx.estado.importadas].filter((u) => u.preguntas.length > 0);
  ctx.unidades = gruposDeTemas(conPreguntas).flatMap((g) => g.unidades);
}

export function leccionesDe(unidad) {
  const n = CONFIG.preguntasPorLeccion, grupos = [];
  for (let i = 0; i < unidad.preguntas.length; i += n) grupos.push(unidad.preguntas.slice(i, i + n));
  return grupos;
}

export function unidadActiva() {
  return ctx.unidades.find((u) => u.id === ctx.estado.unidadActiva) || ctx.unidades.find((u) => leccionActual(u) !== -1) || ctx.unidades[0];
}

export const leccionesHechas = (unidad) => ctx.estado.hechas[unidad.id] || [];
export const leccionActual = (unidad) => leccionesDe(unidad).findIndex((_, i) => !leccionesHechas(unidad).includes(i));

export function aprendido(unidad) {
  const { tarjetas, errores } = ctx.estado;
  const hechas = unidad.preguntas.filter((q) => tarjetas[q.id] && !errores.includes(q.id)).length;
  return Math.round((hechas / unidad.preguntas.length) * 100);
}

export function todasLasPreguntas() {
  return ctx.unidades.flatMap((u) => u.preguntas.map((q) => ({ unidadId: u.id, q })));
}

export function pendientesDeRepaso(ahora = Date.now()) {
  const { tarjetas, errores } = ctx.estado;
  return todasLasPreguntas().filter(({ q }) => tarjetas[q.id] && new Date(tarjetas[q.id].due).getTime() <= ahora && !errores.includes(q.id));
}

export function preguntasConError() {
  return todasLasPreguntas().filter(({ q }) => ctx.estado.errores.includes(q.id));
}
