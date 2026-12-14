// Pantalla: pinta los datos y atiende los botones
import {listarIncidentes, crearIncidente, pedirSolucion, resolverIncidente, preguntar} from './api.js';

const $ = s => document.querySelector(s);

// textContent y no innerHTML: el texto del usuario o de la IA nunca se interpreta como HTML
function crear(etiqueta, texto, clase) {
  const e = document.createElement(etiqueta);
  if (texto) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

// desactiva el botón mientras espera y muestra el error si algo falla
async function ejecutar(boton, tarea) {
  $('#aviso').textContent = '';
  const texto = boton.textContent;
  boton.disabled = true;
  boton.textContent = 'Espera…';
  try { await tarea(); }
  catch (e) { $('#aviso').textContent = e.message; }
  finally { boton.disabled = false; boton.textContent = texto; }
}

function boton(texto, accion) {
  const b = crear('button', texto);
  b.type = 'button';
  b.onclick = () => ejecutar(b, accion);
  return b;
}

function tarjeta(i) {
  const caja = crear('article');
  caja.append(crear('h3', `#${i.id} ${i.titulo}`), crear('p', i.descripcion), crear('b', i.estado));
  if (i.estado === 'RESUELTO') {
    caja.append(crear('div', `Solución (${i.origen}):\n${i.solucion}`, 'ia'));
    return caja;
  }
  const zona = crear('div');
  const resolver = async (solucion, origen) => {
    await resolverIncidente(i.id, solucion, origen);
    await cargar();
  };
  const pedir = boton('🤖 Pedir solución a la IA', async () => {
    const {respuesta} = await pedirSolucion(i.id);
    zona.replaceChildren(crear('div', respuesta, 'ia'),
      boton('Sí, se solucionó', () => resolver(respuesta, 'IA')),
      boton('No, sigue el problema', async () => zona.replaceChildren()));
  });
  const manual = boton('✍️ Resolver a mano', async () => {
    const solucion = prompt('¿Cómo se solucionó?');
    if (solucion && solucion.trim()) await resolver(solucion, 'MANUAL');
  });
  caja.append(crear('br'), pedir, ' ', manual, zona);
  return caja;
}

async function cargar() {
  const incidentes = await listarIncidentes();
  $('#lista').replaceChildren(...incidentes.map(tarjeta));
}

$('#consulta').onsubmit = e => {
  e.preventDefault();
  ejecutar(e.submitter, async () => {
    const {respuesta} = await preguntar(e.target.pregunta.value);
    $('#respuesta').replaceChildren(crear('div', respuesta, 'ia'));
  });
};

$('#nuevo').onsubmit = e => {
  e.preventDefault();
  ejecutar(e.submitter, async () => {
    await crearIncidente(e.target.titulo.value, e.target.descripcion.value);
    e.target.reset();
    await cargar();
  });
};

cargar().catch(e => $('#aviso').textContent = e.message);
