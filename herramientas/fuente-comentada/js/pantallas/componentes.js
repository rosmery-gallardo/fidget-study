import { ICONO } from '../dibujos.js';
import { T } from '../textos.js';

// Piezas que se repiten en varias pantallas. Si cambias la barra de abajo o
// la cabecera aquí, cambia en todas a la vez.

// Las pantallas de la barra inferior. Para añadir una: una línea aquí y su
// archivo en esta carpeta (registrado en index.js).
const SECCIONES = [
  ['inicio', 'casa'], ['escuchar', 'cascos'], ['subir', 'subir'], ['ajustes', 'ajustes'],
];

// aria-current="page" marca la pantalla activa: el CSS la pinta en lila y
// los lectores de pantalla dicen "página actual".
export function nav(actual) {
  const botones = SECCIONES.map(([id, ico]) =>
    `<button data-accion="ir" data-valor="${id}" ${actual === id ? 'aria-current="page"' : ''}>${ICONO[ico]}${T.nav[id]}</button>`).join('');
  return `<nav class="nav" aria-label="${T.nav.etiqueta}">${botones}</nav>`;
}

export const cabecera = (titulo) =>
  `<div class="titulo-pantalla"><button class="boton-icono" data-accion="ir" data-valor="inicio" aria-label="${T.volver}">${ICONO.atras}</button><h1>${titulo}</h1></div>`;

// Botón grande de atajo del inicio (Solo 1 pregunta, Repaso, Errores).
export const botonAccion = (accion, clase, icono, titulo, sub) =>
  `<button class="accion ${clase}" data-accion="${accion}">${ICONO[icono]}<span><strong>${titulo}</strong><span class="sub">${sub}</span></span>${ICONO.flecha}</button>`;

export const espacioFinal = '<div style="height:16px"></div>';
