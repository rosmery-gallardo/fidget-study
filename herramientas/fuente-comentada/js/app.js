import { acciones, cambiarAjuste, cambios } from './acciones.js';
import { aplicarAjustes, movimientoReducido, vigilarTemaDelMovil } from './accesibilidad.js';
import { ctx, iniciarEstado } from './estado.js';
import { procesar } from './importar.js';
import { CON_TEMPORIZADOR, alSalir, ir, render } from './navegacion.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';
import { pararTemporizador } from './temporizador.js';
import { pararEscucha } from './voz.js';

// El punto de entrada: conecta las piezas y arranca. Si buscas "qué pasa al
// tocar X", está en acciones.js; "cómo se ve X", en pantallas/.

// Un solo escuchador por tipo de evento en el contenedor (delegación de
// eventos): render() reemplaza el HTML, pero este escuchador no se pierde.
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

// Carga los temas de preguntas/ (la lista está en indice.json) con el mismo
// importador que tus archivos. Un archivo con errores avisa en la consola
// en vez de romper la app.
async function cargarTemasIncluidos() {
  try {
    const indice = await fetch('preguntas/indice.json').then((r) => r.json());
    // Se piden todos a la vez: uno detrás de otro, el arranque tardaba varios segundos.
    // Promise.all respeta el orden del índice.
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

// Al terminar de cargar, Fidget abre los ojos un momento antes de entrar.
// Si las animaciones están desactivadas, se entra directamente.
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
  alSalir((destino) => { if (!CON_TEMPORIZADOR.includes(destino)) pararTemporizador(); });
  alSalir((destino) => { if (destino !== 'escuchar') pararEscucha(); });
  render();
  await cargarTemasIncluidos();
  await despertar();
  montarUnidades();
  // También se juntan los supuestos de todos los temas.
  montarSupuestos();
  ir(ctx.unidades.length || ctx.supuestos.length ? 'inicio' : 'subir', {}, { enfocar: false });
}

// Para depurar desde la consola (F12): __fidget.ctx muestra todos los datos.
// No hay nada secreto: son los mismos datos que ya tienes en tu móvil.
globalThis.__fidget = { ctx };

// El service worker guarda la app para usarla sin internet. Se registra
// después de cargar para no retrasar el primer dibujo.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

arrancar();
