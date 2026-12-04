export const CONFIG = {
  metaXP: 50,
  preguntasPorLeccion: 10,
  minimoDia: 10,
  minutosSesion: 4,
  xpAcierto: 10,
  xpFallo: 2,
  xpLeccion: 10,
  maxErroresPorRonda: 10,
  metaXPDiaDificil: 20,
  minimoDiaDificil: 5,
  preguntasModoEscuchar: 15,
  minutosSupuesto: 10,
  xpSupuesto: 10,
  xpPaso: 2,
  preguntasSimulacro: 100,
  minutosSimulacro: 90,
  preguntasSimulacroCorto: 25,
  minutosSimulacroCorto: 25,
  minutosAvisoFinal: 10,
  penalizacionError: 1 / 3,
  notaMaxima: 50,
  notaAprobado: 25,
  minimoParaEstadistica: 5,
};

export const BLOQUES = [
  { id: 'I', titulo: 'Organización del Estado y Administración electrónica' },
  { id: 'IV', titulo: 'Sistemas y comunicaciones' },
  { id: 'III', titulo: 'Desarrollo de sistemas' },
  { id: 'II', titulo: 'Tecnología básica' },
];

export const AJUSTES_INICIALES = {
  nombre: '',
  letra: 'normal',
  tema: 'auto',
  contraste: false,
  espaciado: false,
  temporizador: true,
  animaciones: true,
  velocidadVoz: 0.95,
  fechaExamen: '',
  horaRecordatorio: '19:00',
};

export const CLAVE = 'fidget-study-v1';
export const VERSION_DATOS = 2;
