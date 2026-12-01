import { ICONO } from '../dibujos.js';
import { T } from '../textos.js';

const SECCIONES = [
  ['inicio', 'casa'], ['escuchar', 'cascos'], ['subir', 'subir'], ['ajustes', 'ajustes'],
];

export function nav(actual) {
  const botones = SECCIONES.map(([id, ico]) =>
    `<button data-accion="ir" data-valor="${id}" ${actual === id ? 'aria-current="page"' : ''}>${ICONO[ico]}${T.nav[id]}</button>`).join('');
  return `<nav class="nav" aria-label="${T.nav.etiqueta}">${botones}</nav>`;
}

export const cabecera = (titulo) =>
  `<div class="titulo-pantalla"><button class="boton-icono" data-accion="ir" data-valor="inicio" aria-label="${T.volver}">${ICONO.atras}</button><h1>${titulo}</h1></div>`;

export const botonAccion = (accion, clase, icono, titulo, sub) =>
  `<button class="accion ${clase}" data-accion="${accion}">${ICONO[icono]}<span><strong>${titulo}</strong><span class="sub">${sub}</span></span>${ICONO.flecha}</button>`;

export const espacioFinal = '<div style="height:16px"></div>';
