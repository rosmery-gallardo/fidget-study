import { AJUSTES_INICIALES, CLAVE, VERSION_DATOS } from './config.js';
import { fecha } from './utilidades.js';

// Todos los datos vivos de la app están en este único objeto "ctx".
// Cualquier módulo lo importa y lee de aquí: no hay variables globales
// sueltas, y se ve de un vistazo qué información maneja la app.
//   estado:    lo que se guarda en el móvil (tu progreso y tus ajustes)
//   vista:     qué pantalla se ve y sus datos temporales (no se guarda)
//   sesion:    la lección en curso (no se guarda)
//   incluidas: los temas de la carpeta preguntas/
//   unidades:  incluidas + los temas que subes tú
export const ctx = {
  estado: estadoInicial(),
  vista: { pantalla: 'cargando' },
  sesion: null,
  incluidas: [],
  unidades: [],
  // Lista de supuestos de todos los temas y la sesión de supuesto abierta.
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

// Convierte datos guardados (o una copia de seguridad) al formato actual.
// Si un día cambia la estructura, la conversión se añade aquí y los datos
// viejos siguen funcionando: nadie pierde su progreso al actualizar.
export function normalizar(datos) {
  const base = Object.assign(estadoInicial(), datos || {});
  base.ajustes = { ...AJUSTES_INICIALES, ...(datos?.ajustes || {}) };
  base.version = VERSION_DATOS;
  return base;
}

// El almacén se pasa desde fuera (localStorage en el móvil, uno en memoria
// en las pruebas). try/catch porque localStorage puede fallar en modo
// incógnito o con datos estropeados: entonces empezamos de cero.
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
  try { ctx.almacen?.setItem(CLAVE, JSON.stringify(ctx.estado)); } catch { /* sin espacio o modo privado */ }
}

export function restaurar(datos) {
  if (!datos || typeof datos.tarjetas !== 'object') throw new Error('No es una copia de Fidget Study');
  ctx.estado = normalizar(datos);
  guardar();
}

// El registro de hoy, creado si aún no existe.
export function diaDeHoy() {
  const f = fecha();
  if (!ctx.estado.dias[f]) ctx.estado.dias[f] = { preguntas: 0, xp: 0 };
  return ctx.estado.dias[f];
}
