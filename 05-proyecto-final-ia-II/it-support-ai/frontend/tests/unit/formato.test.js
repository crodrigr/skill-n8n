import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatearFecha, recortar } from '../../js/domain/formato.js';

test('fechas nulas o inválidas se muestran como guion', () => {
  assert.equal(formatearFecha(null), '—');
  assert.equal(formatearFecha(''), '—');
  assert.equal(formatearFecha('no-es-fecha'), '—');
});

test('formatea una fecha ISO en español', () => {
  const texto = formatearFecha('2026-03-05T14:30:00Z', { timeZone: 'UTC' });
  assert.match(texto, /2026/);
  assert.match(texto, /14:30/);
});

test('recortar respeta el máximo y colapsa espacios', () => {
  assert.equal(recortar('hola   mundo', 80), 'hola mundo');
  const r = recortar('a'.repeat(100), 10);
  assert.equal(r.length, 10);
  assert.ok(r.endsWith('…'));
  assert.equal(recortar(null), '');
});
