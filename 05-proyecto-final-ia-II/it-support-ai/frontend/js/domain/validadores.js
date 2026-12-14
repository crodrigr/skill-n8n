import { PRIORIDADES } from './estados.js';

// Mensajes iguales a los del backend para que la experiencia sea coherente.
const obligatorio = (campo, mensaje) => ({ campo, mensaje });

function vacio(valor) {
  return valor == null || String(valor).trim() === '';
}

function comprobarTexto(errores, datos, campo, { mensaje, max, requerido }) {
  const valor = datos[campo];
  if (requerido && vacio(valor)) {
    errores.push(obligatorio(campo, mensaje));
    return;
  }
  if (!vacio(valor) && max && String(valor).length > max) {
    errores.push(obligatorio(campo, `Máximo ${max} caracteres`));
  }
}

function comprobarId(errores, datos, campo, mensaje) {
  const v = datos[campo];
  if (vacio(v) || Number.isNaN(Number(v))) errores.push(obligatorio(campo, mensaje));
}

export function validarCategoria(datos) {
  const errores = [];
  comprobarTexto(errores, datos, 'nombre', { mensaje: 'El nombre es obligatorio', max: 100, requerido: true });
  comprobarTexto(errores, datos, 'descripcion', { mensaje: 'La descripción es obligatoria', max: 500, requerido: false });
  return errores;
}

export function validarIncidente(datos) {
  const errores = [];
  comprobarTexto(errores, datos, 'titulo', { mensaje: 'El título es obligatorio', max: 200, requerido: true });
  comprobarTexto(errores, datos, 'descripcion', { mensaje: 'La descripción es obligatoria', requerido: true });
  comprobarId(errores, datos, 'categoriaId', 'La categoría es obligatoria');
  if (!PRIORIDADES.includes(datos.prioridad)) errores.push(obligatorio('prioridad', 'La prioridad es obligatoria'));
  return errores;
}

export function validarArticulo(datos, { creando = true } = {}) {
  const errores = [];
  if (creando) comprobarTexto(errores, datos, 'codigo', { mensaje: 'El código es obligatorio', max: 50, requerido: true });
  comprobarTexto(errores, datos, 'titulo', { mensaje: 'El título es obligatorio', max: 200, requerido: true });
  comprobarId(errores, datos, 'categoriaId', 'La categoría es obligatoria');
  comprobarTexto(errores, datos, 'problema', { mensaje: 'El problema es obligatorio', requerido: true });
  comprobarTexto(errores, datos, 'solucion', { mensaje: 'La solución es obligatoria', requerido: true });
  return errores;
}
