import { h } from './dom.js';

const FOCALIZABLES = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Diálogo de confirmación accesible: foco atrapado, Esc cancela y el foco vuelve al origen.
 * @returns {Promise<boolean>} true si se confirma
 */
export function confirmar({ titulo, mensaje, textoConfirmar = 'Confirmar', textoCancelar = 'Cancelar', peligro = true }) {
  const origen = document.activeElement;
  return new Promise((resolve) => {
    const idTitulo = 'modal-titulo';
    const idDescripcion = 'modal-descripcion';
    const cancelar = h('button', { type: 'button', class: 'boton boton--secundario' }, textoCancelar);
    const aceptar = h('button', { type: 'button', class: peligro ? 'boton boton--peligro' : 'boton' }, textoConfirmar);
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitulo, 'aria-describedby': idDescripcion },
      h('h2', { id: idTitulo }, titulo), h('p', { id: idDescripcion }, mensaje), h('div', { class: 'acciones' }, cancelar, aceptar));
    const fondo = h('div', { class: 'modal-fondo' }, modal);

    function cerrar(resultado) {
      document.removeEventListener('keydown', alTeclear, true);
      fondo.remove();
      if (origen instanceof HTMLElement) origen.focus();
      resolve(resultado);
    }

    function alTeclear(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        cerrar(false);
      } else if (e.key === 'Tab') {
        const elementos = [...modal.querySelectorAll(FOCALIZABLES)];
        const primero = elementos[0];
        const ultimo = elementos[elementos.length - 1];
        if (e.shiftKey && document.activeElement === primero) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primero.focus();
        }
      }
    }

    cancelar.addEventListener('click', () => cerrar(false));
    aceptar.addEventListener('click', () => cerrar(true));
    fondo.addEventListener('mousedown', (e) => {
      if (e.target === fondo) cerrar(false);
    });
    document.addEventListener('keydown', alTeclear, true);
    document.body.appendChild(fondo);
    cancelar.focus();
  });
}
