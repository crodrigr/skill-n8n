import { h } from './dom.js';

/**
 * Muestra una confirmación o error en la región aria-live de la página.
 * @param {'exito'|'error'|'info'} tipo
 */
export function avisar(tipo, texto) {
  const region = document.getElementById('avisos');
  if (!region) return;
  const cerrar = h('button', { type: 'button', class: 'boton boton--secundario', 'aria-label': 'Cerrar aviso', onClick: () => aviso.remove() }, 'Cerrar');
  const aviso = h('div', { class: `aviso aviso--${tipo}`, role: tipo === 'error' ? 'alert' : 'status' }, h('p', null, texto), cerrar);
  region.appendChild(aviso);
  if (tipo !== 'error') setTimeout(() => aviso.remove(), 6000);
}
