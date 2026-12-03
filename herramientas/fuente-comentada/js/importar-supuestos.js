// Revisa la parte "supuestos" de un archivo: la prueba escrita.
// Cada supuesto es un caso (enunciado) con varios apartados, y cada apartado
// es una solución modelo partida en pasos con nombre ("etiqueta").
// Ponerle nombre a cada paso es una técnica con evidencia (subgoal labels):
// ayuda a ver la estructura de la solución y reduce la carga de memoria.

// Entre 3 y 8 pasos: con menos no hay nada que ordenar y con más el apartado
// se vuelve largo para una sesión corta.
export const MIN_PASOS = 3;
export const MAX_PASOS = 8;

// Un paso necesita su nombre corto y su contenido. "porque" es opcional:
// es la explicación que aparece en el nivel Ver para pensar por qué va ahí.
function revisarPaso(p, donde, errores) {
  const texto = p?.texto || p?.text;
  if (!p?.etiqueta) errores.push(`${donde}: falta "etiqueta" (el nombre corto del paso).`);
  if (!texto) errores.push(`${donde}: falta "texto" (lo que diría una buena respuesta).`);
  return { etiqueta: String(p?.etiqueta || ''), texto: String(texto || ''), porque: String(p?.porque || '') };
}

// Si el apartado no trae id, se le pone una letra: a, b, c...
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

// Devuelve los supuestos limpios y va añadiendo los errores a la misma lista
// que usan las preguntas, para enseñarlos todos juntos en la pantalla Subir.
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
      // Minutos del temporizador en el nivel Resolver (si no se indica, los de config.js).
      minutos: Number(s?.minutos) > 0 ? Number(s.minutos) : null,
      apartados: apartados.map((a, j) => revisarApartado(a, j, donde, errores)),
    };
  });
}
