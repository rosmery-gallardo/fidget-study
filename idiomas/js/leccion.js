import { ronda } from './ejercicios.js';
import { contenido, ctx, guardar, hecha, marcar } from './estado.js';
import { paradas } from './linea.js';
import { PERSONAS, hablar, mezclar, pendientes, sinAcentos, tarjeta, voz } from './tarjetas.js';
import { T } from './textos.js';
import { $, al, caja, esc, escena, go, irInicio, skip, tira, todos } from './vista.js';

const t = T.leccion;
const verbo = (nombre) => contenido().verbos.find((v) => v[0] === nombre);

export function abrir(p) {
  if (p.tema) tema(p);
  else if (p.clase) ver(p);
  else if (p.p) predecir(p);
  else practicar(p);
}

function tema(p) {
  const [, , estudias, paginas, escribes, hablas, cuando] = p.tema;
  const si = hecha(p.id);
  escena(1, 1, `<h1>${esc(p.n)}</h1>${caja(T.tema.estudias, estudias)}${caja(T.tema.paginas, paginas)}${caja(T.tema.escribes, escribes)}${caja(T.tema.hablas, hablas)}<div class="dato"><b>${T.tema.cuando}</b>${esc(cuando)}</div>`,
    go('hecha', si ? T.tema.pendiente : T.tema.hecha) + skip('volver', T.volver));
  al('hecha', () => { marcar(p.id, !si); irInicio(); });
}

function predecir(l) {
  const [pregunta, ops, porque] = l.p;
  escena(0, 5, `${tira(0)}<h1 class="pregunta">${esc(pregunta)}</h1><p class="kind">${t.adivina}</p><div class="opts">${mezclar([0, 1]).map((i) => `<button data-i="${i}">${esc(ops[i])}</button>`).join('')}</div>`);
  todos('.opts button', (b) => {
    b.onclick = () => {
      if ($('seguir')) return;
      const ok = b.dataset.i === '0';
      document.querySelector('.opts [data-i="0"]').classList.add('good');
      if (!ok) b.classList.add('bad');
      $('escena').insertAdjacentHTML('beforeend', `<div class="fb ${ok ? 'y' : 'x'}" role="status"><b>${ok ? t.bien[0] : t.era(esc(ops[0]))}</b><p>${esc(porque)}</p></div>`);
      $('pie').innerHTML = go('seguir', t.verPatron);
      al('seguir', () => ver(l));
    };
  });
}

