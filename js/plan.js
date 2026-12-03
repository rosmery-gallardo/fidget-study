import { ctx, guardar } from './estado.js';
import { unidadesOrdenadas } from './organizacion.js';
import { calcularRacha } from './racha.js';
import { aprendido } from './temas.js';
import { DIA_MS, fecha } from './utilidades.js';

export const HITOS = [3, 7, 14, 30, 50, 100, 200, 365];
export const DOMINADO = 80;

export function diasHasta(fechaExamen, hoy = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaExamen || '')) return null;
  const desde = new Date(fecha(hoy) + 'T12:00:00');
  const hasta = new Date(fechaExamen + 'T12:00:00');
  return Math.round((hasta - desde) / DIA_MS);
}

export function planSemana(hoy = new Date()) {
  const dias = diasHasta(ctx.estado.ajustes.fechaExamen, hoy);
  if (dias === null || dias < 0) return null;
  const temario = unidadesOrdenadas().filter((u) => (u.meta.grupo || 'temario') === 'temario' && u.meta.bloque);
  const pendientes = temario.filter((u) => aprendido(u) < DOMINADO);
  const semanas = Math.max(1, Math.ceil(dias / 7));
  const porSemana = Math.ceil(pendientes.length / semanas);
  return { dias, semanas, porSemana, pendientes: pendientes.length, total: temario.length, temas: pendientes.slice(0, porSemana) };
}

export function marcarHito() {
  const n = calcularRacha().dias;
  const hechos = ctx.estado.hitos || (ctx.estado.hitos = []);
  if (!HITOS.includes(n) || hechos.includes(n)) return null;
  hechos.push(n);
  guardar();
  return n;
}

export function recordatorioICS(hora = '19:00', url = '', hoy = new Date()) {
  const [h, m] = /^\d{2}:\d{2}$/.test(hora) ? hora.split(':') : ['19', '00'];
  const dia = fecha(hoy).replaceAll('-', '');
  const inicio = `${dia}T${h}${m}00`;
  const finMin = (Number(h) * 60 + Number(m) + 10) % (24 * 60);
  const fin = `${dia}T${String(Math.floor(finMin / 60)).padStart(2, '0')}${String(finMin % 60).padStart(2, '0')}00`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fidget Study//ES', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:fidget-study-${dia}@fidget-study`, `DTSTAMP:${dia}T000000Z`,
    `DTSTART:${inicio}`, `DTEND:${fin}`, 'RRULE:FREQ=DAILY',
    'SUMMARY:Fidget Study: una vuelta corta', `DESCRIPTION:Con 10 preguntas ya cuenta para tu racha. ${url}`.trim(), url ? `URL:${url}` : '',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Fidget Study', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n') + '\r\n';
}
