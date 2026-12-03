// El repaso espaciado, en un solo sitio. Usa la librería ts-fsrs
// (vendor/ts-fsrs.umd.js), que crea la variable global FSRS.
// Si algún día quieres otro algoritmo, solo cambias este archivo.

let planificador = null;
const fsrs = () => globalThis.FSRS;

// Devuelve la tarjeta actualizada: cuándo debe volver a salir la pregunta.
// Usamos solo 2 de las 4 notas de FSRS (Good si aciertas, Again si fallas)
// para que no tengas que decidir "cuánto te costó".
// Al guardar en el móvil las fechas se vuelven texto; aquí las convertimos
// otra vez en fechas de verdad.
export function siguienteTarjeta(anterior, correcta, ahora = new Date()) {
  planificador ??= fsrs().fsrs({ enable_fuzz: true });
  const tarjeta = anterior
    ? { ...anterior, due: new Date(anterior.due), last_review: anterior.last_review ? new Date(anterior.last_review) : undefined }
    : fsrs().createEmptyCard(ahora);
  return planificador.next(tarjeta, ahora, correcta ? fsrs().Rating.Good : fsrs().Rating.Again).card;
}
