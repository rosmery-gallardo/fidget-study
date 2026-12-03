import { ctx, diaDeHoy } from '../estado.js';
import { ICONO, fidget } from '../dibujos.js';
import { calcularRacha, esDiaDificil, metaHoy } from '../racha.js';
import { planSemana } from '../plan.js';
import { aprendido, leccionActual, leccionesDe, leccionesHechas, pendientesDeRepaso, preguntasConError, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, espacioFinal, nav } from './componentes.js';
import { cuerpoSubir } from './subir.js';

const ZIGZAG = [-90, -10, 90, 10, -60, 60];

function nodo(grupo, i, hechas, actual) {
  const estilo = `style="margin-left:${ZIGZAG[i % ZIGZAG.length]}px"`;
  if (hechas.includes(i)) {
    return `<button class="nodo nodo-hecho" ${estilo} data-accion="leccion" data-valor="${i}" aria-label="${T.inicio.leccionHecha(i + 1)}">${ICONO.check}</button>`;
  }
  if (i === actual) {
    const minutos = Math.max(2, Math.round(grupo.length * 0.4));
    return `<div class="nodo-actual-envoltorio" ${estilo}>
      <button class="nodo nodo-actual" data-accion="leccion" data-valor="${i}" aria-label="${T.inicio.empezarLeccion(i + 1)}">${ICONO.play}</button>
      <span class="etiqueta-empezar">${T.inicio.empezar(minutos)}</span></div>`;
  }
  return `<div class="nodo nodo-bloqueado" ${estilo} role="img" aria-label="${T.inicio.leccionBloqueada(i + 1)}">${ICONO.candado}</div>`;
}

function tarjetaPlan() {
  const plan = planSemana();
  if (!plan) return '';
  const temas = plan.temas.map((u) => `<li><button class="boton-enlace" data-accion="elegir-unidad" data-valor="${esc(u.id)}">${esc(T.plan.estudiar(u.meta.nombre))}</button></li>`).join('');
  return `<div class="tarjeta tarjeta-plan">
    <h2>${T.plan.titulo}</h2>
    <p class="dato">${T.plan.faltan(plan.dias)}</p>
    ${plan.pendientes ? `<p class="nota">${T.plan.resumen(plan.pendientes, plan.total)}</p>
    <p><strong>${T.plan.estaSemana(plan.temas.length)}</strong></p><ul class="lista-plan">${temas}</ul>` : `<p class="nota">${T.plan.todoDominado}</p>`}
  </div>`;
}

export function inicio() {
  const { estado, unidades } = ctx;
  const unidad = unidadActiva();
  if (!unidad) return `<div class="pantalla">${cuerpoSubir()}</div>`;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const lecciones = leccionesDe(unidad);
  const hechas = leccionesHechas(unidad);
  const actual = leccionActual(unidad);
  const meta = metaHoy();
  const hechoHoy = Math.min(dia.xp, meta);
  const errores = preguntasConError().length;
  const repaso = pendientesDeRepaso().length;

  return `<div class="pantalla inicio">
    <section class="zona-estado" aria-label="${T.inicio.zonaProgreso}">
      <div class="barra-superior">
        <div class="chips">
          <span class="chip chip-racha">${ICONO.llama}${T.inicio.racha(racha.dias)}</span>
          <span class="chip chip-protector" title="${T.inicio.protector}"><span class="oculto-visual">${T.inicio.protector}:</span>${ICONO.escudo}${racha.protector ? 1 : 0}</span>
        </div>
        <span class="chip chip-xp">${ICONO.estrella}${estado.xp} XP</span>
      </div>

      <div class="saludo">${fidget(52)}<div>
        <h1>${esc(T.inicio.saludo(estado.ajustes.nombre))}</h1>
        <p>${racha.hoyCumplido ? T.inicio.hoyCuenta : T.inicio.teEspera}</p>
      </div></div>

      <div class="tarjeta" style="margin-top:10px">
        <div class="meta-fila"><span>${esDiaDificil() ? T.inicio.metaDificil : T.inicio.meta}</span><span>${hechoHoy} / ${meta} XP</span></div>
        <div class="barra" role="progressbar" aria-label="${T.inicio.meta}" aria-valuemin="0" aria-valuemax="${meta}" aria-valuenow="${hechoHoy}"><div style="width:${(hechoHoy / meta) * 100}%"></div></div>
        <p class="nota">${dia.xp >= meta ? T.inicio.metaCumplida : T.inicio.faltaXP(meta - dia.xp)}</p>
      </div>

      <div class="unidad">
        <div><small>${T.inicio.bloque(esc(unidad.meta.bloque || '—'), hechas.length, lecciones.length)}</small><strong>${esc(unidad.meta.nombre)}</strong></div>
        <div class="dominio">${aprendido(unidad)}%<br><span style="font-weight:600">${T.inicio.aprendido}</span></div>
      </div>
      ${tarjetaPlan()}
      ${unidades.length > 1 ? `<button class="boton boton-secundario boton-pequeno" data-accion="ir" data-valor="temas">${T.temas.abrir}</button>` : ''}
    </section>

    <section class="zona-camino" aria-label="${T.inicio.zonaCamino}">
      <div class="camino">${lecciones.map((g, i) => nodo(g, i, hechas, actual)).join('')}
        ${actual === -1 ? `<p class="nota" style="text-align:center">${T.inicio.temaCompletado}</p>` : ''}
      </div>
    </section>

    <section class="zona-acciones" aria-label="${T.inicio.zonaAtajos}">
      ${botonAccion('una', 'accion-una', 'rayo', T.inicio.una, T.inicio.unaSub)}
      ${ctx.supuestos.length ? botonAccion('prueba-escrita', 'accion-escrita', 'lapiz', T.supuestos.accion, T.supuestos.accionSub) : ''}
      ${botonAccion('abrir-simulacro', 'accion-simulacro', 'reloj', T.simulacro.accion, T.simulacro.accionSub)}
      ${botonAccion('abrir-progreso', 'accion-progreso', 'grafica', T.progreso.accion, T.progreso.accionSub)}
      ${repaso ? botonAccion('repaso', 'accion-repaso', 'repetir', T.inicio.repaso, T.inicio.repasoSub(repaso)) : ''}
      ${errores ? botonAccion('errores', 'accion-errores', 'repetir', T.inicio.errores, T.inicio.erroresSub(errores)) : ''}
    </section>
    ${espacioFinal}
  </div>${nav('inicio')}`;
}
