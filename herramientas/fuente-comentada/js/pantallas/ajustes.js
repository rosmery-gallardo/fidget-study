import { ctx } from '../estado.js';
import { esDiaDificil } from '../racha.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, cabecera, nav } from './componentes.js';
import { copiaSeguridad } from './subir.js';

// AJUSTES: accesibilidad y comodidad. Son controles de formulario de verdad
// (radio, checkbox, range) con su <label>, para que funcionen con teclado,
// lector de pantalla y control por voz. data-ajuste="clave" conecta cada
// control con estado.ajustes (lo gestiona acciones.js sin redibujar, para
// que el foco se quede donde está).
// Al final están Subir y la copia de seguridad: se usan poco y por eso no
// ocupan sitio en la barra de abajo.

const radio = (grupo, valor, texto, actual) =>
  `<label><input type="radio" name="${grupo}" value="${valor}" data-ajuste="${grupo}" ${actual === valor ? 'checked' : ''}>${texto}</label>`;

const grupoRadio = (grupo, leyenda, opciones, actual) =>
  `<fieldset class="grupo"><legend>${leyenda}</legend><div class="opciones-radio">
    ${Object.entries(opciones).map(([valor, texto]) => radio(grupo, valor, texto, actual)).join('')}
  </div></fieldset>`;

const interruptor = (clave, [texto, detalle], activo) =>
  `<label class="interruptor"><span>${texto}<small>${detalle}</small></span><input type="checkbox" data-ajuste="${clave}" ${activo ? 'checked' : ''}></label>`;

export function ajustes() {
  const a = ctx.estado.ajustes;
  const t = T.ajustes;
  const dificil = esDiaDificil();
  return `<div class="pantalla">
    ${cabecera(t.titulo)}

    <div class="dia-dificil">
      <strong>${dificil ? t.dificilActivo : t.dificilTitulo}</strong>
      <p>${dificil ? t.dificilActivoTexto : t.dificilTexto}</p>
      <button class="boton ${dificil ? 'boton-secundario' : ''}" data-accion="dia-dificil" aria-pressed="${dificil}">${dificil ? t.desactivarDificil : t.activarDificil}</button>
    </div>

    <label class="campo" for="nombre">${t.nombre}</label>
    <input class="texto" id="nombre" data-ajuste="nombre" value="${esc(a.nombre)}" autocomplete="nickname" maxlength="30" placeholder="${t.nombrePista}">

    <fieldset class="grupo"><legend>${T.plan.ajustes}</legend>
      <label class="campo" for="fecha-examen">${T.plan.fecha}</label>
      <input class="texto" type="date" id="fecha-examen" data-ajuste="fechaExamen" value="${esc(a.fechaExamen)}" aria-describedby="fecha-examen-pista">
      <p class="nota" id="fecha-examen-pista">${T.plan.fechaPista}</p>
      <label class="campo" for="hora-recordatorio">${T.plan.hora}</label>
      <input class="texto" type="time" id="hora-recordatorio" data-ajuste="horaRecordatorio" value="${esc(a.horaRecordatorio)}">
      <button class="boton boton-secundario" data-accion="descargar-recordatorio">${T.plan.descargar}</button>
      <p class="nota">${T.plan.descargarNota}</p>
    </fieldset>

    ${grupoRadio('letra', t.letra, t.letras, a.letra)}
    ${grupoRadio('tema', t.colores, t.temas, a.tema)}

    <fieldset class="grupo"><legend>${t.lectura}</legend>
      ${['contraste', 'espaciado', 'temporizador', 'animaciones'].map((k) => interruptor(k, t[k], a[k])).join('')}
    </fieldset>

    <fieldset class="grupo"><legend>${t.voz}</legend>
      <label for="velocidad" class="meta-fila"><span>${t.velocidad}</span><output id="velocidad-valor" for="velocidad">${Number(a.velocidadVoz).toFixed(2)}×</output></label>
      <input type="range" id="velocidad" data-ajuste="velocidadVoz" min="0.6" max="1.4" step="0.05" value="${a.velocidadVoz}">
      <button class="boton boton-secundario" data-accion="probar-voz">${t.probarVoz}</button>
    </fieldset>
    <p class="nota">${t.nota}</p>

    <h2 class="seccion">${t.contenido}</h2>
    ${botonAccion('abrir-subir', 'accion-una', 'subir', T.subir.abrir, T.subir.abrirSub)}
    ${copiaSeguridad()}
  </div>${nav('')}`;
}
