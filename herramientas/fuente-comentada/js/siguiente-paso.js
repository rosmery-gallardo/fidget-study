import { leccionActual, pendientesDeRepaso, preguntasConError, unidadActiva } from './temas.js';
import { T } from './textos.js';

// «Tu siguiente paso»: un solo botón en el inicio que decide por ti qué
// toca ahora. Decidir por dónde empezar es lo que más cuesta con TDAH, así
// que la app lo decide con este orden:
// 1. el repaso de hoy, porque son preguntas que estás a punto de olvidar;
// 2. la siguiente lección del tema que estás estudiando;
// 3. si ya terminaste el tema, practicar los errores;
// 4. si no hay nada pendiente, un simulacro corto.
// Se calcula otra vez al tocar el botón, así nunca abre algo que ya no toca.
export function siguientePaso() {
  const unidad = unidadActiva();
  if (!unidad) return null;
  const repaso = pendientesDeRepaso().length;
  if (repaso) return { tipo: 'repaso', texto: T.inicio.pasoRepaso(repaso) };
  const actual = leccionActual(unidad);
  if (actual !== -1) return { tipo: 'leccion', valor: actual, texto: T.inicio.pasoLeccion(actual + 1, unidad.meta.nombre) };
  const errores = preguntasConError().length;
  if (errores) return { tipo: 'errores', texto: T.inicio.pasoErrores(errores) };
  return { tipo: 'simulacro', texto: T.inicio.pasoSimulacro };
}
