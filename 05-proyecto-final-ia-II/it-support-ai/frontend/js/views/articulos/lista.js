import { listarArticulos } from '../../api/articulos.js';
import { listarCategoriasParaSelector } from '../../api/categorias.js';
import { conFiltrosNuevos, leerFiltroArticulos, leerPaginacion, paramsApiPaginacion, paramsUrlArticulos } from '../../domain/consultas.js';
import { recortar } from '../../domain/formato.js';
import { badgeBooleano } from '../../ui/badge.js';
import { crearCampo } from '../../ui/campo.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarVacio } from '../../ui/estados-vista.js';
import { crearPaginacion } from '../../ui/paginacion.js';
import { crearTabla } from '../../ui/tabla.js';

const TRI = [{ valor: 'true', etiqueta: 'Sí' }, { valor: 'false', etiqueta: 'No' }];
const triValor = (b) => (b === undefined ? '' : String(b));
const triLeer = (v) => (v === 'true' ? true : v === 'false' ? false : undefined);

export default async function render(ctx) {
  ctx.setTitulo('Artículos técnicos');
  const filtro = leerFiltroArticulos(ctx.query);

  const campos = {
    categoriaId: crearCampo({ nombre: 'categoriaId', etiqueta: 'Categoría', tipo: 'select', valor: filtro.categoriaId, placeholderOpcion: 'Todas' }),
    active: crearCampo({ nombre: 'active', etiqueta: 'Activo', tipo: 'select', valor: triValor(filtro.active), placeholderOpcion: 'Todos', opciones: TRI }),
    verified: crearCampo({ nombre: 'verified', etiqueta: 'Verificado', tipo: 'select', valor: triValor(filtro.verified), placeholderOpcion: 'Todos', opciones: TRI }),
    q: crearCampo({ nombre: 'q', etiqueta: 'Título o código contiene', tipo: 'search', valor: filtro.q }),
  };

  const botonFiltrar = h('button', { type: 'submit', class: 'boton' }, 'Filtrar');
  const formulario = h('form', { class: 'filtros', role: 'search', 'aria-label': 'Filtros de artículos', novalidate: true, onSubmit: alFiltrar },
    Object.values(campos).map((c) => c.elemento),
    h('div', { class: 'filtros__acciones' }, botonFiltrar, h('a', { class: 'boton boton--secundario', href: '#/articulos' }, 'Limpiar')));
  const resultados = h('div', { 'aria-live': 'polite' });

  reemplazar(ctx.app, h('section', null,
    h('div', { class: 'barra-titulo' }, h('h1', { tabindex: '-1' }, 'Artículos técnicos'), h('a', { class: 'boton', href: '#/articulos/nuevo' }, 'Nuevo artículo')),
    formulario, resultados));

  function alFiltrar(e) {
    e.preventDefault();
    const nuevo = conFiltrosNuevos(filtro, {
      categoriaId: campos.categoriaId.valor() || undefined,
      active: triLeer(campos.active.valor()),
      verified: triLeer(campos.verified.valor()),
      q: campos.q.valor().trim() || undefined,
    });
    ctx.navegar(`/articulos?${paramsUrlArticulos(nuevo)}`);
  }

  async function cargar() {
    botonFiltrar.disabled = true;
    mostrarCargando(resultados, 'Cargando artículos…');
    try {
      const pagina = await listarArticulos(filtro);
      if (pagina.content.length === 0 && filtro.page > 0 && pagina.totalPages > 0) {
        ctx.navegar(`/articulos?${paramsUrlArticulos({ ...filtro, page: 0 })}`, { reemplazar: true });
        return;
      }
      if (pagina.content.length === 0) {
        mostrarVacio(resultados, 'No hay artículos que coincidan con los filtros.');
        return;
      }
      reemplazar(resultados,
        crearTabla({
          caption: 'Listado de artículos técnicos',
          filas: pagina.content,
          columnas: [
            { encabezado: 'Código', celda: (a) => a.codigo },
            { encabezado: 'Título', celda: (a) => h('a', { href: `#/articulos/${a.id}` }, recortar(a.titulo, 80)) },
            { encabezado: 'Categoría', celda: (a) => a.categoria?.nombre ?? '—' },
            { encabezado: 'Activo', celda: (a) => badgeBooleano(a.active, 'Activo', 'Inactivo') },
            { encabezado: 'Verificado', celda: (a) => badgeBooleano(a.verified, 'Verificado', 'No verificado') },
          ],
        }),
        crearPaginacion({ pagina: pagina.page, tamanio: pagina.size, totalPaginas: pagina.totalPages, totalElementos: pagina.totalElements,
          onCambiar: (cambio) => ctx.navegar(`/articulos?${paramsUrlArticulos({ ...filtro, ...cambio })}`) }));
    } catch (e) {
      mostrarError(resultados, e, cargar);
    } finally {
      botonFiltrar.disabled = false;
    }
  }

  listarCategoriasParaSelector()
    .then((p) => campos.categoriaId.establecerOpciones(p.content.map((c) => ({ valor: c.id, etiqueta: c.nombre })), filtro.categoriaId))
    .catch(() => {});

  await cargar();
}
