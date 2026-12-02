import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';
import { leccionActual, leccionesDe, pendientesDeRepaso, preguntasConError, todasLasPreguntas, unidadActiva } from './temas.js';
import { azar } from './utilidades.js';

const COLAS = {
  leccion: (valor) => {
    const unidad = unidadActiva();
    return leccionesDe(unidad)[Number(valor)].map((q) => ({ unidadId: unidad.id, q }));
  },
  errores: () => preguntasConError().slice(0, CONFIG.maxErroresPorRonda),
  erroresTema: (valor) => preguntasConError().filter(({ unidadId }) => unidadId === valor).slice(0, CONFIG.maxErroresPorRonda),
  repaso: () => pendientesDeRepaso().slice(0, CONFIG.preguntasPorLeccion),
  una: () => {
    const unidad = unidadActiva();
    const nuevas = unidad.preguntas.filter((q) => !ctx.estado.tarjetas[q.id]).map((q) => ({ unidadId: unidad.id, q }));
    return [[...pendientesDeRepaso(), ...preguntasConError()][0] || nuevas[0] || azar(todasLasPreguntas())];
  },
};

export function crearSesion(tipo, valor) {
  const cola = COLAS[tipo](valor).filter(Boolean);
  if (!cola.length) return false;
  ctx.sesion = {
    tipo, leccion: tipo === 'leccion' ? Number(valor) : null, cola, indice: 0,
    aciertos: 0, intentos: 0, xp: 0, inicio: Date.now(),
    respuesta: null, revelada: false, reintentos: new Set(), avisado: false,
  };
  return true;
}

export const preguntaActual = () => ctx.sesion.cola[ctx.sesion.indice].q;

export function registrar(q, correcta, elegida) {
  const { estado, sesion } = ctx;
  estado.tarjetas[q.id] = siguienteTarjeta(estado.tarjetas[q.id], correcta);

  const reintento = sesion.reintentos.has(q.id);
  if (!reintento) { sesion.intentos++; if (correcta) sesion.aciertos++; }

  if (correcta) {
    estado.errores = estado.errores.filter((id) => id !== q.id);
  } else {
    if (!estado.errores.includes(q.id)) estado.errores.push(q.id);
    if (sesion.tipo === 'leccion' && !reintento) {
      sesion.cola.push(sesion.cola[sesion.indice]);
      sesion.reintentos.add(q.id);
    }
  }
  const xp = correcta ? CONFIG.xpAcierto : CONFIG.xpFallo;
  const dia = diaDeHoy();
  dia.preguntas++; dia.xp += xp; estado.xp += xp; sesion.xp += xp;
  sesion.respuesta = { correcta, elegida };
  guardar();
}

export function avanzar() {
  const { estado, sesion } = ctx;
  sesion.indice++;
  sesion.respuesta = null;
  sesion.revelada = false;
  if (sesion.indice < sesion.cola.length) return null;
  if (sesion.tipo === 'leccion') {
    const id = unidadActiva().id;
    estado.hechas[id] = [...new Set([...(estado.hechas[id] || []), sesion.leccion])];
    estado.xp += CONFIG.xpLeccion; diaDeHoy().xp += CONFIG.xpLeccion; sesion.xp += CONFIG.xpLeccion;
    guardar();
  }
  return { tipo: sesion.tipo, xp: sesion.xp, aciertos: sesion.aciertos, total: sesion.intentos, segundos: (Date.now() - sesion.inicio) / 1000 };
}

export function siguienteRecomendada(tipoAnterior) {
  if (tipoAnterior === 'una') return ['una'];
  const siguiente = leccionActual(unidadActiva());
  if (tipoAnterior === 'leccion' && siguiente !== -1) return ['leccion', siguiente];
  if (preguntasConError().length) return ['errores'];
  if (pendientesDeRepaso().length) return ['repaso'];
  return ['una'];
}
