// Simulador del backend para las pruebas E2E: replica el contrato de la API (specs/001).
// Se instala con `await instalarApi(page, opciones)` y devuelve el almacén y utilidades.

const BASE = '**/api/v1/**';

export async function instalarApi(page, opciones = {}) {
  const estado = {
    seq: { categoria: 10, incidente: 100, articulo: 200 },
    categorias: [
      { id: 1, nombre: 'Software', descripcion: 'Fallas de programas' },
      { id: 2, nombre: 'Hardware', descripcion: 'Fallas físicas' },
      { id: 3, nombre: 'Conectividad', descripcion: 'Red e internet' },
      { id: 4, nombre: 'Aplicaciones', descripcion: 'Aplicaciones corporativas' },
    ],
    incidentes: [],
    articulos: [],
    llamadas: [],
    latenciaMs: opciones.latenciaMs ?? 0,
    fallo: opciones.fallo ?? null, // 'red' | 500 | null
    ...opciones.datos,
  };

  const ahora = () => new Date().toISOString();
  const resumen = (id) => {
    const c = estado.categorias.find((x) => x.id === Number(id));
    return c ? { id: c.id, nombre: c.nombre } : null;
  };
  const error = (status, message, errors) => ({ status, json: { timestamp: ahora(), status, error: 'Error', message, path: '/api/v1', ...(errors ? { errors } : {}) } });
  const pagina = (items, params) => {
    const size = Math.min(Number(params.get('size') ?? 20), 100);
    const page = Number(params.get('page') ?? 0);
    const total = items.length;
    return { status: 200, json: { content: items.slice(page * size, page * size + size), page, size, totalElements: total, totalPages: Math.max(Math.ceil(total / size), 1) } };
  };
  const ordenar = (items, params, porDefecto = 'fechaCreacion,desc') => {
    const [prop, dir] = (params.get('sort') ?? porDefecto).split(',');
    return [...items].sort((a, b) => (a[prop] > b[prop] ? 1 : a[prop] < b[prop] ? -1 : 0) * (dir === 'desc' ? -1 : 1));
  };
  const texto = (v) => (v == null ? '' : String(v).trim());

  const TRANS = { ABIERTO: ['EN_PROCESO', 'CERRADO'], EN_PROCESO: ['RESUELTO'], RESUELTO: ['CERRADO', 'EN_PROCESO'], CERRADO: [] };

  function manejar(metodo, ruta, params, cuerpo) {
    let m;
    // ---- categorías ----
    if (ruta === '/categorias' && metodo === 'GET') return pagina(ordenar(estado.categorias, params, 'nombre,asc'), params);
    if (ruta === '/categorias' && metodo === 'POST') {
      const errs = [];
      if (!texto(cuerpo.nombre)) errs.push({ campo: 'nombre', mensaje: 'El nombre es obligatorio' });
      else if (texto(cuerpo.nombre).length > 100) errs.push({ campo: 'nombre', mensaje: 'Máximo 100 caracteres' });
      if (errs.length) return error(400, 'Datos de entrada inválidos', errs);
      if (estado.categorias.some((c) => c.nombre.toLowerCase() === texto(cuerpo.nombre).toLowerCase())) return error(409, `Ya existe una categoría con el nombre '${texto(cuerpo.nombre)}'`);
      const c = { id: ++estado.seq.categoria, nombre: texto(cuerpo.nombre), descripcion: cuerpo.descripcion ?? null };
      estado.categorias.push(c);
      return { status: 201, json: c };
    }
    if ((m = ruta.match(/^\/categorias\/(\d+)$/))) {
      const c = estado.categorias.find((x) => x.id === Number(m[1]));
      if (!c) return error(404, `Categoría no encontrada: ${m[1]}`);
      if (metodo === 'GET') return { status: 200, json: c };
      if (metodo === 'PUT') {
        if (!texto(cuerpo.nombre)) return error(400, 'Datos de entrada inválidos', [{ campo: 'nombre', mensaje: 'El nombre es obligatorio' }]);
        if (estado.categorias.some((x) => x.id !== c.id && x.nombre.toLowerCase() === texto(cuerpo.nombre).toLowerCase())) return error(409, `Ya existe una categoría con el nombre '${texto(cuerpo.nombre)}'`);
        c.nombre = texto(cuerpo.nombre);
        c.descripcion = cuerpo.descripcion ?? null;
        return { status: 200, json: c };
      }
      if (metodo === 'DELETE') {
        if (estado.incidentes.some((i) => i.categoriaId === c.id) || estado.articulos.some((a) => a.categoriaId === c.id)) {
          return error(409, 'La categoría está en uso por incidentes o artículos y no puede eliminarse');
        }
        estado.categorias = estado.categorias.filter((x) => x.id !== c.id);
        return { status: 204 };
      }
    }
    // ---- incidentes ----
    const incJson = (i) => ({ id: i.id, titulo: i.titulo, descripcion: i.descripcion, categoria: resumen(i.categoriaId), prioridad: i.prioridad, estado: i.estado, creadoPor: 1, fechaCreacion: i.fechaCreacion, fechaActualizacion: i.fechaActualizacion, fechaResolucion: i.fechaResolucion ?? null, fechaCierre: i.fechaCierre ?? null, solucion: i.solucion ?? null, origenSolucion: i.origenSolucion ?? null, fuentesSolucion: i.fuentesSolucion ?? [] });
    if (ruta === '/incidentes' && metodo === 'GET') {
      let items = estado.incidentes;
      if (params.get('estado')) items = items.filter((i) => i.estado === params.get('estado'));
      if (params.get('prioridad')) items = items.filter((i) => i.prioridad === params.get('prioridad'));
      if (params.get('categoriaId')) items = items.filter((i) => i.categoriaId === Number(params.get('categoriaId')));
      if (params.get('q')) items = items.filter((i) => i.titulo.toLowerCase().includes(params.get('q').toLowerCase()));
      if (params.get('desde')) items = items.filter((i) => i.fechaCreacion.slice(0, 10) >= params.get('desde'));
      if (params.get('hasta')) items = items.filter((i) => i.fechaCreacion.slice(0, 10) <= params.get('hasta'));
      const p = pagina(ordenar(items, params), params);
      p.json.content = p.json.content.map(incJson);
      return p;
    }
    const validarInc = (c) => {
      const errs = [];
      if (!texto(c.titulo)) errs.push({ campo: 'titulo', mensaje: 'El título es obligatorio' });
      if (!texto(c.descripcion)) errs.push({ campo: 'descripcion', mensaje: 'La descripción es obligatoria' });
      if (!c.categoriaId) errs.push({ campo: 'categoriaId', mensaje: 'La categoría es obligatoria' });
      if (!c.prioridad) errs.push({ campo: 'prioridad', mensaje: 'La prioridad es obligatoria' });
      return errs;
    };
    if (ruta === '/incidentes' && metodo === 'POST') {
      const errs = validarInc(cuerpo);
      if (errs.length) return error(400, 'Datos de entrada inválidos', errs);
      if (!resumen(cuerpo.categoriaId)) return error(404, `Categoría no encontrada: ${cuerpo.categoriaId}`);
      const t = ahora();
      const i = { id: ++estado.seq.incidente, titulo: texto(cuerpo.titulo), descripcion: texto(cuerpo.descripcion), categoriaId: Number(cuerpo.categoriaId), prioridad: cuerpo.prioridad, estado: 'ABIERTO', fechaCreacion: t, fechaActualizacion: t };
      estado.incidentes.push(i);
      return { status: 201, json: incJson(i) };
    }
    if ((m = ruta.match(/^\/incidentes\/(\d+)\/(asistente|solucion-ia)$/)) && metodo === 'POST') {
      const i = estado.incidentes.find((x) => x.id === Number(m[1]));
      if (!i) return error(404, `Incidente no encontrado: ${m[1]}`);
      if (!['ABIERTO', 'EN_PROCESO'].includes(i.estado)) return error(409, 'El incidente no está pendiente');
      if (m[2] === 'asistente') return { status: 200, json: { disponible: true, posibleCausa: 'Configuración DHCP incorrecta', pasos: ['Reconectar a la red', 'Renovar la dirección IP'], fuentes: [{ codigo: 'ART-1001', titulo: 'Problemas de Wi-Fi' }] } };
      Object.assign(i, { estado: 'RESUELTO', fechaResolucion: ahora(), solucion: cuerpo.solucion, origenSolucion: 'IA', fuentesSolucion: cuerpo.fuentes });
      return { status: 200, json: incJson(i) };
    }
    if ((m = ruta.match(/^\/incidentes\/(\d+)(\/estado)?$/))) {
      const i = estado.incidentes.find((x) => x.id === Number(m[1]));
      if (!i) return error(404, `Incidente no encontrado: ${m[1]}`);
      if (metodo === 'GET') return { status: 200, json: incJson(i) };
      if (metodo === 'PUT') {
        if (i.estado === 'CERRADO') return error(409, 'Un incidente CERRADO no puede modificarse');
        const errs = validarInc(cuerpo);
        if (errs.length) return error(400, 'Datos de entrada inválidos', errs);
        Object.assign(i, { titulo: texto(cuerpo.titulo), descripcion: texto(cuerpo.descripcion), categoriaId: Number(cuerpo.categoriaId), prioridad: cuerpo.prioridad, fechaActualizacion: ahora() });
        return { status: 200, json: incJson(i) };
      }
      if (metodo === 'PATCH' && m[2]) {
        if (!TRANS[i.estado].includes(cuerpo.estado)) return error(409, `Transición no permitida: ${i.estado} -> ${cuerpo.estado}`);
        i.estado = cuerpo.estado;
        if (cuerpo.estado === 'RESUELTO') i.fechaResolucion = ahora();
        if (cuerpo.estado === 'EN_PROCESO') Object.assign(i, { fechaResolucion: null, solucion: null, origenSolucion: null, fuentesSolucion: [] });
        if (cuerpo.solucion) Object.assign(i, { solucion: cuerpo.solucion, origenSolucion: 'MANUAL' });
        if (cuerpo.estado === 'CERRADO') i.fechaCierre = ahora();
        i.fechaActualizacion = ahora();
        return { status: 200, json: incJson(i) };
      }
    }
    // ---- artículos ----
    const artJson = (a) => ({ id: a.id, codigo: a.codigo, titulo: a.titulo, categoria: resumen(a.categoriaId), problema: a.problema, sintomas: a.sintomas ?? null, causas: a.causas ?? null, diagnostico: a.diagnostico ?? null, solucion: a.solucion, validacion: a.validacion ?? null, prevencion: a.prevencion ?? null, active: a.active, verified: a.verified, fechaCreacion: a.fechaCreacion, fechaActualizacion: a.fechaActualizacion });
    if (ruta === '/articulos' && metodo === 'GET') {
      let items = estado.articulos;
      if (params.get('categoriaId')) items = items.filter((a) => a.categoriaId === Number(params.get('categoriaId')));
      if (params.get('active')) items = items.filter((a) => String(a.active) === params.get('active'));
      if (params.get('verified')) items = items.filter((a) => String(a.verified) === params.get('verified'));
      if (params.get('q')) items = items.filter((a) => `${a.titulo} ${a.codigo}`.toLowerCase().includes(params.get('q').toLowerCase()));
      const p = pagina(ordenar(items, params), params);
      p.json.content = p.json.content.map(artJson);
      return p;
    }
    const validarArt = (c, creando) => {
      const errs = [];
      if (creando && !texto(c.codigo)) errs.push({ campo: 'codigo', mensaje: 'El código es obligatorio' });
      if (!texto(c.titulo)) errs.push({ campo: 'titulo', mensaje: 'El título es obligatorio' });
      if (!c.categoriaId) errs.push({ campo: 'categoriaId', mensaje: 'La categoría es obligatoria' });
      if (!texto(c.problema)) errs.push({ campo: 'problema', mensaje: 'El problema es obligatorio' });
      if (!texto(c.solucion)) errs.push({ campo: 'solucion', mensaje: 'La solución es obligatoria' });
      return errs;
    };
    if (ruta === '/articulos' && metodo === 'POST') {
      const errs = validarArt(cuerpo, true);
      if (errs.length) return error(400, 'Datos de entrada inválidos', errs);
      const codigo = texto(cuerpo.codigo).toUpperCase();
      if (estado.articulos.some((a) => a.codigo === codigo)) return error(409, `Ya existe un artículo con el código '${codigo}'`);
      if (!resumen(cuerpo.categoriaId)) return error(404, `Categoría no encontrada: ${cuerpo.categoriaId}`);
      const t = ahora();
      const a = { id: ++estado.seq.articulo, codigo, titulo: texto(cuerpo.titulo), categoriaId: Number(cuerpo.categoriaId), problema: cuerpo.problema, sintomas: cuerpo.sintomas || null, causas: cuerpo.causas || null, diagnostico: cuerpo.diagnostico || null, solucion: cuerpo.solucion, validacion: cuerpo.validacion || null, prevencion: cuerpo.prevencion || null, active: true, verified: false, fechaCreacion: t, fechaActualizacion: t };
      estado.articulos.push(a);
      return { status: 201, json: artJson(a) };
    }
    if ((m = ruta.match(/^\/articulos\/(\d+)(?:\/(activar|desactivar))?$/))) {
      const a = estado.articulos.find((x) => x.id === Number(m[1]));
      if (!a) return error(404, `Artículo no encontrado: ${m[1]}`);
      if (metodo === 'GET') return { status: 200, json: artJson(a) };
      if (metodo === 'PUT') {
        const errs = validarArt(cuerpo, false);
        if (errs.length) return error(400, 'Datos de entrada inválidos', errs);
        Object.assign(a, { titulo: texto(cuerpo.titulo), categoriaId: Number(cuerpo.categoriaId), problema: cuerpo.problema, sintomas: cuerpo.sintomas || null, causas: cuerpo.causas || null, diagnostico: cuerpo.diagnostico || null, solucion: cuerpo.solucion, validacion: cuerpo.validacion || null, prevencion: cuerpo.prevencion || null, fechaActualizacion: ahora() });
        if (typeof cuerpo.verified === 'boolean') a.verified = cuerpo.verified;
        return { status: 200, json: artJson(a) };
      }
      if (metodo === 'PATCH' && m[2]) {
        a.active = m[2] === 'activar';
        return { status: 200, json: artJson(a) };
      }
    }
    return error(404, 'Recurso no encontrado');
  }

  await page.route(BASE, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204 });
    estado.llamadas.push({ metodo: req.method(), ruta: url.pathname.replace('/api/v1', ''), query: url.search });
    if (estado.fallo === 'red') return route.abort('failed');
    if (estado.latenciaMs) await new Promise((r) => setTimeout(r, estado.latenciaMs));
    if (typeof estado.fallo === 'number') {
      return route.fulfill({ status: estado.fallo, contentType: 'application/json', body: JSON.stringify({ status: estado.fallo, error: 'Internal Server Error', message: 'Detalle interno secreto', path: url.pathname }) });
    }
    const ruta = url.pathname.replace('/api/v1', '');
    const cuerpo = req.postData() ? JSON.parse(req.postData()) : {};
    const r = manejar(req.method(), ruta, url.searchParams, cuerpo);
    await route.fulfill({ status: r.status, contentType: 'application/json', body: r.json === undefined ? '' : JSON.stringify(r.json), headers: { 'Access-Control-Allow-Origin': '*' } });
  });

  /** Siembra datos directamente en el almacén. */
  estado.sembrarIncidente = (datos = {}) => {
    const t = datos.fechaCreacion ?? ahora();
    const i = { id: ++estado.seq.incidente, titulo: 'Incidente de prueba', descripcion: 'Descripción de prueba', categoriaId: 1, prioridad: 'MEDIA', estado: 'ABIERTO', fechaCreacion: t, fechaActualizacion: t, ...datos };
    estado.incidentes.push(i);
    return i;
  };
  estado.sembrarArticulo = (datos = {}) => {
    const t = ahora();
    const a = { id: ++estado.seq.articulo, codigo: `KB-${estado.seq.articulo}`, titulo: 'Artículo de prueba', categoriaId: 1, problema: 'Problema', solucion: 'Solución', active: true, verified: false, fechaCreacion: t, fechaActualizacion: t, ...datos };
    estado.articulos.push(a);
    return a;
  };
  return estado;
}
