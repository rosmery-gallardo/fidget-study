import { ctx } from '../estado.js';
import { ICONO, espiralTemporizador, icono } from '../dibujos.js';
import { LETRAS } from '../importar.js';
import { T } from '../textos.js';
import { azar, esc } from '../utilidades.js';
import { CONFIG } from '../config.js';
import { ocultasDe, puedeComodin } from '../juego.js';

// LECCIÓN: una pregunta cada vez, a pantalla completa, sin distracciones.
// Tres momentos: sin responder → respondida (panel con explicación) → siguiente.

function opciones(q, s) {
  const ocultas = ocultasDe(s);
  return `<div class="opciones">${q.opciones.map((op, i) => {
    if (!s.respuesta && ocultas.includes(i)) return '';
    let clase = 'opcion';
    let marca = '';
    // El resultado no se indica solo con color: lleva icono y un texto para lectores de pantalla
    if (s.respuesta && i === q.correcta) { clase += ' opcion-correcta'; marca = `<span class="oculto-visual">${T.leccion.correctaOculto}</span>${icono('check', 22)}`; }
    else if (s.respuesta && i === s.respuesta.elegida) { clase += ' opcion-fallada'; marca = `<span class="oculto-visual">${T.leccion.tuRespuesta}</span>${icono('equis', 22)}`; }
    return `<button class="${clase}" data-accion="responder" data-valor="${i}" ${s.respuesta ? 'disabled' : ''}>${LETRAS[i]} · ${esc(op)}${marca}</button>`;
  }).join('')}</div>`;
}

function panelTarjeta(s) {
  if (s.respuesta) return '';
  if (!s.revelada) {
    return `<div class="panel panel-neutro"><p style="margin:0">${T.leccion.piensa}</p>
      <button class="boton" data-accion="revelar">${T.leccion.verRespuesta}</button></div>`;
  }
  return `<div class="panel panel-neutro"><h2>${T.leccion.teLaSabias}</h2>
    <div class="fila-botones"><button class="boton boton-mal" data-accion="autoevaluar" data-valor="0">${T.leccion.noMeLaSe}</button>
    <button class="boton boton-bien" data-accion="autoevaluar" data-valor="1">${T.leccion.meLaSe}</button></div></div>`;
}

function panelResultado(q, bien) {
  const titular = `${azar(bien ? T.leccion.bien : T.leccion.mal)} ${T.leccion.xp(bien ? CONFIG.xpAcierto : CONFIG.xpFallo)}`;
  const correcta = !bien && q.tipo === 'test' ? `<p>${T.leccion.laCorrecta(LETRAS[q.correcta])} ${esc(q.opciones[q.correcta])}.</p>` : '';
  return `<div class="panel ${bien ? 'panel-bien' : 'panel-mal'}">
    <h2>${titular}</h2>${correcta}
    ${q.explicacion ? `<p>${esc(q.explicacion)}</p>` : ''}
    ${q.truco ? `<p><b>${T.leccion.truco}</b> ${esc(q.truco)}</p>` : ''}
    ${!bien ? `<p class="nota-pequena">${T.leccion.volvera}</p>` : ''}
    <button class="boton" data-accion="siguiente">${T.leccion.continuar}</button></div>`;
}

export function leccion() {
  const s = ctx.sesion;
  const { q, unidadId } = s.cola[s.indice];
  const total = s.cola.length;
  const tituloTipo = T.leccion.titulo[s.tipo];
  const titulo = typeof tituloTipo === 'function' ? tituloTipo(s.leccion + 1) : tituloTipo;
  const tema = ctx.unidades.find((u) => u.id === unidadId)?.meta.nombre || '';
  const conTiempo = ctx.estado.ajustes.temporizador;

  const cuerpo = q.tipo === 'test'
    ? opciones(q, s) + (puedeComodin(s, q) ? `<button class="boton boton-secundario boton-pequeno boton-comodin" data-accion="comodin">${T.juego.usarComodin(ctx.estado.comodines)}</button>` : '')
    : (s.revelada || s.respuesta ? `<div class="respuesta-tarjeta">${esc(q.respuesta)}</div>` : '');
  const panel = s.respuesta ? panelResultado(q, s.respuesta.correcta) : (q.tipo === 'test' ? '' : panelTarjeta(s));

  return `<div class="pantalla" style="padding-bottom:0">
    <div class="cabecera-leccion">
      <button class="boton-icono" data-accion="salir" aria-label="${T.leccion.salir}">${ICONO.cerrar}</button>
      <div class="progreso" role="progressbar" aria-label="${esc(titulo)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${s.indice}"><div style="width:${(s.indice / total) * 100}%"></div></div>
      ${espiralTemporizador(conTiempo, conTiempo ? T.leccion.temporizador : T.leccion.girar)}
    </div>
    <h1 class="contexto">${esc(T.leccion.contexto(titulo, s.indice + 1, total, tema))}</h1>
    <div id="aviso-tiempo"></div>
    <div class="pregunta"><p>${esc(q.pregunta)}</p>
      <button class="boton-icono" data-accion="leer" aria-label="${T.leccion.escuchar}">${ICONO.altavoz}</button></div>
    ${cuerpo}
    <div class="espaciador"></div>
    ${panel}
  </div>`;
}
