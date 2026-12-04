import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { CIRCUNFERENCIA } from './dibujos.js';
import { T } from './textos.js';

let reloj = null;
let vueltas = 0;

export function iniciarTemporizador() {
  pararTemporizador();
  reloj = setInterval(actualizarAnillo, 1000);
}

export function pararTemporizador() {
  if (reloj) clearInterval(reloj);
  reloj = null;
}

export function actualizarAnillo() {
  const anillo = document.getElementById('anillo');
  const s = { caso: ctx.caso, simulacro: ctx.sim }[ctx.vista.pantalla] ?? ctx.sesion;
  if (s?.resultado) return;
  if (!s || !anillo) return;
  const minutos = s.minutos || CONFIG.minutosSesion;
  const frac = Math.min(1, (Date.now() - s.inicio) / (minutos * 60 * 1000));
  anillo.setAttribute('stroke-dashoffset', (CIRCUNFERENCIA * (1 - frac)).toFixed(1));
  if (ctx.vista.pantalla === 'simulacro') avisosSimulacro(s, minutos, frac);
  if (frac >= 1 && !s.avisado) {
    s.avisado = true;
    avisar(ctx.vista.pantalla === 'simulacro' ? T.simulacro.finTiempo : T.leccion.avisoTiempoDe(minutos));
  }
}

const avisar = (texto) => {
  const aviso = document.getElementById('aviso-tiempo');
  if (aviso) aviso.innerHTML = `<div class="aviso-tiempo" role="status">${texto}</div>`;
};

function avisosSimulacro(s, minutos, frac) {
  const reloj = document.getElementById('minutos-restantes');
  if (!reloj) return;
  const quedan = Math.ceil(minutos * (1 - frac));
  const texto = T.simulacro.quedan(quedan);
  if (reloj.textContent !== texto) reloj.textContent = texto;
  if (frac >= 1) return;
  s.avisos = s.avisos || {};
  if (quedan <= CONFIG.minutosAvisoFinal && !s.avisos.final) {
    s.avisos.final = s.avisos.mitad = true;
    avisar(T.simulacro.avisoFinal(quedan));
  } else if (frac >= 0.5 && !s.avisos.mitad) {
    s.avisos.mitad = true;
    avisar(T.simulacro.avisoMitad(quedan));
  }
}

export function girarEspiral() {
  vueltas += 2;
  const g = document.getElementById('giro');
  if (g) g.style.transform = `rotate(${vueltas * 360}deg)`;
  navigator.vibrate?.(15);
}
