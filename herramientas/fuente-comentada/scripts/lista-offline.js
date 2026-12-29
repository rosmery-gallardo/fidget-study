import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Genera archivos-offline.json: la lista de archivos de la app que el service
// worker guarda para usarla sin internet. Ejecútalo con `npm run preparar`
// cuando añadas o quites archivos de código. Una prueba avisa si te olvidas.
// Los temas de preguntas/ no van aquí: el service worker los lee de
// preguntas/indice.json, así que añadir un tema no obliga a tocar nada más.

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS = ['js', 'fuentes', 'iconos', 'vendor'];
const EXTENSIONES = /\.(js|json|css|html|png|svg|webp|woff2)$/;

function recorrer(dir) {
  return fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${dir}/${e.name}`;
    return e.isDirectory() ? recorrer(ruta) : EXTENSIONES.test(e.name) ? [ruta] : [];
  });
}

export function listaOffline() {
  return ['./', 'index.html', 'estilos.css', 'manifest.json', 'preguntas/indice.json', ...CARPETAS.flatMap(recorrer)].sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const archivos = listaOffline();
  fs.writeFileSync(path.join(RAIZ, 'archivos-offline.json'), JSON.stringify(archivos, null, 2) + '\n');
  console.log(`archivos-offline.json: ${archivos.length} archivos`);
}
