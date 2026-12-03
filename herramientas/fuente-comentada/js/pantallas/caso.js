import { ctx } from '../estado.js';
import { ICONO, espiralTemporizador, fidget } from '../dibujos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { NIVEL_PANTALLA } from './caso-niveles.js';

// Pantalla de una sesión de supuesto. Arriba siempre lo mismo que en una
// lección (salir, nivel, espiral); debajo, el caso y el apartado; y al
// final, el nivel que toca (cada uno en caso-niveles.js).
const S = T.supuestos;

// Al terminar: celebración, XP y qué queda pendiente. Sin reproches.
function final(c) {
  const r = c.terminado;
  return `<div class="pantalla celebracion">
    <div class="fidget-salta">${fidget(130, 'feliz')}</div>
    <h1>${S.finTitulo}</h1>
    <p><strong>${S.finXP(r.xp)}</strong> · ${S.finAciertos(r.aciertos, r.total)}</p>
    <p>${r.faltan ? S.finFaltan(r.faltan) : S.finSinFaltas}</p>
    ${r.nota !== null && r.nota !== undefined ? `<p><strong>${T.criterios.nota(r.nota.toLocaleString('es-ES'))}</strong></p>` : ''}
    <div class="espaciador"></div>
    <button class="boton" data-accion="caso-recomendado">${S.otroApartado}</button>
    <button class="boton boton-secundario" data-accion="ir" data-valor="supuestos">${S.volverLista}</button>
  </div>`;
}

export function caso() {
  const c = ctx.caso;
  if (c.terminado) return final(c);
  const nombre = S.niveles[c.nivel];
  const conTiempo = ctx.estado.ajustes.temporizador;
  // El caso se ve abierto en Ver (hay que leerlo) y plegado en los demás
  // niveles para dejar sitio. <details> se abre y cierra con teclado sin código.
  const abierto = c.nivel === 'ver';
  return `<div class="pantalla" style="padding-bottom:0">
    <div class="cabecera-leccion">
      <button class="boton-icono" data-accion="salir-caso" aria-label="${S.salir}">${ICONO.cerrar}</button>
      <p class="nivel-chip">${nombre}</p>
      ${espiralTemporizador(conTiempo, conTiempo ? S.temporizador(c.minutos) : T.leccion.girar)}
    </div>
    <h1 class="contexto">${esc(S.contexto(nombre, c.sup.titulo))}</h1>
    <div id="aviso-tiempo"></div>
    <details class="enunciado"${abierto ? ' open' : ''}>
      <summary>${S.verCaso}</summary>
      <p>${esc(c.sup.enunciado)}</p>
    </details>
    <div class="pregunta"><p>${S.apartado(esc(c.ap.id.toUpperCase()))}: ${esc(c.ap.pregunta)}</p>
      <button class="boton-icono" data-accion="caso-leer" aria-label="${S.escuchar}">${ICONO.altavoz}</button></div>
    <p class="nota-pequena">${S.nivelesAyuda[c.nivel]}</p>
    ${NIVEL_PANTALLA[c.nivel](c)}
  </div>`;
}
