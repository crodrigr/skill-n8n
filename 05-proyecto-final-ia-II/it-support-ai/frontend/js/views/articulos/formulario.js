import { actualizarArticulo, crearArticulo, obtenerArticulo } from '../../api/articulos.js';
import { listarCategoriasParaSelector } from '../../api/categorias.js';
import { ApiError } from '../../domain/errores.js';
import { validarArticulo } from '../../domain/validadores.js';
import { avisar } from '../../ui/aviso.js';
import { crearCampo } from '../../ui/campo.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError, mostrarNoEncontrado } from '../../ui/estados-vista.js';
import { crearFormulario } from '../../ui/formulario.js';

const OPCIONALES = ['sintomas', 'causas', 'diagnostico', 'validacion', 'prevencion'];
const ETIQUETAS = { sintomas: 'Síntomas', causas: 'Causas', diagnostico: 'Diagnóstico', validacion: 'Validación', prevencion: 'Prevención' };

export default async function render(ctx) {
  const id = ctx.params.id;
  const editando = Boolean(id);
  const titulo = editando ? 'Editar artículo' : 'Nuevo artículo';
  ctx.setTitulo(titulo);
  const contenido = h('div');
  reemplazar(ctx.app, h('section', null, h('div', { class: 'barra-titulo' }, h('h1', { tabindex: '-1' }, titulo)), contenido));

  async function cargar() {
    mostrarCargando(contenido);
    try {
      const [categorias, articulo] = await Promise.all([
        listarCategoriasParaSelector(),
        editando ? obtenerArticulo(id) : Promise.resolve(null),
      ]);
      construir(categorias.content, articulo);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) mostrarNoEncontrado(contenido, e.message || 'Artículo no encontrado.', '#/articulos');
      else mostrarError(contenido, e, cargar);
    }
  }

  function construir(categorias, a) {
    const ancho = (c) => { c.elemento.classList.add('ancho-completo'); return c; };
    const campos = [
      crearCampo({ nombre: 'codigo', etiqueta: 'Código', valor: a?.codigo, obligatorio: !editando, soloLectura: editando, ayuda: editando ? 'El código no se puede modificar' : 'Máximo 50 caracteres; se guarda en mayúsculas' }),
      crearCampo({ nombre: 'categoriaId', etiqueta: 'Categoría', tipo: 'select', valor: a?.categoria?.id, obligatorio: true, opciones: categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre })) }),
      ancho(crearCampo({ nombre: 'titulo', etiqueta: 'Título', valor: a?.titulo, obligatorio: true, ayuda: 'Máximo 200 caracteres' })),
      ancho(crearCampo({ nombre: 'problema', etiqueta: 'Problema', tipo: 'textarea', valor: a?.problema, obligatorio: true })),
      ...OPCIONALES.map((n) => ancho(crearCampo({ nombre: n, etiqueta: ETIQUETAS[n], tipo: 'textarea', valor: a?.[n] }))),
    ];
    campos.splice(7, 0, ancho(crearCampo({ nombre: 'solucion', etiqueta: 'Solución', tipo: 'textarea', valor: a?.solucion, obligatorio: true })));
    if (editando) campos.push(ancho(crearCampo({ nombre: 'verified', etiqueta: 'Verificado', tipo: 'checkbox', valor: a.verified })));

    const formulario = crearFormulario({
      campos,
      clase: 'rejilla-form rejilla-form--dos',
      textoEnviar: editando ? 'Guardar cambios' : 'Crear artículo',
      cancelar: { texto: 'Cancelar', href: editando ? `#/articulos/${id}` : '#/articulos' },
      validar: (d) => validarArticulo(d, { creando: !editando }),
      enviar: (d) => {
        const cuerpo = {
          titulo: d.titulo.trim(), categoriaId: Number(d.categoriaId), problema: d.problema, solucion: d.solucion,
          sintomas: d.sintomas || null, causas: d.causas || null, diagnostico: d.diagnostico || null, validacion: d.validacion || null, prevencion: d.prevencion || null,
        };
        if (editando) return actualizarArticulo(id, { ...cuerpo, verified: d.verified });
        return crearArticulo({ codigo: d.codigo.trim(), ...cuerpo });
      },
      onExito: (resultado) => {
        avisar('exito', editando ? 'Artículo actualizado' : 'Artículo creado');
        ctx.navegar(`/articulos/${resultado.id}`);
      },
    });
    reemplazar(contenido, h('div', { class: 'panel' }, formulario.elemento));
  }

  await cargar();
}
