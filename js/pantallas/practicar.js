import { ctx } from '../estado.js';
import { pendientesDeRepaso, preguntasConError } from '../temas.js';
import { T } from '../textos.js';
import { botonAccion, cabecera, espacioFinal, nav } from './componentes.js';

export function practicar() {
  const P = T.practicar;
  const repaso = pendientesDeRepaso().length;
  const errores = preguntasConError().length;
  return `<div class="pantalla">${cabecera(P.titulo)}
    <p class="nota">${P.intro}</p>

    <section aria-labelledby="practicar-rapido">
      <h2 class="seccion" id="practicar-rapido">${P.rapido}</h2>
      ${repaso ? botonAccion('repaso', 'accion-repaso', 'repetir', T.inicio.repaso, T.inicio.repasoSub(repaso)) : ''}
      ${errores ? botonAccion('errores', 'accion-errores', 'repetir', T.inicio.errores, T.inicio.erroresSub(errores)) : ''}
      ${botonAccion('una', 'accion-una', 'rayo', T.inicio.una, T.inicio.unaSub)}
      ${botonAccion('abrir-ventanilla', 'accion-ventanilla', 'sello', T.ventanilla.accion, T.ventanilla.accionSub)}
      ${botonAccion('abrir-escuchar', 'accion-escuchar', 'cascos', P.escuchar, P.escucharSub)}
    </section>

    <section aria-labelledby="practicar-examen">
      <h2 class="seccion" id="practicar-examen">${P.examen}</h2>
      ${botonAccion('abrir-simulacro', 'accion-simulacro', 'reloj', T.simulacro.accion, T.simulacro.accionSub)}
      ${ctx.supuestos.length ? botonAccion('prueba-escrita', 'accion-escrita', 'lapiz', T.supuestos.accion, T.supuestos.accionSub) : ''}
    </section>
    ${espacioFinal}
  </div>${nav('practicar')}`;
}
