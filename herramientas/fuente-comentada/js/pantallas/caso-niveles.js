import { icono } from '../dibujos.js';
import { CRITERIOS, NOTA, notaEstimada, pasosAEvaluar, pasosEvaluados, todoEvaluado } from '../supuestos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { reglasExamen } from './componentes.js';

// Cómo se dibuja cada uno de los 4 niveles. Un nivel = una función.
// Para añadir un nivel nuevo: su función aquí, su nombre en NIVEL_PANTALLA
// y en NIVELES (supuestos.js), y sus textos en textos-supuestos.js.
const S = T.supuestos;

// Un paso con su nombre, su texto y, si toca, su porqué.
const pasoCompleto = (p, conPorque) => `<strong class="etiqueta-paso">${esc(p.etiqueta)}</strong>
  <p>${esc(p.texto)}</p>${conPorque && p.porque ? `<p class="porque"><b>${S.porque}</b> ${esc(p.porque)}</p>` : ''}`;

// Ver: los pasos aparecen de uno en uno. Antes de leer el porqué se pide
// pensarlo. Los pasos anteriores quedan visibles para no tener que recordarlos.
export function nivelVer(c) {
  const pasos = c.ap.pasos;
  const ultimo = c.paso === pasos.length - 1;
  const vistos = pasos.slice(0, c.paso + 1).map((p, i) => {
    const actual = i === c.paso;
    return `<li class="paso${actual ? ' paso-actual' : ''}"${actual ? ' id="paso-actual"' : ''}>
      <span class="nota-pequena">${S.pasoDe(i + 1, pasos.length)}</span>${pasoCompleto(p, !actual || c.porqueVisto)}</li>`;
  }).join('');
  const panel = !c.porqueVisto && pasos[c.paso].porque
    ? `<div class="panel panel-neutro"><p style="margin:0">${S.piensaPorque}</p><button class="boton" data-accion="caso-porque">${S.verPorque}</button></div>`
    : `<div class="panel panel-neutro"><button class="boton" data-accion="${ultimo ? 'caso-terminar' : 'caso-paso'}">${ultimo ? S.terminarVer : S.siguientePaso}</button></div>`;
  return `<ol class="pasos">${vistos}</ol><div class="espaciador"></div>${panel}`;
}

// Una fila de Ordenar. Al comprobar, cada fila lleva marca de bien o mal con
// icono y texto oculto, no solo color (WCAG 1.4.1).
function filaOrden(c, original, pos) {
  const p = c.ap.pasos[original];
  const bien = original === pos;
  const marca = c.comprobado
    ? (bien ? `<span class="oculto-visual">${S.enSuSitio}</span>${icono('check', 20)}` : `<span class="oculto-visual">${S.fueraDeSitio(original + 1)}</span>${icono('equis', 20)}`)
    : '';
  const clase = c.comprobado ? (bien ? ' orden-bien' : ' orden-mal') : '';
  return `<li class="fila-orden${clase}">
    <span class="numero" aria-hidden="true">${pos + 1}</span>
    <span class="contenido-orden"><span class="oculto-visual">${S.posicion(pos + 1)}:</span><strong>${esc(p.etiqueta)}</strong><span class="nota-pequena">${esc(p.texto)}</span></span>
    ${marca}
    <span class="flechas">
      <button class="boton-icono" data-accion="caso-mover" data-valor="${pos}|-1" aria-label="${esc(S.subir(p.etiqueta))}" ${pos === 0 ? 'disabled' : ''}>${icono('arriba', 20)}</button>
      <button class="boton-icono" data-accion="caso-mover" data-valor="${pos}|1" aria-label="${esc(S.bajar(p.etiqueta))}" ${pos === c.orden.length - 1 ? 'disabled' : ''}>${icono('abajo', 20)}</button>
    </span></li>`;
}

// Ordenar: si fallas, dice cuántos están en su sitio y deja volver a probar.
export function nivelOrdenar(c) {
  const enSitio = c.orden.filter((v, i) => v === i).length;
  const total = c.orden.length;
  let panel = `<div class="panel panel-neutro"><button class="boton" data-accion="caso-comprobar">${S.comprobar}</button></div>`;
  if (c.ordenVisto) {
    panel = `<div class="panel panel-neutro"><h2>${S.ordenVisto}</h2><button class="boton" data-accion="caso-terminar">${S.terminar}</button></div>`;
  } else if (c.comprobado && enSitio === total) {
    panel = `<div class="panel panel-bien"><h2>${S.ordenBien}</h2><button class="boton" data-accion="caso-terminar">${S.terminar}</button></div>`;
  } else if (c.comprobado) {
    panel = `<div class="panel panel-mal"><h2>${S.ordenMal(enSitio, total)}</h2>
      <div class="fila-botones"><button class="boton boton-secundario" data-accion="caso-ver-orden">${S.verOrden}</button>
      <button class="boton" data-accion="caso-comprobar">${S.comprobar}</button></div></div>`;
  }
  return `<p class="nota">${S.ordenarAyuda}</p><ol class="orden">${c.orden.map((o, pos) => filaOrden(c, o, pos)).join('')}</ol>
    <div class="espaciador"></div>${panel}`;
}

