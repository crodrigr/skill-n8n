import { h } from './dom.js';

const FOCALIZABLES = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/**
 * Ventana accesible con contenido libre: foco atrapado, Esc o clic fuera la cierran
 * y el foco vuelve al origen.
 * @returns {{cuerpo: HTMLElement, cerrar: () => void}}
 */
export function abrirModal(titulo) {
  const origen = document.activeElement;
  const cuerpo = h('div');
  const botonCerrar = h('button', { type: 'button', class: 'boton boton--secundario', onClick: () => cerrar() }, 'Cerrar');
  const modal = h('div', { class: 'modal modal--ancho', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ventana-titulo', tabindex: '-1' },
    h('div', { class: 'barra-titulo' }, h('h2', { id: 'ventana-titulo' }, titulo), botonCerrar), cuerpo);
  const fondo = h('div', { class: 'modal-fondo' }, modal);

  function cerrar() {
    document.removeEventListener('keydown', alTeclear, true);
    window.removeEventListener('hashchange', cerrar);
    fondo.remove();
    if (origen instanceof HTMLElement && origen.isConnected) origen.focus();
  }

  function alTeclear(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      cerrar();
    } else if (e.key === 'Tab') {
      const elementos = [...modal.querySelectorAll(FOCALIZABLES)];
      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === modal)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }
  }

  fondo.addEventListener('mousedown', (e) => {
    if (e.target === fondo) cerrar();
  });
  document.addEventListener('keydown', alTeclear, true);
  window.addEventListener('hashchange', cerrar);
  document.body.appendChild(fondo);
  modal.focus();
  return { cuerpo, cerrar };
}
