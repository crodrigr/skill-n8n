import { eliminarCategoria, listarCategorias } from '../../api/categorias.js';
import { DEFAULT_PAGE_SIZE } from '../../config.js';
import { leerPaginacion, paramsApiPaginacion, paramsUrlPaginacion } from '../../domain/consultas.js';
import { mensajeUsuario } from '../../domain/errores.js';
import { recortar } from '../../domain/formato.js';
import { avisar } from '../../ui/aviso.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarVacio } from '../../ui/estados-vista.js';
import { confirmar } from '../../ui/modal-confirmar.js';
import { crearPaginacion } from '../../ui/paginacion.js';
import { crearTabla } from '../../ui/tabla.js';

export default async function render(ctx) {
  ctx.setTitulo('Categorías');
  const paginacion = leerPaginacion(ctx.query, DEFAULT_PAGE_SIZE);
  const resultados = h('div', { 'aria-live': 'polite' });
  reemplazar(ctx.app, h('section', null,
    h('div', { class: 'barra-titulo' }, h('h1', { tabindex: '-1' }, 'Categorías'), h('a', { class: 'boton', href: '#/categorias/nueva' }, 'Nueva categoría')),
    resultados));

  async function eliminar(categoria, boton) {
    const ok = await confirmar({
      titulo: 'Eliminar categoría',
      mensaje: `¿Eliminar la categoría «${categoria.nombre}»? Esta acción no se puede deshacer.`,
      textoConfirmar: 'Eliminar',
    });
    if (!ok) return;
    boton.disabled = true;
    try {
      await eliminarCategoria(categoria.id);
      avisar('exito', `Categoría «${categoria.nombre}» eliminada`);
      await cargar();
    } catch (e) {
      avisar('error', mensajeUsuario(e));
      boton.disabled = false;
    }
  }

  async function cargar() {
    mostrarCargando(resultados, 'Cargando categorías…');
    try {
      const pagina = await listarCategorias(paramsApiPaginacion(paginacion));
      if (pagina.content.length === 0 && paginacion.page > 0 && pagina.totalPages > 0) {
        ctx.navegar(`/categorias?${paramsUrlPaginacion({ ...paginacion, page: 0 })}`, { reemplazar: true });
        return;
      }
      if (pagina.content.length === 0) {
        mostrarVacio(resultados, 'Todavía no hay categorías.');
        return;
      }
      reemplazar(resultados,
        crearTabla({
          caption: 'Listado de categorías',
          filas: pagina.content,
          columnas: [
            { encabezado: 'Nombre', celda: (c) => c.nombre },
            { encabezado: 'Descripción', celda: (c) => recortar(c.descripcion, 100) || '—' },
            { encabezado: 'Acciones', etiqueta: '', celda: (c) => h('div', { class: 'acciones' },
              h('a', { class: 'boton boton--secundario', href: `#/categorias/${c.id}/editar`, 'aria-label': `Editar ${c.nombre}` }, 'Editar'),
              h('button', { type: 'button', class: 'boton boton--secundario', 'aria-label': `Eliminar ${c.nombre}`, onClick: (e) => eliminar(c, e.currentTarget) }, 'Eliminar')) },
          ],
        }),
        crearPaginacion({ pagina: pagina.page, tamanio: pagina.size, totalPaginas: pagina.totalPages, totalElementos: pagina.totalElements,
          onCambiar: (cambio) => ctx.navegar(`/categorias?${paramsUrlPaginacion({ ...paginacion, ...cambio })}`) }));
    } catch (e) {
      mostrarError(resultados, e, cargar);
    }
  }

  await cargar();
}
