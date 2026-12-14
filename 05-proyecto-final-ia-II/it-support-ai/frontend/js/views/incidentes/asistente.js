import { aceptarSolucionIa, consultarAsistente } from '../../api/incidentes.js';
import { ApiError, mensajeUsuario } from '../../domain/errores.js';
import { avisar } from '../../ui/aviso.js';
import { h, reemplazar } from '../../ui/dom.js';
import { mostrarCargando, mostrarError } from '../../ui/estados-vista.js';
import { abrirModal } from '../../ui/modal.js';

const textoSolucion = (s) => s.pasos.map((paso, n) => `${n + 1}. ${paso}`).join('\n');

/**
 * Abre la ventana del asistente. El usuario valida la propuesta antes de que se registre.
 * @param {number|string} id incidente
 * @param {(incidente: object) => void} onResuelto
 * @param {() => void} onDesactualizado el incidente cambió mientras tanto
 */
export function abrirAsistente(id, onResuelto, onDesactualizado) {
  const { cuerpo, cerrar } = abrirModal('Asistente IA');

  async function analizar() {
    mostrarCargando(cuerpo, 'Analizando el incidente…');
    try {
      pintar(await consultarAsistente(id));
    } catch (e) {
      mostrarError(cuerpo, e, analizar);
    }
  }

  function pintar(s) {
    const aviso = h('p', { class: 'aviso aviso--info' }, 'Modo de demostración: la propuesta es simulada, no la genera todavía un modelo de IA.');
    if (!s.disponible) {
      reemplazar(cuerpo, aviso, h('p', { role: 'status' }, 'No se encontraron procedimientos relacionados con este problema. Puedes registrar la solución manualmente al resolver el incidente.'));
      return;
    }
    const aceptar = h('button', { type: 'button', class: 'boton' }, 'Sí, se solucionó');
    const rechazar = h('button', { type: 'button', class: 'boton boton--secundario' }, 'No, continúa el problema');
    aceptar.addEventListener('click', () => registrar(s, [aceptar, rechazar]));
    rechazar.addEventListener('click', () => {
      cerrar();
      avisar('info', 'No se registró ninguna solución. El incidente sigue pendiente.');
    });
    reemplazar(cuerpo, aviso,
      h('h3', null, 'Posible causa'), h('p', null, s.posibleCausa),
      h('h3', null, 'Solución recomendada'), h('ol', null, s.pasos.map((paso) => h('li', null, paso))),
      h('h3', null, 'Fuentes'), h('ul', null, s.fuentes.map((f) => h('li', null, `${f.codigo} – ${f.titulo}`))),
      h('p', null, h('strong', null, 'Prueba los pasos. ¿Se solucionó el incidente?')),
      h('div', { class: 'acciones' }, aceptar, rechazar));
  }

  async function registrar(s, botones) {
    botones.forEach((b) => { b.disabled = true; });
    try {
      const incidente = await aceptarSolucionIa(id, { solucion: textoSolucion(s), fuentes: s.fuentes.map((f) => f.codigo) });
      cerrar();
      onResuelto(incidente);
      avisar('exito', 'Solución registrada. El incidente quedó Resuelto.');
    } catch (e) {
      avisar('error', mensajeUsuario(e));
      if (e instanceof ApiError && e.status === 409) {
        cerrar();
        onDesactualizado();
      } else botones.forEach((b) => { b.disabled = false; });
    }
  }

  analizar();
}
