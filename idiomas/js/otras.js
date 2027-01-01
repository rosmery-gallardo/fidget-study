import { cargar, contenido, ctx } from './estado.js';
import { T } from './textos.js';
import { $, al, caja, esc, escena, go, skip } from './vista.js';

export function semana() {
  const t = T.semana;
  escena(0, 0, `<h1>${t.titulo}</h1>${t.pasos.map(([a, b]) => caja(a, b)).join('')}<div class="dato"><b>${t.dificil}</b>${t.dificilNota}</div>`, go('volver', T.volver));
}

const enlace = (titulo, url) => (/^https:/.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(titulo)}</a>` : esc(titulo));

export function ciencia() {
  const t = T.ciencia;
  const c = contenido();
  escena(0, 0, `<h1>${t.titulo}</h1><p>${t.explica} ${esc(c.cienciaNota)}</p>${c.ciencia.map(([titulo, dato, aqui, fuente, url]) => `<div class="paso"><b>${esc(titulo)}</b><p>${esc(dato)}</p><p><strong>${esc(aqui)}</strong></p><p>${t.fuente} ${enlace(fuente, url)}</p></div>`).join('')}`, go('volver', T.volver));
}

export function copia(mensaje = '') {
  const t = T.copia;
  escena(0, 0, `<h1>${t.titulo}</h1><p>${t.cargarNota}</p><label class="go archivo" for="lecciones">${t.cargar}</label><input type="file" id="lecciones" class="oculto-visual" accept=".json,application/json"><div role="status">${mensaje ? `<p class="posit">${esc(mensaje)}</p>` : ''}</div><p>${t.descargarNota}</p><button class="alt" id="descargar">${t.descargar}</button>`, skip('volver', T.volver));
  $('lecciones').onchange = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try { copia(cargar(await archivo.text()) === 'contenido' ? t.hecho : t.restaurada); } catch { copia(t.error); }
  };
  al('descargar', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(ctx.estado)], { type: 'application/json' }));
    a.download = `fidget-idiomas-copia-${new Date().toLocaleDateString('sv-SE')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
