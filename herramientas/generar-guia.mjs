// Genera GUIA-DEL-CODIGO.md desde herramientas/fuente-comentada/ (el código con comentarios).
// Uso, desde la raíz:  npm install --no-save acorn  y luego  node herramientas/generar-guia.mjs
// Con --quitar, además escribe en la raíz el código sin comentarios.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const AQUI = path.dirname(fileURLToPath(import.meta.url)) + '/';
const require = createRequire(import.meta.url);
const acorn = require('acorn');
const RAIZ = process.env.FUENTE || AQUI + 'fuente-comentada/';
const DESTINO = process.env.DESTINO || AQUI + '../';
const leer = (f) => fs.readFileSync(RAIZ + f, 'utf8');
// Los archivos de datos y de configuración se leen de la raíz del proyecto: no llevan comentarios.
const leerRaiz = (f) => fs.readFileSync(DESTINO + f, 'utf8');
const INTROS = JSON.parse(fs.readFileSync(AQUI + 'intros.json', 'utf8'));

function quitarRangos(src, rangos) {
  let salida = '', pos = 0;
  for (const [a, b0] of rangos.sort((x, y) => x[0] - y[0])) {
    let ini = a, b = b0;
    if (ini < pos) continue;
    while (ini > pos && (src[ini - 1] === ' ' || src[ini - 1] === '\t')) ini--;
    if ((ini === 0 || src[ini - 1] === '\n') && src[b] === '\n') b++;
    salida += src.slice(pos, ini);
    pos = b;
  }
  salida += src.slice(pos);
  return salida.split('\n').map((l) => l.trimEnd()).join('\n').replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

const escProsa = (t) => t.split(/(`[^`]*`)/).map((x, i) => (i % 2 ? x : x.replace(/</g, '&lt;'))).join('');
function prosa(lineas) {
  const out = [];
  for (const l of lineas) {
    const t = l.replace(/^\s?/, '');
    if (/^\s*(\d+\)|\d+\.|-)\s/.test(t) || /^\s{2,}/.test(l) && out.length && /^\s*(-|\d)/.test(out.at(-1))) out.push(t.trim());
    else if (/^\s{2,}\S/.test(t) && /[→:]/.test(t)) out.push('`' + t.trim() + '`');
    else if (out.length && t.trim() && !/^\s*(\d+\)|\d+\.|-)\s/.test(out.at(-1)) && !out.at(-1).startsWith('`')) out[out.length - 1] += ' ' + t.trim();
    else if (out.length && t.trim() && /^\s*(\d+\)|\d+\.|-)\s/.test(out.at(-1)) && !/^\s*(\d+\)|\d+\.|-)\s/.test(t)) out[out.length - 1] += ' ' + t.trim();
    else if (t.trim()) out.push(t.trim());
  }
  return escProsa(out.join('\n'));
}

function analizarJS(src) {
  const comentarios = [];
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', onComment: comentarios });
  const limpio = quitarRangos(src, comentarios.map((c) => [c.start, c.end]));
  const finDeLinea = (p) => { const n = src.indexOf('\n', p); return n === -1 ? src.length : n; };
  const usados = new Set();
  const bloques = [];
  let previo = 0;
  for (const nodo of ast.body) {
    let fin = nodo.end;
    const cola = comentarios.find((c) => c.start >= nodo.end && c.start < finDeLinea(nodo.end) && c.type === 'Line');
    if (cola) { fin = cola.end; usados.add(cola); }
    const delante = comentarios.filter((c) => c.start >= previo && c.end <= nodo.start && !usados.has(c));
    delante.forEach((c) => usados.add(c));
    const lineas = delante.flatMap((c) => (c.type === 'Line' ? [c.value] : c.value.split('\n')));
    const ini = src.lastIndexOf('\n', nodo.start - 1) + 1;
    const codigo = src.slice(ini, fin);
    bloques.push({ prosa: lineas.length ? prosa(lineas) : '', codigo, esImport: nodo.type === 'ImportDeclaration' });
    previo = fin;
  }
  const agrupados = [];
  for (const b of bloques) {
    const u = agrupados.at(-1);
    if (u && !b.prosa && (b.esImport && u.esImport || b.codigo.split('\n').length < 4)) u.codigo += '\n' + b.codigo;
    else agrupados.push({ ...b });
  }
  return { bloques: agrupados, limpio };
}

