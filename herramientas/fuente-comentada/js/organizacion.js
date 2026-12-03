import { BLOQUES } from './config.js';
import { ctx } from './estado.js';

// Ordena los temas para estudiar de arriba abajo: el temario por bloques en el
// orden de BLOQUES (config.js) y, dentro de cada bloque, por número de tema; los
// exámenes oficiales del más reciente al más antiguo, ingreso libre antes que
// promoción interna.
const posBloque = (b) => {
  const i = BLOQUES.findIndex((x) => x.id === b);
  return i === -1 ? BLOQUES.length : i;
};

// Cada archivo dice su grupo en meta.grupo: temario, examen o supuestos.
const grupoDe = (u) => u.meta.grupo || (u.meta.anio ? 'examen' : 'temario');

// Devuelve los grupos con su título y sus temas, listos para dibujar la lista.
export function gruposDeTemas(unidades = ctx.unidades) {
  const temario = unidades.filter((u) => grupoDe(u) === 'temario' && u.meta.bloque);
  const examenes = unidades.filter((u) => grupoDe(u) === 'examen');
  const otros = unidades.filter((u) => !temario.includes(u) && !examenes.includes(u));
  const grupos = BLOQUES.map((b) => ({
    tipo: 'bloque', bloque: b.id, nombre: b.titulo,
    unidades: temario.filter((u) => u.meta.bloque === b.id).sort((a, c) => (a.meta.tema || 0) - (c.meta.tema || 0)),
  })).filter((g) => g.unidades.length);
  const sinBloque = temario.filter((u) => posBloque(u.meta.bloque) === BLOQUES.length);
  if (examenes.length) {
    grupos.push({
      tipo: 'examenes',
      unidades: examenes.sort((a, c) => (c.meta.anio || 0) - (a.meta.anio || 0) || String(a.meta.turno).localeCompare(String(c.meta.turno))),
    });
  }
  if (otros.length || sinBloque.length) grupos.push({ tipo: 'otros', unidades: [...sinBloque, ...otros] });
  return grupos;
}

export const esTemario = (u) => Boolean(u) && grupoDe(u) === 'temario' && Boolean(u.meta.bloque);
// Las paradas del mapa: el temario. Si no hay temario (temas propios sin bloque), todos.
export const unidadesDelMapa = (unidades = ctx.unidades) => (unidades.some(esTemario) ? unidades.filter(esTemario) : unidades);

export const unidadesOrdenadas = () => gruposDeTemas().flatMap((g) => g.unidades);
