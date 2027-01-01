import { contenido, ctx, hecha } from './estado.js';
import { pendientes, tarjeta } from './tarjetas.js';
import { T } from './textos.js';
import { esc, pintar } from './vista.js';

const idsDe = (clase) => clase.items.filter((id) => tarjeta(id));
export const paradaDeClase = ([id, c]) => ({ id, n: c.nombre, s: T.clase.sub(idsDe(c).length), clase: true, it: idsDe(c) });

export function grupos() {
  const c = contenido();
  const clases = Object.entries(ctx.estado.clases).sort((a, b) => b[1].t - a[1].t).map(paradaDeClase).filter((p) => p.it.length);
  const actuales = c.lecciones.filter((l) => l.semana);
  const conActuales = actuales.length && (!clases.length || actuales.some((l) => !hecha(l.id)));
  const semana = [...clases.slice(0, 1), ...(conActuales ? actuales : [])];
  const antes = [...clases.slice(1), ...(conActuales ? [] : actuales)];
  const g = [];
  if (semana.length) g.push([T.grupos.semana, T.grupos.semanaSub, semana]);
  const resto = new Map();
  for (const l of c.lecciones.filter((x) => !x.semana)) resto.set(l.grupo, [...(resto.get(l.grupo) || []), l]);
  for (const [nombre, l] of resto) g.push([nombre, '', l]);
  for (const [nombre, sub, temas] of c.temas || []) g.push([nombre, sub, temas.map((m) => ({ id: m[0], n: m[1], s: m[3], tema: m }))]);
  if (antes.length) g.push([T.grupos.clases, T.grupos.clasesSub, antes]);
  return g;
}

export const paradas = () => grupos().flatMap((g) => g[2]);
export const proxima = () => paradas().find((p) => !hecha(p.id));
export const buscar = (id) => paradas().find((p) => p.id === id);

function estacion(p, actual) {
  const si = hecha(p.id);
  return `<li class="${si ? 'done' : p.id === actual?.id ? 'next' : ''}"><button data-parada="${esc(p.id)}"><span class="dot"></span><span><b>${esc(p.n)}</b><small>${esc(p.s)}</small></span><small>${si ? T.inicio.hecha : ''}</small></button></li>`;
}

export function inicio(acciones, enfoque = true) {
  const t = T.inicio;
  const d = pendientes().length;
  const g = grupos();
  const n = proxima();
  const abierto = Math.max(0, g.findIndex((x) => x[2].some((p) => p.id === n?.id)));
  const titulo = d ? t.recordar : !g.length ? t.vacio : n ? t.proxima(n.n) : t.completa;
  const sub = d ? t.pendientes(d) : !g.length ? t.explicaVacio : n ? (n.tema ? n.s : t.minutos(n.s)) : t.hechas;
  const principal = d ? t.repasar : g.length ? t.empezar : t.cargar;
  pintar(`<div class="casa"><section class="front">
    <nav class="espacios" aria-label="${T.espacios}"><a href="../index.html">${T.oposicion}</a><a href="index.html" aria-current="page">${T.idiomas}</a></nav>
    <div class="marca"><img src="../iconos/fidget-carga-despierta.webp" width="412" height="309" alt="${T.gata}"><p>${T.marca[0]} <span>${T.marca[1]}</span></p></div>
    <header><h1>${esc(titulo)}</h1><p>${esc(sub)}</p></header>
    <div class="act"><button class="go" data-ir="principal">${principal}</button>
    <div class="two">${['una', 'clase', 'vocabulario', 'semana'].map((a) => `<button class="alt" data-ir="${a}">${t[a]}</button>`).join('')}</div></div></section>
    <section class="map"><h2>${t.linea}</h2><p class="suave">${t.sinFecha}</p>
    ${g.map(([nombre, s, p], i) => `<details name="linea" ${i === abierto ? 'open' : ''}><summary><span><b>${esc(nombre)}</b><small>${esc(s)}</small></span><small>${t.de(p.filter((x) => hecha(x.id)).length, p.length)}</small></summary><ol>${p.map((x) => estacion(x, n)).join('')}</ol></details>`).join('')}
    <div class="enlaces">${contenido().ciencia?.length ? `<button data-ir="ciencia">${t.porque}</button>` : ''}<button data-ir="copia">${t.copia}</button></div>
    <p class="suave">${ctx.sinSitio ? t.sinSitio : t.guardado}</p></section></div>`, enfoque);
  document.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => acciones[b.dataset.ir](); });
  document.querySelectorAll('[data-parada]').forEach((b) => { b.onclick = () => acciones.parada(buscar(b.dataset.parada)); });
}
