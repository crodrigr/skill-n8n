// Errores del cliente. Sin dependencias ni DOM.

/** Respuesta de error del backend (formato uniforme). */
export class ApiError extends Error {
  constructor({ status, error = '', message = '', path = '', errors = [] }) {
    super(message || error || `Error ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.error = error;
    this.path = path;
    this.errors = Array.isArray(errors) ? errors : [];
  }
}

/** Fallo de conexión, CORS o tiempo de espera agotado. */
export class NetworkError extends Error {
  constructor(message = 'No se pudo conectar con el servidor', { timeout = false } = {}) {
    super(message);
    this.name = 'NetworkError';
    this.timeout = timeout;
  }
}

/** Texto apto para mostrar al usuario (sin detalles técnicos). */
export function mensajeUsuario(error) {
  if (error instanceof NetworkError) {
    return error.timeout
      ? 'El servidor tardó demasiado en responder. Inténtalo de nuevo.'
      : 'No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.';
  }
  if (error instanceof ApiError) {
    if (error.status >= 500) return 'Error del servidor. Inténtalo de nuevo.';
    if (error.status === 404) return error.message || 'No se encontró el recurso solicitado.';
    return error.message || 'La solicitud no se pudo completar.';
  }
  return 'Ocurrió un error inesperado.';
}
