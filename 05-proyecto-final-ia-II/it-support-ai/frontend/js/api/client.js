import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config.js';
import { ApiError, NetworkError } from '../domain/errores.js';

/**
 * Único punto de salida a la red. Todas las llamadas al backend pasan por aquí.
 * @param {string} metodo GET | POST | PUT | PATCH | DELETE
 * @param {string} ruta ruta relativa a API_BASE_URL (p. ej. "/incidentes")
 * @param {{query?: URLSearchParams|object, body?: object, timeoutMs?: number}} [opciones]
 */
export async function request(metodo, ruta, { query, body, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const url = construirUrl(ruta, query);
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

  let respuesta;
  try {
    respuesta = await globalThis.fetch(url, {
      method: metodo,
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controlador.signal,
    });
  } catch (e) {
    throw new NetworkError(undefined, { timeout: e?.name === 'AbortError' });
  } finally {
    clearTimeout(temporizador);
  }

  if (respuesta.status === 204) return null;

  let datos = null;
  try {
    const textoRespuesta = await respuesta.text();
    datos = textoRespuesta ? JSON.parse(textoRespuesta) : null;
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    throw new ApiError({
      status: respuesta.status,
      error: datos?.error,
      message: datos?.message,
      path: datos?.path,
      errors: datos?.errors,
    });
  }
  return datos;
}

function construirUrl(ruta, query) {
  const base = API_BASE_URL.replace(/\/+$/, '');
  const cadena = query instanceof URLSearchParams ? query.toString() : new URLSearchParams(query ?? {}).toString();
  return `${base}${ruta}${cadena ? `?${cadena}` : ''}`;
}
