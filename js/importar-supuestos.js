export const MIN_PASOS = 3;
export const MAX_PASOS = 8;

function revisarPaso(p, donde, errores) {
  const texto = p?.texto || p?.text;
  if (!p?.etiqueta) errores.push(`${donde}: falta "etiqueta" (el nombre corto del paso).`);
  if (!texto) errores.push(`${donde}: falta "texto" (lo que diría una buena respuesta).`);
  return { etiqueta: String(p?.etiqueta || ''), texto: String(texto || ''), porque: String(p?.porque || '') };
}

function revisarApartado(a, i, donde, errores) {
  const aqui = `${donde}, apartado ${i + 1}`;
  if (!a?.pregunta) errores.push(`${aqui}: falta "pregunta".`);
  const pasos = Array.isArray(a?.pasos) ? a.pasos : [];
  if (pasos.length < MIN_PASOS || pasos.length > MAX_PASOS) {
    errores.push(`${aqui}: necesita entre ${MIN_PASOS} y ${MAX_PASOS} "pasos" (tiene ${pasos.length}).`);
  }
  return {
    id: String(a?.id || String.fromCharCode(97 + i)),
    pregunta: String(a?.pregunta || ''),
    pasos: pasos.map((p, j) => revisarPaso(p, `${aqui}, paso ${j + 1}`, errores)),
  };
}

export function revisarSupuestos(lista, errores) {
  if (!Array.isArray(lista)) {
    errores.push('"supuestos" tiene que ser una lista de casos entre corchetes [ ].');
    return [];
  }
  const ids = new Set();
  return lista.map((s, i) => {
    const donde = `Supuesto ${i + 1}`;
    const id = String(s?.id || `supuesto-${i + 1}`);
    if (ids.has(id)) errores.push(`${donde}: el id "${id}" está repetido.`);
    ids.add(id);
    if (!s?.titulo) errores.push(`${donde}: falta "titulo".`);
    if (!s?.enunciado) errores.push(`${donde}: falta "enunciado" (el caso que se plantea).`);
    const apartados = Array.isArray(s?.apartados) ? s.apartados : [];
    if (!apartados.length) errores.push(`${donde}: falta la lista "apartados".`);
    return {
      id,
      titulo: String(s?.titulo || ''),
      enunciado: String(s?.enunciado || ''),
      minutos: Number(s?.minutos) > 0 ? Number(s.minutos) : null,
      apartados: apartados.map((a, j) => revisarApartado(a, j, donde, errores)),
    };
  });
}
