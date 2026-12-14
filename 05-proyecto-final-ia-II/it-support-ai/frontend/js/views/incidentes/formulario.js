import { listarCategoriasParaSelector } from '../../api/categorias.js';
import { actualizarIncidente, crearIncidente, obtenerIncidente } from '../../api/incidentes.js';
import { ApiError } from '../../domain/errores.js';
import { PRIORIDADES, esEditable, etiquetaPrioridad } from '../../domain/estados.js';
import { validarIncidente } from '../../domain/validadores.js';
import { avisar } from '../../ui/aviso.js';
import { crearCampo } from '../../ui/campo.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarNoEncontrado } from '../../ui/estados-vista.js';
import { crearFormulario } from '../../ui/formulario.js';

export default async function render(ctx) {
  const id = ctx.params.id;
  const editando = Boolean(id);
  const titulo = editando ? 'Editar incidente' : 'Nuevo incidente';
  ctx.setTitulo(titulo);
  const contenido = h('div');
  reemplazar(ctx.app, h('section', null, h('div', { class: 'barra-titulo' }, h('h1', { tabindex: '-1' }, titulo)), contenido));

  async function cargar() {
    mostrarCargando(contenido);
    try {
      const [categorias, incidente] = await Promise.all([
        listarCategoriasParaSelector(),
        editando ? obtenerIncidente(id) : Promise.resolve(null),
      ]);
      if (incidente && !esEditable(incidente.estado)) {
        reemplazar(contenido, h('div', { class: 'estado-vista', role: 'status' },
          h('p', null, 'Este incidente está cerrado y ya no puede modificarse.'),
          h('a', { class: 'boton', href: `#/incidentes/${incidente.id}` }, 'Volver al detalle')));
        return;
      }
      construir(categorias.content, incidente);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) mostrarNoEncontrado(contenido, e.message || 'Incidente no encontrado.', '#/incidentes');
      else mostrarError(contenido, e, cargar);
    }
  }

  function construir(categorias, incidente) {
    const campos = [
      crearCampo({ nombre: 'titulo', etiqueta: 'Título', valor: incidente?.titulo, obligatorio: true, ayuda: 'Máximo 200 caracteres' }),
      crearCampo({ nombre: 'categoriaId', etiqueta: 'Categoría', tipo: 'select', valor: incidente?.categoria?.id, obligatorio: true, opciones: categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre })) }),
      crearCampo({ nombre: 'prioridad', etiqueta: 'Prioridad', tipo: 'select', valor: incidente?.prioridad, obligatorio: true, opciones: PRIORIDADES.map((p) => ({ valor: p, etiqueta: etiquetaPrioridad(p) })) }),
      crearCampo({ nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', valor: incidente?.descripcion, obligatorio: true }),
    ];
    campos[3].elemento.classList.add('ancho-completo');
    campos[0].elemento.classList.add('ancho-completo');
    const formulario = crearFormulario({
      campos,
      clase: 'rejilla-form rejilla-form--dos',
      textoEnviar: editando ? 'Guardar cambios' : 'Crear incidente',
      cancelar: { texto: 'Cancelar', href: editando ? `#/incidentes/${id}` : '#/incidentes' },
      validar: validarIncidente,
      enviar: (d) => {
        const cuerpo = { titulo: d.titulo.trim(), descripcion: d.descripcion.trim(), categoriaId: Number(d.categoriaId), prioridad: d.prioridad };
        return editando ? actualizarIncidente(id, cuerpo) : crearIncidente(cuerpo);
      },
      onExito: (resultado) => {
        avisar('exito', editando ? 'Incidente actualizado' : 'Incidente creado');
        ctx.navegar(`/incidentes/${resultado.id}`);
      },
    });
    reemplazar(contenido, h('div', { class: 'panel' }, formulario.elemento));
  }

  await cargar();
}
