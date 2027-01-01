import { calificar, corregir, hablar, mezclar, tarjeta } from './tarjetas.js';
import { T } from './textos.js';
import { $, al, anunciar, esc, escena, go, skip, tira, todos } from './vista.js';

const t = T.leccion;
const TECLAS = [...'àèéíïòóúüç', "'"];

const teclado = () => `<input class="escribe" id="respuesta" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="ca" aria-label="${t.respuesta}">
  <div class="teclas">${TECLAS.map((x) => `<button type="button">${x}</button>`).join('')}</div>`;
const opciones = (c) => `<div class="opts">${mezclar(c.o.map((_, j) => j)).map((j) => `<button data-i="${j}">${esc(c.o[j])}</button>`).join('')}</div>`;

// Primero se elige y después se escribe. Lo que no sale vuelve al final de la ronda.
export function ronda(cola, conPasos, alAcabar) {
  const total = cola.length;
  let i = 0;
  let bien = 0;

  function paso() {
    if (i >= cola.length) { alAcabar({ bien, total }); return; }
    const turno = cola[i];
    const c = tarjeta(turno.id);
    if (!c) { i++; paso(); return; }
    const escribir = (turno.escribir || !c.o) && c.a.length < 40 && !c.a.includes('/');
    if (!escribir && !c.o) c.o = [c.a];
    const tipo = turno.otra ? t.otra : escribir ? t.escribe : t.elige;
    escena(i, cola.length, `${conPasos ? tira(3) : ''}<p class="kind">${tipo}${c.pista ? `. ${esc(c.pista)}` : ''}</p><h1 class="pregunta">${esc(c.q)}</h1>${escribir ? teclado() : opciones(c)}`,
      `${escribir ? go('comprobar', t.comprobar) : ''}${skip('nose', t.noLoSe)}`);
    let cerrado = false;

    const acabar = (ok, mensaje) => {
      if (cerrado) return;
      cerrado = true;
      if (!turno.otra) {
        calificar(turno.id, ok);
        if (ok) bien++; else cola.push({ id: turno.id, escribir: true, otra: true });
      }
      const titulo = mensaje || (ok ? mezclar(t.bien)[0] : t.laBuena(c.a));
      $('escena').insertAdjacentHTML('beforeend', `<div class="fb ${ok ? 'y' : 'x'}"><b>${ok ? '✓' : '→'} ${esc(titulo)}</b>${c.w ? `<p>${esc(c.w)}</p>` : ''}${!ok && c.k ? `<p><strong>${t.truco}</strong> ${esc(c.k)}</p>` : ''}</div>`);
      anunciar(titulo);
      const campo = $('respuesta');
      if (campo) { campo.readOnly = true; campo.blur(); }
      hablar(c.q.includes('___') ? c.q.replace('___', c.a) : c.a);
      $('pie').innerHTML = go('seguir', t.continuar);
      al('seguir', () => { i++; paso(); });
      $('seguir').focus({ preventScroll: true });
      $('escena').lastElementChild.scrollIntoView({ block: 'nearest' });
    };

    al('nose', () => acabar(false));
    if (escribir) conectarCampo(c, acabar);
    else todos('.opts button', (b) => {
      b.onclick = () => {
        if (cerrado) return;
        document.querySelector('.opts [data-i="0"]').classList.add('good');
        if (b.dataset.i !== '0') b.classList.add('bad');
        acabar(b.dataset.i === '0');
      };
    });
  }
  paso();
}

function conectarCampo(c, acabar) {
  const campo = $('respuesta');
  const comprobar = () => {
    if (!campo.value.trim()) { campo.focus(); return; }
    const r = corregir(campo.value, c);
    acabar(r === 'bien', r === 'acento' ? t.acento(c.a) : '');
  };
  al('comprobar', comprobar);
  campo.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); comprobar(); } };
  todos('.teclas button', (b) => {
    b.onclick = () => {
      if (campo.readOnly) return;
      campo.setRangeText(b.textContent, campo.selectionStart, campo.selectionEnd, 'end');
      campo.focus();
    };
  });
  campo.focus({ preventScroll: true });
}
