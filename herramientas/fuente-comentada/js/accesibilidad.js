import { ctx } from './estado.js';

// Todo lo que ayuda a usar la app con distintas necesidades: ajustes
// visuales, avisos para lectores de pantalla y gestión del foco.

// Aplica los ajustes como atributos en <html> (data-letra, data-tema...).
// El CSS hace el resto. "auto" sigue el modo claro u oscuro del móvil.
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

// Avisos para lectores de pantalla: un texto corto en una zona invisible con
// aria-live (está en index.html, fuera de #app). Así se anuncia "Correcto.
// Más 10 XP" sin que el lector vuelva a leer la pantalla entera.
export function anunciar(texto) {
  const zona = document.getElementById('anuncios');
  if (!zona) return;
  zona.textContent = '';
  setTimeout(() => { zona.textContent = texto; }, 50);
}

// Foco: al cambiar de pantalla o de pregunta, el foco va al título nuevo.
// Con teclado o lector de pantalla sabes al momento dónde estás.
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
