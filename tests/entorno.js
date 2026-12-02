import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const leerArchivo = (ruta) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8');

export function crearAlmacen() {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
    claves: () => [...datos.keys()],
  };
}

const contenedor = { innerHTML: '', querySelector: () => null };
const anuncios = { textContent: '' };
vm.runInThisContext(leerArchivo('vendor/ts-fsrs.umd.js'), { filename: 'ts-fsrs.umd.js' });
globalThis.document = {
  documentElement: { dataset: {} },
  getElementById: (id) => ({ app: contenedor, anuncios }[id] ?? null),
  querySelector: () => null,
  createElement: () => ({ click() {} }),
};
globalThis.window = globalThis;
globalThis.window.scrollTo = () => {};
globalThis.window.innerHeight = 800;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });

const { ctx, iniciarEstado } = await import('../js/estado.js');
const { procesar } = await import('../js/importar.js');
const { montarUnidades } = await import('../js/temas.js');
const { montarSupuestos } = await import('../js/supuestos.js');

export function reiniciar(almacen = crearAlmacen()) {
  iniciarEstado(almacen);
  ctx.vista = { pantalla: 'inicio' };
  ctx.sesion = null;
  ctx.caso = null;
  const indice = JSON.parse(leerArchivo('preguntas/indice.json'));
  ctx.incluidas = indice.unidades.map((f) => procesar(leerArchivo(`preguntas/${f}`), f).unidad);
  montarUnidades();
  montarSupuestos();
  return { ctx, almacen, contenedor, anuncios, raiz: globalThis.document.documentElement };
}

export function archivosDelProyecto(dir = RAIZ, lista = []) {
  for (const nombre of fs.readdirSync(dir)) {
    if (['node_modules', '.git', 'test-results', 'playwright-report'].includes(nombre)) continue;
    const completo = path.join(dir, nombre);
    if (fs.statSync(completo).isDirectory()) archivosDelProyecto(completo, lista);
    else lista.push(path.relative(RAIZ, completo).split(path.sep).join('/'));
  }
  return lista;
}
