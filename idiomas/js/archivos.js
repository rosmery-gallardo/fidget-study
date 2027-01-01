// Saca el texto de un archivo sin enviarlo a ningún sitio. Las columnas de las tablas se separan con « | ».
const DECODIFICAR = new TextDecoder();

async function desdeWord(datos) {
  const v = new DataView(datos);
  let fin = datos.byteLength - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error('zip');
  let p = v.getUint32(fin + 16, true);
  for (let n = v.getUint16(fin + 10, true); n > 0; n--) {
    const largo = v.getUint16(p + 28, true);
    const nombre = DECODIFICAR.decode(new Uint8Array(datos, p + 46, largo));
    if (nombre === 'word/document.xml') {
      const local = v.getUint32(p + 42, true);
      const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const trozo = new Blob([new Uint8Array(datos, inicio, v.getUint32(p + 20, true))]);
      const xml = v.getUint16(p + 10, true) ? await new Response(trozo.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : await trozo.text();
      return textoDeWord(xml);
    }
    p += 46 + largo + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw new Error('sin texto');
}

function textoDeWord(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const texto = (n) => [...n.getElementsByTagName('w:t')].map((t) => t.textContent).join('');
  const cuerpo = doc.getElementsByTagName('w:body')[0];
  return [...(cuerpo?.children || [])].flatMap((n) => {
    if (n.nodeName === 'w:tbl') return [...n.getElementsByTagName('w:tr')].map((f) => [...f.getElementsByTagName('w:tc')].map(texto).join(' | '));
    return [texto(n)];
  }).join('\n');
}

async function desdePDF(datos) {
  const pdfjs = await import('../../vendor-pdf/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../../vendor-pdf/pdf.worker.min.mjs', import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: datos, isEvalSupported: false }).promise;
  const lineas = [];
  for (let n = 1; n <= Math.min(doc.numPages, 40); n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    lineas.push(...filas(items));
  }
  return lineas.join('\n');
}

export function filas(items) {
  const grupos = [];
  for (const it of items) {
    if (!it.str?.trim()) continue;
    const [x, y] = [it.transform[4], it.transform[5]];
    let g = grupos.find((f) => Math.abs(f.y - y) < 3.5);
    if (!g) { g = { y, partes: [] }; grupos.push(g); }
    g.partes.push({ x, fin: x + it.width, texto: it.str, alto: Math.abs(it.transform[3]) || 10 });
  }
  return grupos.sort((a, b) => b.y - a.y).map((g) => g.partes.sort((a, b) => a.x - b.x).reduce((linea, p, i, todas) => {
    if (!i) return p.texto;
    const hueco = p.x - todas[i - 1].fin;
    return linea + (hueco > p.alto * 0.9 ? ' | ' : hueco > p.alto * 0.15 ? ' ' : '') + p.texto;
  }, ''));
}

export async function textoDe(archivo) {
  const ext = archivo.name.split('.').pop().toLowerCase();
  if (archivo.size > 15e6) throw new Error('grande');
  if (['txt', 'csv', 'md'].includes(ext)) return archivo.text();
  if (ext === 'docx') return desdeWord(await archivo.arrayBuffer());
  if (ext === 'pdf') return desdePDF(await archivo.arrayBuffer());
  throw new Error('formato');
}