function mdJS(ruta) {
  const { bloques } = analizarJS(leer(ruta));
  const nombre = ruta.split('/').pop();
  let md = `### \`${ruta}\`\n\n${INTROS[ruta] || INTROS[nombre] || ''}\n\n`;
  for (const b of bloques) {
    if (b.prosa) md += b.prosa + '\n\n';
    md += '```js\n' + b.codigo.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n```\n\n';
  }
  return md;
}

function mdCSS() {
  const src = leer('estilos.css');
  const re = /\/\*([\s\S]*?)\*\//g;
  let md = `### \`estilos.css\`\n\n${INTROS['estilos.css']}\n\n`;
  let pos = 0, m, pendiente = [];
  const piezas = [];
  while ((m = re.exec(src))) { piezas.push(['c', src.slice(pos, m.index)]); piezas.push(['n', m[1]]); pos = m.index + m[0].length; }
  piezas.push(['c', src.slice(pos)]);
  let codigo = '';
  const volcar = () => { if (codigo.trim()) md += '```css\n' + codigo.replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n```\n\n'; codigo = ''; };
  for (const [t, v] of piezas) {
    if (t === 'n') {
      const texto = v.replace(/=+/g, '').trim();
      if (/^Fidget Study · estilos/.test(texto)) { md += texto.split('\n').slice(1).map((l) => l.trim()).join(' ') + '\n\n'; continue; }
      if (/^-{3,}/.test(texto)) {
        volcar();
        const mm = texto.match(/^-{3,}\s*(.*?)\s*-{3,}\s*([\s\S]*)$/);
        md += `#### ${mm ? mm[1] : texto.replace(/-+/g, '').trim()}\n\n`;
        if (mm && mm[2].trim()) md += escProsa(mm[2].split('\n').map((l) => l.trim()).join(' ')) + '\n\n';
      } else if (codigo.trim() && v.trim().split('\n').length === 1 && !/\n\s*$/.test(codigo.slice(-1)) && codigo.endsWith('; ')) {
        codigo += '';
      } else {
        volcar();
        md += escProsa(texto.split('\n').map((l) => l.trim()).join(' ')) + '\n\n';
      }
    } else codigo += v;
  }
  volcar();
  return { md, limpio: quitarRangos(src, [...src.matchAll(re)].map((x) => [x.index, x.index + x[0].length])) };
}

function html() {
  const src = leer('index.html');
  const re = /<!--([\s\S]*?)-->/g;
  const notas = [...src.matchAll(re)].map((m) => m[1].replace(/\s+/g, ' ').trim());
  const limpio = quitarRangos(src, [...src.matchAll(re)].map((x) => [x.index, x.index + x[0].length]));
  return { md: `### \`index.html\`\n\n${INTROS['index.html']}\n\n\`\`\`html\n${limpio.trimEnd()}\n\`\`\`\n\n**Por qué está así:**\n\n${notas.map((n) => '- ' + escProsa(n)).join('\n')}\n\n`, limpio };
}

const ORDEN = [
  ['Configuración y textos', ['js/config.js', 'js/textos.js', 'js/textos-supuestos.js', 'js/textos-estudio.js', 'js/textos-ventanilla.js']],
  ['Datos', ['js/estado.js']],
  ['Lógica (sin pantalla)', ['js/utilidades.js', 'js/racha.js', 'js/temas.js', 'js/repaso.js', 'js/sesion.js', 'js/importar.js', 'js/importar-supuestos.js', 'js/supuestos.js', 'js/organizacion.js', 'js/simulacro.js', 'js/progreso.js', 'js/siguiente-paso.js', 'js/subir-varios.js', 'js/plan.js', 'js/juego.js', 'js/ventanilla.js', 'js/lectura.js']],
  ['Pantallas', ['js/dibujos.js', 'js/pantallas/index.js', 'js/pantallas/componentes.js', 'js/pantallas/inicio.js', 'js/pantallas/mapa.js', 'js/pantallas/practicar.js', 'js/pantallas/leccion.js', 'js/pantallas/fin.js', 'js/pantallas/subir.js', 'js/pantallas/ajustes.js', 'js/pantallas/escuchar.js', 'js/pantallas/supuestos.js', 'js/pantallas/caso.js', 'js/pantallas/caso-niveles.js', 'js/pantallas/temas.js', 'js/pantallas/simulacro.js', 'js/pantallas/simulacro-resultado.js', 'js/pantallas/progreso.js', 'js/pantallas/ventanilla.js']],
  ['Conexión', ['js/navegacion.js', 'js/acciones.js', 'js/acciones-supuestos.js', 'js/acciones-estudio.js', 'js/accesibilidad.js', 'js/temporizador.js', 'js/voz.js', 'js/app.js']],
  ['Sin internet', ['sw.js', 'scripts/lista-offline.js']],
];
const PRUEBAS = ['tests/entorno.js', 'tests/unitarios.test.js', 'tests/seguridad.test.js', 'tests/lenguaje.test.js', 'tests/arquitectura.test.js', 'tests/supuestos.test.js', 'tests/estudio.test.js', 'tests/estructura.test.js', 'tests/e2e/accesibilidad.spec.js', 'tests/e2e/app.spec.js', 'tests/servidor.js', 'playwright.config.js'];

