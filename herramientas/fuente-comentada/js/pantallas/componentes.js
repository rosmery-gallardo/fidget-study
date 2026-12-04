import { ICONO } from '../dibujos.js';
import { T } from '../textos.js';

// Piezas que se repiten en varias pantallas. Si cambias la barra de abajo o
// la cabecera aquí, cambia en todas a la vez.

// Las pantallas de la barra inferior. Para añadir una: una línea aquí y su
// archivo en esta carpeta (registrado en index.js).
// Son 4 porque es lo que cabe bien en un móvil pequeño. Ajustes no está en
// la barra: se abre con el engranaje del inicio y dentro tiene Subir y la
// copia de seguridad, que se usan poco.
const SECCIONES = [
  ['inicio', 'casa'], ['temas', 'libro'], ['practicar', 'diana'], ['progreso', 'grafica'],
];

// aria-current="page" marca la pantalla activa: el CSS la pinta en lila y
// los lectores de pantalla dicen "página actual".
export function nav(actual) {
  const botones = SECCIONES.map(([id, ico]) =>
    `<button data-accion="ir" data-valor="${id}" ${actual === id ? 'aria-current="page"' : ''}>${ICONO[ico]}${T.nav[id]}</button>`).join('');
  return `<nav class="nav" aria-label="${T.nav.etiqueta}">${botones}</nav>`;
}

// La flecha de volver lleva al inicio, salvo en pantallas que cuelgan de
// otra (Subir cuelga de Ajustes): entonces se le pasa adónde volver.
export const cabecera = (titulo, destino = 'inicio', etiqueta = T.volver) =>
  `<div class="titulo-pantalla"><button class="boton-icono" data-accion="ir" data-valor="${destino}" aria-label="${etiqueta}">${ICONO.atras}</button><h1>${titulo}</h1></div>`;

// Botón grande de atajo del inicio (Solo 1 pregunta, Repaso, Errores).
export const botonAccion = (accion, clase, icono, titulo, sub) =>
  `<button class="accion ${clase}" data-accion="${accion}">${ICONO[icono]}<span><strong>${titulo}</strong><span class="sub">${sub}</span></span>${ICONO.flecha}</button>`;

// Las reglas de las bases que hacen que no te corrijan el supuesto o te
// bajen nota. Salen en la lista de supuestos y antes de escribir en Resolver.
export const reglasExamen = () => `<div class="consejo reglas-examen"><strong>${T.supuestos.reglasTitulo}</strong>
  <ul>${T.supuestos.reglas.map((r) => `<li>${r}</li>`).join('')}</ul></div>`;

export const espacioFinal = '<div style="height:16px"></div>';
