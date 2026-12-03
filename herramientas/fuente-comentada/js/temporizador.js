import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { CIRCUNFERENCIA } from './dibujos.js';
import { T } from './textos.js';

// La espiral que se llena en 4 minutos. Solo actualiza el anillo, sin
// redibujar la pantalla, para no interrumpir lo que estés tocando. Avisa una
// vez al llegar al tiempo, sin cortar: con TDAH, cortar a la fuerza frustra.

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
  // La espiral sirve para la lección, el supuesto y el simulacro; cada uno tiene sus minutos.
  // Con el simulacro ya corregido no hay nada que contar.
  const s = { caso: ctx.caso, simulacro: ctx.sim }[ctx.vista.pantalla] ?? ctx.sesion;
  if (s?.resultado) return;
  if (!s || !anillo) return;
  const minutos = s.minutos || CONFIG.minutosSesion;
  const frac = Math.min(1, (Date.now() - s.inicio) / (minutos * 60 * 1000));
  anillo.setAttribute('stroke-dashoffset', (CIRCUNFERENCIA * (1 - frac)).toFixed(1));
  if (frac >= 1 && !s.avisado) {
    s.avisado = true;
    const aviso = document.getElementById('aviso-tiempo');
    if (aviso) aviso.innerHTML = `<div class="aviso-tiempo" role="status">${ctx.vista.pantalla === 'simulacro' ? T.simulacro.finTiempo : T.leccion.avisoTiempoDe(minutos)}</div>`;
  }
}

// Juguete antiestrés: cada toque suma 2 vueltas; la transición CSS las hace
// suaves y una vibración corta da sensación táctil (si el móvil la permite).
export function girarEspiral() {
  vueltas += 2;
  const g = document.getElementById('giro');
  if (g) g.style.transform = `rotate(${vueltas * 360}deg)`;
  navigator.vibrate?.(15);
}
