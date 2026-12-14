import { crearEnrutador } from './router.js';

const rutas = [
  { patron: '/incidentes', cargar: () => import('./views/incidentes/lista.js') },
  { patron: '/incidentes/nuevo', cargar: () => import('./views/incidentes/formulario.js') },
  { patron: '/incidentes/:id', cargar: () => import('./views/incidentes/detalle.js') },
  { patron: '/incidentes/:id/editar', cargar: () => import('./views/incidentes/formulario.js') },
  { patron: '/articulos', cargar: () => import('./views/articulos/lista.js') },
  { patron: '/articulos/nuevo', cargar: () => import('./views/articulos/formulario.js') },
  { patron: '/articulos/:id', cargar: () => import('./views/articulos/detalle.js') },
  { patron: '/articulos/:id/editar', cargar: () => import('./views/articulos/formulario.js') },
  { patron: '/categorias', cargar: () => import('./views/categorias/lista.js') },
  { patron: '/categorias/nueva', cargar: () => import('./views/categorias/formulario.js') },
  { patron: '/categorias/:id/editar', cargar: () => import('./views/categorias/formulario.js') },
];

const enrutador = crearEnrutador({
  rutas,
  noEncontrada: () => import('./views/no-encontrado.js'),
  contenedor: document.getElementById('app'),
});

// "Saltar al contenido": mover el foco sin tocar el hash (que usa el enrutador)
document.querySelector('.saltar').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('app').focus();
});

// Menú plegable en pantallas estrechas
const botonMenu = document.getElementById('menu-boton');
const menu = document.getElementById('menu-principal');
botonMenu.addEventListener('click', () => {
  const abierto = menu.classList.toggle('abierto');
  botonMenu.setAttribute('aria-expanded', String(abierto));
});
menu.addEventListener('click', (e) => {
  if (e.target.closest('a')) {
    menu.classList.remove('abierto');
    botonMenu.setAttribute('aria-expanded', 'false');
  }
});

enrutador.iniciar();
