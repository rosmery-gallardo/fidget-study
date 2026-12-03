import { ctx } from '../estado.js';
import { fidget } from '../dibujos.js';
import { LETRAS } from '../importar.js';
import { BLOQUES, CONFIG } from '../config.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';

const S = T.simulacro;

// Resultado del simulacro: nota, aciertos, fallos y blancos, resumen por bloque
// y los fallos con su respuesta correcta para revisarlos.
const estadistica = (fondo, texto, etiqueta, valor) =>
  `<div class="estadistica" style="background:var(${fondo});color:var(${texto})"><small>${etiqueta}</small><strong>${valor}</strong></div>`;

function fallos(s) {
  const fallados = s.cola.map((c, i) => ({ ...c, r: s.respuestas[i] })).filter(({ q, r }) => typeof r === 'number' && r !== q.correcta);
  if (!fallados.length) return '';
  return `<details class="enunciado"><summary>${S.revisar} (${fallados.length})</summary><ol class="pasos">${fallados.map(({ q, r }) => `<li class="paso">
    <p><strong>${esc(q.pregunta)}</strong></p>
    <p>${esc(S.tuRespuesta(LETRAS[r]))}</p>
    <p>${esc(S.laCorrecta(LETRAS[q.correcta], q.opciones[q.correcta]))}</p>
    ${q.explicacion ? `<p class="porque">${esc(q.explicacion)}</p>` : ''}</li>`).join('')}</ol></details>`;
}

export function resultadoSimulacro(s) {
  const r = s.resultado;
  const grupo = (id) => {
    const u = ctx.unidades.find((x) => x.id === id);
    if (u?.meta.bloque) return T.temas.bloque(u.meta.bloque, BLOQUES.find((b) => b.id === u.meta.bloque)?.titulo || '');
    return u?.meta.grupo === 'examen' || u?.meta.anio ? T.temas.examenes : (u?.meta.nombre || id);
  };
  const juntos = {};
  for (const [id, f] of Object.entries(r.porUnidad)) {
    const g = (juntos[grupo(id)] ||= { aciertos: 0, total: 0 });
    g.aciertos += f.aciertos; g.total += f.total;
  }
  const temas = Object.entries(juntos).sort((a, b) => a[1].aciertos / a[1].total - b[1].aciertos / b[1].total);
  return `<div class="pantalla celebracion">
    <div class="fidget-salta">${fidget(110, r.aprobado ? 'feliz' : 'normal')}</div>
    <h1>${S.resultado}</h1>
    <p class="nota-grande">${S.nota(r.nota.toLocaleString('es-ES'))}</p>
    <p>${r.aprobado ? S.aprobado : S.noAprobado((CONFIG.notaAprobado - r.nota).toLocaleString('es-ES', { maximumFractionDigits: 2 }))}</p>
    <div class="estadisticas">
      ${estadistica('--menta', '--menta-texto', S.aciertos, r.aciertos)}
      ${estadistica('--rosa', '--rosa-texto', S.fallos, r.fallos)}
      ${estadistica('--lavanda', '--lavanda-texto', S.blancos, r.blancos)}
    </div>
    <p class="nota-pequena">${esc(S.neta(r.neta.toLocaleString('es-ES')))}</p>
    <h2 class="seccion">${S.porTema}</h2>
    <ul class="lista-temas">${temas.map(([g, f]) => `<li class="fila-tema fila-estatica"><span><strong>${esc(g)}</strong><span class="nota-pequena">${S.filaTema(f.aciertos, f.total)}</span></span></li>`).join('')}</ul>
    ${fallos(s)}
    <div class="espaciador"></div>
    ${r.fallos ? `<button class="boton" data-accion="errores">${S.practicar}</button>` : ''}
    <button class="boton boton-secundario" data-accion="salir-simulacro">${S.volver}</button>
  </div>`;
}
