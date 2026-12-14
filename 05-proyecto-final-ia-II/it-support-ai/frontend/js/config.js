// Único lugar de configuración de la aplicación.
// Cambia API_BASE_URL para apuntar a otro backend (por ejemplo, otro host o puerto).
export const API_BASE_URL = 'http://localhost:8080/api/v1';

// Tamaños de página ofrecidos al usuario (el servidor acota el máximo a 100).
export const PAGE_SIZES = [10, 20, 50];
export const DEFAULT_PAGE_SIZE = 20;

// Tiempo máximo de espera de cada petición, en milisegundos.
export const REQUEST_TIMEOUT_MS = 10000;
