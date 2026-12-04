import { leccionActual, pendientesDeRepaso, preguntasConError, unidadActiva } from './temas.js';
import { T } from './textos.js';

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
