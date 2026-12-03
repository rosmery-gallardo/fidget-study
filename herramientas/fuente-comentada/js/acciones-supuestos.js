import { anunciar, enfocarDespues } from './accesibilidad.js';
import { ctx } from './estado.js';
import { ir, render } from './navegacion.js';
import { comprobarOrden, crearCaso, mover, recomendado, nivelSiguiente, terminarCaso } from './supuestos.js';
import { iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { callar, hablar } from './voz.js';

// Botones de la pantalla de una sesión. Cada nivel tiene su propia acción
// porque hace cosas distintas, pero todas siguen el mismo patrón:
// cambiar ctx.caso → render() → avisar al lector de pantalla si hace falta.
const S = T.supuestos;

// Abre un apartado en un nivel y arranca la espiral.
function abrir(clave, nivel) {
  if (!crearCaso(clave, nivel)) return;
  ir('caso');
  iniciarTemporizador();
}

// Copia lo que escribiste en los cuadros de texto a ctx.caso antes de comparar.
// Se lee aquí y no en cada tecla para no redibujar la pantalla mientras escribes.
function guardarEscrito() {
  document.querySelectorAll('[data-escrito]').forEach((el) => { ctx.caso.escrito[el.dataset.escrito] = el.value; });
}

// Lo que lee el altavoz: el caso, el apartado y, en Ver, los pasos ya vistos.
function textoEnVoz(c) {
  const pasos = c.nivel === 'ver' ? c.ap.pasos.slice(0, c.paso + 1).map((p) => `${p.etiqueta}. ${p.texto}`) : [];
  return [c.sup.enunciado, `${S.apartado(c.ap.id.toUpperCase())}. ${c.ap.pregunta}`, ...pasos].join(' ');
}

export const accionesSupuestos = {
  // El valor del botón es "clave|nivel", por ejemplo "sp-ayudas/a|2".
  caso: (valor) => {
    const [clave, nivel] = String(valor).split('|');
    abrir(clave, Number(nivel));
  },
  'caso-recomendado': () => {
    const fila = recomendado();
    if (fila) abrir(fila.clave, nivelSiguiente(fila.clave));
  },
  'salir-caso': () => { pararTemporizador(); callar(); ctx.caso = null; ir('supuestos'); },
  'caso-leer': () => { callar(); hablar(textoEnVoz(ctx.caso)); },

  'caso-porque': () => { ctx.caso.porqueVisto = true; enfocarDespues('#paso-actual .porque'); render(); },
  'caso-paso': () => {
    ctx.caso.paso++;
    ctx.caso.porqueVisto = false;
    enfocarDespues('#paso-actual');
    render();
    anunciar(S.pasoDe(ctx.caso.paso + 1, ctx.caso.ap.pasos.length));
  },

  // Después de mover, el foco sigue al paso en su nueva posición (en el mismo
  // botón de flecha, o en el otro si ese ya no se puede usar), para que con
  // teclado o lector de pantalla no pierdas el sitio.
  'caso-mover': (valor) => {
    const [pos, dir] = String(valor).split('|').map(Number);
    if (!mover(pos, dir)) return;
    const destino = pos + dir;
    const boton = dir < 0 && destino === 0 ? 1 : dir > 0 && destino === ctx.caso.orden.length - 1 ? -1 : dir;
    enfocarDespues(`[data-valor="${destino}|${boton}"]`);
    render();
    anunciar(S.posicion(destino + 1));
  },
  'caso-comprobar': () => {
    const bien = comprobarOrden();
    const enSitio = ctx.caso.orden.filter((v, i) => v === i).length;
    navigator.vibrate?.(bien ? 20 : [10, 40, 10]);
    enfocarDespues('.panel h2');
    render();
    anunciar(S.anuncioOrden(enSitio, ctx.caso.orden.length));
  },
  // Enseña el orden correcto si te atascas, pero así no se sube de nivel.
  'caso-ver-orden': () => {
    ctx.caso.orden.sort((a, b) => a - b);
    ctx.caso.ordenVisto = true;
    ctx.caso.comprobado = true;
    enfocarDespues('.panel h2');
    render();
  },

  'caso-comparar': () => {
    guardarEscrito();
    ctx.caso.comparando = true;
    enfocarDespues('.grupo-nota legend');
    render();
  },
  // El valor es "paso|nota". El foco se queda en el botón que pulsaste.
  'caso-nota': (valor) => {
    const [i, nota] = String(valor).split('|').map(Number);
    ctx.caso.evaluacion[i] = nota;
    enfocarDespues(`[data-valor="${i}|${nota}"]`);
    render();
  },
  'caso-criterio': (valor) => {
    const [clave, nota] = String(valor).split('|');
    ctx.caso.criterios[clave] = Number(nota);
    enfocarDespues(`[data-valor="${clave}|${nota}"]`);
    render();
  },
  'caso-terminar': () => {
    pararTemporizador();
    const r = terminarCaso();
    window.scrollTo(0, 0);
    enfocarDespues('h1');
    render();
    anunciar(S.anuncioFin(r.xp));
  },
};
