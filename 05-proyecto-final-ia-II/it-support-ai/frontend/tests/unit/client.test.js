import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from '../../js/api/client.js';
import { ApiError, mensajeUsuario, NetworkError } from '../../js/domain/errores.js';
import { API_BASE_URL } from '../../js/config.js';

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

const respuesta = (status, cuerpo, { texto } = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  text: async () => texto ?? (cuerpo === undefined ? '' : JSON.stringify(cuerpo)),
});

test('GET con parámetros construye la URL y devuelve el JSON', async () => {
  let llamada;
  globalThis.fetch = async (url, opts) => { llamada = { url, opts }; return respuesta(200, { ok: true }); };
  const datos = await request('GET', '/incidentes', { query: new URLSearchParams({ estado: 'ABIERTO', page: '1' }) });
  assert.deepEqual(datos, { ok: true });
  assert.equal(llamada.url, `${API_BASE_URL}/incidentes?estado=ABIERTO&page=1`);
  assert.equal(llamada.opts.method, 'GET');
  assert.equal(llamada.opts.body, undefined);
});

test('POST serializa el cuerpo como JSON', async () => {
  let opts;
  globalThis.fetch = async (_u, o) => { opts = o; return respuesta(201, { id: 5 }); };
  const r = await request('POST', '/categorias', { body: { nombre: 'X' } });
  assert.equal(r.id, 5);
  assert.equal(opts.headers['Content-Type'], 'application/json');
  assert.equal(opts.body, '{"nombre":"X"}');
});

test('204 devuelve null', async () => {
  globalThis.fetch = async () => respuesta(204, undefined);
  assert.equal(await request('DELETE', '/categorias/1'), null);
});

test('400 conserva los errores por campo', async () => {
  globalThis.fetch = async () => respuesta(400, { status: 400, error: 'Bad Request', message: 'Datos de entrada inválidos', path: '/x', errors: [{ campo: 'titulo', mensaje: 'obligatorio' }] });
  await assert.rejects(request('POST', '/incidentes', { body: {} }), (e) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.status, 400);
    assert.deepEqual(e.errors, [{ campo: 'titulo', mensaje: 'obligatorio' }]);
    return true;
  });
});

test('404 y 409 conservan el mensaje del servidor', async () => {
  globalThis.fetch = async () => respuesta(404, { status: 404, message: 'Incidente no encontrado: 9' });
  await assert.rejects(request('GET', '/incidentes/9'), (e) => e.status === 404 && /no encontrado/.test(mensajeUsuario(e)));
  globalThis.fetch = async () => respuesta(409, { status: 409, message: 'Transición no permitida' });
  await assert.rejects(request('PATCH', '/incidentes/1/estado', { body: {} }), (e) => e.status === 409 && mensajeUsuario(e) === 'Transición no permitida');
});

test('500 muestra un mensaje genérico sin detalles técnicos', async () => {
  globalThis.fetch = async () => respuesta(500, { status: 500, message: 'NullPointerException en X' });
  await assert.rejects(request('GET', '/incidentes'), (e) => e.status === 500 && mensajeUsuario(e) === 'Error del servidor. Inténtalo de nuevo.');
});

test('cuerpo de error que no es JSON no rompe', async () => {
  globalThis.fetch = async () => respuesta(502, undefined, { texto: '<html>Bad gateway</html>' });
  await assert.rejects(request('GET', '/incidentes'), (e) => e instanceof ApiError && e.status === 502);
});

test('fallo de red produce NetworkError', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(request('GET', '/incidentes'), (e) => e instanceof NetworkError && !e.timeout && /No se pudo conectar/.test(mensajeUsuario(e)));
});

test('tiempo de espera agotado produce NetworkError con timeout', async () => {
  globalThis.fetch = (_u, { signal }) => new Promise((_, rechazar) => {
    signal.addEventListener('abort', () => rechazar(Object.assign(new Error('abortado'), { name: 'AbortError' })));
  });
  await assert.rejects(request('GET', '/incidentes', { timeoutMs: 20 }), (e) => e instanceof NetworkError && e.timeout === true);
});
