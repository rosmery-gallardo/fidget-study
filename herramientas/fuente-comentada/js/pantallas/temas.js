import { ctx } from '../estado.js';
import { ICONO } from '../dibujos.js';
import { gruposDeTemas } from '../organizacion.js';
import { aprendido, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';

// Pantalla «Tus temas»: todos los temas agrupados y ordenados (organizacion.js).
// Cada fila es un botón con el nombre visible, sin aria-label, para que el
// nombre accesible coincida con lo que se ve (WCAG 2.5.3).
const titulo = (g) => (g.tipo === 'bloque' ? T.temas.bloque(g.bloque, g.nombre) : g.tipo === 'examenes' ? T.temas.examenes : T.temas.otros);

function fila(u, activa) {
  const es = u.id === activa;
  return `<li><button class="fila-tema${es ? ' fila-tema-actual' : ''}" data-accion="elegir-unidad" data-valor="${esc(u.id)}" ${es ? 'aria-current="true"' : ''}>
    <span><strong>${esc(u.meta.nombre)}</strong><span class="nota-pequena">${T.temas.fila(u.preguntas.length, aprendido(u))}${es ? ` <span class="oculto-visual">${T.temas.actual}</span>` : ''}</span></span>
    ${es ? ICONO.check : ICONO.flecha}</button></li>`;
}

export function temas() {
  const activa = unidadActiva()?.id;
  const grupos = gruposDeTemas();
  return `<div class="pantalla">${cabecera(T.temas.titulo)}
    <p class="nota">${T.temas.intro}</p>
    ${grupos.map((g, i) => `<section aria-labelledby="grupo-${i}">
      <h2 class="seccion" id="grupo-${i}">${esc(titulo(g))}</h2>
      <ul class="lista-temas">${g.unidades.map((u) => fila(u, activa)).join('')}</ul></section>`).join('')}
    ${espacioFinal}
  </div>${nav('inicio')}`;
}
