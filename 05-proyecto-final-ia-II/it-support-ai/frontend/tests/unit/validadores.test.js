import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarArticulo, validarCategoria, validarIncidente } from '../../js/domain/validadores.js';

const campos = (errores) => errores.map((e) => e.campo).sort();

test('categoría: nombre obligatorio y límites 100/500', () => {
  assert.deepEqual(campos(validarCategoria({ nombre: '   ' })), ['nombre']);
  assert.deepEqual(validarCategoria({ nombre: 'a'.repeat(100), descripcion: 'b'.repeat(500) }), []);
  assert.deepEqual(campos(validarCategoria({ nombre: 'a'.repeat(101), descripcion: 'b'.repeat(501) })), ['descripcion', 'nombre']);
  assert.equal(validarCategoria({ nombre: 'x'.repeat(101) })[0].mensaje, 'Máximo 100 caracteres');
});

const incidenteValido = { titulo: 't', descripcion: 'd', categoriaId: '1', prioridad: 'ALTA' };

test('incidente válido no produce errores', () => {
  assert.deepEqual(validarIncidente(incidenteValido), []);
});

test('incidente: obligatorios y título ≤ 200', () => {
  assert.deepEqual(campos(validarIncidente({})), ['categoriaId', 'descripcion', 'prioridad', 'titulo']);
  assert.deepEqual(campos(validarIncidente({ ...incidenteValido, titulo: 'a'.repeat(201) })), ['titulo']);
  assert.deepEqual(validarIncidente({ ...incidenteValido, titulo: 'a'.repeat(200) }), []);
  assert.deepEqual(campos(validarIncidente({ ...incidenteValido, prioridad: 'URGENTE' })), ['prioridad']);
  assert.deepEqual(campos(validarIncidente({ ...incidenteValido, descripcion: '  ' })), ['descripcion']);
});

const articuloValido = { codigo: 'KB-1', titulo: 't', categoriaId: '2', problema: 'p', solucion: 's' };

test('artículo: obligatorios al crear', () => {
  assert.deepEqual(validarArticulo(articuloValido), []);
  assert.deepEqual(campos(validarArticulo({})), ['categoriaId', 'codigo', 'problema', 'solucion', 'titulo']);
});

test('artículo: código ≤ 50, título ≤ 200', () => {
  assert.deepEqual(campos(validarArticulo({ ...articuloValido, codigo: 'k'.repeat(51) })), ['codigo']);
  assert.deepEqual(validarArticulo({ ...articuloValido, codigo: 'k'.repeat(50) }), []);
  assert.deepEqual(campos(validarArticulo({ ...articuloValido, titulo: 't'.repeat(201) })), ['titulo']);
});

test('artículo: al editar no se exige el código', () => {
  const { codigo, ...sinCodigo } = articuloValido;
  assert.deepEqual(validarArticulo(sinCodigo, { creando: false }), []);
});

test('los mensajes coinciden con los del backend (concordancia de género)', () => {
  const msg = (errores) => Object.fromEntries(errores.map((e) => [e.campo, e.mensaje]));
  assert.deepEqual(msg(validarCategoria({})), { nombre: 'El nombre es obligatorio' });
  assert.deepEqual(msg(validarIncidente({})), {
    titulo: 'El título es obligatorio', descripcion: 'La descripción es obligatoria',
    categoriaId: 'La categoría es obligatoria', prioridad: 'La prioridad es obligatoria',
  });
  assert.deepEqual(msg(validarArticulo({})), {
    codigo: 'El código es obligatorio', titulo: 'El título es obligatorio', categoriaId: 'La categoría es obligatoria',
    problema: 'El problema es obligatorio', solucion: 'La solución es obligatoria',
  });
});
