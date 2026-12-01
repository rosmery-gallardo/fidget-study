import { ctx } from './estado.js';

export function aplicarAjustes() {
  const a = ctx.estado.ajustes;
  const raiz = document.documentElement;
  const oscuroDelMovil = matchMedia('(prefers-color-scheme: dark)').matches;
  raiz.dataset.letra = a.letra;
  raiz.dataset.tema = a.tema === 'auto' ? (oscuroDelMovil ? 'oscuro' : 'claro') : a.tema;
  raiz.dataset.contraste = a.contraste ? 'alto' : 'normal';
  raiz.dataset.espaciado = a.espaciado ? 'amplio' : 'normal';
  raiz.dataset.movimiento = a.animaciones ? 'normal' : 'reducido';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', raiz.dataset.tema === 'oscuro' ? '#17151F' : '#FBF8F3');
}

export function vigilarTemaDelMovil() {
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarAjustes);
}

export const movimientoReducido = () => !ctx.estado.ajustes.animaciones || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function anunciar(texto) {
  const zona = document.getElementById('anuncios');
  if (!zona) return;
  zona.textContent = '';
  setTimeout(() => { zona.textContent = texto; }, 50);
}

let pendiente = null;
export const enfocarDespues = (selector) => { pendiente = selector; };
export function moverFoco(contenedor) {
  if (!pendiente) return;
  const el = contenedor.querySelector(pendiente);
  pendiente = null;
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !/^(BUTTON|A|INPUT)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}
