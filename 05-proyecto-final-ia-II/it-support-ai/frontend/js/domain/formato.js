/** Instante ISO-8601 → fecha y hora local en español. Nulo o inválido → "—". */
export function formatearFecha(iso, { timeZone } = {}) {
  if (!iso) return '—';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(fecha);
}

/** Recorta un texto a `max` caracteres añadiendo puntos suspensivos. */
export function recortar(texto, max = 80) {
  if (texto == null) return '';
  const limpio = String(texto).replace(/\s+/g, ' ').trim();
  return limpio.length > max ? `${limpio.slice(0, max - 1).trimEnd()}…` : limpio;
}
