import { actualizarCategoria, crearCategoria, obtenerCategoria } from '../../api/categorias.js';
import { ApiError } from '../../domain/errores.js';
import { validarCategoria } from '../../domain/validadores.js';
import { avisar } from '../../ui/aviso.js';
import { crearCampo } from '../../ui/campo.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarNoEncontrado } from '../../ui/estados-vista.js';
import { crearFormulario } from '../../ui/formulario.js';

export default async function render(ctx) {
  const id = ctx.params.id;
  const editando = Boolean(id);
  const titulo = editando ? 'Editar categoría' : 'Nueva categoría';
  ctx.setTitulo(titulo);
  const contenido = h('div');
  reemplazar(ctx.app, h('section', null, h('div', { class: 'barra-titulo' }, h('h1', { tabindex: '-1' }, titulo)), contenido));

  async function cargar() {
    mostrarCargando(contenido);
    try {
      construir(editando ? await obtenerCategoria(id) : null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) mostrarNoEncontrado(contenido, e.message || 'Categoría no encontrada.', '#/categorias');
      else mostrarError(contenido, e, cargar);
    }
  }

  function construir(categoria) {
    const formulario = crearFormulario({
      campos: [
        crearCampo({ nombre: 'nombre', etiqueta: 'Nombre', valor: categoria?.nombre, obligatorio: true, ayuda: 'Máximo 100 caracteres; debe ser único' }),
        crearCampo({ nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', valor: categoria?.descripcion, ayuda: 'Opcional; máximo 500 caracteres' }),
      ],
      textoEnviar: editando ? 'Guardar cambios' : 'Crear categoría',
      cancelar: { texto: 'Cancelar', href: '#/categorias' },
      validar: validarCategoria,
      enviar: (d) => {
        const cuerpo = { nombre: d.nombre.trim(), descripcion: d.descripcion.trim() || null };
        return editando ? actualizarCategoria(id, cuerpo) : crearCategoria(cuerpo);
      },
      onExito: () => {
        avisar('exito', editando ? 'Categoría actualizada' : 'Categoría creada');
        ctx.navegar('/categorias');
      },
    });
    reemplazar(contenido, h('div', { class: 'panel' }, formulario.elemento));
  }

  await cargar();
}
