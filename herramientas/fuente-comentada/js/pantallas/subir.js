import { CONFIG } from '../config.js';
import { ctx } from '../estado.js';
import { icono } from '../dibujos.js';
import { leccionesDe } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';

// SUBIR: elegir un archivo, ver qué ha encontrado la app (o sus errores) y
// tus temas subidos. Se abre desde Ajustes. El cuerpo se reutiliza en el
// inicio cuando todavía no hay ningún tema.
// La copia de seguridad está en su propia función porque sale en Ajustes y
// en ese inicio vacío (para recuperar tu progreso en un móvil nuevo).

function resultado(p) {
  if (p?.errores) {
    return `<div class="errores-lista" role="alert"><strong>${T.subir.noLeido}</strong><ul>${p.errores.slice(0, 8).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      ${p.errores.length > 8 ? `<p>${T.subir.masErrores(p.errores.length - 8)}</p>` : ''}</div>`;
  }
  if (!p?.unidad) return '';
  return `<div class="tarjeta" style="margin-top:12px">
      <p class="nota" style="margin:0;font-weight:800">${T.subir.detectado}</p>
      <p class="dato" style="margin:6px 0 0">${esc(p.archivo)}</p>
      ${p.unidad.preguntas.length ? `<p class="nota" style="margin-top:2px">${T.subir.encontradas(p.unidad.preguntas.length)}</p>` : ''}
      ${p.unidad.supuestos.length ? `<p class="nota" style="margin-top:2px">${T.supuestos.subirEncontrados(p.unidad.supuestos.length)}</p>` : ''}
      ${p.unidad.preguntas.length ? `<div class="pildoras">${leccionesDe(p.unidad).map((g, i) => `<span class="pildora">${T.subir.leccion(i + 1, g.length)}</span>`).join('')}</div>
      <p class="nota">${T.subir.seDivide}</p>` : ''}
    </div>
    <label class="campo" for="nombre-unidad">${T.subir.nombreUnidad}</label>
    <input class="texto" id="nombre-unidad" value="${esc(p.unidad.meta.nombre)}">
    <button class="boton" data-accion="crear-unidad">${T.subir.crear}</button>`;
}

function varios(r) {
  if (!r) return '';
  return `<div class="tarjeta" role="status" style="margin-top:12px">
    <p class="dato" style="margin:0">${T.subirVarios.resumen(r.anadidos.length)}</p>
    ${r.anadidos.length ? `<ul class="nota">${r.anadidos.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${r.errores.map((e) => `<div class="errores-lista"><strong>${esc(T.subirVarios.conErrores(e.archivo))}</strong><ul>${e.errores.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}
  </div>`;
}

export function cuerpoSubir() {
  const { vista, estado } = ctx;
  const propias = estado.importadas;
  return `
    <label class="zona-archivo" for="archivo">
      <span class="circulo-icono">${icono('subir', 28)}</span>
      <strong>${T.subir.elegir}</strong><small>${T.subir.formatos}</small>
    </label>
    <input type="file" id="archivo" accept=".json,.csv,.txt,application/json,text/csv" class="oculto-visual" data-cambio="archivo" multiple>
    ${resultado(vista.importacion)}
    ${varios(vista.varios)}
    <div class="consejo">${T.subir.consejo}</div>
    <a class="boton boton-secundario" href="preguntas/constitucion.json" download="ejemplo-fidget-study.json">${T.subir.ejemplo}</a>

    ${propias.length ? `<h2 class="seccion">${T.subir.tusTemas}</h2><div class="lista-unidades">${propias.map((u) => `
      <div class="fila-unidad"><span>${esc(u.meta.nombre)} · ${u.preguntas.length ? T.subir.preguntas(u.preguntas.length) : T.supuestos.subirEncontrados((u.supuestos || []).length)}</span>
      <button data-accion="quitar-unidad" data-valor="${esc(u.id)}">${vista.confirmarQuitar === u.id ? T.subir.confirmarQuitar : T.subir.quitar}</button></div>`).join('')}</div>` : ''}`;
}

export function copiaSeguridad() {
  const { vista } = ctx;
  return `
    <h2 class="seccion">${T.subir.copia}</h2>
    <p class="nota">${T.subir.copiaNota}</p>
    <div class="fila-botones">
      <button class="boton boton-secundario" data-accion="exportar">${T.subir.descargar}</button>
      <label class="boton boton-secundario" for="restaurar">${T.subir.restaurar}</label>
    </div>
    <input type="file" id="restaurar" accept=".json,application/json" class="oculto-visual" data-cambio="restaurar">
    ${vista.mensaje ? `<p class="nota" role="status" style="font-weight:800">${esc(vista.mensaje)}</p>` : ''}
    ${espacioFinal}`;
}

// Subir cuelga de Ajustes: la flecha vuelve allí y ninguna pestaña de la barra queda marcada.
export const subir = () => `<div class="pantalla">${cabecera(T.subir.titulo, 'ajustes', T.volverAjustes)}${cuerpoSubir()}${espacioFinal}</div>${nav('')}`;
