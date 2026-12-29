// Los dibujos de la app: Fidget, los iconos y la espiral. Todo es SVG hecho
// con código: pesa casi nada, se ve nítido a cualquier tamaño y toma los
// colores del tema (claro, oscuro, alto contraste).

// El logo de Fidget: el dibujo de la gata asomada en su círculo lavanda.
// Es una imagen (webp, ligera) porque es un dibujo detallado; el SVG de abajo
// sigue sirviendo para las escenas con movimiento (mapa, fin de lección…).
// width y height reservan el hueco antes de que cargue: así nada salta.
export function logo(tamano = 52) {
  const alto = Math.round(tamano * 131 / 120);
  return `<img class="logo-fidget" src="iconos/fidget-despierta.webp" width="${tamano}" height="${alto}" alt="Fidget, la gata">`;
}

// Pantalla de carga: Fidget dormida. Cuando la app termina de cargar,
// app.js cambia la imagen por la despierta (despertar) antes de entrar.
export function logoCarga(tamano = 206) {
  const alto = Math.round(tamano * 309 / 412);
  return `<img class="logo-carga" id="logo-carga" src="iconos/fidget-carga-dormida.webp" width="${tamano}" height="${alto}" alt="Fidget, la gata, dormida">`;
}

// Fidget está dibujada en SVG (dibujo hecho con código), no en imagen PNG:
// pesa casi nada, se ve nítida a cualquier tamaño y podemos cambiarle la
// expresión (normal, feliz, dormida) cambiando solo los ojos y la boca.
// Todas las expresiones comparten el mismo cuerpo para que sea reconocible.
export function fidget(tamano = 52, expresion = 'normal') {
  const ojos = {
    normal: '<circle cx="68" cy="62" r="5.5" fill="#2E2870"/><circle cx="92" cy="62" r="5.5" fill="#2E2870"/><circle cx="70" cy="60" r="1.8" fill="#fff"/><circle cx="94" cy="60" r="1.8" fill="#fff"/>',
    feliz: '<path d="M62 64 Q68 56 74 64 M86 64 Q92 56 98 64" stroke="#2E2870" stroke-width="3" fill="none" stroke-linecap="round"/>',
    dormida: '<path d="M62 63 Q68 67 74 63 M86 63 Q92 67 98 63" stroke="#2E2870" stroke-width="3" fill="none" stroke-linecap="round"/>',
  }[expresion];
  const boca = expresion === 'feliz'
    ? '<path d="M72 76 Q80 88 88 76 Z" fill="#2E2870"/>'
    : '<path d="M80 75 Q76 80 72 77 M80 75 Q84 80 88 77" stroke="#2E2870" stroke-width="2" fill="none" stroke-linecap="round"/>';
  const brazos = expresion === 'feliz'
    ? '<ellipse cx="40" cy="92" rx="8" ry="12" fill="#FFD9BF" transform="rotate(-30 40 92)"/><ellipse cx="120" cy="92" rx="8" ry="12" fill="#FFD9BF" transform="rotate(30 120 92)"/>'
    : '';
  const brillo = expresion === 'feliz'
    ? '<path d="M80 118 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0" stroke="#D9D6FC" stroke-width="8" fill="none" stroke-linecap="round"/>'
    : '';
  const zz = expresion === 'dormida'
    ? '<path d="M118 30 h10 l-10 12 h10 M134 16 h7 l-7 9 h7" stroke="#6E66D9" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    : '';
  return `<svg width="${tamano}" height="${tamano}" viewBox="0 0 160 160" role="img" aria-label="Fidget, la gata">
    <g stroke="#E9A97F" stroke-width="2">
      <path d="M116 130 Q150 122 140 94 Q134 82 126 90" stroke="#E9A97F" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M116 130 Q150 122 140 94 Q134 82 126 90" stroke="#FFD9BF" stroke-width="9" fill="none" stroke-linecap="round"/>
      <ellipse cx="80" cy="114" rx="40" ry="36" fill="#FFD9BF"/>${brazos}
      <ellipse cx="64" cy="148" rx="11" ry="6" fill="#FFD9BF"/><ellipse cx="96" cy="148" rx="11" ry="6" fill="#FFD9BF"/>
      <polygon points="52,42 49,14 73,32" fill="#FFD9BF" stroke-linejoin="round"/><polygon points="108,42 111,14 87,32" fill="#FFD9BF" stroke-linejoin="round"/>
      <circle cx="80" cy="62" r="34" fill="#FFD9BF"/>
    </g>
    <ellipse cx="80" cy="118" rx="25" ry="23" fill="#FBF8F3"/>${brillo}
    <path d="M80 118 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0" stroke="#6E66D9" stroke-width="3" fill="none" stroke-linecap="round"/>
    <polygon points="55,36 53,22 66,31" fill="#F9CDD3"/><polygon points="105,36 107,22 94,31" fill="#F9CDD3"/>
    <path d="M74 31 L76 39 M80 29 L80 38 M86 31 L84 39" stroke="#E9A97F" stroke-width="3" stroke-linecap="round"/>
    ${ojos}
    <circle cx="58" cy="74" r="5" fill="#F9CDD3"/><circle cx="102" cy="74" r="5" fill="#F9CDD3"/>
    <path d="M77 72 L83 72 L80 75 Z" fill="#8E1B2E"/>${boca}${zz}
  </svg>`;
}

