import { activarArticulo, desactivarArticulo, obtenerArticulo } from '../../api/articulos.js';
import { ApiError, mensajeUsuario } from '../../domain/errores.js';
import { formatearFecha } from '../../domain/formato.js';
import { avisar } from '../../ui/aviso.js';
import { badgeBooleano } from '../../ui/badge.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarNoEncontrado } from '../../ui/estados-vista.js';

const SECCIONES = [['problema', 'Problema'], ['sintomas', 'Síntomas'], ['causas', 'Causas'], ['diagnostico', 'Diagnóstico'], ['solucion', 'Solución'], ['validacion', 'Validación'], ['prevencion', 'Prevención']];

export default async function render(ctx) {
  const id = ctx.params.id;
  ctx.setTitulo('Detalle del artículo');
  const contenido = h('div');
  const titulo = h('h1', { tabindex: '-1' }, 'Artículo');
  reemplazar(ctx.app, h('section', null, h('div', { class: 'barra-titulo' }, titulo, h('a', { class: 'boton boton--secundario', href: '#/articulos' }, 'Volver al listado')), contenido));

  async function cargar() {
    mostrarCargando(contenido);
    try {
      pintar(await obtenerArticulo(id));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) mostrarNoEncontrado(contenido, e.message || 'Artículo no encontrado.', '#/articulos');
      else mostrarError(contenido, e, cargar);
    }
  }

  function pintar(a) {
    titulo.textContent = a.titulo;
    ctx.setTitulo(a.titulo);
    const alternar = a.active ? 'Desactivar' : 'Activar';
    reemplazar(contenido,
      h('div', { class: 'panel' },
        h('dl', { class: 'detalle' },
          h('dt', null, 'Código'), h('dd', null, a.codigo),
          h('dt', null, 'Categoría'), h('dd', null, a.categoria?.nombre ?? '—'),
          h('dt', null, 'Activo'), h('dd', null, badgeBooleano(a.active, 'Activo', 'Inactivo')),
          h('dt', null, 'Verificado'), h('dd', null, badgeBooleano(a.verified, 'Verificado', 'No verificado')),
          SECCIONES.flatMap(([clave, etiqueta]) => [h('dt', null, etiqueta), h('dd', null, a[clave] || '—')]),
          h('dt', null, 'Fecha de creación'), h('dd', null, formatearFecha(a.fechaCreacion)),
          h('dt', null, 'Última actualización'), h('dd', null, formatearFecha(a.fechaActualizacion))),
        h('div', { class: 'acciones', style: 'margin-top:1rem', role: 'group', 'aria-label': 'Acciones del artículo' },
          h('a', { class: 'boton', href: `#/articulos/${a.id}/editar` }, 'Editar'),
          h('button', { type: 'button', class: 'boton boton--secundario', onClick: (e) => cambiar(a, e.currentTarget) }, alternar))));
  }

  async function cambiar(a, boton) {
    boton.disabled = true;
    try {
      const actualizado = await (a.active ? desactivarArticulo(id) : activarArticulo(id));
      pintar(actualizado);
      avisar('exito', actualizado.active ? 'Artículo activado' : 'Artículo desactivado');
    } catch (e) {
      avisar('error', mensajeUsuario(e));
      boton.disabled = false;
    }
  }

  await cargar();
}
