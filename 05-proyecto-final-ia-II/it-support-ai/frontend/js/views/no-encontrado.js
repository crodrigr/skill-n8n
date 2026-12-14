import { h } from '../ui/dom.js';

export default function render(ctx) {
  ctx.setTitulo('Página no encontrada');
  ctx.app.appendChild(
    h('section', null, h('h1', { tabindex: '-1' }, 'Página no encontrada'), h('p', null, 'La dirección solicitada no existe.'), h('a', { class: 'boton', href: '#/incidentes' }, 'Ir a incidentes')),
  );
}
