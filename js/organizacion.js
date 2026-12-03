import { BLOQUES } from './config.js';
import { ctx } from './estado.js';

const posBloque = (b) => {
  const i = BLOQUES.findIndex((x) => x.id === b);
  return i === -1 ? BLOQUES.length : i;
};

const grupoDe = (u) => u.meta.grupo || (u.meta.anio ? 'examen' : 'temario');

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
export const unidadesDelMapa = (unidades = ctx.unidades) => (unidades.some(esTemario) ? unidades.filter(esTemario) : unidades);

export const unidadesOrdenadas = () => gruposDeTemas().flatMap((g) => g.unidades);
