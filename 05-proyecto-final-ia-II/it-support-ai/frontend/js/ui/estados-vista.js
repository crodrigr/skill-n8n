import { mensajeUsuario, NetworkError } from '../domain/errores.js';
import { h, reemplazar } from './dom.js';

export function mostrarCargando(contenedor, texto = 'Cargando…') {
  reemplazar(contenedor, h('div', { class: 'estado-vista', role: 'status' }, h('span', { class: 'cargando', 'aria-hidden': 'true' }), texto));
}

export function mostrarVacio(contenedor, mensaje = 'No hay resultados.') {
  reemplazar(contenedor, h('div', { class: 'estado-vista', role: 'status' }, h('p', null, mensaje)));
}

/**
 * @param {Error} error
 * @param {() => void} [onReintentar]
 */
export function mostrarError(contenedor, error, onReintentar) {
  const conexion = error instanceof NetworkError;
  reemplazar(
    contenedor,
    h(
      'div',
      { class: 'estado-vista estado-vista--error', role: 'alert' },
      h('p', null, mensajeUsuario(error)),
      onReintentar && h('button', { type: 'button', class: 'boton', onClick: onReintentar }, conexion ? 'Reintentar conexión' : 'Reintentar'),
    ),
  );
}

/** Recurso inexistente (404): mensaje y enlace para volver al listado. */
export function mostrarNoEncontrado(contenedor, mensaje, hrefListado, textoEnlace = 'Volver al listado') {
  reemplazar(contenedor, h('div', { class: 'estado-vista estado-vista--error', role: 'alert' }, h('p', null, mensaje), h('a', { class: 'boton', href: hrefListado }, textoEnlace)));
}
