import { DEFAULT_PAGE_SIZE } from '../config.js';

const SORT_INCIDENTES = 'fechaCreacion,desc';
const SORT_ARTICULOS = 'fechaCreacion,desc';

function texto(params, clave) {
  const v = params.get(clave);
  return v == null || v.trim() === '' ? undefined : v.trim();
}

function entero(params, clave, porDefecto, minimo = 0) {
  const n = Number.parseInt(params.get(clave), 10);
  return Number.isFinite(n) && n >= minimo ? n : porDefecto;
}

function booleano(params, clave) {
  const v = params.get(clave);
  if (v === 'true') return true;
  if (v === 'false') return false;
  return undefined;
}

function paginacion(params, sortPorDefecto) {
  return {
    page: entero(params, 'page', 0, 0),
    size: entero(params, 'size', DEFAULT_PAGE_SIZE, 1),
    sort: texto(params, 'sort') ?? sortPorDefecto,
  };
}

function aParams(obj, { omitir = {} } = {}) {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(obj)) {
    if (valor === undefined || valor === null || valor === '') continue;
    if (omitir[clave] !== undefined && omitir[clave] === valor) continue;
    params.set(clave, String(valor));
  }
  return params;
}

// ---- Incidentes ----
export function leerFiltroIncidentes(params) {
  return {
    estado: texto(params, 'estado'),
    prioridad: texto(params, 'prioridad'),
    categoriaId: texto(params, 'categoriaId'),
    q: texto(params, 'q'),
    desde: texto(params, 'desde'),
    hasta: texto(params, 'hasta'),
    ...paginacion(params, SORT_INCIDENTES),
  };
}

/** Parámetros para la URL (hash): omite valores por defecto. */
export function paramsUrlIncidentes(filtro) {
  return aParams(filtro, { omitir: { page: 0, size: DEFAULT_PAGE_SIZE, sort: SORT_INCIDENTES } });
}

/** Parámetros para la API: siempre incluye página, tamaño y orden. */
export function paramsApiIncidentes(filtro) {
  return aParams(filtro);
}

// ---- Artículos ----
export function leerFiltroArticulos(params) {
  return {
    categoriaId: texto(params, 'categoriaId'),
    active: booleano(params, 'active'),
    verified: booleano(params, 'verified'),
    q: texto(params, 'q'),
    ...paginacion(params, SORT_ARTICULOS),
  };
}

export function paramsUrlArticulos(filtro) {
  return aParams(filtro, { omitir: { page: 0, size: DEFAULT_PAGE_SIZE, sort: SORT_ARTICULOS } });
}

export function paramsApiArticulos(filtro) {
  return aParams(filtro);
}

// ---- Categorías ----
export function leerPaginacion(params, tamanioPorDefecto = 100) {
  return { page: entero(params, 'page', 0, 0), size: entero(params, 'size', tamanioPorDefecto, 1), sort: texto(params, 'sort') ?? 'nombre,asc' };
}

/** Parámetros de URL de un listado paginado simple (omite los valores por defecto). */
export function paramsUrlPaginacion(p, tamanioPorDefecto = DEFAULT_PAGE_SIZE) {
  return aParams(p, { omitir: { page: 0, size: tamanioPorDefecto, sort: 'nombre,asc' } });
}

export function paramsApiPaginacion(p) {
  return aParams(p);
}

/** Devuelve un mensaje de error si el rango de fechas es inválido; si no, null. */
export function validarRangoFechas(desde, hasta) {
  if (desde && hasta && desde > hasta) {
    return 'La fecha "Desde" no puede ser posterior a "Hasta"';
  }
  return null;
}

/** Cambiar filtros reinicia la paginación a la primera página. */
export function conFiltrosNuevos(filtroActual, cambios) {
  return { ...filtroActual, ...cambios, page: 0 };
}
