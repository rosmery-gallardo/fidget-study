// Funciones pequeñas que usan varias partes de la app. No tocan la pantalla
// ni los datos guardados, así se pueden probar solas.

export const DIA_MS = 24 * 60 * 60 * 1000;

// esc() "escapa" el texto: convierte < > & " ' en códigos HTML. Todo texto
// que no escribimos nosotras (preguntas subidas, nombres...) pasa por aquí
// antes de pintarse. Sin esto, un archivo con <script> se ejecutaría (XSS).
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

// Singular o plural según el número: plural(1, 'día', 'días') → "1 día".
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Fecha local en formato AAAA-MM-DD. No usamos toISOString() porque da la
// hora UTC: a las 00:30 en España diría que aún es "ayer".
export function fecha(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

// El lunes de la semana de esa fecha: sirve como "nombre" de la semana.
export function semana(d) {
  const copia = new Date(d);
  copia.setDate(copia.getDate() - ((copia.getDay() + 6) % 7));
  return fecha(copia);
}
