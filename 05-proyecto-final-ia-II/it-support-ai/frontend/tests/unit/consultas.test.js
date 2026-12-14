import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  conFiltrosNuevos, leerFiltroArticulos, leerFiltroIncidentes, paramsApiArticulos, paramsApiIncidentes,
  paramsUrlArticulos, paramsUrlIncidentes, validarRangoFechas,
} from '../../js/domain/consultas.js';

test('valores por defecto de incidentes', () => {
  const f = leerFiltroIncidentes(new URLSearchParams(''));
  assert.equal(f.page, 0);
  assert.equal(f.size, 20);
  assert.equal(f.sort, 'fechaCreacion,desc');
  assert.equal(f.estado, undefined);
});

test('lee y reescribe filtros de incidentes', () => {
  const f = leerFiltroIncidentes(new URLSearchParams('estado=ABIERTO&prioridad=ALTA&categoriaId=3&q=%20red%20&desde=2026-01-01&hasta=2026-02-01&page=2&size=50'));
  assert.deepEqual([f.estado, f.prioridad, f.categoriaId, f.q, f.desde, f.hasta, f.page, f.size], ['ABIERTO', 'ALTA', '3', 'red', '2026-01-01', '2026-02-01', 2, 50]);
  const url = paramsUrlIncidentes(f);
  assert.equal(url.get('q'), 'red');
  assert.equal(url.get('page'), '2');
});

test('la URL omite valores por defecto, la API los incluye', () => {
  const f = leerFiltroIncidentes(new URLSearchParams('estado=ABIERTO'));
  assert.equal(paramsUrlIncidentes(f).toString(), 'estado=ABIERTO');
  const api = paramsApiIncidentes(f);
  assert.equal(api.get('page'), '0');
  assert.equal(api.get('size'), '20');
  assert.equal(api.get('sort'), 'fechaCreacion,desc');
});

test('parámetros inválidos vuelven al valor por defecto', () => {
  const f = leerFiltroIncidentes(new URLSearchParams('page=-4&size=0&estado='));
  assert.equal(f.page, 0);
  assert.equal(f.size, 20);
  assert.equal(f.estado, undefined);
});

test('artículos: booleanos tri-estado', () => {
  assert.equal(leerFiltroArticulos(new URLSearchParams('active=true')).active, true);
  assert.equal(leerFiltroArticulos(new URLSearchParams('active=false')).active, false);
  assert.equal(leerFiltroArticulos(new URLSearchParams('active=quizas')).active, undefined);
  const f = leerFiltroArticulos(new URLSearchParams('active=false&verified=true&q=vpn'));
  assert.equal(paramsApiArticulos(f).get('active'), 'false');
  assert.equal(paramsUrlArticulos(f).get('verified'), 'true');
});

test('rango de fechas', () => {
  assert.equal(validarRangoFechas('2026-01-01', '2026-01-01'), null);
  assert.equal(validarRangoFechas('2026-01-01', ''), null);
  assert.match(validarRangoFechas('2026-02-01', '2026-01-01'), /no puede ser posterior/);
});

test('cambiar filtros reinicia la página', () => {
  const nuevo = conFiltrosNuevos({ estado: 'ABIERTO', page: 4, size: 20 }, { prioridad: 'ALTA' });
  assert.equal(nuevo.page, 0);
  assert.equal(nuevo.prioridad, 'ALTA');
  assert.equal(nuevo.estado, 'ABIERTO');
});
