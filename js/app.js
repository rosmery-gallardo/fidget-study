import { acciones, cambiarAjuste, cambios } from './acciones.js';
import { aplicarAjustes, movimientoReducido, vigilarTemaDelMovil } from './accesibilidad.js';
import { ctx, iniciarEstado } from './estado.js';
import { estaInstalada, vigilarInstalacion } from './instalar.js';
import { procesar } from './importar.js';
import { CON_TEMPORIZADOR, alSalir, ir, render } from './navegacion.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';
import { pararTemporizador } from './temporizador.js';
import { pararEscucha } from './voz.js';

function conectarEventos() {
  const app = document.getElementById('app');
  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-accion]');
    if (!el || el.disabled) return;
    acciones[el.dataset.accion]?.(el.dataset.valor);
  });
  app.addEventListener('input', (ev) => { if (ev.target.dataset.ajuste) cambiarAjuste(ev.target); });
  app.addEventListener('change', (ev) => cambios[ev.target.dataset.cambio]?.(ev.target));
}

async function cargarTemasIncluidos() {
  try {
    const indice = await fetch('preguntas/indice.json').then((r) => r.json());
    const textos = await Promise.all(indice.unidades.map((a) => fetch(`preguntas/${a}`).then((x) => x.text()).catch(() => '')));
    for (const [i, archivo] of indice.unidades.entries()) {
      const r = procesar(textos[i], archivo);
      if (r.unidad) ctx.incluidas.push(r.unidad);
      else console.warn(`Errores en ${archivo}:`, r.errores);
    }
  } catch (e) {
    console.warn('No se pudieron cargar las preguntas incluidas', e);
  }
}

async function despertar() {
  const img = document.getElementById('logo-carga');
  if (!img || movimientoReducido()) return;
  img.src = 'iconos/fidget-carga-despierta.webp';
  img.alt = 'Fidget, la gata, despierta';
  img.classList.add('logo-despierta');
  await new Promise((listo) => setTimeout(listo, 700));
}

export async function arrancar() {
  iniciarEstado(globalThis.localStorage);
  aplicarAjustes();
  vigilarTemaDelMovil();
  conectarEventos();
  vigilarInstalacion(() => { if (!estaInstalada() && ['inicio', 'ajustes'].includes(ctx.vista.pantalla)) render(); });
  alSalir((destino) => { if (!CON_TEMPORIZADOR.includes(destino)) pararTemporizador(); });
  alSalir((destino) => { if (destino !== 'escuchar') pararEscucha(); });
  render();
  await cargarTemasIncluidos();
  await despertar();
  montarUnidades();
  montarSupuestos();
  ir(ctx.unidades.length || ctx.supuestos.length ? 'inicio' : 'subir', {}, { enfocar: false });
}

globalThis.__fidget = { ctx };

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

arrancar();