// Los tres botones de autoevaluación de un paso, agrupados con fieldset y
// legend. aria-pressed dice al lector de pantalla cuál está marcado.
function botonesNota(c, i) {
  const p = c.ap.pasos[i];
  const boton = (clave, clase) => `<button class="boton boton-pequeno ${clase}" data-accion="caso-nota" data-valor="${i}|${NOTA[clave]}"
    aria-pressed="${c.evaluacion[i] === NOTA[clave]}">${S.notas[clave]}</button>`;
  return `<fieldset class="grupo-nota"><legend>${esc(S.grupoNota(p.etiqueta))}</legend>
    <div class="notas">${boton('bien', 'nota-bien')}${boton('medias', 'nota-medias')}${boton('falta', 'nota-falta')}</div></fieldset>`;
}

const escrito = (texto) => `<p class="escrito"><b>${S.loQueEscribiste}</b> ${texto ? esc(texto) : S.nada}</p>`;

// Nivel Resolver: los tres criterios que el tribunal valora juntos (20 puntos)
// y la nota estimada sobre 50.
function criterios(c) {
  if (!pasosEvaluados()) return '';
  const C = T.criterios;
  const grupo = (k) => {
    const b = (v, etiqueta, clase) => `<button class="boton boton-pequeno ${clase}" data-accion="caso-criterio" data-valor="${k}|${v}" aria-pressed="${c.criterios[k] === v}">${etiqueta}</button>`;
    return `<fieldset class="grupo-nota"><legend>${C[k]}</legend><span class="nota-pequena">${C[`${k}Ayuda`]}</span>
      <div class="notas">${b(NOTA.bien, C.si, 'nota-bien')}${b(NOTA.medias, C.medias, 'nota-medias')}${b(NOTA.falta, C.no, 'nota-falta')}</div></fieldset>`;
  };
  const listos = Object.keys(CRITERIOS).every((k) => c.criterios[k] !== undefined);
  return `<section class="tarjeta criterios" aria-labelledby="titulo-criterios"><h2 class="seccion" id="titulo-criterios">${C.titulo}</h2>
    <p class="nota-pequena">${C.intro}</p>${Object.keys(CRITERIOS).map(grupo).join('')}
    ${listos ? `<p class="nota-grande-caso" role="status">${C.nota(notaEstimada(c).toLocaleString('es-ES'))}</p>` : ''}</section>`;
}

// Terminar no se activa hasta marcar todos los puntos.
function panelComparar(c) {
  if (!c.comparando) return `<div class="panel panel-neutro"><button class="boton" data-accion="caso-comparar">${S.comparar}</button></div>`;
  const todoMarcado = todoEvaluado();
  const aviso = !pasosEvaluados() ? S.faltaEvaluar : T.criterios.falta;
  return `<div class="panel panel-neutro">${todoMarcado ? '' : `<p style="margin:0">${aviso}</p>`}
    <button class="boton" data-accion="caso-terminar" ${todoMarcado ? '' : 'disabled'}>${S.terminar}</button></div>`;
}

// Completar: los pasos ocultos se cambian por un cuadro de texto. Al comparar,
// se ve lo que escribiste junto a la respuesta modelo.
export function nivelCompletar(c) {
  const filas = c.ap.pasos.map((p, i) => {
    if (!c.ocultos.includes(i)) return `<li class="paso">${pasoCompleto(p, false)}</li>`;
    if (!c.comparando) {
      return `<li class="paso paso-hueco"><label class="etiqueta-paso" for="escrito-${i}">${esc(p.etiqueta)}</label>
        <span class="nota-pequena" id="ayuda-${i}">${S.tuTurno}. ${S.esquemaAyuda}</span>
        <textarea class="texto" id="escrito-${i}" data-escrito="${i}" rows="3" aria-describedby="ayuda-${i}">${esc(c.escrito[i] || '')}</textarea></li>`;
    }
    return `<li class="paso paso-hueco">${escrito(c.escrito[i])}<p class="nota-pequena">${S.modelo}</p>${pasoCompleto(p, true)}${botonesNota(c, i)}</li>`;
  }).join('');
  return `${c.comparando ? `<p class="nota">${S.comparaAyuda}</p>` : ''}<ol class="pasos">${filas}</ol>
    <div class="espaciador"></div>${panelComparar(c)}`;
}

// Resolver: un solo cuadro para toda la solución. Vale un esquema.
export function nivelResolver(c) {
  if (!c.comparando) {
    return `${reglasExamen()}<label class="campo" for="escrito-todo">${S.tuSolucion}</label>
      <p class="nota-pequena" id="ayuda-todo">${S.resolverAyuda}</p>
      <textarea class="texto" id="escrito-todo" data-escrito="todo" rows="10" aria-describedby="ayuda-todo">${esc(c.escrito.todo || '')}</textarea>
      <div class="espaciador"></div>${panelComparar(c)}`;
  }
  const filas = pasosAEvaluar().map((i) => `<li class="paso">${pasoCompleto(c.ap.pasos[i], true)}${botonesNota(c, i)}</li>`).join('');
  return `${escrito(c.escrito.todo)}<p class="nota">${S.comparaAyuda}</p>
    <p class="nota-pequena">${S.modelo}</p><ol class="pasos">${filas}</ol>${criterios(c)}<div class="espaciador"></div>${panelComparar(c)}`;
}

// Registro: el nombre del nivel → la función que lo dibuja.
export const NIVEL_PANTALLA = { ver: nivelVer, ordenar: nivelOrdenar, completar: nivelCompletar, resolver: nivelResolver };
