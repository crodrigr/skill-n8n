import { request } from './client.js';
import { leerPaginacion, paramsApiPaginacion } from '../domain/consultas.js';

export const listarCategorias = (params) => request('GET', '/categorias', { query: params });
export const obtenerCategoria = (id) => request('GET', `/categorias/${encodeURIComponent(id)}`);
export const crearCategoria = (datos) => request('POST', '/categorias', { body: datos });
export const actualizarCategoria = (id, datos) => request('PUT', `/categorias/${encodeURIComponent(id)}`, { body: datos });
export const eliminarCategoria = (id) => request('DELETE', `/categorias/${encodeURIComponent(id)}`);

/** Primera página con hasta 100 categorías ordenadas por nombre; para rellenar selectores. */
export const listarCategoriasParaSelector = () => listarCategorias(paramsApiPaginacion(leerPaginacion(new URLSearchParams())));
