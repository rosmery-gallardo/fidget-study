import { pantallaClase, pantallaVocabulario } from './clase.js';
import { guardar, iniciar } from './estado.js';
import { abrir, repasar, unaPregunta } from './leccion.js';
import { inicio, proxima } from './linea.js';
import { ciencia, copia, semana } from './otras.js';
import { pendientes } from './tarjetas.js';
import { alVolver, aplicarAjustes } from './vista.js';

const acciones = {
  principal: () => {
    if (pendientes().length) repasar();
    else if (proxima()) abrir(proxima());
    else copia();
  },
  parada: (p) => abrir(p),
  una: () => { if (!unaPregunta()) pantallaClase(); },
  clase: () => pantallaClase(),
  vocabulario: () => pantallaVocabulario(),
  semana, ciencia, copia: () => copia(),
};

iniciar();
guardar();
aplicarAjustes();
alVolver(() => inicio(acciones));
inicio(acciones, false);
globalThis.speechSynthesis?.getVoices();
navigator.storage?.persist?.().catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && document.querySelector('.casa')) inicio(acciones, false); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
