import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinosPermitidos, esEditable, etiquetaEstado, etiquetaPrioridad, ESTADOS } from '../../js/domain/estados.js';

test('transiciones permitidas por estado', () => {
  assert.deepEqual(destinosPermitidos('ABIERTO'), ['EN_PROCESO', 'CERRADO']);
  assert.deepEqual(destinosPermitidos('EN_PROCESO'), ['RESUELTO']);
  assert.deepEqual(destinosPermitidos('RESUELTO'), ['CERRADO', 'EN_PROCESO']);
  assert.deepEqual(destinosPermitidos('CERRADO'), []);
});

test('un estado desconocido no ofrece transiciones', () => {
  assert.deepEqual(destinosPermitidos('XYZ'), []);
});

test('el resultado no permite mutar la tabla interna', () => {
  destinosPermitidos('ABIERTO').push('RESUELTO');
  assert.deepEqual(destinosPermitidos('ABIERTO'), ['EN_PROCESO', 'CERRADO']);
});

test('solo CERRADO no es editable', () => {
  for (const e of ESTADOS) assert.equal(esEditable(e), e !== 'CERRADO');
});

test('etiquetas en español', () => {
  assert.equal(etiquetaEstado('EN_PROCESO'), 'En proceso');
  assert.equal(etiquetaPrioridad('CRITICA'), 'Crítica');
  assert.equal(etiquetaEstado(undefined), '—');
});
