import { movimientoReducido } from './accesibilidad.js';
import { ctx, guardar } from './estado.js';
import { unidadesDelMapa } from './organizacion.js';
import { leccionActual, unidadActiva } from './temas.js';
import { T } from './textos.js';
import { fecha } from './utilidades.js';

export const CADA_COFRE = 3;
export const faltanParaCofre = () => CADA_COFRE - ((ctx.estado.lecciones || 0) % CADA_COFRE);

// Cada 3 lecciones nuevas, de cualquier tema, se abre un cofre: un comodín 50/50.
export function contarLeccion() {
  const e = ctx.estado;
  e.lecciones = (e.lecciones || 0) + 1;
  const cofre = e.lecciones % CADA_COFRE === 0;
  if (cofre) e.comodines = (e.comodines || 0) + 1;
  guardar();
  return cofre;
}

// Cuando terminas un tema, la gata pasa al siguiente que tenga lecciones pendientes.
export function avanzarTema(unidad = unidadActiva()) {
  const lista = unidadesDelMapa();
  const i = lista.indexOf(unidad);
  if (i === -1) return false;
  if (leccionActual(lista[i]) !== -1) return false;
  const siguiente = [...lista.slice(i + 1), ...lista.slice(0, i)].find((u) => leccionActual(u) !== -1);
  if (!siguiente) return false;
  ctx.estado.unidadActiva = siguiente.id;
  guardar();
  return true;
}

// Dato del día: un truco de tu temario, el mismo durante todo el día.
export function datoDelDia(hoy = fecha()) {
  const con = ctx.unidades.flatMap((u) => u.preguntas.filter((q) => q.truco).map((q) => ({ texto: q.truco, tema: u.meta.nombre })));
  if (!con.length) return { texto: T.mapa.sinDato, tema: '' };
  const n = [...hoy].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return con[n % con.length];
}

export const ocultasDe = (s) => (s?.ocultas?.indice === s?.indice ? s.ocultas.lista : []);
export const puedeComodin = (s, q) => q.tipo === 'test' && !s.respuesta && (ctx.estado.comodines || 0) > 0 && !ocultasDe(s).length;

// El comodín quita dos opciones incorrectas de la pregunta actual.
export function usarComodin(azar = Math.random) {
  const s = ctx.sesion;
  const q = s?.cola[s.indice]?.q;
  if (!q || !puedeComodin(s, q)) return false;
  const malas = q.opciones.map((_, i) => i).filter((i) => i !== q.correcta);
  for (let i = malas.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [malas[i], malas[j]] = [malas[j], malas[i]]; }
  s.ocultas = { indice: s.indice, lista: malas.slice(0, 2) };
  ctx.estado.comodines--;
  guardar();
  return true;
}

// La gata salta de un tema al siguiente y el camino se pinta hasta ella.
let anterior = null;
export function animarGata() {
  const gata = typeof document === 'undefined' ? null : document.getElementById('gata-mapa');
  if (!gata) return;
  const paso = Number(gata.dataset.paso);
  const r = gata.getBoundingClientRect();
  const ahora = { paso, x: r.left + scrollX, y: r.top + scrollY };
  if (anterior && anterior.paso < paso && !movimientoReducido() && gata.animate) {
    const dx = anterior.x - ahora.x;
    const dy = anterior.y - ahora.y;
    gata.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 50}px) scale(0.95, 1.08)`, offset: 0.5 },
      { transform: 'translate(0, 4px) scale(1.12, 0.88)', offset: 0.85 },
      { transform: 'translate(0, 0)' },
    ], { duration: 900, easing: 'ease-in-out' });
    const linea = document.getElementById('linea-hecha');
    const fin = Number(linea?.getAttribute('stroke-dashoffset'));
    const tramo = Number(linea?.dataset.segmento);
    if (linea?.animate && tramo) linea.animate([{ strokeDashoffset: fin + tramo }, { strokeDashoffset: fin }], { duration: 700, easing: 'ease-out' });
  }
  anterior = ahora;
}
