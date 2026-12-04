import { ctx } from '../estado.js';
import { ICONO, espiralTemporizador, icono } from '../dibujos.js';
import { LETRAS } from '../importar.js';
import { preguntasDeTest, respondidas } from '../simulacro.js';
import { CONFIG } from '../config.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, cabecera, espacioFinal, nav } from './componentes.js';
import { resultadoSimulacro } from './simulacro-resultado.js';

const S = T.simulacro;

// Pantalla del simulacro: elegir tipo, hacer el examen y ver el resultado.
function eleccion() {
  const n = preguntasDeTest().length;
  if (!n) return `<div class="pantalla">${cabecera(S.titulo)}<p class="nota">${S.sinPreguntas}</p></div>${nav('practicar')}`;
  return `<div class="pantalla">${cabecera(S.titulo)}
    <p class="nota">${S.intro}</p>
    <div class="consejo">${S.consejo}</div>
    ${n < CONFIG.preguntasSimulacro ? `<p class="nota">${S.pocas(n)}</p>` : ''}
    ${botonAccion('simulacro-completo', 'accion-simulacro', 'reloj', S.completo, S.completoSub)}
    ${botonAccion('simulacro-corto', 'accion-una', 'rayo', S.corto, S.cortoSub)}
    ${espacioFinal}
  </div>${nav('practicar')}`;
}

function opciones(q, elegida) {
  return `<div class="opciones">${q.opciones.map((op, i) => `<button class="opcion${elegida === i ? ' opcion-elegida' : ''}"
    data-accion="sim-marcar" data-valor="${i}" aria-pressed="${elegida === i}">${LETRAS[i]} · ${esc(op)}${elegida === i ? `<span class="oculto-visual">${S.elegida}</span>${icono('check', 22)}` : ''}</button>`).join('')}</div>`;
}

// Durante el examen no se dice si aciertas: se marca la opción (aria-pressed)
// y se puede volver atrás, dejar en blanco o terminar cuando quieras.
function examen(s) {
  const { q } = s.cola[s.indice];
  const r = s.respuestas[s.indice];
  const total = s.cola.length;
  const ultima = s.indice === total - 1;
  const sinMirar = s.respuestas.filter((x) => x === null).length;
  const conTiempo = ctx.estado.ajustes.temporizador;
  return `<div class="pantalla" style="padding-bottom:0">
    <div class="cabecera-leccion">
      <button class="boton-icono" data-accion="salir-simulacro" aria-label="${S.salir}">${ICONO.cerrar}</button>
      <div class="progreso" role="progressbar" aria-label="${esc(S.respondidas(respondidas(), total))}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${respondidas()}"><div style="width:${(respondidas() / total) * 100}%"></div></div>
      ${espiralTemporizador(conTiempo, conTiempo ? S.temporizador(s.minutos) : T.leccion.girar)}
    </div>
    <h1 class="contexto">${esc(S.contexto(s.indice + 1, total))} · ${esc(S.respondidas(respondidas(), total))}</h1>
    ${conTiempo ? `<p class="minutos-restantes" id="minutos-restantes">${esc(S.quedan(s.minutos))}</p>` : ''}
    <div id="aviso-tiempo"></div>
    <div class="pregunta"><p>${esc(q.pregunta)}</p></div>
    ${opciones(q, r)}
    <button class="boton boton-secundario boton-pequeno" data-accion="sim-marcar" data-valor="blanco" aria-pressed="${r === 'blanco'}">${r === 'blanco' ? S.enBlancoMarcada : S.enBlanco}</button>
    <div class="espaciador"></div>
    <div class="panel panel-neutro">
      <div class="fila-botones">
        <button class="boton boton-secundario" data-accion="sim-ir" data-valor="-1" ${s.indice === 0 ? 'disabled' : ''}>${S.anterior}</button>
        <button class="boton${ultima ? ' boton-secundario' : ''}" data-accion="sim-ir" data-valor="1" ${ultima ? 'disabled' : ''}>${S.siguiente}</button>
      </div>
      ${s.confirmar ? `<p role="status" style="margin:10px 0 0">${sinMirar ? S.confirmar(sinMirar) : S.confirmarListo}</p>` : ''}
      <button class="boton${ultima ? '' : ' boton-secundario'}" data-accion="sim-terminar">${S.terminar}</button>
    </div>
  </div>`;
}

export function simulacro() {
  const s = ctx.sim;
  if (!s) return eleccion();
  return s.resultado ? resultadoSimulacro(s) : examen(s);
}
