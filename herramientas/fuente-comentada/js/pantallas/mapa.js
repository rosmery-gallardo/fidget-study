import { ctx } from '../estado.js';
import { ICONO, fidget, icono } from '../dibujos.js';
import { datoDelDia, faltanParaCofre } from '../juego.js';
import { unidadesDelMapa } from '../organizacion.js';
import { DOMINADO } from '../plan.js';
import { aprendido, leccionActual, leccionesDe, leccionesHechas, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';

const ZIG = [0, 70, 0, -70];
const ANCHO = 280;
const ALTO = 150;
const punto = (i) => ({ x: ANCHO / 2 + ZIG[i % ZIG.length], y: i * ALTO + 44 });

function parada(u, i, esActual, jugable) {
  const { x, y } = punto(i);
  const estilo = `style="left:${x}px;top:${y}px"`;
  const nombre = `<span class="parada-nombre">${esc(u.meta.nombre)}</span>`;
  if (esActual && !jugable) {
    return `<div class="parada parada-actual" ${estilo}><button class="nodo nodo-actual" data-accion="elegir-unidad" data-valor="${esc(u.id)}" aria-label="${esc(T.mapa.volver(u.meta.nombre))}">${ICONO.play}</button>
      <span class="etiqueta-empezar">${T.mapa.seguir}</span>${nombre}</div>`;
  }
  if (esActual) {
    const lecciones = leccionesDe(u);
    const hechas = leccionesHechas(u);
    const actual = leccionActual(u);
    const siguiente = actual === -1 ? 0 : actual;
    const minutos = Math.max(2, Math.round((lecciones[siguiente]?.length || 10) * 0.4));
    const pips = lecciones.length > 1 ? `<span class="pips" aria-hidden="true">${lecciones.map((_, k) => `<span class="pip${hechas.includes(k) ? ' pip-hecho' : ''}"></span>`).join('')}</span>` : '';
    return `<div class="parada parada-actual" ${estilo}>
      <button class="nodo nodo-actual" data-accion="leccion" data-valor="${siguiente}" aria-label="${esc(T.mapa.empezar(u.meta.nombre, siguiente + 1, lecciones.length))}">${ICONO.play}</button>
      <span class="etiqueta-empezar">${T.inicio.empezar(minutos)}</span>${pips}${nombre}</div>`;
  }
  const dominado = aprendido(u) >= DOMINADO;
  const terminado = leccionActual(u) === -1;
  const clase = dominado ? 'parada-dominada' : terminado ? 'nodo-hecho' : 'parada-pendiente';
  const contenido = dominado ? icono('bandera', 26) : terminado ? ICONO.check : `<span>${u.meta.tema || i + 1}</span>`;
  const estado = dominado ? T.mapa.dominado : terminado ? T.mapa.terminado : T.mapa.pendiente;
  return `<div class="parada" ${estilo}><button class="nodo ${clase}" data-accion="elegir-unidad" data-valor="${esc(u.id)}" aria-label="${esc(`${u.meta.nombre}: ${estado}`)}">${contenido}</button>${nombre}</div>`;
}

export function mapa() {
  const todas = unidadesDelMapa();
  const activa = unidadActiva();
  const jugable = todas.includes(activa);
  const enMapa = jugable ? activa : todas.find((u) => leccionActual(u) !== -1) || todas[0];
  const indice = Math.max(0, todas.indexOf(enMapa));
  const desde = Math.max(0, indice - 1);
  const ventana = todas.slice(desde, desde + 5);
  const actualEnVentana = indice - desde;
  const puntos = ventana.map((_, i) => punto(i));
  const linea = puntos.map((p) => `${p.x},${p.y + 32}`).join(' ');
  const largo = puntos.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - puntos[i].x, p.y - puntos[i].y), 0);
  const hecho = puntos.slice(1, actualEnVentana + 1).reduce((s, p, i) => s + Math.hypot(p.x - puntos[i].x, p.y - puntos[i].y), 0);
  const gata = punto(actualEnVentana);
  const dato = ctx.vista.dato ? datoDelDia() : null;
  return `<div class="mapa-cabecera"><span>${T.mapa.progreso(indice + 1, todas.length)}</span><span class="chip chip-cofre">${ICONO.cofre}${T.mapa.cofre(faltanParaCofre())}</span></div>
    <div role="status">${dato ? `<div class="tarjeta dato-dia"><strong>${T.mapa.datoTitulo}</strong> ${esc(dato.texto)}<span class="nota-pequena">${esc(dato.tema)}</span></div>` : ''}</div>
    <div class="mapa" style="height:${ventana.length * ALTO + 20}px">
      <svg class="mapa-linea" width="${ANCHO}" height="${ventana.length * ALTO + 20}" aria-hidden="true">
        <polyline points="${linea}" class="linea-pendiente"/>
        <polyline id="linea-hecha" points="${linea}" class="linea-hecha" stroke-dasharray="${largo}" stroke-dashoffset="${largo - hecho}" data-segmento="${actualEnVentana ? Math.hypot(puntos[actualEnVentana].x - puntos[actualEnVentana - 1].x, puntos[actualEnVentana].y - puntos[actualEnVentana - 1].y) : 0}"/>
      </svg>
      ${ventana.map((u, i) => parada(u, i, i === actualEnVentana, jugable)).join('')}
      <button class="gata-mapa${dato ? ' gata-contenta' : ''}" id="gata-mapa" data-clave="mapa" data-paso="${indice}" style="left:${gata.x + (ZIG[actualEnVentana % ZIG.length] > 0 ? -122 : 50)}px;top:${gata.y - 6}px" data-accion="tocar-gata" aria-label="${T.mapa.tocar}" aria-expanded="${Boolean(dato)}">${fidget(76, dato ? 'feliz' : 'normal')}</button>
    </div>`;
}
