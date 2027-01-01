export const CLAVE = 'fidget-idiomas-v1';
export const VERSION = 1;

// paradas: hechas · tarjetas: repaso FSRS · items: lo que subes de clase · clases · frases · contenido: las lecciones que cargas
const inicial = () => ({ version: VERSION, paradas: {}, tarjetas: {}, items: {}, clases: {}, frases: {}, contenido: null });
export const ctx = { estado: inicial(), almacen: null };

export function iniciar(almacen = globalThis.localStorage) {
  ctx.almacen = almacen;
  try { ctx.estado = { ...inicial(), ...JSON.parse(almacen.getItem(CLAVE)) }; } catch { ctx.estado = inicial(); }
  return ctx.estado;
}

export function guardar() {
  try { ctx.almacen?.setItem(CLAVE, JSON.stringify(ctx.estado)); return true; } catch { return false; }
}

const esObjeto = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);

export function esContenido(d) {
  return esObjeto(d) && d.app === 'fidget-idiomas' && Array.isArray(d.verbos) && Array.isArray(d.lecciones)
    && d.verbos.every((v) => Array.isArray(v) && typeof v[0] === 'string' && Array.isArray(v[2]) && v[2].length === 6)
    && d.lecciones.every((l) => typeof l.id === 'string' && Array.isArray(l.it));
}

export const esCopia = (d) => esObjeto(d) && d.version === VERSION && esObjeto(d.tarjetas) && esObjeto(d.items) && esObjeto(d.clases);

export function cargar(texto) {
  const d = JSON.parse(texto);
  if (esContenido(d)) { ctx.estado.contenido = d; guardar(); return 'contenido'; }
  if (esCopia(d)) { ctx.estado = { ...inicial(), ...d }; guardar(); return 'copia'; }
  throw new Error('No es un archivo de Fidget Idiomas');
}

export const contenido = () => ctx.estado.contenido || { verbos: [], banco: [], lecciones: [], temas: [], ciencia: [] };
export const hecha = (id) => Boolean(ctx.estado.paradas[id]);
export function marcar(id, valor) {
  if (valor) ctx.estado.paradas[id] = Date.now(); else delete ctx.estado.paradas[id];
  guardar();
}
