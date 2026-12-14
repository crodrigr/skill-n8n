// Construcción segura del DOM: solo createElement, textContent y atributos.
// Está prohibido usar innerHTML y similares (lo vigila tests/unit/guardas.test.js).

/**
 * @param {string} etiqueta nombre de la etiqueta HTML
 * @param {object|null} [atributos] class, dataset, on<Evento> (funciones), booleanos y atributos normales
 * @param {...any} hijos nodos, textos, arreglos; null/false/undefined se ignoran
 */
export function h(etiqueta, atributos, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos ?? {})) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (clave === 'class') nodo.className = valor;
    else if (clave === 'dataset') Object.assign(nodo.dataset, valor);
    else if (clave.startsWith('on') && typeof valor === 'function') nodo.addEventListener(clave.slice(2).toLowerCase(), valor);
    else if (valor === true) nodo.setAttribute(clave, '');
    else nodo.setAttribute(clave, String(valor));
  }
  agregar(nodo, hijos);
  return nodo;
}

function agregar(nodo, hijos) {
  for (const hijo of hijos) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    if (Array.isArray(hijo)) agregar(nodo, hijo);
    else if (hijo instanceof Node) nodo.appendChild(hijo);
    else nodo.appendChild(document.createTextNode(String(hijo)));
  }
}

/** Vacía un contenedor. */
export function limpiar(nodo) {
  while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  return nodo;
}

/** Reemplaza el contenido de un contenedor. */
export function reemplazar(nodo, ...hijos) {
  limpiar(nodo);
  agregar(nodo, hijos);
  return nodo;
}
