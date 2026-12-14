import { cambiarEstadoIncidente, obtenerIncidente } from '../../api/incidentes.js';
import { ApiError, mensajeUsuario } from '../../domain/errores.js';
import { destinosPermitidos, esEditable, etiquetaEstado } from '../../domain/estados.js';
import { formatearFecha } from '../../domain/formato.js';
import { avisar } from '../../ui/aviso.js';
import { badgeEstado, badgePrioridad } from '../../ui/badge.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarNoEncontrado } from '../../ui/estados-vista.js';
import { abrirAsistente } from './asistente.js';
import { pedirSolucion } from './resolver.js';

export default async function render(ctx) {
  const id = ctx.params.id;
  ctx.setTitulo('Detalle del incidente');
  const contenido = h('div');
  const titulo = h('h1', { tabindex: '-1' }, 'Incidente');
  reemplazar(ctx.app, h('section', null, h('div', { class: 'barra-titulo' }, titulo, h('a', { class: 'boton boton--secundario', href: '#/incidentes' }, 'Volver al listado')), contenido));

  async function cargar() {
    mostrarCargando(contenido);
    try {
      pintar(await obtenerIncidente(id));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) mostrarNoEncontrado(contenido, e.message || 'Incidente no encontrado.', '#/incidentes');
      else mostrarError(contenido, e, cargar);
    }
  }

  function pintar(i) {
    titulo.textContent = i.titulo;
    ctx.setTitulo(i.titulo);
    const destinos = destinosPermitidos(i.estado);
    const botonesEstado = destinos.map((destino) => h('button', { type: 'button', class: 'boton boton--secundario', onClick: (e) => {
      const acciones = e.currentTarget.closest('.acciones');
      if (destino === 'RESUELTO') pedirSolucion((solucion) => cambiar(destino, acciones, solucion));
      else cambiar(destino, acciones);
    } }, `Pasar a ${etiquetaEstado(destino)}`));
    const pendiente = i.estado === 'ABIERTO' || i.estado === 'EN_PROCESO';
    const botonAsistente = pendiente && h('button', { type: 'button', class: 'boton', onClick: () => abrirAsistente(id, pintar, cargar) }, 'Asistente IA');

    reemplazar(contenido,
      h('div', { class: 'panel' },
        h('dl', { class: 'detalle' },
          h('dt', null, 'Estado'), h('dd', null, badgeEstado(i.estado)),
          h('dt', null, 'Prioridad'), h('dd', null, badgePrioridad(i.prioridad)),
          h('dt', null, 'Categoría'), h('dd', null, i.categoria?.nombre ?? '—'),
          h('dt', null, 'Descripción'), h('dd', null, i.descripcion),
          h('dt', null, 'Creado por'), h('dd', null, `Usuario ${i.creadoPor}`),
          h('dt', null, 'Fecha de creación'), h('dd', null, formatearFecha(i.fechaCreacion)),
          h('dt', null, 'Última actualización'), h('dd', null, formatearFecha(i.fechaActualizacion)),
          h('dt', null, 'Fecha de resolución'), h('dd', null, formatearFecha(i.fechaResolucion)),
          h('dt', null, 'Fecha de cierre'), h('dd', null, formatearFecha(i.fechaCierre)),
          h('dt', null, 'Solución'), h('dd', null, i.solucion ?? 'Sin solución registrada'),
          i.solucion && [
            h('dt', null, 'Origen de la solución'), h('dd', null, i.origenSolucion === 'IA' ? 'Asistente IA, validada por el usuario' : 'Registro manual'),
          ],
          i.fuentesSolucion?.length > 0 && [h('dt', null, 'Fuentes'), h('dd', null, i.fuentesSolucion.join(', '))]),
        esEditable(i.estado)
          ? h('div', { class: 'acciones', style: 'margin-top:1rem', role: 'group', 'aria-label': 'Acciones del incidente' },
              botonAsistente, h('a', { class: 'boton boton--secundario', href: `#/incidentes/${i.id}/editar` }, 'Editar'), botonesEstado)
          : h('p', { style: 'margin-top:1rem' }, 'Este incidente está cerrado: no admite cambios de estado ni edición.')));
  }

  async function cambiar(destino, contenedorAcciones, solucion) {
    const botones = [...contenedorAcciones.querySelectorAll('button')];
    botones.forEach((b) => { b.disabled = true; });
    try {
      pintar(await cambiarEstadoIncidente(id, destino, solucion));
      avisar('exito', `Estado actualizado: ${etiquetaEstado(destino)}`);
    } catch (e) {
      avisar('error', mensajeUsuario(e));
      if (e instanceof ApiError && e.status === 409) await cargar(); // mostrar el estado vigente
      else botones.forEach((b) => { b.disabled = false; });
    }
  }

  await cargar();
}
