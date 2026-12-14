import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../../js');

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    return statSync(ruta).isDirectory() ? archivos(ruta) : ruta.endsWith('.js') ? [ruta] : [];
  });
}

const todos = archivos(raiz);
const fuente = (ruta) => readFileSync(ruta, 'utf8');
// Elimina comentarios para no dar falsos positivos con texto explicativo
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

test('hay código que analizar', () => {
  assert.ok(todos.length >= 15, `solo se encontraron ${todos.length} archivos`);
});

test('nunca se usa innerHTML, outerHTML ni insertAdjacentHTML', () => {
  for (const f of todos) {
    assert.doesNotMatch(sinComentarios(fuente(f)), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/, `${relative(raiz, f)} usa HTML dinámico`);
  }
});

test('no hay referencias a servicios que no sean la API del backend', () => {
  for (const f of todos) {
    assert.doesNotMatch(sinComentarios(fuente(f)), /n8n|qdrant|openrouter/i, `${relative(raiz, f)} menciona un servicio prohibido`);
  }
});

test('las URL absolutas solo existen en config.js', () => {
  for (const f of todos.filter((x) => !x.endsWith('config.js'))) {
    assert.doesNotMatch(sinComentarios(fuente(f)), /https?:\/\/(?!www\.w3\.org)/, `${relative(raiz, f)} contiene una URL absoluta`);
  }
});

test('solo client.js llama a fetch', () => {
  for (const f of todos.filter((x) => !x.endsWith(join('api', 'client.js')))) {
    assert.doesNotMatch(sinComentarios(fuente(f)), /\bfetch\s*\(|XMLHttpRequest|WebSocket/, `${relative(raiz, f)} accede a la red directamente`);
  }
});

// Regla de dependencias entre carpetas
const permitido = {
  domain: ['domain', 'config.js'],
  api: ['api', 'domain', 'config.js'],
  ui: ['ui', 'domain', 'config.js'],
  views: ['views', 'ui', 'api', 'domain', 'config.js'],
};

test('respeta la regla de dependencias entre capas', () => {
  for (const f of todos) {
    const rel = relative(raiz, f);
    const capa = rel.split('/')[0];
    if (!permitido[capa]) continue;
    const importes = [...sinComentarios(fuente(f)).matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((m) => m[1]);
    for (const imp of importes) {
      const destino = relative(raiz, resolve(dirname(f), imp));
      const destinoCapa = destino.split('/')[0];
      assert.ok(permitido[capa].includes(destinoCapa) || permitido[capa].includes(destino), `${rel} no puede importar ${destino}`);
    }
  }
});

test('domain no usa el DOM ni la red', () => {
  for (const f of todos.filter((x) => x.includes(`${join('js', 'domain')}`))) {
    assert.doesNotMatch(sinComentarios(fuente(f)), /\b(document|window|location|localStorage|sessionStorage)\b/, `${relative(raiz, f)} usa APIs del navegador`);
  }
});
