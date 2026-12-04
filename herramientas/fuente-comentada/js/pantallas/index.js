import { fidget } from '../dibujos.js';
import { T } from '../textos.js';
import { ajustes } from './ajustes.js';
import { caso } from './caso.js';
import { escuchar } from './escuchar.js';
import { fin } from './fin.js';
import { inicio } from './inicio.js';
import { leccion } from './leccion.js';
import { subir } from './subir.js';
import { supuestos } from './supuestos.js';
import { practicar } from './practicar.js';
import { progreso } from './progreso.js';
import { simulacro } from './simulacro.js';
import { temas } from './temas.js';
import { ventanilla } from './ventanilla.js';

// El registro de pantallas. Cada una es una función que devuelve HTML a
// partir de ctx. Para añadir una pantalla nueva: crea su archivo en esta
// carpeta, impórtala aquí y añádela a la lista. render() la encontrará sola.
export const pantallas = {
  cargando: () => `<div class="pantalla celebracion">${fidget(120, 'dormida')}<p>${T.cargando}</p></div>`,
  inicio,
  leccion,
  fin,
  subir,
  ajustes,
  escuchar,
  supuestos,
  caso,
  temas,
  simulacro,
  progreso,
  practicar,
  ventanilla,
};
