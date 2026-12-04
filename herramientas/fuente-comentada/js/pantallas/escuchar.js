import { ctx } from '../estado.js';
import { fidget } from '../dibujos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { textoRespuesta } from '../lectura.js';
import { espacioFinal, nav } from './componentes.js';

// ESCUCHAR: modo manos libres para el bus. El texto también se ve en
// pantalla, para quien no puede o no quiere usar el audio.
export function escuchar() {
  const e = ctx.vista.escucha;
  const q = e?.cola[e.indice]?.q;
  const t = T.escuchar;
  return `<div class="pantalla escuchar">
    ${fidget(110, e?.activo ? 'normal' : 'dormida')}
    <h1>${t.titulo}</h1>
    <p class="nota">${t.explicacion}</p>
    ${q ? `<p class="texto-grande">${esc(q.pregunta)}</p>
      <p class="texto-respuesta">${e.fase === 'respuesta' ? esc(textoRespuesta(q)) : ''}</p>
      <p class="nota">${t.posicion(e.indice + 1, e.cola.length)}</p>` : `<p class="texto-grande">${t.invitacion}</p>`}
    <div class="espaciador"></div>
    ${e?.activo
      ? `<div class="fila-botones" style="width:100%"><button class="boton boton-secundario" data-accion="escucha-parar">${t.parar}</button><button class="boton" data-accion="escucha-saltar">${t.siguiente}</button></div>`
      : `<button class="boton" data-accion="escucha-empezar">${q ? t.seguir : t.empezar}</button>`}
    ${espacioFinal}
  </div>${nav('practicar')}`;
}
