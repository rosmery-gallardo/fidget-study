import { ctx } from '../estado.js';
import { ICONO } from '../dibujos.js';
import { T } from '../textos.js';

const SECCIONES = [
  ['inicio', 'casa'], ['temas', 'libro'], ['practicar', 'diana'], ['progreso', 'grafica'],
];

export function nav(actual) {
  const botones = SECCIONES.map(([id, ico]) =>
    `<button data-accion="ir" data-valor="${id}" ${actual === id ? 'aria-current="page"' : ''}>${ICONO[ico]}${T.nav[id]}</button>`).join('');
  return `<nav class="nav" aria-label="${T.nav.etiqueta}">${botones}</nav>`;
}

// Solo aparece si has abierto el espacio de idiomas en este móvil.
export function espacios() {
  let activo = false;
  try { activo = Boolean(globalThis.localStorage?.getItem('fidget-idiomas-v1')); } catch { }
  return activo ? `<nav class="espacios" aria-label="${T.espacios.etiqueta}"><a href="index.html" aria-current="page">${T.espacios.oposicion}</a><a href="idiomas/index.html">${T.espacios.idiomas}</a></nav>` : '';
}

export const botonInstalar = () => botonAccion('instalar', 'accion-instalar', 'subir', T.instalar.titulo, T.instalar.sub)
  + (ctx.vista.pasosInstalar ? `<div class="consejo pasos-instalar"><strong tabindex="-1">${T.instalar.desdeMenu}</strong><ul>${T.instalar.pasos.map(([n, p]) => `<li><b>${n}:</b> ${p}</li>`).join('')}</ul></div>` : '');

export const cabecera = (titulo, destino = 'inicio', etiqueta = T.volver) =>
  `<div class="titulo-pantalla"><button class="boton-icono" data-accion="ir" data-valor="${destino}" aria-label="${etiqueta}">${ICONO.atras}</button><h1>${titulo}</h1></div>`;

export const botonAccion = (accion, clase, icono, titulo, sub) =>
  `<button class="accion ${clase}" data-accion="${accion}">${ICONO[icono]}<span><strong>${titulo}</strong><span class="sub">${sub}</span></span>${ICONO.flecha}</button>`;

export const reglasExamen = () => `<div class="consejo reglas-examen"><strong>${T.supuestos.reglasTitulo}</strong>
  <ul>${T.supuestos.reglas.map((r) => `<li>${r}</li>`).join('')}</ul></div>`;

export const espacioFinal = '<div style="height:16px"></div>';
