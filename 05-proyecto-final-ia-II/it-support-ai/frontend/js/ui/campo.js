import { h } from './dom.js';

let contador = 0;

/**
 * Campo de formulario con etiqueta, ayuda y error asociados (accesible).
 * @param {{nombre:string, etiqueta:string, tipo?:'text'|'textarea'|'select'|'date'|'search'|'checkbox',
 *   valor?:any, opciones?:{valor:string,etiqueta:string}[], obligatorio?:boolean, ayuda?:string,
 *   maxLength?:number, soloLectura?:boolean, placeholderOpcion?:string}} def
 */
export function crearCampo(def) {
  const { nombre, etiqueta, tipo = 'text', valor = '', opciones = [], obligatorio = false, ayuda, maxLength, soloLectura = false, placeholderOpcion } = def;
  const id = `campo-${nombre}-${++contador}`;
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;

  let control;
  if (tipo === 'textarea') {
    control = h('textarea', { id, name: nombre, rows: 5, maxlength: maxLength, readonly: soloLectura });
    control.value = valor ?? '';
  } else if (tipo === 'select') {
    control = h('select', { id, name: nombre },
      h('option', { value: '' }, placeholderOpcion ?? 'Seleccione…'),
      opciones.map((o) => h('option', { value: String(o.valor) }, o.etiqueta)));
    control.value = valor == null ? '' : String(valor);
  } else if (tipo === 'checkbox') {
    control = h('input', { id, name: nombre, type: 'checkbox' });
    control.checked = Boolean(valor);
  } else {
    control = h('input', { id, name: nombre, type: tipo, maxlength: maxLength, readonly: soloLectura });
    control.value = valor ?? '';
  }

  const ayudaNodo = ayuda ? h('p', { id: idAyuda, class: 'campo__ayuda' }, ayuda) : null;
  const errorNodo = h('p', { id: idError, class: 'campo__error' });
  control.setAttribute('aria-describedby', [ayuda ? idAyuda : null, idError].filter(Boolean).join(' '));
  if (obligatorio) control.setAttribute('aria-required', 'true');

  const rotulo = h('label', { for: id }, etiqueta, obligatorio && h('span', { 'aria-hidden': 'true' }, ' *'), obligatorio && h('span', { class: 'solo-lectores' }, ' (obligatorio)'));

  const elemento = tipo === 'checkbox'
    ? h('div', { class: 'campo campo--casilla' }, control, rotulo, errorNodo)
    : h('div', { class: 'campo' }, rotulo, control, ayudaNodo, errorNodo);

  return {
    nombre,
    elemento,
    control,
    valor() {
      return tipo === 'checkbox' ? control.checked : control.value;
    },
    marcarError(mensaje) {
      errorNodo.textContent = mensaje ?? '';
      if (mensaje) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
    },
    enfocar() {
      control.focus();
    },
    /** Solo para selects: reemplaza las opciones conservando la selección si sigue existiendo. */
    establecerOpciones(lista, seleccion) {
      const actual = seleccion ?? control.value;
      while (control.options.length > 1) control.remove(1);
      for (const o of lista) control.appendChild(h('option', { value: String(o.valor) }, o.etiqueta));
      control.value = actual == null ? '' : String(actual);
    },
  };
}
