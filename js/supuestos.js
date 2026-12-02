import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';

export const NIVELES = ['ver', 'ordenar', 'completar', 'resolver'];
export const NOTA = { bien: 2, medias: 1, falta: 0 };
export const CRITERIOS = { analisis: 10, sistematica: 5, expresion: 5 };
const PUNTOS_TECNICA = 30;

export function montarSupuestos() {
  ctx.supuestos = [...ctx.incluidas, ...ctx.estado.importadas]
    .flatMap((u) => (u.supuestos || []).map((s) => ({ ...s, unidadId: u.id })));
}

export const clave = (sup, ap) => `${sup.id}/${ap.id}`;

export function todosLosApartados() {
  const filas = [];
  ctx.supuestos.forEach((sup, s) => sup.apartados.forEach((ap, a) => filas.push({ sup, ap, clave: clave(sup, ap), s, a })));
  return filas;
}

export const progresoDe = (k) => ctx.estado.supuestos[k] || { nivel: 0, faltan: [], completados: 0, tarjeta: null };

export function nivelSiguiente(k) {
  return Math.min(progresoDe(k).nivel, NIVELES.length - 1);
}

export function pendientesSupuestos(ahora = Date.now()) {
  return todosLosApartados().filter(({ clave: k }) => {
    const p = progresoDe(k);
    return p.faltan.length > 0 || (p.tarjeta && new Date(p.tarjeta.due).getTime() <= ahora);
  });
}

export function recomendado() {
  const pendiente = pendientesSupuestos()[0];
  if (pendiente) return pendiente;
  const filas = todosLosApartados();
  const sinTerminar = filas.filter((f) => progresoDe(f.clave).nivel < NIVELES.length);
  const orden = (f) => progresoDe(f.clave).nivel * 1000 + f.a * 100 + f.s;
  return [...(sinTerminar.length ? sinTerminar : filas)].sort((x, y) => orden(x) - orden(y))[0] || null;
}

function desordenar(n, azar = Math.random) {
  const base = [...Array(n).keys()];
  for (let intento = 0; intento < 10; intento++) {
    const o = [...base];
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    if (o.some((v, i) => v !== i)) return o;
  }
  return [...base.slice(1), base[0]];
}

export function ocultosPara(totalPasos, vecesCompletado) {
  const cuantos = Math.min(totalPasos - 1, 1 + vecesCompletado);
  return [...Array(cuantos).keys()].map((i) => totalPasos - 1 - i).reverse();
}

export function crearCaso(k, nivel = nivelSiguiente(k), azar = Math.random) {
  const fila = todosLosApartados().find((f) => f.clave === k);
  if (!fila) return false;
  const n = fila.ap.pasos.length;
  const nombre = typeof nivel === 'string' ? nivel : NIVELES[nivel];
  ctx.caso = {
    clave: k, sup: fila.sup, ap: fila.ap, nivel: nombre,
    paso: 0, porqueVisto: false,
    orden: desordenar(n, azar), comprobado: false, intentosOrden: 0, ordenVisto: false,
    ocultos: nombre === 'completar' ? ocultosPara(n, progresoDe(k).completados) : [],
    escrito: {}, evaluacion: {}, criterios: {}, comparando: false, terminado: null,
    inicio: Date.now(), avisado: false,
    minutos: nombre === 'resolver' ? (fila.sup.minutos || CONFIG.minutosSupuesto) : CONFIG.minutosSesion,
  };
  return true;
}

export function mover(posicion, direccion) {
  const c = ctx.caso;
  const destino = posicion + direccion;
  if (destino < 0 || destino >= c.orden.length) return false;
  [c.orden[posicion], c.orden[destino]] = [c.orden[destino], c.orden[posicion]];
  c.comprobado = false;
  return true;
}

export function comprobarOrden() {
  const c = ctx.caso;
  c.comprobado = true;
  c.intentosOrden++;
  return c.orden.every((v, i) => v === i);
}

export const ordenCorrecto = () => ctx.caso.orden.every((v, i) => v === i);

export const pasosAEvaluar = () => (ctx.caso.nivel === 'completar' ? ctx.caso.ocultos : ctx.caso.ap.pasos.map((_, i) => i));

export const pasosEvaluados = () => pasosAEvaluar().every((i) => ctx.caso.evaluacion[i] !== undefined);
export const criteriosMarcados = () => Object.keys(CRITERIOS).every((k) => ctx.caso.criterios[k] !== undefined);
export const todoEvaluado = () => pasosEvaluados() && (ctx.caso.nivel !== 'resolver' || criteriosMarcados());

export function notaEstimada(c = ctx.caso) {
  const pasos = c.ap.pasos.map((_, i) => c.evaluacion[i] ?? 0);
  const tecnica = (pasos.reduce((a, b) => a + b, 0) / (2 * pasos.length)) * PUNTOS_TECNICA;
  const resto = Object.entries(CRITERIOS).reduce((a, [k, peso]) => a + ((c.criterios[k] ?? 0) / 2) * peso, 0);
  return Math.round((tecnica + resto) * 10) / 10;
}

function sumarXP(xp, pasos) {
  const dia = diaDeHoy();
  dia.xp += xp; dia.preguntas += pasos; ctx.estado.xp += xp;
}

export function terminarCaso() {
  const c = ctx.caso;
  const p = { ...progresoDe(c.clave) };
  const n = c.ap.pasos.length;
  const indice = NIVELES.indexOf(c.nivel);
  let aciertos = n;
  if (c.nivel === 'ordenar') {
    aciertos = c.orden.filter((v, i) => v === i).length;
    if (ordenCorrecto() && !c.ordenVisto) p.nivel = Math.max(p.nivel, indice + 1);
  } else if (c.nivel === 'ver') {
    p.nivel = Math.max(p.nivel, 1);
  } else {
    const evaluados = pasosAEvaluar();
    const faltan = evaluados.filter((i) => c.evaluacion[i] === NOTA.falta);
    aciertos = evaluados.filter((i) => c.evaluacion[i] === NOTA.bien).length;
    p.faltan = faltan;
    if (c.nivel === 'completar') p.completados = (p.completados || 0) + 1;
    if (c.nivel === 'completar' && p.completados >= Math.max(1, n - 2)) p.nivel = Math.max(p.nivel, indice + 1);
    if (c.nivel === 'resolver') {
      p.nivel = NIVELES.length;
      p.tarjeta = siguienteTarjeta(p.tarjeta, faltan.length === 0);
      p.notaEstimada = notaEstimada(c);
    }
  }
  const total = c.nivel === 'completar' ? c.ocultos.length : n;
  const xp = CONFIG.xpSupuesto + aciertos * CONFIG.xpPaso;
  sumarXP(xp, total);
  ctx.estado.supuestos[c.clave] = p;
  guardar();
  c.terminado = { xp, aciertos, total, faltan: p.faltan.length, nota: c.nivel === 'resolver' ? p.notaEstimada : null };
  return c.terminado;
}
