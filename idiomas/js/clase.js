import { textoDe } from './archivos.js';
import { ctx, guardar } from './estado.js';
import { interpretar } from './interpretar.js';
import { abrir } from './leccion.js';
import { buscar } from './linea.js';
import { T } from './textos.js';
import { $, al, anunciar, esc, escena, go, skip, todos } from './vista.js';

const t = T.clase;
const nuevoId = (letra) => letra + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hoy = () => new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

const yaEsta = (x) => Object.values(ctx.estado.items).some((y) => y.tipo === x.tipo && y.cat === x.cat && (x.tipo === 'palabra' ? y.es === x.es : y.verbo === x.verbo && y.tiempo === x.tiempo && y.persona === x.persona));

// Guarda lo elegido. Con tarjetas, crea además una parada con el nombre de la clase.
export function anadir(hallados, nombre, conTarjetas) {
  const nuevos = hallados.flatMap((h) => (h.tipo === 'palabra' ? [{ tipo: 'palabra', cat: h.cat, es: h.es, tarjeta: conTarjetas && Boolean(h.es) }]
    : h.formas.map((cat, persona) => ({ tipo: 'verbo', verbo: h.verbo, tiempo: h.tiempo, persona, cat, todas: h.formas.join(', '), tarjeta: conTarjetas })))).filter((x) => !yaEsta(x));
  if (!nuevos.length) return null;
  const clase = nuevoId('c');
  const ids = nuevos.map((x) => { const id = nuevoId('m'); ctx.estado.items[id] = { ...x, clase }; return id; });
  ctx.estado.clases[clase] = { nombre, t: Date.now(), items: ids };
  guardar();
  return clase;
}

export function pantallaClase(texto = '') {
  escena(0, 0, `<h1>${t.titulo}</h1><p>${t.explica}</p>
    <label class="go archivo" for="archivo">${t.elegir}</label><input type="file" id="archivo" class="oculto-visual" accept=".pdf,.docx,.txt,.csv,.md"><p class="kind">${t.formatos}</p>
    <label class="kind" for="texto">${t.texto}</label><textarea id="texto" lang="ca">${esc(texto)}</textarea>
    <div id="aviso" role="status"></div><div id="hallado"></div>`,
  `${go('crear', t.crear, 'disabled')}<button class="alt" id="solo" disabled>${t.soloVocabulario}</button>${skip('volver', T.volver)}`);
  let hallados = [];
  const aviso = (m) => { $('aviso').innerHTML = m ? `<p class="posit">${esc(m)}</p>` : ''; };

  const revisar = () => {
    const valor = $('texto').value;
    hallados = interpretar(valor);
    $('hallado').innerHTML = hallados.length ? `<label class="kind" for="nombre">${t.nombre}</label><input class="escribe" id="nombre" maxlength="60" value="${esc(t.nombreClase(hoy()))}">
      <p class="kind">${t.hallado(hallados.length)}</p>${hallados.map((h, i) => `<label class="fila"><input type="checkbox" data-n="${i}" checked><span><b>${esc(h.tipo === 'verbo' ? h.verbo : h.cat)}</b><small>${h.tipo === 'verbo' ? `${t.verbo}${h.tiempo ? `, ${esc(h.tiempo)}` : ''}: ${esc(h.formas.join(', '))}` : esc(h.es || t.sinTraduccion)}</small></span></label>`).join('')}`
      : valor.trim() ? `<p class="posit">${t.nada}</p>` : `<div class="posit"><p>${t.ejemploNota}</p>${t.ejemplo.map((e) => `<p lang="ca"><strong>${e}</strong></p>`).join('')}</div>`;
    const contar = () => {
      const si = elegidos();
      $('solo').disabled = !si.length;
      $('crear').disabled = !si.some((h) => h.tipo === 'verbo' || h.es);
    };
    todos('[data-n]', (c) => { c.onchange = contar; });
    contar();
  };
  const elegidos = () => [...document.querySelectorAll('[data-n]:checked')].map((c) => hallados[c.dataset.n]);

  $('texto').oninput = revisar;
  $('archivo').onchange = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    aviso(t.leyendo);
    try {
      const leido = (await textoDe(archivo)).trim();
      if (!$('texto')) return;
      if (leido) $('texto').value = leido;
      aviso(leido ? '' : t.sinTexto);
      revisar();
    } catch (error) { if ($('aviso')) aviso(t[error.message] || t.sinTexto); }
    e.target.value = '';
  };
  const terminar = (conTarjetas) => {
    const clase = anadir(elegidos(), $('nombre').value.trim() || t.nombreClase(hoy()), conTarjetas);
    if (!clase) { aviso(t.repetidos); return; }
    const parada = conTarjetas && buscar(clase);
    if (parada) abrir(parada); else pantallaVocabulario();
  };
  al('crear', () => terminar(true));
  al('solo', () => terminar(false));
  revisar();
}

