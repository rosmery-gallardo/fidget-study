import { ctx, diaDeHoy } from '../estado.js';
import { ICONO, fidget } from '../dibujos.js';
import { calcularRacha, esDiaDificil, metaHoy } from '../racha.js';
import { planSemana } from '../plan.js';
import { mapa } from './mapa.js';
import { esTemario } from '../organizacion.js';
import { siguientePaso } from '../siguiente-paso.js';
import { aprendido, leccionActual, leccionesDe, leccionesHechas, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, espacioFinal, nav } from './componentes.js';
import { copiaSeguridad, cuerpoSubir } from './subir.js';

// INICIO: tu progreso, el botón «Tu siguiente paso» y el mapa del temario
// (en mapa.js). Los demás atajos están en la pestaña Practicar.
// En ordenador se ve en dos columnas (lo decide el CSS con las dos <section>).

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
  // Sin ningún tema todavía: subir uno o recuperar una copia (por ejemplo, en un móvil nuevo).
  if (!unidad) return `<div class="pantalla">${cuerpoSubir()}${copiaSeguridad()}</div>`;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const lecciones = leccionesDe(unidad);
  const hechas = leccionesHechas(unidad);
  const actual = leccionActual(unidad);
  const meta = metaHoy();
  const hechoHoy = Math.min(dia.xp, meta);
  const paso = siguientePaso();

  return `<div class="pantalla inicio">
    <section class="zona-estado" aria-label="${T.inicio.zonaProgreso}">
      <div class="barra-superior">
        <div class="chips">
          <span class="chip chip-racha">${ICONO.llama}${T.inicio.racha(racha.dias)}</span>
          <span class="chip chip-protector" title="${T.inicio.protector}"><span class="oculto-visual">${T.inicio.protector}:</span>${ICONO.escudo}${racha.protector ? 1 : 0}</span>
        </div>
        <div class="chips">
          <span class="chip chip-xp">${ICONO.estrella}${estado.xp} XP</span>
          <button class="boton-icono boton-ajustes" data-accion="ir" data-valor="ajustes" aria-label="${T.inicio.abrirAjustes}">${ICONO.engranaje}</button>
        </div>
      </div>

      <div class="saludo">${fidget(52)}<div>
        <h1>${esc(T.inicio.saludo(estado.ajustes.nombre))}</h1>
        <p>${racha.hoyCumplido ? T.inicio.hoyCuenta : T.inicio.teEspera}</p>
      </div></div>

      ${botonAccion('siguiente-paso', 'accion-siguiente', 'play', T.inicio.siguientePaso, esc(paso.texto))}

      <div class="tarjeta" style="margin-top:10px">
        <div class="meta-fila"><span>${esDiaDificil() ? T.inicio.metaDificil : T.inicio.meta}</span><span>${hechoHoy} / ${meta} XP</span></div>
        <div class="barra" role="progressbar" aria-label="${T.inicio.meta}" aria-valuemin="0" aria-valuemax="${meta}" aria-valuenow="${hechoHoy}"><div style="width:${(hechoHoy / meta) * 100}%"></div></div>
        <p class="nota">${dia.xp >= meta ? T.inicio.metaCumplida : T.inicio.faltaXP(meta - dia.xp)}</p>
      </div>

      <div class="unidad">
        <div><small>${esTemario(unidad) ? T.inicio.bloque(esc(unidad.meta.bloque), hechas.length, lecciones.length) : T.mapa.practicando}</small><strong>${esc(unidad.meta.nombre)}</strong>
        ${esTemario(unidad) ? '' : `<button class="boton boton-pequeno" data-accion="leccion" data-valor="${actual === -1 ? 0 : actual}">${T.mapa.empezarFuera((actual === -1 ? 0 : actual) + 1, lecciones.length)}</button>`}</div>
        <div class="dominio">${aprendido(unidad)}%<br><span style="font-weight:600">${T.inicio.aprendido}</span></div>
      </div>
      ${tarjetaPlan()}
    </section>

    <section class="zona-camino" aria-label="${T.inicio.zonaCamino}">
      ${mapa()}
      <button class="boton boton-secundario boton-pequeno" data-accion="ir" data-valor="temas">${T.mapa.verTodo}</button>
    </section>

    ${espacioFinal}
  </div>${nav('inicio')}`;
}
