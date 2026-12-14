import { request } from './client.js';
import { paramsApiArticulos } from '../domain/consultas.js';

export const listarArticulos = (filtro) => request('GET', '/articulos', { query: paramsApiArticulos(filtro) });
export const obtenerArticulo = (id) => request('GET', `/articulos/${encodeURIComponent(id)}`);
export const crearArticulo = (datos) => request('POST', '/articulos', { body: datos });
export const actualizarArticulo = (id, datos) => request('PUT', `/articulos/${encodeURIComponent(id)}`, { body: datos });
export const activarArticulo = (id) => request('PATCH', `/articulos/${encodeURIComponent(id)}/activar`);
export const desactivarArticulo = (id) => request('PATCH', `/articulos/${encodeURIComponent(id)}/desactivar`);
