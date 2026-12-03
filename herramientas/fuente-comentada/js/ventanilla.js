import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { CASOS } from './textos-ventanilla.js';

export const DECISIONES = ['admitir', 'subsanar', 'inadmitir'];
export const CASOS_POR_TURNO = 6;

function barajar(lista, azar) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function crearTurno(azar = Math.random) {
  ctx.vent = { cola: barajar(CASOS, azar).slice(0, CASOS_POR_TURNO), indice: 0, respuesta: null, aciertos: 0, fallos: [], xp: 0, terminado: false };
  return ctx.vent;
}

export const casoActual = () => ctx.vent?.cola[ctx.vent.indice];

export function decidir(decision) {
  const v = ctx.vent;
  if (!v || v.respuesta || v.terminado || !DECISIONES.includes(decision)) return null;
  const caso = casoActual();
  const bien = caso.decision === decision;
  v.respuesta = { elegida: decision, bien };
  const xp = bien ? CONFIG.xpAcierto : CONFIG.xpFallo;
  const dia = diaDeHoy();
  dia.preguntas++; dia.xp += xp; ctx.estado.xp += xp; v.xp += xp;
  if (bien) v.aciertos++; else v.fallos.push(caso);
  guardar();
  return bien;
}

export function siguienteCaso() {
  const v = ctx.vent;
  if (!v?.respuesta) return;
  v.indice++;
  v.respuesta = null;
  if (v.indice >= v.cola.length) v.terminado = true;
}
