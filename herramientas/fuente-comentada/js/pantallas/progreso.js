import { estadisticasPorGrupo, notasDeSupuestos, temasFlojos, ultimosSimulacros } from '../progreso.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';

const P = T.progreso;

// Pantalla «Tu progreso»: temas para repasar primero, avance por bloque,
// historial de simulacros y notas estimadas de la prueba escrita.
const barra = (pct, etiqueta) =>
  `<div class="barra barra-fina" role="progressbar" aria-label="${esc(etiqueta)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div style="width:${pct}%"></div></div>`;

function flojos() {
  const flojosDe = temasFlojos();
  if (!flojosDe.length) return `<p class="nota">${P.sinDatos}</p>`;
  return `<p class="nota">${P.flojosIntro}</p><ul class="lista-temas">${flojosDe.map((e) => `<li class="fila-tema fila-estatica">
    <span><strong>${esc(e.unidad.meta.nombre)}</strong><span class="nota-pequena">${P.fila(e.vistas, e.total, e.fallos)}</span></span>
    <button class="boton boton-pequeno boton-ajustado" data-accion="practicar-tema" data-valor="${esc(e.unidad.id)}" aria-label="${esc(P.practicar(e.unidad.meta.nombre))}">${P.practicarCorto}</button></li>`).join('')}</ul>`;
}

function bloques() {
  return estadisticasPorGrupo().map((g) => {
    const total = g.filas.reduce((a, f) => a + f.total, 0);
    const vistas = g.filas.reduce((a, f) => a + f.vistas, 0);
    const pct = total ? Math.round((vistas / total) * 100) : 0;
    const titulo = g.tipo === 'bloque' ? T.temas.bloque(g.bloque, g.nombre) : g.tipo === 'examenes' ? T.temas.examenes : T.temas.otros;
    return `<div class="tarjeta tarjeta-bloque"><strong>${esc(titulo)}</strong>${barra(pct, titulo)}<span class="nota-pequena">${P.fila(vistas, total, g.filas.reduce((a, f) => a + f.fallos, 0))}</span></div>`;
  }).join('');
}

function simulacros() {
  const ultimos = ultimosSimulacros();
  if (!ultimos.length) return `<p class="nota">${P.sinSimulacros}</p>`;
  return `<ul class="lista-temas">${ultimos.map((s) => `<li class="fila-tema fila-estatica"><span>${esc(P.filaSimulacro(new Date(`${s.fecha}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }), s.nota.toLocaleString('es-ES'), s.total))}</span></li>`).join('')}</ul>`;
}

function supuestos() {
  const notas = notasDeSupuestos();
  if (!notas.length) return `<p class="nota">${P.sinSupuestos}</p>`;
  return `<ul class="lista-temas">${notas.map(({ sup, ap, p }) => `<li class="fila-tema fila-estatica"><span>${esc(P.filaSupuesto(sup.titulo, ap.id.toUpperCase(), p.notaEstimada.toLocaleString('es-ES')))}</span></li>`).join('')}</ul>`;
}

export const progreso = () => `<div class="pantalla">${cabecera(P.titulo)}
  <h2 class="seccion">${P.flojos}</h2>${flojos()}
  <h2 class="seccion">${P.porBloque}</h2>${bloques()}
  <h2 class="seccion">${P.simulacros}</h2>${simulacros()}
  <h2 class="seccion">${P.supuestos}</h2>${supuestos()}
  ${espacioFinal}
</div>${nav('progreso')}`;