function marcada(forma, v) {
  if (v[0].endsWith('-se')) return esc(forma).replace(/^(\S+ |[mts]&#39;)/, '<mark>$1</mark>');
  const raiz = v[0].replace(/(ar|er|re|ir)$/, '');
  if (!sinAcentos(forma).startsWith(sinAcentos(raiz))) return esc(forma);
  const fin = forma.slice(raiz.length);
  return esc(forma.slice(0, raiz.length)) + (fin ? `<mark>${esc(fin)}</mark>` : '');
}

function tablaDe(l) {
  if (l.clase) {
    return `<table><tbody>${l.it.map((id) => tarjeta(id)).map((c) => `<tr><td>${esc(c.pista ? `${c.q.replace(' ___', '')} (${c.pista})` : c.q.replace(/^.*«|».*$/g, ''))}</td><td><strong>${esc(c.a)}</strong></td></tr>`).join('')}</tbody></table>`;
  }
  if (l.l) return `<table><tbody>${l.l.map((f) => { const v = contenido().verbos.find((x) => x[2][0] === f); return `<tr><td>${esc(v[1])}</td><td>${esc(f.slice(0, -1))}<mark>${esc(f.slice(-1))}</mark></td><td>${t.tu} ${esc(v[2][1])}</td></tr>`; }).join('')}</tbody></table>`;
  const vs = l.t?.map(verbo);
  const titulos = vs ? vs.map((v) => v[0]) : l.h;
  const fila = (i) => (vs ? vs.map((v) => marcada(v[2][i], v)) : l.f[i].map(esc));
  const cortas = ['jo', 'tu', 'ella', 'nos.', 'vos.', 'elles'];
  return `<table class="${titulos.length > 3 ? 'c4' : ''}"><thead><tr><td></td>${titulos.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${PERSONAS.map((p, i) => `<tr><th scope="row">${titulos.length > 3 ? cortas[i] : p}</th>${fila(i).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function ver(l) {
  const lista = l.lista ? `<details class="lista"><summary>${t.lista(l.lista.length)}</summary><p>${esc(l.lista.join(', '))}.</p></details>` : '';
  escena(1, 5, `${tira(1)}<h1>${esc(l.n)}</h1>${l.r ? `<p>${esc(l.r)}</p>` : ''}<div class="tabla">${tablaDe(l)}</div>${lista}`, go('seguir', t.enVoz));
  al('seguir', () => decir(l));
}

function decir(l) {
  const formas = l.clase ? l.it.slice(0, 12).map((id) => tarjeta(id).a) : l.l || (l.d ? verbo(l.d)[2] : l.f.map((x) => x[1]));
  escena(2, 5, `${tira(2)}<h1>${t.decir}</h1><p>${t.decirNota} ${voz() ? t.conVoz : t.sinVoz}</p><div class="decir">${formas.map((x) => `<button aria-pressed="false">${esc(x)}</button>`).join('')}</div>`, go('seguir', t.deMemoria));
  todos('.decir button', (b) => { b.onclick = () => { b.setAttribute('aria-pressed', 'true'); hablar(b.textContent); }; });
  al('seguir', () => practicar(l));
}

function practicar(l) {
  let ids = l.it;
  if (l.clase) {
    const nuevas = mezclar(ids.filter((id) => !ctx.estado.tarjetas[id]));
    ids = [...nuevas, ...mezclar(ids.filter((id) => ctx.estado.tarjetas[id]))].slice(0, 10);
  }
  const mitad = Math.ceil(ids.length / 2);
  ronda(ids.map((id, i) => ({ id, escribir: l.mix ? i % 3 > 0 : i >= mitad })), !l.mix, (r) => usar(l, r));
}

function usar(l, r) {
  escena(4, 5, `${l.mix ? '' : tira(4)}<h1>${t.tuyo}</h1><p>${esc(l.uso || t.usoClase)}</p><textarea id="frase" lang="ca" aria-label="${t.tuFrase}" placeholder="${t.escribeAqui}">${esc(ctx.estado.frases[l.id])}</textarea><p class="kind">${t.frases}</p>`, go('seguir', t.terminar));
  $('frase').oninput = (e) => { ctx.estado.frases[l.id] = e.target.value.slice(0, 2000); guardar(); };
  al('seguir', () => {
    const sinVer = l.clase && l.it.some((id) => !ctx.estado.tarjetas[id]);
    if (!sinVer) marcar(l.id, true);
    fin(l, r);
  });
}

function fin(l, r) {
  const ps = paradas();
  const otra = l && ps[ps.findIndex((p) => p.id === l.id) + (hecha(l.id) ? 1 : 0)];
  escena(1, 1, `<div class="end"><img src="../iconos/fidget-carga-despierta.webp" width="412" height="309" alt="${T.gata}"><h1>${l ? t.completada(esc(l.n)) : t.repasoHecho}</h1><p>${t.aLaPrimera(r.bien, r.total)}</p><div class="dato"><b>${l ? t.manana : t.siguienteRepaso}</b>${l ? t.mananaNota : t.siguienteNota}</div></div>`,
    go('volver', T.volver) + (otra ? skip('otra', t.seguir(otra.n)) : ''));
  al('otra', () => abrir(otra));
}

export const repasar = () => ronda(mezclar(pendientes().slice(0, 10)).map((id) => ({ id, escribir: true })), false, (r) => fin(null, r));

export function unaPregunta() {
  const vistas = Object.keys(ctx.estado.tarjetas).filter(tarjeta);
  const primera = paradas().find((p) => p.it?.length && !hecha(p.id));
  const id = pendientes()[0] || mezclar(vistas)[0] || primera?.it[0];
  if (id) ronda([{ id, escribir: Boolean(ctx.estado.tarjetas[id]) }], false, (r) => fin(null, r));
  return Boolean(id);
}
