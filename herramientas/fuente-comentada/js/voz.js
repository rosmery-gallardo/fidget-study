import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { textoPregunta, textoRespuesta } from './lectura.js';
import { render } from './navegacion.js';
import { pendientesDeRepaso, preguntasConError, unidadActiva } from './temas.js';
import { T } from './textos.js';

// La voz usa la Web Speech API del navegador: gratis, sin internet en la
// mayoría de móviles y sin ninguna IA externa.

export const hayVoz = () => 'speechSynthesis' in globalThis;

function vozEspanola() {
  const voces = speechSynthesis.getVoices();
  return voces.find((v) => v.lang === 'es-ES') || voces.find((v) => v.lang.startsWith('es'));
}

export function hablar(texto, alTerminar) {
  if (!hayVoz()) { alTerminar?.(); return; }
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'es-ES';
  u.rate = Number(ctx.estado.ajustes.velocidadVoz) || 0.95;
  const voz = vozEspanola();
  if (voz) u.voice = voz;
  u.onend = () => alTerminar?.();
  speechSynthesis.speak(u);
}

export function callar() { if (hayVoz()) speechSynthesis.cancel(); }

// Modo escuchar: lee la pregunta, espera 4 s para que pienses y lee la
// respuesta. "turno" sube cada vez que paras o saltas: las esperas viejas
// comprueban su turno y, si ya no es el suyo, no hacen nada. Así una
// pregunta antigua nunca habla encima de la nueva.
let turno = 0;
let espera = null;

export function pararEscucha() {
  turno++;
  clearTimeout(espera);
  callar();
  if (ctx.vista.escucha) ctx.vista.escucha.activo = false;
}

function paso() {
  const e = ctx.vista.escucha;
  const mio = ++turno;
  if (e.indice >= e.cola.length) { e.activo = false; e.indice = 0; render(); hablar(T.escuchar.fin); return; }
  const { q } = e.cola[e.indice];
  e.fase = 'pregunta'; render();
  hablar(textoPregunta(q), () => {
    if (mio !== turno) return;
    espera = setTimeout(() => {
      if (mio !== turno) return;
      e.fase = 'respuesta'; render();
      hablar(`${T.escuchar.respuesta} ${textoRespuesta(q)}`, () => {
        if (mio !== turno) return;
        espera = setTimeout(() => { if (mio === turno) { e.indice++; paso(); } }, 2500);
      });
    }, 4000);
  });
}

export function empezarEscucha() {
  if (!ctx.vista.escucha?.cola.length) {
    const unidad = unidadActiva();
    const vistos = new Set();
    const cola = [...pendientesDeRepaso(), ...preguntasConError(), ...unidad.preguntas.map((q) => ({ unidadId: unidad.id, q }))]
      .filter(({ q }) => !vistos.has(q.id) && vistos.add(q.id))
      .slice(0, CONFIG.preguntasModoEscuchar);
    ctx.vista.escucha = { cola, indice: 0 };
  }
  ctx.vista.escucha.activo = true;
  paso();
}

export function saltarEscucha() {
  pararEscucha();
  ctx.vista.escucha.indice++;
  ctx.vista.escucha.activo = true;
  paso();
}
