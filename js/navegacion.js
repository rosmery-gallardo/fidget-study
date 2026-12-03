import { animarGata } from './juego.js';
import { enfocarDespues, moverFoco, movimientoReducido } from './accesibilidad.js';
import { ctx } from './estado.js';
import { pantallas } from './pantallas/index.js';
import { actualizarAnillo } from './temporizador.js';

export const CON_TEMPORIZADOR = ['leccion', 'caso', 'simulacro'];

const contenedor = () => document.getElementById('app');

export function render() {
  const app = contenedor();
  app.innerHTML = pantallas[ctx.vista.pantalla]();
  if (CON_TEMPORIZADOR.includes(ctx.vista.pantalla)) { actualizarAnillo(); mostrarPanel(app); }
  moverFoco(app);
  animarGata();
}

const limpiezas = [];
export const alSalir = (fn) => limpiezas.push(fn);

export function ir(pantalla, extra = {}, { enfocar = true } = {}) {
  limpiezas.forEach((fn) => fn(pantalla));
  ctx.vista = { pantalla, ...extra };
  if (enfocar) enfocarDespues('h1');
  render();
  window.scrollTo(0, 0);
}

function mostrarPanel(app) {
  const panel = app.querySelector('.panel');
  if (panel && panel.getBoundingClientRect().bottom > window.innerHeight) {
    panel.scrollIntoView({ block: 'end', behavior: movimientoReducido() ? 'auto' : 'smooth' });
  }
}
