import { etiquetaEstado, etiquetaPrioridad } from '../domain/estados.js';
import { h } from './dom.js';

/** Etiqueta de estado; siempre incluye texto (no depende solo del color). */
export const badgeEstado = (estado) => h('span', { class: `badge badge--${estado}` }, etiquetaEstado(estado));

export const badgePrioridad = (prioridad) => h('span', { class: `badge badge--${prioridad}` }, etiquetaPrioridad(prioridad));

/** Indicador sí/no con texto explícito. */
export const badgeBooleano = (valor, textoSi, textoNo) => h('span', { class: `badge badge--${valor ? 'si' : 'no'}` }, valor ? textoSi : textoNo);