function entradas() {
  const mapa = new Map();
  for (const [id, m] of Object.entries(ctx.estado.items)) {
    const clave = m.tipo === 'verbo' ? `${m.clase}|${m.verbo}|${m.tiempo}` : id;
    if (!mapa.has(clave)) mapa.set(clave, { ids: [], m });
    mapa.get(clave).ids.push(id);
  }
  return [...mapa.values()].reverse();
}

export function pantallaVocabulario(filtro = '') {
  const v = T.vocabulario;
  const todas = entradas();
  escena(0, 0, `<h1>${v.titulo}</h1>${todas.length ? `<input class="escribe" id="filtro" type="search" aria-label="${v.buscar}" placeholder="${v.buscar}" value="${esc(filtro)}"><p class="kind">${v.total(todas.length)}</p><div id="lista"></div>` : `<p>${v.vacio}</p>`}`,
    go('nueva', T.inicio.clase) + skip('volver', T.volver));
  al('nueva', () => pantallaClase());
  if (!todas.length) return;
  const dibujar = () => {
    const q = $('filtro').value.trim().toLowerCase();
    const vistas = todas.filter(({ m }) => `${m.verbo || ''} ${m.cat} ${m.es || ''} ${m.todas || ''}`.toLowerCase().includes(q));
    $('lista').innerHTML = vistas.map(({ ids, m }) => {
      const nombre = m.tipo === 'verbo' ? m.verbo : m.cat;
      const sub = m.tipo === 'verbo' ? [m.tiempo, m.todas].filter(Boolean).join(': ') : m.es;
      const sinEs = m.tipo === 'palabra' && !m.es;
      return `<div class="entrada"><span><b lang="ca">${esc(nombre)}</b>${sinEs ? `<input class="escribe" data-es="${ids[0]}" aria-label="${esc(v.traduccion(nombre))}" placeholder="${v.escribeTraduccion}">` : `<small>${esc(sub)}</small>`}</span>
        <span class="botones">${m.tarjeta ? `<small>${v.enTarjeta}</small>` : sinEs ? '' : `<button data-crear="${ids.join(',')}">${v.crear}</button>`}<button data-quitar="${ids.join(',')}">${v.quitar}</button></span></div>`;
    }).join('') || `<p>${v.nada}</p>`;
    todos('[data-crear]', (b) => { b.onclick = () => { b.dataset.crear.split(',').forEach((id) => { ctx.estado.items[id].tarjeta = true; }); guardar(); dibujar(); anunciar(v.enTarjeta); }; });
    todos('[data-es]', (c) => { c.onchange = () => { ctx.estado.items[c.dataset.es].es = c.value.trim().slice(0, 80); guardar(); dibujar(); }; });
    todos('[data-quitar]', (b) => {
      b.onclick = () => {
        if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = v.confirmar; return; }
        quitar(b.dataset.quitar.split(','));
        pantallaVocabulario($('filtro').value);
      };
    });
  };
  $('filtro').oninput = dibujar;
  dibujar();
}

function quitar(ids) {
  for (const id of ids) {
    const clase = ctx.estado.clases[ctx.estado.items[id].clase];
    if (clase) clase.items = clase.items.filter((x) => x !== id);
    delete ctx.estado.items[id];
    delete ctx.estado.tarjetas[id];
  }
  for (const [k, c] of Object.entries(ctx.estado.clases)) if (!c.items.length) { delete ctx.estado.clases[k]; delete ctx.estado.paradas[k]; }
  guardar();
}

