import { ApiError, mensajeUsuario, NetworkError } from '../domain/errores.js';
import { h, reemplazar } from './dom.js';

/**
 * Formulario con validación previa, bloqueo de doble envío y mapeo de errores del servidor a campos.
 * @param {{campos: Array, validar: (datos:object)=>{campo:string,mensaje:string}[],
 *   enviar: (datos:object)=>Promise<any>, onExito: (resultado:any)=>void,
 *   textoEnviar?: string, hijosExtra?: Node[], cancelar?: {texto:string, href:string}, clase?: string}} def
 */
export function crearFormulario(def) {
  const { campos, validar, enviar, onExito, textoEnviar = 'Guardar', cancelar, clase = 'rejilla-form' } = def;
  const porNombre = Object.fromEntries(campos.map((c) => [c.nombre, c]));
  const resumen = h('div', { class: 'resumen-errores', role: 'alert', hidden: true, tabindex: '-1' });
  const boton = h('button', { type: 'submit', class: 'boton' }, textoEnviar);
  let enviando = false;

  const formulario = h(
    'form',
    { novalidate: true, onSubmit: alEnviar },
    resumen,
    h('div', { class: clase }, campos.map((c) => c.elemento)),
    h('div', { class: 'acciones', style: 'margin-top:1rem' }, boton, cancelar && h('a', { class: 'boton boton--secundario', href: cancelar.href }, cancelar.texto)),
  );

  function leerDatos() {
    return Object.fromEntries(campos.map((c) => [c.nombre, c.valor()]));
  }

  function mostrarErrores(errores, mensajeGeneral) {
    campos.forEach((c) => c.marcarError(''));
    const sinCampo = [];
    const conCampo = [];
    for (const e of errores) {
      const campo = porNombre[e.campo];
      if (campo) {
        campo.marcarError(e.mensaje);
        conCampo.push(e);
      } else {
        sinCampo.push(e);
      }
    }
    const lineas = [...conCampo.map((e) => `${porNombre[e.campo].elemento.querySelector('label')?.firstChild?.textContent ?? e.campo}: ${e.mensaje}`), ...sinCampo.map((e) => e.mensaje)];
    if (mensajeGeneral) lineas.unshift(mensajeGeneral);
    if (lineas.length === 0) {
      resumen.hidden = true;
      reemplazar(resumen);
      return;
    }
    reemplazar(resumen, h('strong', null, 'Revisa el formulario:'), h('ul', null, lineas.map((l) => h('li', null, l))));
    resumen.hidden = false;
    const primero = conCampo[0] && porNombre[conCampo[0].campo];
    if (primero) primero.enfocar();
    else resumen.focus();
  }

  async function alEnviar(evento) {
    evento.preventDefault();
    if (enviando) return;
    const datos = leerDatos();
    const errores = validar(datos);
    if (errores.length > 0) {
      mostrarErrores(errores);
      return;
    }
    mostrarErrores([]);
    enviando = true;
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    try {
      const resultado = await enviar(datos);
      onExito(resultado);
    } catch (e) {
      if (e instanceof ApiError && e.status === 400 && e.errors.length > 0) {
        mostrarErrores(e.errors);
      } else if (e instanceof ApiError && e.status === 409) {
        mostrarErrores(erroresDeConflicto(e), null);
      } else if (e instanceof NetworkError) {
        mostrarErrores([], `${mensajeUsuario(e)} Tus datos se conservaron; puedes intentarlo de nuevo.`);
      } else {
        mostrarErrores([], mensajeUsuario(e));
      }
    } finally {
      enviando = false;
      boton.disabled = false;
      boton.textContent = textoEnviar;
    }
  }

  /** Un conflicto de unicidad se asocia al campo correspondiente si existe; si no, va al resumen. */
  function erroresDeConflicto(e) {
    const texto = `${e.message}`.toLowerCase();
    const candidato = ['codigo', 'nombre'].find((n) => porNombre[n] && texto.includes(n === 'codigo' ? 'código' : 'nombre'));
    return [{ campo: candidato ?? '', mensaje: e.message }];
  }

  return { elemento: formulario, campos: porNombre, mostrarErrores };
}
