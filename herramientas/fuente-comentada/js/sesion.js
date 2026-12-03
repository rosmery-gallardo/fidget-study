import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';
import { leccionActual, leccionesDe, pendientesDeRepaso, preguntasConError, todasLasPreguntas, unidadActiva } from './temas.js';
import { azar } from './utilidades.js';

// La lógica de una ronda de estudio, sin nada de pantalla. Por eso se puede
// probar sola y por eso, si cambias el diseño, esto no se toca.

// Tipos de ronda. Para añadir uno nuevo (por ejemplo "simulacro"), añade
// aquí cómo se elige su cola de preguntas y su título en textos.js.
const COLAS = {
  leccion: (valor) => {
    const unidad = unidadActiva();
    return leccionesDe(unidad)[Number(valor)].map((q) => ({ unidadId: unidad.id, q }));
  },
  errores: () => preguntasConError().slice(0, CONFIG.maxErroresPorRonda),
  erroresTema: (valor) => preguntasConError().filter(({ unidadId }) => unidadId === valor).slice(0, CONFIG.maxErroresPorRonda),
  repaso: () => pendientesDeRepaso().slice(0, CONFIG.preguntasPorLeccion),
  // "Solo 1 pregunta": lo más útil primero (repaso o error) y, si no hay, una nueva.
  una: () => {
    const unidad = unidadActiva();
    const nuevas = unidad.preguntas.filter((q) => !ctx.estado.tarjetas[q.id]).map((q) => ({ unidadId: unidad.id, q }));
    return [[...pendientesDeRepaso(), ...preguntasConError()][0] || nuevas[0] || azar(todasLasPreguntas())];
  },
};

// Crea la sesión y la deja en ctx.sesion. Devuelve false si no hay preguntas.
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

// Se llama cada vez que respondes:
// 1. el repaso espaciado decide cuándo vuelve a salir la pregunta;
// 2. la pregunta entra o sale de "errores";
// 3. si fallas en una lección, la pregunta vuelve al final (una sola vez);
// 4. se suman los XP, cuenta para la racha de hoy y se guarda.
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

// Pasa a la siguiente pregunta. Si era la última, cierra la ronda (marca la
// lección como hecha y suma el bonus) y devuelve el resumen para la celebración.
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

// "Una más": decide lo siguiente más útil sin que tengas que pensar
// (siguiente lección → errores → repaso → una pregunta suelta).
export function siguienteRecomendada(tipoAnterior) {
  if (tipoAnterior === 'una') return ['una'];
  const siguiente = leccionActual(unidadActiva());
  if (tipoAnterior === 'leccion' && siguiente !== -1) return ['leccion', siguiente];
  if (preguntasConError().length) return ['errores'];
  if (pendientesDeRepaso().length) return ['repaso'];
  return ['una'];
}
