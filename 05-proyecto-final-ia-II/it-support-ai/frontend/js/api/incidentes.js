import { request } from './client.js';
import { paramsApiIncidentes } from '../domain/consultas.js';

export const listarIncidentes = (filtro) => request('GET', '/incidentes', { query: paramsApiIncidentes(filtro) });
export const obtenerIncidente = (id) => request('GET', `/incidentes/${encodeURIComponent(id)}`);
export const crearIncidente = (datos) => request('POST', '/incidentes', { body: datos });
export const actualizarIncidente = (id, datos) => request('PUT', `/incidentes/${encodeURIComponent(id)}`, { body: datos });
export const cambiarEstadoIncidente = (id, estado, solucion) => request('PATCH', `/incidentes/${encodeURIComponent(id)}/estado`, { body: { estado, solucion } });
export const consultarAsistente = (id) => request('POST', `/incidentes/${encodeURIComponent(id)}/asistente`);
export const aceptarSolucionIa = (id, datos) => request('POST', `/incidentes/${encodeURIComponent(id)}/solucion-ia`, { body: datos });
