import { limpiar } from './ui/dom.js';

/**
 * Enrutador por hash. Cada vista exporta por defecto `render(ctx)`:
 *   ctx = { app, params, query, setTitulo(t), navegar(ruta) }
 * Las vistas crean su <h1 tabindex="-1"> de forma síncrona; el enrutador le da el foco.
 */
export function crearEnrutador({ rutas, noEncontrada, contenedor }) {
  const compiladas = rutas.map((r) => ({ ...r, ...compilar(r.patron) }));

  function compilar(patron) {
    const nombres = [];
    const regex = new RegExp(`^${patron.replace(/:([A-Za-z]+)/g, (_, n) => (nombres.push(n), '([^/]+)'))}$`);
    return { regex, nombres };
  }

  function leerHash() {
    const crudo = location.hash.replace(/^#/, '') || '/';
    const [ruta, consulta = ''] = crudo.split('?');
    return { ruta: ruta.replace(/(.)\/+$/, '$1'), query: new URLSearchParams(consulta) };
  }

  function buscar(ruta) {
    for (const r of compiladas) {
      const m = r.regex.exec(ruta);
      if (m) {
        const params = Object.fromEntries(r.nombres.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
        return { r, params };
      }
    }
    return null;
  }

  let version = 0;
  let primeraCarga = true; // en la carga inicial no se mueve el foco: el usuario de teclado conserva el enlace de salto

  async function resolver() {
    const actual = ++version;
    const { ruta, query } = leerHash();
    if (ruta === '/') {
      navegar('/incidentes', { reemplazar: true });
      return;
    }
    const coincidencia = buscar(ruta);
    marcarMenu(ruta);
    const moverFoco = !primeraCarga;
    primeraCarga = false;

    const app = document.createElement('div');
    limpiar(contenedor);
    contenedor.appendChild(app);

    const ctx = {
      app,
      params: coincidencia?.params ?? {},
      query,
      navegar,
      setTitulo: (t) => { document.title = `${t} · Soporte TI`; },
    };

    try {
      const modulo = coincidencia ? await coincidencia.r.cargar() : await noEncontrada();
      if (actual !== version) return;
      const promesa = modulo.default(ctx);
      if (moverFoco) enfocarTitulo(app);
      await promesa;
    } catch (e) {
      console.error(e);
    }
  }

  function enfocarTitulo(app) {
    const titulo = app.querySelector('h1');
    if (titulo) {
      titulo.setAttribute('tabindex', '-1');
      titulo.focus({ preventScroll: false });
    } else {
      contenedor.focus();
    }
  }

  function marcarMenu(ruta) {
    const seccion = ruta.split('/')[1];
    document.querySelectorAll('#menu-principal a').forEach((a) => {
      if (a.dataset.seccion === seccion) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function navegar(ruta, { reemplazar = false } = {}) {
    const destino = `#${ruta}`;
    if (reemplazar) {
      history.replaceState(null, '', destino);
      resolver();
    } else if (location.hash === destino) {
      resolver();
    } else {
      location.hash = destino;
    }
  }

  window.addEventListener('hashchange', resolver);
  return { iniciar: resolver, navegar };
}
