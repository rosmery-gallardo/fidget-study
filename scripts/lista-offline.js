import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS = ['js', 'fuentes', 'iconos', 'vendor', 'idiomas'];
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
