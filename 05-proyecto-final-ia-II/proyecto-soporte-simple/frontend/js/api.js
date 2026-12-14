// Único archivo que habla con el backend
import {API_URL} from './config.js';

async function pedir(ruta, datos) {
  const opciones = datos && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(datos)};
  let r;
  try {
    r = await fetch(API_URL + ruta, opciones);
  } catch {
    throw new Error('No hay conexión con el backend. ¿Está encendido?');
  }
  const json = await r.json();
  if (!r.ok) throw new Error(json.mensaje || 'Error ' + r.status);
  return json;
}

export const listarIncidentes = () => pedir('/incidentes');
export const crearIncidente = (titulo, descripcion) => pedir('/incidentes', {titulo, descripcion});
export const pedirSolucion = id => pedir(`/incidentes/${id}/asistente`, {});
export const resolverIncidente = (id, solucion, origen) => pedir(`/incidentes/${id}/resolver`, {solucion, origen});
export const preguntar = pregunta => pedir('/asistente', {pregunta});
