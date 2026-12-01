let planificador = null;
const fsrs = () => globalThis.FSRS;

export function siguienteTarjeta(anterior, correcta, ahora = new Date()) {
  planificador ??= fsrs().fsrs({ enable_fuzz: true });
  const tarjeta = anterior
    ? { ...anterior, due: new Date(anterior.due), last_review: anterior.last_review ? new Date(anterior.last_review) : undefined }
    : fsrs().createEmptyCard(ahora);
  return planificador.next(tarjeta, ahora, correcta ? fsrs().Rating.Good : fsrs().Rating.Again).card;
}
