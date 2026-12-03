import { ctx, diaDeHoy } from '../estado.js';
import { fidget, icono } from '../dibujos.js';
import { calcularRacha, metaHoy, minimoDe } from '../racha.js';
import { T } from '../textos.js';
import { fecha } from '../utilidades.js';

const estadistica = (fondo, texto, etiqueta, valor) =>
  `<div class="estadistica" style="background:var(${fondo});color:var(${texto})"><small>${etiqueta}</small><strong>${valor}</strong></div>`;

export function fin() {
  const r = ctx.vista.resumen;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const meta = metaHoy();
  const titulo = r.tipo === 'una' ? T.fin.una : r.tipo === 'leccion' ? T.fin.leccion : T.fin.ronda;
  const faltanPreguntas = Math.max(0, minimoDe(fecha()) - (dia.preguntas || 0));
  return `<div class="pantalla celebracion">
    <div class="fidget-salta">${fidget(170, 'feliz')}</div>
    <h1>${titulo}</h1>
    ${ctx.vista.hito ? `<div class="hito" role="status"><span class="hito-numero">${icono('llama', 28)}${ctx.vista.hito}</span><strong>${T.hito.titulo(ctx.vista.hito)}</strong><span>${T.hito.texto(ctx.vista.hito)}</span></div>` : ''}
    <p>${dia.xp >= meta ? T.fin.metaCumplida : T.fin.faltaMeta(meta - dia.xp)}</p>
    <div class="estadisticas">
      ${estadistica('--menta', '--menta-texto', T.fin.xp, `+${r.xp}`)}
      ${estadistica('--lavanda', '--lavanda-texto', T.fin.aciertos, `${r.aciertos}/${r.total}`)}
      ${estadistica('--melocoton', '--melocoton-texto', T.fin.tiempo, T.fin.minutos(Math.max(1, Math.round(r.segundos / 60))))}
    </div>
    <div class="tarjeta">
      <span class="circulo-icono icono-racha">${icono('llama', 24)}</span>
      <span><strong class="dato">${T.fin.racha(racha.dias)}</strong>
      <span class="nota-pequena">${racha.hoyCumplido ? T.fin.hoyCuenta : T.fin.faltanPreguntas(faltanPreguntas)}</span></span>
    </div>
    <div class="espaciador"></div>
    <button class="boton" data-accion="otra">${r.tipo === 'una' ? T.fin.otraUna : T.fin.otra}</button>
    <button class="boton boton-secundario" data-accion="ir" data-valor="inicio">${T.fin.terminar}</button>
    <p class="pie">${T.fin.pararBien}${racha.hoyCumplido ? T.fin.pararRacha : ''}</p>
  </div>`;
}
