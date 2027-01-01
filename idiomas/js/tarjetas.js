import { contenido, ctx, guardar } from './estado.js';

export const PERSONAS = ['Jo', 'Tu', 'Ella', 'Nosaltres', 'Vosaltres', 'Elles'];
export function mezclar(lista) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const mayuscula = (s) => s[0].toUpperCase() + s.slice(1);

function deClase(id) {
  const m = ctx.estado.items[id];
  if (!m || !m.tarjeta) return null;
  const respuesta = m.cat;
  const hermanas = Object.values(ctx.estado.items).filter((x) => x.tipo === m.tipo && x.cat !== respuesta && (m.tipo === 'palabra' ? x.es : x.verbo === m.verbo));
  const opciones = [respuesta, ...new Set(mezclar(hermanas).map((x) => x.cat))].slice(0, 4);
  const pregunta = m.tipo === 'verbo' ? `${PERSONAS[m.persona]} ___` : `¿Cómo se dice «${m.es}»?`;
  const pista = m.tipo === 'verbo' ? [m.verbo, m.tiempo].filter(Boolean).join(', ') : '';
  return { id, q: pregunta, pista, a: respuesta, o: opciones.length > 2 ? opciones : null, w: m.tipo === 'verbo' ? `${mayuscula(m.verbo)}: ${m.todas}.` : `${respuesta}: ${m.es}` };
}

function deVerbo(id) {
  const [nombre, p] = id.split(':');
  const v = contenido().verbos.find((x) => x[0] === nombre);
  if (!v) return null;
  const [, es, formas, falsa, variantes] = v;
  const raiz = nombre.slice(0, -2);
  const incoativo = formas[0].includes('eix') && !nombre.includes('-');
  const opciones = [formas[p]];
  if (p === '0' && falsa) opciones.push(falsa);
  if (p === '0' && !falsa && incoativo) opciones.push(`${raiz}o`);
  if (p === '3' && incoativo) opciones.push(`${raiz}eixem`);
  for (const f of mezclar(formas)) if (opciones.length < 4 && !opciones.includes(f)) opciones.push(f);
  return { id, q: `${PERSONAS[p]} ___`, pista: `${nombre} (${es}), present`, a: formas[p], variante: variantes?.[p], o: opciones, w: `${mayuscula(nombre)}: ${formas.join(', ')}.` };
}

export function tarjeta(id) {
  if (ctx.estado.items[id]) return deClase(id);
  if (id.includes(':')) return deVerbo(id);
  const b = (contenido().banco || []).find((x) => x.id === id);
  return b ? { ...b, a: b.a || b.o[0], pista: '' } : null;
}

// Lo nuevo vuelve a la mañana siguiente, después de dormir. Lo demás, cuando diga FSRS.
let planificador;
export function calificar(id, bien, ahora = new Date()) {
  const F = globalThis.FSRS;
  planificador ??= F.fsrs({ enable_short_term: false, enable_fuzz: true });
  const antes = ctx.estado.tarjetas[id];
  const base = antes ? { ...antes, due: new Date(antes.due), last_review: new Date(antes.last_review) } : F.createEmptyCard(ahora);
  const nueva = planificador.next(base, ahora, bien ? F.Rating.Good : F.Rating.Again).card;
  const toca = new Date(antes ? nueva.due : ahora);
  if (!antes) toca.setDate(toca.getDate() + 1);
  toca.setHours(4, 0, 0, 0);
  ctx.estado.tarjetas[id] = { ...nueva, due: toca.toISOString(), last_review: ahora.toISOString() };
  guardar();
}

export function pendientes(ahora = new Date()) {
  const t = ctx.estado.tarjetas;
  return Object.keys(t).filter((id) => new Date(t[id].due) <= ahora && tarjeta(id)).sort((a, b) => new Date(t[a].due) - new Date(t[b].due));
}

// Se ignoran mayúsculas, sujeto y espacios. Los acentos sí cuentan.
export const normalizar = (s) => s.toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?¿¡]/g, '').replace(/\s+/g, ' ').trim()
  .replace(/^(ahir|avui) /, '').replace(/^(jo|tu|ell|ella|nosaltres|vosaltres|ells|elles) /, '');
export const sinAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function corregir(escrito, c) {
  const buenas = [c.a, c.variante].filter(Boolean).map(normalizar);
  const e = normalizar(escrito);
  if (buenas.includes(e)) return 'bien';
  return buenas.some((b) => sinAcentos(b) === sinAcentos(e)) ? 'acento' : 'mal';
}

// Solo suena si el móvil tiene una voz catalana.
export const voz = () => globalThis.speechSynthesis?.getVoices().find((v) => /^ca/i.test(v.lang));
export function hablar(texto) {
  const v = voz();
  if (!v) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.voice = v; u.lang = v.lang; u.rate = 0.85;
  speechSynthesis.speak(u);
}