const h = html();
const c = mdCSS();
let codigo = '\n---\n\n## 10. El código, archivo por archivo\n\n`vendor/ts-fsrs.umd.js` y `fuentes/` no se muestran: son copias sin cambios de proyectos de código abierto (ver `LICENSES.md`).\n\n';
codigo += '### Página y estilos\n\n' + h.md.replace('### `index.html`', '#### `index.html`') + c.md.replace('### `estilos.css`', '#### `estilos.css`').replace(/^#### (?!`)/gm, '##### ');
for (const [titulo, archivos] of ORDEN) {
  codigo += `### ${titulo}\n\n` + archivos.map((f) => mdJS(f).replace(/^### /, '#### ')).join('');
}
for (const f of ['manifest.json', 'preguntas/indice.json', 'archivos-offline.json']) {
  const intro = { 'manifest.json': INTROS['manifest.json'], 'preguntas/indice.json': INTROS['indice.json'], 'archivos-offline.json': 'Lo genera `npm run preparar`. No lo edites a mano.' }[f];
  codigo += `#### \`${f}\`\n\n${intro}\n\n\`\`\`json\n${leerRaiz(f).trimEnd()}\n\`\`\`\n\n`;
}
let pruebas = fs.readFileSync(AQUI + 'guia-pruebas.md', 'utf8') + '### Código de las pruebas\n\n';
pruebas += PRUEBAS.map((f) => mdJS(f).replace(/^### /, '#### ')).join('');
for (const f of ['package.json', '.github/workflows/pruebas.yml', '.gitignore']) {
  pruebas += `#### \`${f}\`\n\n\`\`\`${f.endsWith('json') ? 'json' : f.endsWith('yml') ? 'yaml' : 'text'}\n${leerRaiz(f).trimEnd()}\n\`\`\`\n\n`;
}
const fallos = `
---

## 11. Cómo buscar fallos

En el ordenador, ejecuta \`npm start\`, abre \`http://localhost:4173\` y pulsa **F12**:

- **Consola:** escribe \`__fidget.ctx\` y pulsa Enter para ver todos los datos en vivo (estado, vista, sesión). Aquí también salen los avisos si un archivo de \`preguntas/\` tiene errores.
- **Application → Local Storage:** la clave \`fidget-study-v1\` guarda tu progreso. Para empezar de cero: \`localStorage.removeItem('fidget-study-v1')\` y recarga.
- **Ver la app como en el móvil:** Ctrl+Mayús+M y prueba 320, 390, 768 y 1280 px.
- **Probar el modo oscuro o el alto contraste del sistema:** pestaña **Rendering** → *Emulate CSS media feature*.
- **Si no ves tus cambios:** en **Application → Service Workers**, marca **Update on reload**.
- **Antes de subir un cambio:** ejecuta \`npm run test:todo\`.
`;
const cab = fs.readFileSync(AQUI + 'guia-cabecera.md', 'utf8');
fs.writeFileSync(DESTINO + 'GUIA-DEL-CODIGO.md', (cab + pruebas + codigo + fallos).replace(/\n{3,}/g, '\n\n'));

if (process.argv.includes('--quitar')) {
  fs.writeFileSync(DESTINO + 'index.html', h.limpio);
  fs.writeFileSync(DESTINO + 'estilos.css', c.limpio);
  for (const f of [...ORDEN.flatMap(([, a]) => a), ...PRUEBAS]) fs.writeFileSync(DESTINO + f, analizarJS(leer(f)).limpio);
  console.log('comentarios quitados');
}
console.log('guía generada');
