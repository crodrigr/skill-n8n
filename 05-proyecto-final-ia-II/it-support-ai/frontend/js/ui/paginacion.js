import { PAGE_SIZES } from '../config.js';
import { h } from './dom.js';

let contador = 0;

/**
 * @param {{pagina:number, tamanio:number, totalPaginas:number, totalElementos:number,
 *   onCambiar:(cambio:{page?:number,size?:number})=>void}} def
 */
export function crearPaginacion({ pagina, tamanio, totalPaginas, totalElementos, onCambiar }) {
  const idTamanio = `tamanio-${++contador}`;
  const ultima = Math.max(totalPaginas - 1, 0);
  const selector = h('select', { id: idTamanio, onChange: (e) => onCambiar({ size: Number(e.target.value), page: 0 }) },
    PAGE_SIZES.map((n) => h('option', { value: n, selected: n === tamanio }, String(n))));
  return h(
    'nav',
    { class: 'paginacion', 'aria-label': 'Paginación' },
    h('p', { role: 'status' }, `${totalElementos} resultado${totalElementos === 1 ? '' : 's'} · Página ${Math.min(pagina + 1, ultima + 1)} de ${Math.max(totalPaginas, 1)}`),
    h(
      'div',
      { class: 'paginacion__botones' },
      h('button', { type: 'button', class: 'boton boton--secundario', disabled: pagina <= 0, onClick: () => onCambiar({ page: pagina - 1 }) }, 'Anterior'),
      h('button', { type: 'button', class: 'boton boton--secundario', disabled: pagina >= ultima, onClick: () => onCambiar({ page: pagina + 1 }) }, 'Siguiente'),
      h('label', { for: idTamanio }, 'Por página'),
      selector,
    ),
  );
}
