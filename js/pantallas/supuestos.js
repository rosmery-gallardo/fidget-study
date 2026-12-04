import { ctx } from '../estado.js';
import { ICONO } from '../dibujos.js';
import { NIVELES, nivelSiguiente, pendientesSupuestos, progresoDe, recomendado } from '../supuestos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, cabecera, espacioFinal, nav, reglasExamen } from './componentes.js';

const S = T.supuestos;

function botonNivel(fila, i) {
  const p = progresoDe(fila.clave);
  const nombre = S.niveles[NIVELES[i]];
  const letra = fila.ap.id.toUpperCase();
  if (i > p.nivel) {
    return `<span class="nivel nivel-bloqueado" role="img" aria-label="${esc(S.nivelBloqueado(nombre))}">${ICONO.candado}<span aria-hidden="true">${nombre}</span></span>`;
  }
  const hecho = i < p.nivel;
  return `<button class="nivel${hecho ? ' nivel-hecho' : ''}${i === nivelSiguiente(fila.clave) ? ' nivel-actual' : ''}"
    data-accion="caso" data-valor="${esc(fila.clave)}|${i}"
    aria-label="${esc(S.empezarNivel(nombre, letra))}${hecho ? ` (${S.hecho})` : ''}">${hecho ? ICONO.check : ''}<span>${nombre}</span></button>`;
}

function apartado(fila) {
  const p = progresoDe(fila.clave);
  return `<li class="apartado">
    <p><strong>${S.apartado(esc(fila.ap.id.toUpperCase()))}</strong>${p.faltan.length ? ` <span class="pildora pildora-repaso">${S.aRepasar}</span>` : ''}<br>${esc(fila.ap.pregunta)}</p>
    <div class="niveles">${NIVELES.map((_, i) => botonNivel(fila, i)).join('')}</div>
  </li>`;
}

function supuesto(sup, s) {
  const filas = sup.apartados.map((ap, a) => ({ sup, ap, clave: `${sup.id}/${ap.id}`, s, a }));
  return `<section class="tarjeta supuesto" aria-labelledby="sup-${s}">
    <h2 id="sup-${s}" class="seccion">${esc(sup.titulo)}</h2>
    <ul class="apartados">${filas.map(apartado).join('')}</ul>
  </section>`;
}

export function supuestos() {
  const casos = ctx.supuestos;
  if (!casos.length) {
    return `<div class="pantalla">${cabecera(S.titulo)}<p class="nota">${S.sinSupuestos}</p></div>${nav('practicar')}`;
  }
  const rec = recomendado();
  const pendientes = pendientesSupuestos().length;
  const recSub = rec ? S.recomendadoSub(esc(rec.sup.titulo), S.niveles[NIVELES[nivelSiguiente(rec.clave)]]) : '';
  return `<div class="pantalla">${cabecera(S.titulo)}
    <p class="nota">${S.intro}</p>
    ${rec ? botonAccion('caso-recomendado', 'accion-una', 'rayo', S.recomendado, `${recSub}${pendientes ? ` · ${S.pendientes(pendientes)}` : ''}`) : ''}
    ${casos.map(supuesto).join('')}
    ${reglasExamen()}
    ${espacioFinal}
  </div>${nav('practicar')}`;
}
