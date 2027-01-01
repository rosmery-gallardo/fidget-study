const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`;

export const T = {
  marca: ['Fidget', 'Idiomas'],
  oposicion: 'Oposición', idiomas: 'Idiomas', espacios: 'Espacios de Fidget',
  gata: 'Fidget, la gata',
  inicio: {
    recordar: 'Primero, recordar', proxima: (t) => `Próxima parada: ${t}`, completa: 'Has llegado al final de la línea', vacio: 'Tu espacio de idiomas',
    pendientes: (x) => `${n(x, 'tarjeta te espera', 'tarjetas te esperan')}. ${x > 10 ? 'Van de 10 en 10, unos 3 minutos.' : 'Unos 3 minutos.'}`,
    minutos: (t) => `${t}. Unos 6 minutos.`, hechas: 'Todas las paradas hechas.',
    explicaVacio: 'Carga tus lecciones o añade lo que has visto en clase. Se queda solo en este móvil.',
    repasar: 'Repaso de hoy', empezar: 'Empezar', cargar: 'Cargar mis lecciones',
    una: 'Solo 1 pregunta', clase: 'Añadir clase', vocabulario: 'Vocabulario', semana: 'Mi semana',
    linea: 'Tu línea', sinFecha: 'Sin fecha límite. Pasas de nivel cuando superas su comprobación.', de: (a, b) => `${a} de ${b}`, hecha: 'Hecha',
    porque: 'Por qué funciona', copia: 'Lecciones y copia de seguridad', guardado: 'Tu progreso se guarda solo en este móvil.', sinSitio: 'No queda sitio en el móvil para guardar. Descarga una copia.',
  },
  grupos: { semana: 'Lección de esta semana', semanaSub: 'Lo último que has visto', clases: 'Clases anteriores', clasesSub: 'Lo que ya has visto' },
  volver: 'Volver a la línea', salir: 'Volver al inicio',
  pasos: ['Predecir', 'Ver', 'Decir', 'Recordar', 'Usar'],
  leccion: {
    adivina: 'Adivina. Aquí fallar no cuenta.', era: (x) => `Era ${x}`, bien: ['¡Eso es!', 'Molt bé', 'Perfecte'], verPatron: 'Ver el patrón', enVoz: 'Ahora, en voz alta', deMemoria: 'Ahora, de memoria',
    decir: 'Dilo en voz alta', decirNota: 'Toca cada una después de decirla.', conVoz: 'También la oirás en catalán.', sinVoz: 'En el bus, vale mover los labios.',
    otra: 'Otra vez', escribe: 'Escríbelo', elige: 'Elige', comprobar: 'Comprobar', noLoSe: 'No lo sé, enséñamelo', respuesta: 'Tu respuesta', laBuena: (x) => `Es: ${x}`, acento: (x) => `Casi. Revisa los acentos: ${x}`, truco: 'Truco:', continuar: 'Continuar',
    tuyo: 'Ahora, tuyo', tuFrase: 'Tu frase en catalán', escribeAqui: 'Escribe en catalán', frases: 'Se guarda sola. Llévala a clase para que te la corrijan.', usoClase: 'Escribe una o dos frases con algo de esta clase.', terminar: 'Terminar',
    completada: (t) => `Parada completada: ${t}`, repasoHecho: 'Repaso hecho', aLaPrimera: (a, b) => `${a} de ${b} a la primera.`, manana: 'Mañana por la mañana', mananaNota: 'Estas tarjetas te esperarán después de dormir. Son unos 3 minutos.', siguienteRepaso: 'Siguiente repaso', siguienteNota: 'Lo que has acertado volverá más tarde. Lo demás, mañana.', seguir: (t) => `Seguir: ${t}`,
    lista: (x) => `Ver los ${x} verbos de la lista`, tu: 'tu',
  },
  tema: { estudias: 'Estudias', paginas: 'Páginas', escribes: 'Escribes', hablas: 'Hablas', cuando: 'Lo tienes cuando', hecha: 'Parada hecha', pendiente: 'Marcar como pendiente' },
  clase: {
    titulo: 'Añadir clase', explica: 'Sube el archivo de la clase o pega los mensajes. Nada sale de tu móvil.', elegir: 'Elegir archivo', formatos: 'PDF, Word (.docx), .txt o .csv', texto: 'Texto de la clase', leyendo: 'Leyendo el archivo…',
    ejemplo: ['Moure: moc, mous, mou, movem, moveu, mouen', 'Migdiada: siesta'], ejemploNota: 'Así lo entiende:', hallado: (x) => `He encontrado ${n(x, 'elemento', 'elementos')}. Quita lo que no quieras:`, nada: 'Aún no reconozco verbos ni palabras. Escribe una por línea, como en el ejemplo.',
    sinTexto: 'El archivo no tiene texto que se pueda leer. Puede ser una foto: copia el texto y pégalo aquí.', formato: 'Ese formato no lo puedo leer. Prueba con PDF, Word (.docx), .txt o .csv.', grande: 'El archivo pesa más de 15 MB. Prueba con uno más pequeño.',
    nombre: 'Nombre', nombreClase: (f) => `Clase del ${f}`, crear: 'Crear tarjetas', soloVocabulario: 'Solo añadir a vocabulario', sinTraduccion: 'sin traducción', verbo: 'verbo', repetidos: 'Todo esto ya lo tenías. No he añadido nada.', sub: (x) => n(x, 'tarjeta', 'tarjetas'),
  },
  vocabulario: {
    titulo: 'Vocabulario', vacio: 'Aquí verás las palabras y los verbos que añadas de tus clases.', buscar: 'Buscar', total: (x) => n(x, 'entrada', 'entradas'), crear: 'Crear tarjeta', enTarjeta: 'En tarjetas', quitar: 'Quitar', confirmar: 'Toca otra vez', traduccion: (x) => `Traducción de ${x}`, escribeTraduccion: 'Escribe la traducción', nada: 'No hay nada con esa búsqueda.',
  },
  semana: {
    titulo: 'Tu semana',
    pasos: [['Tarde, unos 6 minutos: aprender', 'Una parada nueva.'], ['Mañana siguiente, 3 minutos: recordar', 'El botón rosa dirá «Repaso de hoy».'], ['Después de clase, 5 minutos: añadir', 'Sube el archivo o pega los mensajes en «Añadir clase».'], ['En clase: hablar', 'Lleva lo que más te cuesta y tus frases para que te las corrijan.']],
    dificil: 'Día difícil', dificilNota: 'Solo 1 pregunta. También cuenta.',
  },
  ciencia: { titulo: 'Por qué funciona', explica: 'Cada lección sigue cinco pasos: predecir, ver, decir, recordar y usar.', fuente: 'Fuente:' },
  copia: {
    titulo: 'Lecciones y copia', cargar: 'Cargar lecciones o una copia', cargarNota: 'Elige el archivo de lecciones o una copia que hayas descargado antes.', hecho: 'Lecciones cargadas. Tu progreso sigue igual.', restaurada: 'Copia restaurada.', error: 'Ese archivo no es de Fidget Idiomas.',
    descargar: 'Descargar copia', descargarNota: 'Si borras los datos del navegador, se pierde todo. Descarga una copia cada semana. No la subas a GitHub.',
  },
};
