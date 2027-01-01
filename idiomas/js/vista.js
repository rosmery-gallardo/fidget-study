import { ctx } from './estado.js';
import { T } from './textos.js';

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const al = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
export const todos = (sel, fn) => document.querySelectorAll(sel).forEach((e, i) => fn(e, i));
export const anunciar = (t) => { $('anuncios').textContent = t; };
export const go = (id, texto, extra = '') => `<button class="go" id="${id}" ${extra}>${esc(texto)}</button>`;
export const skip = (id, texto) => `<button class="skip" id="${id}">${esc(texto)}</button>`;
export const caja = (titulo, texto) => `<div class="paso"><b>${esc(titulo)}</b>${esc(texto)}</div>`;
export const tira = (k) => `<ol class="pasos">${T.pasos.map((t, i) => `<li class="${i < k ? 'ya' : i === k ? 'es' : ''}"${i === k ? ' aria-current="step"' : ''}>${t}</li>`).join('')}</ol>`;

const CERRAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
let volver = () => {};
export const alVolver = (fn) => { volver = fn; };
export const irInicio = () => volver();

function enfocar() {
  const t = document.querySelector('h1');
  if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  scrollTo(0, 0);
}

export function pintar(html, enfoque = true) {
  $('app').innerHTML = html;
  if (enfoque) enfocar();
}

export function escena(paso, total, cuerpo, pie = '') {
  const barra = total ? `<div class="road"><i style="width:${(100 * paso) / total}%"></i></div><span class="cuenta">${total > 1 ? `${paso}/${total}` : ''}</span>` : '';
  pintar(`<section class="viaje"><div class="alto"><button id="salir" aria-label="${T.salir}">${CERRAR}</button>${barra}</div><div class="escena" id="escena">${cuerpo}</div><div class="pie" id="pie">${pie}</div></section>`);
  al('salir', volver);
  al('volver', volver);
}

// El tema y el tamaño de letra son los que elegiste en Ajustes de Fidget.
export function aplicarAjustes() {
  let a = {};
  try { a = JSON.parse(ctx.almacen.getItem('fidget-study-v1'))?.ajustes || {}; } catch { }
  const r = document.documentElement;
  if (['claro', 'oscuro'].includes(a.tema)) r.dataset.tema = a.tema;
  if (a.letra) r.dataset.letra = a.letra;
}
