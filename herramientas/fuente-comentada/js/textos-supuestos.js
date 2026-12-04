import { plural } from './utilidades.js';

// Todos los textos de la prueba escrita. Están aparte para que textos.js no
// crezca demasiado; textos.js los incluye como T.supuestos.
// Mismo estilo que el resto: tú, sin adjetivos con género, sin culpa
// (ver LINEAMIENTOS.md).
export const TS = {
  accion: 'Prueba escrita',
  accionSub: 'Supuestos prácticos en 4 niveles',
  titulo: 'Prueba escrita',
  intro: 'Cada apartado se practica en 4 niveles: primero lo ves resuelto y, poco a poco, lo resuelves tú.',
  // Los 4 niveles, de más ayuda a menos ayuda.
  niveles: { ver: 'Ver', ordenar: 'Ordenar', completar: 'Completar', resolver: 'Resolver' },
  nivelesAyuda: {
    ver: 'Lee la solución paso a paso y piensa por qué va cada paso.',
    ordenar: 'Coloca los pasos de la solución en orden.',
    completar: 'Escribe los pasos que faltan.',
    resolver: 'Escribe la solución entera o solo un esquema.',
  },
  recomendado: 'Siguiente recomendado',
  recomendadoSub: (titulo, nivel) => `${titulo} · ${nivel}`,
  pendientes: (n) => `${plural(n, 'apartado para repasar', 'apartados para repasar')}`,
  sinSupuestos: 'Todavía no hay supuestos. Sube un archivo con una lista "supuestos" desde Ajustes → Subir preguntas o supuestos.',
  // Las reglas de las bases que hacen que no te corrijan el ejercicio o te bajen nota.
  reglasTitulo: 'En el examen, recuerda',
  reglas: [
    'Resuelve solo uno de los dos supuestos. Si resuelves los dos, no te lo corrigen.',
    'No pongas tu nombre, tu firma ni nada que te identifique.',
    'Escribe sin abreviaturas ni signos raros: lo tiene que entender cualquier persona del tribunal.',
  ],
  apartado: (letra) => `Apartado ${letra}`,
  nivelBloqueado: (nivel) => `${nivel}: se desbloquea al terminar el nivel anterior`,
  empezarNivel: (nivel, apartado) => `${nivel} · apartado ${apartado}`,
  hecho: 'hecho',
  aRepasar: 'a repasar',

  // Pantalla de una sesión.
  salir: 'Salir del supuesto',
  contexto: (nivel, titulo) => `${nivel} · ${titulo}`,
  verCaso: 'Ver el caso',
  escuchar: 'Escuchar en voz alta',
  temporizador: (min) => `Temporizador de ${min} minutos. Toca para girar la espiral`,

  // Nivel Ver: pensar el porqué antes de leerlo es la autoexplicación,
  // una técnica que ayuda a entender y no solo a copiar.
  pasoDe: (i, total) => `Paso ${i} de ${total}`,
  piensaPorque: '¿Por qué crees que va este paso? Piénsalo antes de mirar.',
  verPorque: 'Ver por qué',
  porque: 'Por qué:',
  siguientePaso: 'Siguiente paso',
  terminarVer: 'Ya lo he visto entero',

  // Nivel Ordenar.
  ordenarAyuda: 'Usa las flechas para mover cada paso. Cuando creas que está bien, comprueba.',
  subir: (etiqueta) => `Subir «${etiqueta}»`,
  bajar: (etiqueta) => `Bajar «${etiqueta}»`,
  posicion: (i) => `Posición ${i}`,
  comprobar: 'Comprobar el orden',
  enSuSitio: '(en su sitio)',
  fueraDeSitio: (i) => `(va en la posición ${i})`,
  ordenBien: '¡Orden perfecto!',
  ordenMal: (n, total) => `${n} de ${total} en su sitio. Mira las marcas y prueba otra vez.`,
  verOrden: 'Ver el orden correcto',
  ordenVisto: 'Este es el orden correcto. Lo volverás a ordenar la próxima vez.',
  anuncioOrden: (n, total) => `${n} de ${total} pasos en su sitio.`,

  // Niveles Completar y Resolver. La autoevaluación es privada: nadie más la ve.
  tuTurno: 'Tu turno: escribe este paso',
  escribeAqui: (etiqueta) => `Tu respuesta para «${etiqueta}»`,
  esquemaAyuda: 'Vale con 3 a 5 palabras clave. Lo importante es recordar la idea.',
  resolverAyuda: 'Escribe tu solución. Si hoy cuesta, un esquema con palabras clave también cuenta.',
  tuSolucion: 'Tu solución',
  comparar: 'Comparar con la solución',
  comparaAyuda: 'Compara con lo que escribiste y marca cada punto con sinceridad: nadie más lo ve.',
  modelo: 'Una buena respuesta diría:',
  loQueEscribiste: 'Lo que escribiste:',
  nada: '(en blanco)',
  notas: { bien: 'Lo tengo', medias: 'A medias', falta: 'Me faltó' },
  grupoNota: (etiqueta) => `¿Cómo te salió «${etiqueta}»?`,
  terminar: 'Terminar',
  faltaEvaluar: 'Marca todos los puntos para terminar.',

  // Final de la sesión.
  finTitulo: '¡Apartado trabajado!',
  finXP: (xp) => `+${xp} XP`,
  finAciertos: (a, total) => `${a} de ${total} puntos bien`,
  finFaltan: (n) => `${plural(n, 'punto volverá', 'puntos volverán')} en el repaso.`,
  finSinFaltas: 'Nada pendiente en este apartado.',
  otroApartado: 'Siguiente apartado',
  volverLista: 'Volver a la prueba escrita',
  subirEncontrados: (n) => plural(n, 'supuesto práctico para la prueba escrita', 'supuestos prácticos para la prueba escrita'),
  anuncioFin: (xp) => `Apartado terminado. Más ${xp} XP.`,
};
