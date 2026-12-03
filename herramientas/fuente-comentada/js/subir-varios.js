import { ctx, guardar } from './estado.js';
import { procesar } from './importar.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';

// Subir varios archivos a la vez (por ejemplo, todos los exámenes) sin tener que
// confirmar uno a uno. Los que fallan se explican y los demás se añaden.
export function anadirUnidad(u) {
  u.id = u.id.startsWith('subida-') ? u.id : `subida-${u.id}`;
  ctx.estado.importadas = [...ctx.estado.importadas.filter((x) => x.id !== u.id), u];
  return u;
}

// FileReader con promesa, para leer todos los archivos a la vez.
const leerTexto = (archivo) => new Promise((ok, mal) => {
  const lector = new FileReader();
  lector.onload = () => ok(String(lector.result));
  lector.onerror = () => mal(lector.error);
  lector.readAsText(archivo, 'utf-8');
});

export function importarTextos(lista) {
  const anadidos = [], errores = [];
  for (const { texto, nombre } of lista) {
    const r = procesar(texto, nombre);
    if (r.unidad) anadidos.push(anadirUnidad(r.unidad).meta.nombre);
    else errores.push({ archivo: nombre, errores: r.errores });
  }
  guardar();
  montarUnidades();
  montarSupuestos();
  return { anadidos, errores };
}

export async function importarArchivos(archivos) {
  const lista = await Promise.all([...archivos].map(async (a) => ({ texto: await leerTexto(a), nombre: a.name })));
  return importarTextos(lista);
}
