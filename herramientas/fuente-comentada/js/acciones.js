import { accionesEstudio } from './acciones-estudio.js';
import { accionesSupuestos } from './acciones-supuestos.js';
import { anunciar, aplicarAjustes, enfocarDespues } from './accesibilidad.js';
import { ctx, diaDeHoy, guardar, restaurar } from './estado.js';
import { LETRAS, procesar } from './importar.js';
import { textoPregunta } from './lectura.js';
import { marcarHito, recordatorioICS } from './plan.js';
import { avanzarTema, contarLeccion, usarComodin } from './juego.js';
import { leccionesHechas, unidadActiva } from './temas.js';
import { ir, render } from './navegacion.js';
import { avanzar, crearSesion, preguntaActual, registrar, siguienteRecomendada } from './sesion.js';
import { anadirUnidad, importarArchivos } from './subir-varios.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';
import { girarEspiral, iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { fecha } from './utilidades.js';
import { callar, empezarEscucha, hablar, hayVoz, pararEscucha, saltarEscucha } from './voz.js';

// Qué pasa al tocar cada botón. Cada botón lleva data-accion="nombre" y aquí
// hay una función con ese nombre. Para añadir un botón nuevo: ponle
// data-accion="algo" en la pantalla y añade "algo" a esta lista.
// (Antes era un switch gigante; así cada acción es corta y se encuentra rápido.)

// Se exporta porque acciones-estudio.js también empieza rondas (fallos de un tema).
export function empezar(tipo, valor) {
  if (!crearSesion(tipo, valor)) return;
  ctx.vista = { pantalla: 'leccion' };
  enfocarDespues('.pregunta p');
  render();
  iniciarTemporizador();
}

function responder(correcta, elegida) {
  const q = preguntaActual();
  registrar(q, correcta, elegida);
  navigator.vibrate?.(correcta ? 20 : [10, 40, 10]);
  enfocarDespues('.panel h2');
  render();
  anunciar(correcta ? T.leccion.anuncioBien : T.leccion.anuncioMal(q.tipo === 'test' ? LETRAS[q.correcta] : ''));
}

export const acciones = {
  // Las acciones de la prueba escrita viven en su propio archivo y se juntan aquí.
  ...accionesSupuestos,
  ...accionesEstudio,
  ir: (valor) => ir(valor),
  'prueba-escrita': () => ir('supuestos'),
  'descargar-recordatorio': () => descargarRecordatorio(),
  leccion: (valor) => empezar('leccion', valor),
  una: () => empezar('una'),
  repaso: () => empezar('repaso'),
  errores: () => empezar('errores'),
  otra: () => empezar(...siguienteRecomendada(ctx.vista.resumen.tipo)),
  salir: () => { pararTemporizador(); ctx.sesion = null; ir('inicio'); },
  girar: () => girarEspiral(),
  leer: () => { callar(); hablar(textoPregunta(preguntaActual())); },

  responder: (valor) => responder(Number(valor) === preguntaActual().correcta, Number(valor)),
  'tocar-gata': () => { ctx.vista.dato = !ctx.vista.dato; render(); },
  comodin: () => { if (usarComodin()) { enfocarDespues('.opciones button'); render(); anunciar(T.juego.anuncioComodin); } },
  revelar: () => { ctx.sesion.revelada = true; enfocarDespues('.respuesta-tarjeta'); render(); },
  autoevaluar: (valor) => responder(valor === '1'),
  siguiente: () => {
    const s = ctx.sesion;
    const unidad = unidadActiva();
    const nueva = s.tipo === 'leccion' && s.indice === s.cola.length - 1 && !leccionesHechas(unidadActiva()).includes(s.leccion);
    const resumen = avanzar();
    if (!resumen) {
      window.scrollTo(0, 0);
      enfocarDespues('.pregunta p');
      render();
      anunciar(T.leccion.anuncioPregunta(ctx.sesion.indice + 1, ctx.sesion.cola.length));
      return;
    }
    pararTemporizador();
    const cofre = nueva && contarLeccion();
    const tema = resumen.tipo === 'leccion' && avanzarTema(unidad);
    ir('fin', { resumen, hito: marcarHito(), cofre, tema });
  },

  'crear-unidad': () => {
    const u = ctx.vista.importacion.unidad;
    u.meta.nombre = document.getElementById('nombre-unidad').value.trim() || u.meta.nombre;
    anadirUnidad(u);
    ctx.estado.unidadActiva = u.id;
    guardar();
    montarUnidades();
    montarSupuestos();
    ir(u.preguntas.length ? 'inicio' : 'supuestos');
  },
  // Quitar pide dos toques: evita borrar por accidente sin usar ventanas emergentes.
  'quitar-unidad': (valor) => {
    if (ctx.vista.confirmarQuitar !== valor) { ctx.vista.confirmarQuitar = valor; render(); return; }
    ctx.estado.importadas = ctx.estado.importadas.filter((x) => x.id !== valor);
    if (ctx.estado.unidadActiva === valor) ctx.estado.unidadActiva = null;
    guardar(); montarUnidades(); montarSupuestos(); ctx.vista.confirmarQuitar = null; render();
  },
  exportar: () => exportar(),

  'dia-dificil': () => {
    const dia = diaDeHoy();
    dia.dificil = !dia.dificil;
    guardar();
    render();
    anunciar(dia.dificil ? T.ajustes.anuncioDificil : T.ajustes.anuncioNormal);
  },
  'probar-voz': () => { callar(); hablar(T.ajustes.frasePrueba); },

  'escucha-empezar': () => { if (hayVoz()) empezarEscucha(); else anunciar(T.escuchar.sinVoz); },
  'escucha-parar': () => { pararEscucha(); render(); },
  'escucha-saltar': () => saltarEscucha(),
};

// Ajustes: se guardan y se aplican al momento, sin redibujar (así no se pierde el foco).
export function cambiarAjuste(el) {
  const clave = el.dataset.ajuste;
  let valor = el.type === 'checkbox' ? el.checked : el.value;
  if (clave === 'velocidadVoz') {
    valor = Number(valor);
    const salida = document.getElementById('velocidad-valor');
    if (salida) salida.textContent = `${valor.toFixed(2)}×`;
  }
  if (clave === 'nombre') valor = String(valor).slice(0, 30);
  ctx.estado.ajustes[clave] = valor;
  guardar();
  aplicarAjustes();
}

// FileReader lee el archivo dentro del navegador: nunca sale de tu móvil.
function leerArchivo(input, alLeer) {
  const archivo = input.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = () => alLeer(String(lector.result), archivo.name);
  lector.readAsText(archivo, 'utf-8');
}

export const cambios = {
  archivo: (input) => {
    if (input.files.length > 1) {
      importarArchivos(input.files).then((resumen) => { ctx.vista.varios = resumen; ctx.vista.importacion = null; render(); });
      return;
    }
    leerArchivo(input, (texto, nombre) => {
      ctx.vista.importacion = { ...procesar(texto, nombre), archivo: nombre };
      ctx.vista.mensaje = null;
      ctx.vista.varios = null;
      render();
    });
  },
  restaurar: (input) => leerArchivo(input, (texto) => {
    try {
      restaurar(JSON.parse(texto));
      montarUnidades();
      montarSupuestos();
      aplicarAjustes();
      ctx.vista.mensaje = T.subir.restaurada;
    } catch {
      ctx.vista.mensaje = T.subir.noEsCopia;
    }
    render();
  }),
};

// Recordatorio: un evento diario en formato .ics que abre el calendario del móvil.
function descargarRecordatorio() {
  const url = location.href.split(/[?#]/)[0];
  const blob = new Blob([recordatorioICS(ctx.estado.ajustes.horaRecordatorio, url)], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'fidget-study-recordatorio.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  anunciar(T.plan.anuncioDescarga);
}

// Copia de seguridad: tu progreso en un archivo .json que se descarga.
function exportar() {
  const blob = new Blob([JSON.stringify(ctx.estado, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fidget-study-copia-${fecha()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
