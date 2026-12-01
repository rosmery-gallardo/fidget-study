export const DIA_MS = 24 * 60 * 60 * 1000;

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function fecha(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function semana(d) {
  const copia = new Date(d);
  copia.setDate(copia.getDate() - ((copia.getDay() + 6) % 7));
  return fecha(copia);
}
