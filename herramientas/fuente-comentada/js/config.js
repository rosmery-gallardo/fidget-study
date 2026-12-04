// Todos los números de la app en un solo sitio. Si quieres lecciones de 5
// preguntas o una meta de 80 XP, cambias una línea aquí y nada más.
export const CONFIG = {
  metaXP: 50,                 // XP para cumplir la meta del día
  preguntasPorLeccion: 10,    // tamaño de cada lección
  minimoDia: 10,              // preguntas para que el día cuente en la racha
  minutosSesion: 4,           // lo que tarda en llenarse la espiral
  xpAcierto: 10,
  xpFallo: 2,                 // también se gana algo por intentarlo
  xpLeccion: 10,              // bonus al terminar una lección
  maxErroresPorRonda: 10,
  metaXPDiaDificil: 20,       // meta reducida en un día difícil
  minimoDiaDificil: 5,        // preguntas para que cuente la racha en un día difícil
  preguntasModoEscuchar: 15,
  // Prueba escrita: minutos del nivel Resolver (si el supuesto no dice otros)
  // y XP por sesión de supuesto y por cada paso que te sale bien.
  minutosSupuesto: 10,
  xpSupuesto: 10,
  xpPaso: 2,
  preguntasSimulacro: 100,
  // Las bases de GSI dan un máximo de 90 minutos para las 100 preguntas.
  minutosSimulacro: 90,
  preguntasSimulacroCorto: 25,
  minutosSimulacroCorto: 25,
  // Aviso del simulacro cuando quedan estos minutos (además del aviso a mitad).
  minutosAvisoFinal: 10,
  penalizacionError: 1 / 3,
  notaMaxima: 50,
  notaAprobado: 25,
  minimoParaEstadistica: 5,
};

// Los bloques del temario en orden de prioridad de estudio: primero la ley
// (Bloque I), luego sistemas (IV), desarrollo (III) y tecnología básica (II).
// Cambiar el orden aquí cambia el orden de la lista de temas.
export const BLOQUES = [
  { id: 'I', titulo: 'Organización del Estado y Administración electrónica' },
  { id: 'IV', titulo: 'Sistemas y comunicaciones' },
  { id: 'III', titulo: 'Desarrollo de sistemas' },
  { id: 'II', titulo: 'Tecnología básica' },
];

// Valores por defecto de la pantalla Ajustes. Para añadir un ajuste nuevo:
// 1) ponlo aquí, 2) añade su control en pantallas/ajustes.js y
// 3) si cambia el aspecto, aplícalo en accesibilidad.js. Nada más.
export const AJUSTES_INICIALES = {
  nombre: '',
  letra: 'normal',          // normal · grande · muy-grande
  tema: 'auto',             // auto (según el móvil) · claro · oscuro
  contraste: false,
  espaciado: false,
  temporizador: true,
  animaciones: true,
  velocidadVoz: 0.95,
  fechaExamen: '',
  horaRecordatorio: '19:00',
};

// Dónde se guarda tu progreso en el móvil. VERSION_DATOS sube si algún día
// cambia la forma de los datos: estado.js sabrá convertir los antiguos.
export const CLAVE = 'fidget-study-v1';
export const VERSION_DATOS = 2;