// Iconos en SVG de trazo. stroke="currentColor" hace que el icono tome el
// color del texto que lo rodea: el mismo icono sirve en un chip naranja o lila.
// aria-hidden="true" porque son decorativos: el lector de pantalla lee el texto.
export const ICONO = {
  llama: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/></svg>',
  estrella: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  candado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  repetir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  atras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  altavoz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>',
  casa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
  cascos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>',
  subir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/></svg>',
  equis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  // Flechas para ordenar pasos y lápiz para la prueba escrita.
  arriba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  abajo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  lapiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg>',
  reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  grafica: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  cofre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 5 0 0 1 16 0v9H4z"/><path d="M4 12h16M11 11h2v3h-2z"/></svg>',
  sello: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6v5l-1 3h4v4H6v-4h4l-1-3z"/><path d="M5 20h14"/></svg>',
  bandera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
  libro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></svg>',
  diana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
  engranaje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  rayo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
};

// La espiral que se llena con el tiempo (temporizador visual) y gira al tocarla

// Temporizador visual: dos círculos. El de fondo es la pista y el de color
// se va "dibujando" con stroke-dashoffset (cuánto del borde está oculto).
// C es la longitud del círculo (2·π·radio): con offset = C no se ve nada,
// con 0 está completo. temporizador.js lo va moviendo.
// Es un <button> real para poder tocarlo (girar la espiral) y usarlo con teclado.
export const CIRCUNFERENCIA = 2 * Math.PI * 19;
export function espiralTemporizador(conTiempo, etiqueta) {
  const C = CIRCUNFERENCIA.toFixed(1);
  const anillo = conTiempo
    ? `<circle cx="26" cy="26" r="19" fill="none" style="stroke:var(--pista)" stroke-width="5"/>
      <circle id="anillo" cx="26" cy="26" r="19" fill="none" style="stroke:var(--anillo)" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 26 26)"/>`
    : '';
  return `<button class="espiral-temporizador" data-accion="girar" aria-label="${etiqueta}">
    <svg width="48" height="48" viewBox="0 0 52 52" aria-hidden="true">${anillo}
      <g class="giro" id="giro"><path d="M26 26 a1.5 1.5 0 0 1 3 0 a3 3 0 0 1 -6 0 a4.5 4.5 0 0 1 9 0 a6 6 0 0 1 -12 0 a7.5 7.5 0 0 1 15 0" style="stroke:var(--boton)" stroke-width="2" fill="none" stroke-linecap="round"/></g>
    </svg></button>`;
}

// Un icono con tamaño fijo (los iconos base no lo llevan y toman el del CSS).
export const icono = (nombre, tam) => ICONO[nombre].replace('<svg', `<svg width="${tam}" height="${tam}"`);
