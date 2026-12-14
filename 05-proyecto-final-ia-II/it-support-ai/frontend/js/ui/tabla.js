import { h } from './dom.js';

/**
 * Tabla accesible que en pantallas estrechas se muestra como tarjetas (CSS con data-label).
 * @param {{caption:string, columnas:{encabezado:string, celda:(fila:any)=>any, etiqueta?:string}[], filas:any[]}} def
 */
export function crearTabla({ caption, columnas, filas }) {
  return h(
    'div',
    { class: 'tabla-contenedor' },
    h(
      'table',
      { class: 'tabla' },
      h('caption', null, caption),
      h('thead', null, h('tr', null, columnas.map((c) => h('th', { scope: 'col' }, c.encabezado)))),
      h('tbody', null, filas.map((fila) => h('tr', null, columnas.map((c) => h('td', { 'data-label': c.etiqueta ?? c.encabezado }, c.celda(fila)))))),
    ),
  );
}
