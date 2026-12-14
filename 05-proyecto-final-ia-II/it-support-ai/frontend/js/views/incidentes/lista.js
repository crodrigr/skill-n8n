import { listarCategoriasParaSelector } from '../../api/categorias.js';
import { listarIncidentes } from '../../api/incidentes.js';
import { conFiltrosNuevos, leerFiltroIncidentes, paramsUrlIncidentes, validarRangoFechas } from '../../domain/consultas.js';
import { ESTADOS, PRIORIDADES, etiquetaEstado, etiquetaPrioridad } from '../../domain/estados.js';
import { formatearFecha, recortar } from '../../domain/formato.js';
import { badgeEstado, badgePrioridad } from '../../ui/badge.js';
import { crearCampo } from '../../ui/campo.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarVacio } from '../../ui/estados-vista.js';
import { crearPaginacion } from '../../ui/paginacion.js';
import { crearTabla } from '../../ui/tabla.js';

export default async function render(ctx) {
  ctx.setTitulo('Incidentes');
  const filtro = leerFiltroIncidentes(ctx.query);

  const campos = {
    estado: crearCampo({ nombre: 'estado', etiqueta: 'Estado', tipo: 'select', valor: filtro.estado, placeholderOpcion: 'Todos', opciones: ESTADOS.map((e) => ({ valor: e, etiqueta: etiquetaEstado(e) })) }),
    prioridad: crearCampo({ nombre: 'prioridad', etiqueta: 'Prioridad', tipo: 'select', valor: filtro.prioridad, placeholderOpcion: 'Todas', opciones: PRIORIDADES.map((p) => ({ valor: p, etiqueta: etiquetaPrioridad(p) })) }),
    categoriaId: crearCampo({ nombre: 'categoriaId', etiqueta: 'Categoría', tipo: 'select', valor: filtro.categoriaId, placeholderOpcion: 'Todas' }),
    q: crearCampo({ nombre: 'q', etiqueta: 'Título contiene', tipo: 'search', valor: filtro.q }),
    desde: crearCampo({ nombre: 'desde', etiqueta: 'Creado desde', tipo: 'date', valor: filtro.desde }),
    hasta: crearCampo({ nombre: 'hasta', etiqueta: 'Creado hasta', tipo: 'date', valor: filtro.hasta }),
  };

  const botonFiltrar = h('button', { type: 'submit', class: 'boton' }, 'Filtrar');
  const formulario = h(
    'form',
    { class: 'filtros', role: 'search', 'aria-label': 'Filtros de incidentes', novalidate: true, onSubmit: alFiltrar },
    Object.values(campos).map((c) => c.elemento),
    h('div', { class: 'filtros__acciones' }, botonFiltrar, h('a', { class: 'boton boton--secundario', href: '#/incidentes' }, 'Limpiar')),
  );
  const resultados = h('div', { 'aria-live': 'polite' });

  reemplazar(ctx.app,
    h('section', null,
      h('div', { class: 'barra-titulo' }, h('h1', { tabindex: '-1' }, 'Incidentes'), h('a', { class: 'boton', href: '#/incidentes/nuevo' }, 'Nuevo incidente')),
      formulario, resultados));

  function alFiltrar(e) {
    e.preventDefault();
    const error = validarRangoFechas(campos.desde.valor(), campos.hasta.valor());
    campos.hasta.marcarError(error);
    if (error) {
      campos.hasta.enfocar();
      return;
    }
    const nuevo = conFiltrosNuevos(filtro, {
      estado: campos.estado.valor() || undefined,
      prioridad: campos.prioridad.valor() || undefined,
      categoriaId: campos.categoriaId.valor() || undefined,
      q: campos.q.valor().trim() || undefined,
      desde: campos.desde.valor() || undefined,
      hasta: campos.hasta.valor() || undefined,
    });
    ctx.navegar(`/incidentes?${paramsUrlIncidentes(nuevo)}`);
  }

  function cambiarPaginacion(cambio) {
    ctx.navegar(`/incidentes?${paramsUrlIncidentes({ ...filtro, ...cambio })}`);
  }

  async function cargar() {
    botonFiltrar.disabled = true;
    mostrarCargando(resultados, 'Cargando incidentes…');
    try {
      const pagina = await listarIncidentes(filtro);
      if (pagina.content.length === 0 && filtro.page > 0 && pagina.totalPages > 0) {
        ctx.navegar(`/incidentes?${paramsUrlIncidentes({ ...filtro, page: 0 })}`, { reemplazar: true });
        return;
      }
      if (pagina.content.length === 0) {
        mostrarVacio(resultados, 'No hay incidentes que coincidan con los filtros.');
        return;
      }
      reemplazar(resultados,
        crearTabla({
          caption: 'Listado de incidentes',
          filas: pagina.content,
          columnas: [
            { encabezado: 'Título', celda: (i) => h('a', { href: `#/incidentes/${i.id}` }, recortar(i.titulo, 80)) },
            { encabezado: 'Categoría', celda: (i) => i.categoria?.nombre ?? '—' },
            { encabezado: 'Prioridad', celda: (i) => badgePrioridad(i.prioridad) },
            { encabezado: 'Estado', celda: (i) => badgeEstado(i.estado) },
            { encabezado: 'Creado', celda: (i) => formatearFecha(i.fechaCreacion) },
          ],
        }),
        crearPaginacion({ pagina: pagina.page, tamanio: pagina.size, totalPaginas: pagina.totalPages, totalElementos: pagina.totalElements, onCambiar: cambiarPaginacion }));
    } catch (e) {
      mostrarError(resultados, e, cargar);
    } finally {
      botonFiltrar.disabled = false;
    }
  }

  // Las categorías se cargan en paralelo; si fallan, el filtro por categoría queda sin opciones.
  listarCategoriasParaSelector()
    .then((p) => campos.categoriaId.establecerOpciones(p.content.map((c) => ({ valor: c.id, etiqueta: c.nombre })), filtro.categoriaId))
    .catch(() => {});

  await cargar();
}
