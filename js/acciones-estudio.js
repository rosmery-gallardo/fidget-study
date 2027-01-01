import { empezar } from './acciones.js';
import { anunciar, enfocarDespues } from './accesibilidad.js';
import { ctx, guardar } from './estado.js';
import { pedirInstalacion } from './instalar.js';
import { ir, render } from './navegacion.js';
import { corregir, crearSimulacro, irA, marcar } from './simulacro.js';
import { siguientePaso } from './siguiente-paso.js';
import { iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { crearTurno, decidir, siguienteCaso } from './ventanilla.js';

function empezarSimulacro(tipo) {
  if (!crearSimulacro(tipo)) return;
  ir('simulacro', {}, { enfocar: false });
  enfocarDespues('.pregunta p');
  render();
  iniciarTemporizador();
}

export const accionesEstudio = {
  instalar: async () => {
    if (await pedirInstalacion()) return;
    ctx.vista.pasosInstalar = true;
    enfocarDespues('.pasos-instalar strong');
    render();
  },
  'siguiente-paso': () => {
    const paso = siguientePaso();
    if (!paso) return;
    if (paso.tipo === 'simulacro') empezarSimulacro('corto');
    else empezar(paso.tipo, paso.valor);
  },
  'abrir-escuchar': () => ir('escuchar'),
  'abrir-subir': () => ir('subir'),
  'abrir-ventanilla': () => { ctx.vent = null; ir('ventanilla'); },
  'vent-empezar': () => { crearTurno(); ir('ventanilla', {}, { enfocar: false }); enfocarDespues('.ficha-solicitud h2'); render(); },
  'vent-decidir': (valor) => { const bien = decidir(valor); enfocarDespues('.panel h2'); render(); anunciar(T.ventanilla.anuncio(bien)); },
  'vent-siguiente': () => { siguienteCaso(); window.scrollTo(0, 0); enfocarDespues(ctx.vent.terminado ? 'h1' : '.ficha-solicitud h2'); render(); },
  'elegir-unidad': (valor) => { ctx.estado.unidadActiva = valor; guardar(); ir('inicio'); },

  'abrir-progreso': () => ir('progreso'),
  'practicar-tema': (valor) => empezar('erroresTema', valor),

  'abrir-simulacro': () => { ctx.sim = null; ir('simulacro'); },
  'simulacro-completo': () => empezarSimulacro('completo'),
  'simulacro-corto': () => empezarSimulacro('corto'),
  'salir-simulacro': () => { pararTemporizador(); ctx.sim = null; ir('inicio'); },
  'sim-marcar': (valor) => {
    marcar(valor === 'blanco' ? 'blanco' : Number(valor));
    enfocarDespues(`[data-accion="sim-marcar"][data-valor="${valor}"]`);
    render();
  },
  'sim-ir': (valor) => {
    irA(ctx.sim.indice + Number(valor));
    window.scrollTo(0, 0);
    enfocarDespues('.pregunta p');
    render();
    anunciar(T.simulacro.contexto(ctx.sim.indice + 1, ctx.sim.cola.length));
  },
  'sim-terminar': () => {
    if (!ctx.sim.confirmar) { ctx.sim.confirmar = true; enfocarDespues('[data-accion="sim-terminar"]'); render(); return; }
    pararTemporizador();
    const r = corregir();
    window.scrollTo(0, 0);
    enfocarDespues('h1');
    render();
    anunciar(T.simulacro.anuncioFin(r.nota.toLocaleString('es-ES')));
  },
};
