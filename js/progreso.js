import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { gruposDeTemas } from './organizacion.js';
import { aprendido } from './temas.js';

export function estadisticaDe(unidad) {
  const { tarjetas, errores } = ctx.estado;
  const vistas = unidad.preguntas.filter((q) => tarjetas[q.id]).length;
  const fallos = unidad.preguntas.filter((q) => errores.includes(q.id)).length;
  return { unidad, total: unidad.preguntas.length, vistas, fallos, aprendido: aprendido(unidad), tasaFallo: vistas ? fallos / vistas : 0 };
}

export const estadisticasPorGrupo = () =>
  gruposDeTemas().map((g) => ({ ...g, filas: g.unidades.map(estadisticaDe) }));

export function temasFlojos(cuantos = 3) {
  return ctx.unidades.map(estadisticaDe)
    .filter((e) => e.vistas >= CONFIG.minimoParaEstadistica && e.fallos > 0)
    .sort((a, b) => b.tasaFallo - a.tasaFallo || b.fallos - a.fallos)
    .slice(0, cuantos);
}

export const ultimosSimulacros = (n = 5) => [...ctx.estado.simulacros].slice(-n).reverse();

export function notasDeSupuestos() {
  return ctx.supuestos.flatMap((sup) => sup.apartados.map((ap) => ({ sup, ap, p: ctx.estado.supuestos[`${sup.id}/${ap.id}`] })))
    .filter(({ p }) => p && typeof p.notaEstimada === 'number');
}
