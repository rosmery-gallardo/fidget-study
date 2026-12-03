import { AJUSTES_INICIALES, CLAVE, VERSION_DATOS } from './config.js';
import { fecha } from './utilidades.js';

export const ctx = {
  estado: estadoInicial(),
  vista: { pantalla: 'cargando' },
  sesion: null,
  incluidas: [],
  unidades: [],
  supuestos: [],
  caso: null,
  sim: null,
  vent: null,
  almacen: null,
};

export function estadoInicial() {
  return {
    version: VERSION_DATOS,
    importadas: [], hechas: {}, tarjetas: {}, errores: [], xp: 0, dias: {}, supuestos: {}, simulacros: [], hitos: [], lecciones: 0, comodines: 0,
    unidadActiva: null, ajustes: { ...AJUSTES_INICIALES },
  };
}

export function normalizar(datos) {
  const base = Object.assign(estadoInicial(), datos || {});
  base.ajustes = { ...AJUSTES_INICIALES, ...(datos?.ajustes || {}) };
  base.version = VERSION_DATOS;
  return base;
}

export function iniciarEstado(almacen = globalThis.localStorage) {
  ctx.almacen = almacen;
  try {
    ctx.estado = normalizar(JSON.parse(almacen?.getItem(CLAVE)));
  } catch {
    ctx.estado = estadoInicial();
  }
  return ctx.estado;
}

export function guardar() {
  try { ctx.almacen?.setItem(CLAVE, JSON.stringify(ctx.estado)); } catch { }
}

export function restaurar(datos) {
  if (!datos || typeof datos.tarjetas !== 'object') throw new Error('No es una copia de Fidget Study');
  ctx.estado = normalizar(datos);
  guardar();
}

export function diaDeHoy() {
  const f = fecha();
  if (!ctx.estado.dias[f]) ctx.estado.dias[f] = { preguntas: 0, xp: 0 };
  return ctx.estado.dias[f];
}
