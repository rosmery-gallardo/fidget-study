import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';
import { todasLasPreguntas } from './temas.js';
import { fecha } from './utilidades.js';

// Simulacro de examen: preguntas de test mezcladas de todos los temas, sin
// corrección inmediata, con temporizador y con la misma nota que el examen real.
export const preguntasDeTest = () => todasLasPreguntas().filter(({ q }) => q.tipo === 'test');

// Baraja (Fisher-Yates) y se queda con las primeras n.
function muestra(lista, n, azar) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, n);
}

// Completo: 100 preguntas en 100 minutos, como el examen de 2026. Corto: 25 en 25.
export function crearSimulacro(tipo = 'completo', azar = Math.random) {
  const corto = tipo === 'corto';
  const cola = muestra(preguntasDeTest(), corto ? CONFIG.preguntasSimulacroCorto : CONFIG.preguntasSimulacro, azar);
  if (!cola.length) return false;
  ctx.sim = {
    tipo, cola, respuestas: cola.map(() => null), indice: 0,
    inicio: Date.now(), avisado: false, confirmar: false, resultado: null,
    minutos: corto ? CONFIG.minutosSimulacroCorto : CONFIG.minutosSimulacro,
  };
  return true;
}

// Cada respuesta es la posición de la opción, 'blanco' o null (sin mirar).
// Tocar otra vez la misma opción la desmarca.
export function marcar(opcion) {
  const s = ctx.sim;
  s.respuestas[s.indice] = s.respuestas[s.indice] === opcion ? null : opcion;
  s.confirmar = false;
}

export function irA(indice) {
  const s = ctx.sim;
  s.indice = Math.max(0, Math.min(s.cola.length - 1, indice));
  s.confirmar = false;
}

export const respondidas = () => ctx.sim.respuestas.filter((r) => r !== null && r !== 'blanco').length;

// La fórmula del primer ejercicio: aciertos − fallos/3, pasado a una nota sobre 50.
export const notaDe = (aciertos, fallos, total) => {
  const neta = aciertos - fallos * CONFIG.penalizacionError;
  return { neta: Math.round(neta * 100) / 100, nota: Math.round(Math.max(0, neta) / total * CONFIG.notaMaxima * 100) / 100 };
};

// Corrige, actualiza el repaso espaciado y la lista de fallos, suma XP y guarda
// el resultado en el historial (los 30 últimos).
export function corregir() {
  const { estado, sim } = ctx;
  let aciertos = 0, fallos = 0, blancos = 0;
  const porUnidad = {};
  sim.cola.forEach(({ unidadId, q }, i) => {
    const r = sim.respuestas[i];
    const fila = (porUnidad[unidadId] ||= { aciertos: 0, total: 0 });
    fila.total++;
    if (r === null || r === 'blanco') { blancos++; return; }
    const bien = r === q.correcta;
    estado.tarjetas[q.id] = siguienteTarjeta(estado.tarjetas[q.id], bien);
    if (bien) {
      aciertos++; fila.aciertos++;
      estado.errores = estado.errores.filter((id) => id !== q.id);
    } else {
      fallos++;
      if (!estado.errores.includes(q.id)) estado.errores.push(q.id);
    }
  });
  const total = sim.cola.length;
  const { neta, nota } = notaDe(aciertos, fallos, total);
  const xp = CONFIG.xpLeccion + aciertos * CONFIG.xpFallo;
  const dia = diaDeHoy();
  dia.preguntas += aciertos + fallos; dia.xp += xp; estado.xp += xp;
  estado.simulacros = [...estado.simulacros, { fecha: fecha(), total, aciertos, fallos, blancos, nota }].slice(-30);
  guardar();
  sim.resultado = { total, aciertos, fallos, blancos, neta, nota, xp, porUnidad, aprobado: nota >= CONFIG.notaAprobado };
  return sim.resultado;
}
