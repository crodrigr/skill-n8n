import { h, reemplazar } from '../../ui/dom.js';
import { abrirModal } from '../../ui/modal.js';

/**
 * Pide, de forma opcional, cómo se solucionó el incidente antes de resolverlo.
 * @param {(solucion: string|undefined) => void} onConfirmar
 */
export function pedirSolucion(onConfirmar) {
  const { cuerpo, cerrar } = abrirModal('Resolver incidente');
  const area = h('textarea', { id: 'solucion', maxlength: '5000' });
  const formulario = h('form', null,
    h('div', { class: 'campo' }, h('label', { for: 'solucion' }, '¿Cómo se solucionó? (opcional)'), area),
    h('div', { class: 'acciones' }, h('button', { type: 'submit', class: 'boton' }, 'Marcar como resuelto')));
  formulario.addEventListener('submit', (e) => {
    e.preventDefault();
    cerrar();
    onConfirmar(area.value.trim() || undefined);
  });
  reemplazar(cuerpo, formulario);
  area.focus();
}
