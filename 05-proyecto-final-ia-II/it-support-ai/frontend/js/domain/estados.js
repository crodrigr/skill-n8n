export const PRIORIDADES = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'];
export const ESTADOS = ['ABIERTO', 'EN_PROCESO', 'RESUELTO', 'CERRADO'];

export const ETIQUETAS_PRIORIDAD = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

export const ETIQUETAS_ESTADO = {
  ABIERTO: 'Abierto',
  EN_PROCESO: 'En proceso',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
};

// Espejo de las reglas del backend; el servidor sigue siendo la autoridad.
export const TRANSICIONES = {
  ABIERTO: ['EN_PROCESO', 'CERRADO'],
  EN_PROCESO: ['RESUELTO'],
  RESUELTO: ['CERRADO', 'EN_PROCESO'],
  CERRADO: [],
};

export function destinosPermitidos(estado) {
  return [...(TRANSICIONES[estado] ?? [])];
}

export function esEditable(estado) {
  return estado !== 'CERRADO';
}

export function etiquetaEstado(estado) {
  return ETIQUETAS_ESTADO[estado] ?? String(estado ?? '—');
}

export function etiquetaPrioridad(prioridad) {
  return ETIQUETAS_PRIORIDAD[prioridad] ?? String(prioridad ?? '—');
}
