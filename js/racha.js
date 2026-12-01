import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { DIA_MS, fecha, semana } from './utilidades.js';

export const esDiaDificil = (f = fecha()) => Boolean(ctx.estado.dias[f]?.dificil);
export const metaHoy = () => (esDiaDificil() ? CONFIG.metaXPDiaDificil : CONFIG.metaXP);
export const minimoDe = (f) => (esDiaDificil(f) ? CONFIG.minimoDiaDificil : CONFIG.minimoDia);

export function calcularRacha(hoy = new Date()) {
  const { dias } = ctx.estado;
  const cumple = (f) => (dias[f]?.preguntas || 0) >= minimoDe(f);
  const fechas = Object.keys(dias).filter(cumple).sort();
  if (fechas.length === 0) return { dias: 0, protector: true, hoyCumplido: false };
  const primero = new Date(fechas[0] + 'T12:00:00');
  const usados = new Set();
  const hoyCumplido = cumple(fecha(hoy));
  let d = hoyCumplido ? new Date(hoy) : new Date(hoy.getTime() - DIA_MS);
  let racha = 0;
  while (d >= primero) {
    if (cumple(fecha(d))) racha++;
    else if (!usados.has(semana(d))) usados.add(semana(d));
    else break;
    d = new Date(d.getTime() - DIA_MS);
  }
  return { dias: racha, protector: racha === 0 || !usados.has(semana(hoy)), hoyCumplido };
}
