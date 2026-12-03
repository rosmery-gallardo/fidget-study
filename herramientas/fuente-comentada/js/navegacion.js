import { animarGata } from './juego.js';
import { enfocarDespues, moverFoco, movimientoReducido } from './accesibilidad.js';
import { ctx } from './estado.js';
import { pantallas } from './pantallas/index.js';
import { actualizarAnillo } from './temporizador.js';

// Dibujar la pantalla y cambiar de pantalla. Es el único sitio que escribe
// en <main id="app">. El patrón es siempre el mismo:
//   cambiar datos en ctx  →  render()  →  la pantalla sale bien sola.

// Pantallas que llevan la espiral con temporizador: la lección, el supuesto y el simulacro.
export const CON_TEMPORIZADOR = ['leccion', 'caso', 'simulacro'];

const contenedor = () => document.getElementById('app');

export function render() {
  const app = contenedor();
  app.innerHTML = pantallas[ctx.vista.pantalla]();
  if (CON_TEMPORIZADOR.includes(ctx.vista.pantalla)) { actualizarAnillo(); mostrarPanel(app); }
  moverFoco(app);
  animarGata();
}

// Cosas que deben pararse al salir de una pantalla (el temporizador, la voz…).
// Cada módulo registra la suya; así ir() no necesita conocerlos a todos.
const limpiezas = [];
export const alSalir = (fn) => limpiezas.push(fn);

// enfocar: false al abrir la app, para no marcar el título con un recuadro
// antes de que hayas tocado nada.
export function ir(pantalla, extra = {}, { enfocar = true } = {}) {
  limpiezas.forEach((fn) => fn(pantalla));
  ctx.vista = { pantalla, ...extra };
  if (enfocar) enfocarDespues('h1');
  render();
  window.scrollTo(0, 0);
}

// En móviles pequeños el panel de la explicación puede quedar por debajo de
// la pantalla: lo traemos a la vista para que Continuar siempre se vea.
function mostrarPanel(app) {
  const panel = app.querySelector('.panel');
  if (panel && panel.getBoundingClientRect().bottom > window.innerHeight) {
    panel.scrollIntoView({ block: 'end', behavior: movimientoReducido() ? 'auto' : 'smooth' });
  }
}
