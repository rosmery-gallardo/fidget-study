import { ctx } from '../estado.js';
import { fidget, icono } from '../dibujos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { DECISIONES, casoActual } from '../ventanilla.js';
import { cabecera, espacioFinal } from './componentes.js';

const t = () => T.ventanilla;

function intro() {
  return `<div class="pantalla">${cabecera(t().titulo)}
    <div class="ventanilla-intro">${fidget(110)}<p>${t().intro}</p></div>
    <button class="boton" data-accion="vent-empezar">${t().empezar}</button>${espacioFinal}</div>`;
}

function final(v) {
  const fallos = v.fallos.map((c) => `<li><strong>${esc(c.tramite)}</strong>: ${esc(t().decisiones[c.decision])}. ${esc(c.porque)} <span class="nota-pequena">${esc(c.norma)}</span></li>`).join('');
  return `<div class="pantalla">${cabecera(t().finTitulo)}
    <div class="ventanilla-intro">${fidget(110, 'feliz')}<p class="dato">${t().finAciertos(v.aciertos, v.cola.length)}</p></div>
    ${v.fallos.length ? `<h2>${t().finRepasa}</h2><ul class="lista-fallos">${fallos}</ul>` : `<p>${t().finTodo}</p>`}
    <button class="boton" data-accion="vent-empezar">${t().otroTurno}</button>
    <button class="boton boton-secundario" data-accion="ir" data-valor="inicio">${t().volver}</button>${espacioFinal}</div>`;
}

function boton(d, v, caso) {
  let clase = 'opcion';
  if (v.respuesta && d === caso.decision) clase += ' opcion-correcta';
  else if (v.respuesta && d === v.respuesta.elegida) clase += ' opcion-fallada';
  return `<button class="${clase}" data-accion="vent-decidir" data-valor="${d}" ${v.respuesta ? 'disabled' : ''}>${t().decisiones[d]}${v.respuesta && d === caso.decision ? icono('check', 22) : ''}</button>`;
}

export function ventanilla() {
  const v = ctx.vent;
  if (!v) return intro();
  if (v.terminado) return final(v);
  const caso = casoActual();
  const r = v.respuesta;
  const ultimo = v.indice === v.cola.length - 1;
  return `<div class="pantalla">${cabecera(t().titulo)}
    <p class="nota">${t().contador(v.indice + 1, v.cola.length)}</p>
    <article class="ficha-solicitud"><h2>${esc(caso.tramite)}</h2><ul>${caso.datos.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></article>
    <p class="pregunta-ventanilla"><strong>${t().pregunta}</strong></p>
    <div class="opciones">${DECISIONES.map((d) => boton(d, v, caso)).join('')}</div>
    ${r ? `<div class="panel ${r.bien ? 'panel-bien' : 'panel-mal'}"><h2>${r.bien ? t().bien : t().mal}</h2>
      ${r.bien ? '' : `<p>${t().loCorrecto(t().decisiones[caso.decision])}</p>`}
      <p>${esc(caso.porque)}</p><p class="nota-pequena"><b>${t().norma}</b> ${esc(caso.norma)}</p>
      <button class="boton" data-accion="vent-siguiente">${ultimo ? t().verResultado : t().siguiente}</button></div>` : ''}
    ${espacioFinal}</div>`;
}
