// Convierte el texto de una clase en verbos y palabras. No usa IA: reconoce formatos concretos.
const PERSONA = [/^jo$/i, /^tu$/i, /^(ell|ella|ell[ /,-]+(ella|a|vost[eè])|ella[ /]+ell)\b/i, /^nosaltres$/i, /^vosaltres$/i, /^(ells|elles|ells[ /,-]+(elles|vost[eè]s)|elles[ /]+ells)\b/i];
const TIEMPO = /\b(present|imperfet|perfet|passat perifràstic|perifràstic|plusquamperfet|passat simple|futur|condicional|subjuntiu|imperatiu)\b/i;
const limpiar = (s) => s.replace(/\s+/g, ' ').trim();
const celdas = (linea) => linea.split(/\s*[|\t]\s*/).map(limpiar);
const esFrase = (s) => s.split(' ').length > 6 || s.length > 60;

function tablas(lineas) {
  const usadas = new Set();
  const verbos = [];
  let tiempo = '';
  let cabecera = null;
  let abierta = null;
  const cerrar = () => {
    if (abierta) abierta.columnas.forEach((formas, k) => {
      if (formas.length === 6 && formas.every(Boolean)) verbos.push({ tipo: 'verbo', verbo: (abierta.nombres[k] || formas[0]).toLowerCase(), tiempo: abierta.tiempo, formas });
    });
    if (abierta) cabecera = null;
    abierta = null;
  };
  lineas.forEach((linea, i) => {
    const c = celdas(linea);
    const p = PERSONA.findIndex((r) => r.test(c[0]));
    if (c.length > 1 && p !== -1) {
      usadas.add(i);
      const formas = c.slice(1);
      if (p === 0) { cerrar(); abierta = { tiempo, nombres: cabecera?.length >= formas.length ? cabecera.slice(-formas.length) : [], columnas: formas.map(() => []) }; }
      if (abierta) formas.forEach((f, k) => { if (abierta.columnas[k]?.length === p) abierta.columnas[k].push(f.toLowerCase()); });
      if (p === 5) cerrar();
      return;
    }
    const t = linea.match(TIEMPO);
    if (t && !linea.includes(':')) tiempo = t[1].toLowerCase();
    if (c.length === 1 && !t && /^[\p{L}·'’-]{2,24}$/u.test(c[0])) cabecera = c;
    if (c.length > 1) { cabecera = c.filter(Boolean); if (!/[:=;]/.test(linea)) usadas.add(i); }
  });
  cerrar();
  return { verbos, usadas };
}

function suelta(linea) {
  const m = linea.match(/^([^:=;\t|]{2,60}?)\s*(?:[:=;\t|]|\s[-–—]\s)\s*(.+)$/);
  if (!m || /^\d{1,2}$/.test(m[1].trim())) return [];
  const [izq, der] = [limpiar(m[1]), limpiar(m[2].replace(/[;|]+\s*$/, ''))];
  const formas = der.split(',').map(limpiar).filter(Boolean);
  if (formas.length === 6) return [{ tipo: 'verbo', verbo: izq.toLowerCase(), tiempo: '', formas: formas.map((f) => f.toLowerCase()) }];
  return esFrase(izq) || esFrase(der) ? [] : [{ tipo: 'palabra', cat: izq, es: der }];
}

export function interpretar(texto) {
  const lineas = texto.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const { verbos, usadas } = tablas(lineas);
  const sueltos = lineas.flatMap((l, i) => {
    if (!l || usadas.has(i)) return [];
    const hallado = suelta(l);
    if (hallado.length || /[:=;]/.test(l)) return hallado;
    const lista = l.replace(/[.,]\s*$/, '').split(',').map(limpiar).filter(Boolean);
    return lista.length > 2 && lista.every((p) => p.split(' ').length < 4) ? lista.map((cat) => ({ tipo: 'palabra', cat: cat.toLowerCase(), es: '' })) : [];
  });
  const vistos = new Set();
  return [...verbos, ...sueltos].filter((x) => {
    const clave = x.tipo === 'verbo' ? `${x.verbo}|${x.tiempo}|${x.formas}` : `${x.cat.toLowerCase()}|${x.es}`;
    return !vistos.has(clave) && vistos.add(clave);
  });
}
