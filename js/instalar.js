import { ctx, guardar } from './estado.js';

// El navegador avisa de que la app se puede instalar; guardamos el aviso hasta que toques el botón.
let aviso = null;
let alCambiar = () => {};

const coincide = (consulta) => Boolean(globalThis.matchMedia?.(consulta).matches);
export const estaInstalada = () => coincide('(display-mode: standalone)') || globalThis.navigator?.standalone === true;
export const esMovil = () => /Android|iPhone|iPad/i.test(globalThis.navigator?.userAgent || '');

export const ofrecerEnInicio = () => !estaInstalada() && (Boolean(aviso) || (esMovil() && !ctx.estado.ajustes.instalada));
export const ofrecerEnAjustes = () => !estaInstalada() && (Boolean(aviso) || esMovil());

export function vigilarInstalacion(fn) {
  alCambiar = fn;
  globalThis.addEventListener?.('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; alCambiar(); });
  globalThis.addEventListener?.('appinstalled', () => {
    aviso = null;
    ctx.estado.ajustes.instalada = true;
    guardar();
    alCambiar();
  });
}

// true: el navegador ha abierto su ventana de instalar. false: hay que hacerlo desde el menú.
export async function pedirInstalacion() {
  if (!aviso) return false;
  const e = aviso;
  aviso = null;
  await e.prompt();
  return true;
}
