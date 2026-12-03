import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { DIA_MS, fecha, semana } from './utilidades.js';

// "Día difícil": ese día la meta es más pequeña y la racha cuenta con menos
// preguntas. No preguntamos el motivo (cansancio, cuidados, salud, la
// regla...): es tu vida y tu dato, y no hace falta saberlo para ayudarte.
export const esDiaDificil = (f = fecha()) => Boolean(ctx.estado.dias[f]?.dificil);
export const metaHoy = () => (esDiaDificil() ? CONFIG.metaXPDiaDificil : CONFIG.metaXP);
export const minimoDe = (f) => (esDiaDificil(f) ? CONFIG.minimoDiaDificil : CONFIG.minimoDia);

// Racha: días seguidos llegando al mínimo de preguntas. Cada semana hay 1
// protector que salva un día suelto sin estudiar.
// Empezamos en hoy (o en ayer, si hoy aún no llegas, para no "romper" la
// racha a media mañana) y vamos hacia atrás. No guardamos la racha: se
// calcula siempre desde estado.dias, así nunca se desincroniza.
export function calcularRacha(hoy = new Date()) {
  const { dias } = ctx.estado;
  const cumple = (f) => (dias[f]?.preguntas || 0) >= minimoDe(f);
  const fechas = Object.keys(dias).filter(cumple).sort();
  if (fechas.length === 0) return { dias: 0, protector: true, hoyCumplido: false };
  const usados = new Set();
  const hoyCumplido = cumple(fecha(hoy));
  let d = hoyCumplido ? new Date(hoy) : new Date(hoy.getTime() - DIA_MS);
  let racha = 0;
  // Comparamos fechas en texto (AAAA-MM-DD): así la hora del día no importa.
  while (fecha(d) >= fechas[0]) {
    if (cumple(fecha(d))) racha++;
    else if (!usados.has(semana(d))) usados.add(semana(d));
    else break;
    d = new Date(d.getTime() - DIA_MS);
  }
  // Si no hay racha que salvar, el protector sigue disponible
  return { dias: racha, protector: racha === 0 || !usados.has(semana(hoy)), hoyCumplido };
}
