# Guía del código de Fidget Study

Esta guía tiene **todo el código de la app** y explica qué hace cada bloque y **por qué** se escribió así. Los archivos del proyecto no tienen comentarios: las explicaciones están aquí.

## Índice

1. [La idea en una frase](#1-la-idea-en-una-frase)
2. [Cómo está organizado: un módulo para cada cosa](#2-cómo-está-organizado-un-módulo-para-cada-cosa)
3. [El patrón de la app: datos → pantalla](#3-el-patrón-de-la-app-datos--pantalla)
4. [El recorrido de una pregunta](#4-el-recorrido-de-una-pregunta)
5. [Cómo añadir cosas sin tocar todo](#5-cómo-añadir-cosas-sin-tocar-todo)
6. [Decisiones pensadas para el TDAH](#6-decisiones-pensadas-para-el-tdah)
7. [Responsive y accesibilidad](#7-responsive-y-accesibilidad)
8. [Privacidad y seguridad](#8-privacidad-y-seguridad)
9. [Las pruebas](#9-las-pruebas)
10. [El código, archivo por archivo](#10-el-código-archivo-por-archivo)
11. [Cómo buscar fallos](#11-cómo-buscar-fallos)

---

## 1. La idea en una frase

Fidget Study es una **página web estática**, sin servidor (backend) ni base de datos, que el móvil instala como si fuera una app. Todo pasa dentro del navegador: las preguntas se leen de archivos `.json` y el progreso se guarda en el propio móvil.

**¿Por qué no tiene backend?**
- **Privacidad:** no hay ningún servidor que guarde tus respuestas, así que no hay nada que se pueda filtrar ni hackear.
- **Gratis:** GitHub Pages aloja webs estáticas sin coste.
- **Sin internet:** como no depende de un servidor, funciona en el bus.
- **Sin herramientas raras:** HTML, CSS y JavaScript con los módulos del propio navegador (`import`/`export`). No hay nada que compilar.

---

## 2. Cómo está organizado: un módulo para cada cosa

Cada archivo de `js/` hace **una sola cosa** y tiene menos de 200 líneas. Una prueba (`arquitectura.test.js`) avisa si alguno crece demasiado.

```
                         ┌──────────────┐
                         │   app.js     │  arranque: conecta las piezas
                         └──────┬───────┘
              ┌─────────────────┼──────────────────┐
              ▼                 ▼                  ▼
       ┌────────────┐   ┌──────────────┐   ┌──────────────┐
       │ acciones.js│──▶│navegacion.js │──▶│ pantallas/   │  cómo se ve
       │ qué hace   │   │ render() e   │   │ inicio.js …  │
       │ cada botón │   │ ir()         │   └──────┬───────┘
       └─────┬──────┘   └──────────────┘          │ leen
             │ usan                               ▼
             ▼                             ┌──────────────┐
  ┌──────────────────────────────────┐     │ textos.js    │  todas las frases
  │ LÓGICA (sin pantalla, se prueba  │     │ dibujos.js   │  Fidget e iconos
  │ sola con Node)                   │     └──────────────┘
  │ sesion.js  racha.js  temas.js    │
  │ repaso.js  importar.js           │
  │ supuestos.js (prueba escrita)    │
  │ simulacro.js  progreso.js        │
  │ organizacion.js (orden de temas) │
  └────────────────┬─────────────────┘
                   ▼
            ┌──────────────┐      ┌──────────────┐
            │  estado.js   │ ◀─── │  config.js   │  números y ajustes por defecto
            │  ctx: datos  │      └──────────────┘
            └──────────────┘
```

| Capa | Archivos | Regla |
|---|---|---|
| **Configuración** | `config.js`, `textos.js`, `textos-supuestos.js`, `textos-estudio.js` | Solo datos. Cambiar un número o una frase no rompe nada |
| **Datos** | `estado.js` | El único sitio que lee y escribe en el móvil (`localStorage`) |
| **Lógica** | `sesion.js`, `racha.js`, `temas.js`, `repaso.js`, `importar.js`, `importar-supuestos.js`, `supuestos.js`, `organizacion.js`, `simulacro.js`, `progreso.js`, `subir-varios.js`, `utilidades.js`, `lectura.js` | No tocan la pantalla. Por eso se prueban en un segundo con Node |
| **Pantalla** | `pantallas/*.js`, `dibujos.js` | Solo devuelven HTML a partir de los datos. No cambian nada |
| **Conexión** | `acciones.js`, `acciones-supuestos.js`, `acciones-estudio.js`, `navegacion.js`, `accesibilidad.js`, `temporizador.js`, `voz.js`, `app.js` | Unen la pantalla con la lógica |

**Por qué así:** si mañana cambias el diseño, la lógica no se toca; si cambias cómo se calcula la racha, las pantallas no se tocan. Cada cambio queda en uno o dos archivos.

---

## 3. El patrón de la app: datos → pantalla

```
  ctx (estado + vista + sesion)
            │
            ▼
   render() en navegacion.js ── dibuja pantallas[ctx.vista.pantalla]()
            │
            ▼
   tocas un botón con data-accion="nombre"
            │
            ▼
   app.js busca acciones["nombre"] y la ejecuta → cambia ctx → render()
```

| En `ctx` | Qué guarda | ¿Se guarda en el móvil? |
|---|---|---|
| `estado` | Tu progreso y tus ajustes | ✅ Sí (`estado.js` → `localStorage`) |
| `vista` | Qué pantalla se ve y sus datos temporales | ❌ No |
| `sesion` | La ronda de estudio en curso | ❌ No |
| `incluidas`, `unidades` | Los temas de `preguntas/` y los que subes tú | Los tuyos van dentro de `estado` |

**Registros en vez de listas largas de `if`:** las pantallas están en `pantallas/index.js`, los botones en `acciones.js`, los tipos de ronda en `sesion.js` (`COLAS`) y los ajustes en `config.js`. Para añadir algo nuevo, se **añade una entrada**: no hace falta buscar un `switch` y meterse dentro.

---

## 4. El recorrido de una pregunta

1. Tocas el círculo del camino (`data-accion="leccion"`) → `acciones.leccion(0)` → `crearSesion('leccion', 0)` en `sesion.js` prepara las 10 preguntas.
2. `render()` dibuja `pantallas/leccion.js` y el foco va a la pregunta.
3. Tocas una opción → `acciones.responder` → `registrar()` en `sesion.js`:
   - `repaso.js` (ts-fsrs) calcula cuándo debe volver a salir;
   - si fallas, la pregunta entra en errores y se repite al final;
   - se suman los XP y cuenta para la racha de hoy;
   - `estado.js` lo guarda.
4. `render()` muestra el panel, el foco va a su título y `anunciar()` se lo dice al lector de pantalla.
5. **Continuar** → `avanzar()` → la siguiente pregunta o, si era la última, la celebración (`pantallas/fin.js`).

---

## 5. Cómo añadir cosas sin tocar todo

### Un tema de preguntas
1. Sube el `.json` a `preguntas/`.
2. Añade su nombre en `preguntas/indice.json`.

Nada más: la app, el modo sin internet y las pruebas lo encuentran solos.

### Cambiar un número (meta, lecciones, minutos)
Solo `js/config.js`.

### Cambiar una frase
Solo `js/textos.js`. Las pantallas no llevan texto escrito a mano (una prueba lo comprueba).

### Un botón nuevo
1. En la pantalla, pon `<button data-accion="mi-accion">…</button>` con su texto de `textos.js`.
2. En `js/acciones.js`, añade `'mi-accion': () => { … }`.

La prueba "todos los botones tienen su acción" te avisa si te olvidas del paso 2.

### Una pantalla nueva (por ejemplo, "Estadísticas")
1. Crea `js/pantallas/estadisticas.js` con `export function estadisticas() { return `<div class="pantalla">…</div>${nav('estadisticas')}`; }`.
2. Regístrala en `js/pantallas/index.js`.
3. Si va en la barra de abajo, añade `['estadisticas', 'icono']` a `SECCIONES` en `componentes.js` y su nombre en `T.nav`.
4. Ejecuta `npm run preparar` para que también funcione sin internet.

### Un ajuste nuevo
1. Su valor por defecto en `AJUSTES_INICIALES` (`config.js`).
2. Su control en `pantallas/ajustes.js` con `data-ajuste="clave"`. Se guarda solo.
3. Si cambia el aspecto, aplícalo en `aplicarAjustes()` (`accesibilidad.js`) y en el CSS.

### Un tipo de ronda nuevo (por ejemplo, "simulacro")
1. Añade cómo se elige su cola en `COLAS` (`sesion.js`).
2. Su título en `T.leccion.titulo` (`textos.js`).
3. Un botón con `data-accion` y su acción, que llame a `empezar('simulacro')`.

### Un supuesto práctico nuevo
Añádelo a la lista `"supuestos"` de `preguntas/supuestos.json` (o de un archivo nuevo, listado en `indice.json`). Cada apartado necesita entre 3 y 8 pasos con `etiqueta` y `texto`; `porque` es opcional pero muy recomendable para el nivel Ver.

### Un nivel nuevo en la prueba escrita
1. Su nombre en `NIVELES` (`supuestos.js`), en el orden que toque.
2. Su función de dibujo en `pantallas/caso-niveles.js` y su entrada en `NIVEL_PANTALLA`.
3. Sus textos en `textos-supuestos.js` (`niveles` y `nivelesAyuda`).
4. Qué pasa al terminarlo, en `terminarCaso()`.

### Cambiar el orden de prioridad de los bloques
Cambia el orden de `BLOQUES` en `config.js`. La lista de temas, el tema inicial y el progreso se reordenan solos.

### Cambiar el simulacro
El número de preguntas, los minutos, la penalización y la nota de aprobado están en `CONFIG` (`config.js`): `preguntasSimulacro`, `minutosSimulacro`, `penalizacionError`, `notaAprobado`...

### Cambiar los datos guardados
Sube `VERSION_DATOS` en `config.js` y añade la conversión en `normalizar()` (`estado.js`). Así los datos antiguos del móvil se convierten solos y nadie pierde su progreso.

### Un archivo de código nuevo
Ejecuta `npm run preparar`. Si te olvidas, la prueba "archivos-offline.json está al día" te avisa.

---

## 6. Decisiones pensadas para el TDAH

| Qué | Dónde | Por qué |
|---|---|---|
| Lecciones de 10 preguntas | `CONFIG.preguntasPorLeccion`, `leccionesDe()` | Un tema entero agobia; 10 preguntas se sienten abarcables |
| "Solo 1 pregunta" | `COLAS.una` en `sesion.js` | Lo más difícil con TDAH es empezar |
| Espiral que se llena | `temporizador.js` | Ver el tiempo sin leer números ayuda con la ceguera temporal |
| Avisa a los 4 minutos pero no corta | `actualizarAnillo()` | Cortar en pleno hiperfoco frustra |
| Tocar la espiral la hace girar | `girarEspiral()` | Juguete antiestrés |
| Día difícil | `racha.js`, `pantallas/ajustes.js` | Los días malos existen; no se pierde la racha ni se pide explicar por qué |
| "Una más" elige por ti | `siguienteRecomendada()` | Una decisión menos |
| Respuesta al momento con truco | `pantallas/leccion.js` | El refuerzo inmediato mantiene la motivación |
| "Terminar por hoy" igual de grande | `pantallas/fin.js` | Parar es válido |
| Prueba escrita en 4 niveles (ver, ordenar, completar, resolver) | `supuestos.js`, `pantallas/caso-niveles.js` | Ejemplos resueltos que se van desvaneciendo: menos carga para la memoria de trabajo al principio |
| Pasos con nombre corto | `etiqueta` en cada paso | Los nombres de los pasos ayudan a ver la estructura de la solución |
| Ordenar con flechas, no arrastrando | `mover()` | Funciona con teclado, lector de pantalla y poca precisión (WCAG 2.5.7) |
| Vale un esquema en vez de un texto entero | `textos-supuestos.js` | Escribir mucho bloquea; recordar la idea es lo importante |
| Lo que te faltó vuelve al repaso | `terminarCaso()`, `pendientesSupuestos()` | Recordar con corrección y espaciar son las técnicas con más evidencia |
| Simulacro con penalización y opción de dejar en blanco | `simulacro.js` | Practicar la estrategia real del examen: cuándo arriesgar y cuándo no |
| Simulacro corto de 25 preguntas | `CONFIG.preguntasSimulacroCorto` | Cabe en un viaje en bus o en un día difícil |
| «Para repasar primero» | `progreso.js` | Decide por ti qué tema toca, que es lo que más cuesta |
| Criterios del tribunal en Resolver | `pantallas/caso-niveles.js` | 20 de los 50 puntos del supuesto no son técnicos: hay que practicarlos |
| "Siguiente recomendado" intercala casos | `recomendado()` | Mezclar casos ayuda a distinguir cuándo usar cada solución, y es una decisión menos |

La perspectiva de género y el vocabulario están en [LINEAMIENTOS.md](LINEAMIENTOS.md).

---

## 7. Responsive y accesibilidad

El CSS es **móvil primero** y está en `rem`, así que respeta el tamaño de letra del móvil y el de Ajustes.

| Pantalla | Ancho | Qué cambia |
|---|---|---|
| Móvil pequeño | hasta 360 px | Más compacto |
| Móvil | 361-599 px | El diseño base |
| Tablet | desde 600 px | Respuestas en 2 columnas |
| Ordenador | desde 960 px | El inicio en 2 columnas; la lección centrada |

Los temas (claro, oscuro, alto contraste) son **solo variables de CSS**: `accesibilidad.js` pone `data-tema`, `data-contraste`, `data-letra`, `data-espaciado` y `data-movimiento` en `<html>`, y el CSS cambia los colores. Cumple **WCAG 2.2 AA**; la tabla completa, criterio por criterio, está en [LINEAMIENTOS.md](LINEAMIENTOS.md#3-accesibilidad-wcag-22-nivel-aa).

---

## 8. Privacidad y seguridad

| Riesgo | Cómo se evita |
|---|---|
| Que tus datos salgan del móvil | No hay backend. Solo `estado.js` escribe, y lo hace en `localStorage` |
| Que otra web sepa cuándo estudias | La letra va en `fuentes/`. No hay analítica, anuncios ni peticiones a otras webs |
| Código malicioso en un archivo subido (XSS) | Todo texto ajeno pasa por `esc()` |
| Ejecutar texto como código | No hay `eval`, `new Function` ni `document.write` |
| Tu nombre en el repositorio público | El nombre se pone en Ajustes y se guarda solo en el móvil |
| Subir datos personales a GitHub | Una prueba busca DNI, NIE, IBAN, tarjetas, teléfonos, correos, claves y contraseñas |
| Subir tu copia de seguridad | `.gitignore` la bloquea |
| Dependencias con fallos | Solo las pruebas tienen dependencias (Playwright 1.65.1 y axe-core 4.14.0), con 0 vulnerabilidades según `npm audit`. La app no tiene ninguna |

---

## 9. Las pruebas

| Archivo | Qué comprueba | Cuántas | Necesita |
|---|---|---|---|
| `tests/unitarios.test.js` | La lógica: racha, día difícil, importar, XP, errores, repaso espaciado, copias de seguridad y cada archivo de preguntas incluido | 87 | Solo Node.js |
| `tests/seguridad.test.js` | Privacidad, XSS y datos sensibles en el repositorio | 22 | Solo Node.js |
| `tests/lenguaje.test.js` | El vocabulario de LINEAMIENTOS.md y que no haya frases fuera de `textos.js` | 8 | Solo Node.js |
| `tests/supuestos.test.js` | La prueba escrita: formato del archivo, los 4 niveles, desbloqueo, repaso de lo que faltó, intercalado y pantallas | 16 | Solo Node.js |
| `tests/estudio.test.js` | Orden de los temas por prioridad y año, subir varios archivos, simulacro con penalización, progreso por tema y nota estimada del supuesto | 16 | Solo Node.js |
| `tests/arquitectura.test.js` | Que siga siendo escalable: módulos pequeños, botones con su acción, un `h1` por pantalla, lista sin internet al día, sin colores sueltos | 8 | Solo Node.js |
| `tests/e2e/accesibilidad.spec.js` | WCAG 2.2 AA con axe-core en 5 combinaciones, más teclado, foco, lector de pantalla, 44 px, zoom al 200 %, animaciones y forced-colors (también en la prueba escrita, los temas, el progreso y el simulacro) | 31 | Node.js + Playwright |
| `tests/e2e/app.spec.js` | La app completa en un navegador: lección, prueba escrita, simulacro, lista de temas, subir varios archivos, sin internet, responsive | 22 | Node.js + Playwright |

### Cómo ejecutarlas

```bash
npm install                          # solo la primera vez
npx playwright install chromium      # solo la primera vez
npm test                             # lógica, seguridad, lenguaje y arquitectura (1 segundo)
npm run test:e2e                     # accesibilidad y navegador (algo más de un minuto)
npm run test:todo                    # todas
npm start                            # abre la app en http://localhost:4173
npm run preparar                     # actualiza archivos-offline.json
```

En GitHub se ejecutan solas en cada cambio (pestaña **Actions**).

### Cómo se prueban los módulos sin navegador: `tests/entorno.js`

Como la lógica no toca la pantalla, las pruebas la importan directamente con `import`. `entorno.js` solo crea unos pocos objetos falsos (`document`, `localStorage` y `matchMedia`), carga ts-fsrs y ofrece `reiniciar()`, que deja la app como recién abierta antes de cada prueba.

### Código de las pruebas

#### `tests/entorno.js`

```js
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
```

Prepara un "navegador de mentira" mínimo para probar los módulos de la app con Node, sin abrir un navegador. Los módulos solo tocan la pantalla dentro de sus funciones, así que basta con unos pocos objetos falsos.

```js
export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const leerArchivo = (ruta) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8');
```

```js
export function crearAlmacen() {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
    claves: () => [...datos.keys()],
  };
}
const contenedor = { innerHTML: '', querySelector: () => null };
const anuncios = { textContent: '' };
```

ts-fsrs es un script clásico (UMD). Lo ejecutamos como lo haría el navegador: al terminar deja la variable global FSRS.

```js
vm.runInThisContext(leerArchivo('vendor/ts-fsrs.umd.js'), { filename: 'ts-fsrs.umd.js' });
```

```js
globalThis.document = {
  documentElement: { dataset: {} },
  getElementById: (id) => ({ app: contenedor, anuncios }[id] ?? null),
  querySelector: () => null,
  createElement: () => ({ click() {} }),
};
globalThis.window = globalThis;
globalThis.window.scrollTo = () => {};
globalThis.window.innerHeight = 800;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const { ctx, iniciarEstado } = await import('../js/estado.js');
const { procesar } = await import('../js/importar.js');
const { montarUnidades } = await import('../js/temas.js');
const { montarSupuestos } = await import('../js/supuestos.js');
```

Deja la app como recién abierta: progreso vacío y los temas incluidos cargados.

```js
export function reiniciar(almacen = crearAlmacen()) {
  iniciarEstado(almacen);
  ctx.vista = { pantalla: 'inicio' };
  ctx.sesion = null;
  ctx.caso = null;
  const indice = JSON.parse(leerArchivo('preguntas/indice.json'));
  ctx.incluidas = indice.unidades.map((f) => procesar(leerArchivo(`preguntas/${f}`), f).unidad);
  montarUnidades();
  montarSupuestos();
  return { ctx, almacen, contenedor, anuncios, raiz: globalThis.document.documentElement };
}
```

```js
export function archivosDelProyecto(dir = RAIZ, lista = []) {
  for (const nombre of fs.readdirSync(dir)) {
    if (['node_modules', '.git', 'test-results', 'playwright-report'].includes(nombre)) continue;
    const completo = path.join(dir, nombre);
    if (fs.statSync(completo).isDirectory()) archivosDelProyecto(completo, lista);
    else lista.push(path.relative(RAIZ, completo).split(path.sep).join('/'));
  }
  return lista;
}
```

#### `tests/unitarios.test.js`

```js
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { leerArchivo, reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx, diaDeHoy, iniciarEstado, normalizar, restaurar } from '../js/estado.js';
import { LETRAS, procesar } from '../js/importar.js';
import { calcularRacha, metaHoy } from '../js/racha.js';
import { avanzar, crearSesion, preguntaActual, registrar, siguienteRecomendada } from '../js/sesion.js';
import { aprendido, leccionesDe } from '../js/temas.js';
import { DIA_MS, esc, fecha, plural } from '../js/utilidades.js';
```

```js
describe('Utilidades', () => {
  test('esc() convierte los caracteres peligrosos de HTML', () => {
    assert.equal(esc(`<b>"Hola" & 'adiós'</b>`), '&lt;b&gt;&quot;Hola&quot; &amp; &#39;adiós&#39;&lt;/b&gt;');
    assert.equal(esc(null), '');
  });
  test('fecha() usa la fecha local (a las 00:30 ya es el día nuevo)', () => {
    assert.equal(fecha(new Date(2027, 0, 5, 0, 30)), '2027-01-05');
  });
  test('plural() elige singular o plural', () => {
    assert.equal(plural(1, 'día', 'días'), '1 día');
    assert.equal(plural(3, 'día', 'días'), '3 días');
  });
});
```

```js
describe('Racha, protector y día difícil', () => {
  const conDias = (dias, preguntas = 10) => {
    reiniciar();
    dias.forEach((n) => { ctx.estado.dias[fecha(new Date(Date.now() - n * DIA_MS))] = { preguntas, xp: 0 }; });
    return calcularRacha();
  };
  test('tres días seguidos con hoy incluido', () => assert.deepEqual(conDias([0, 1, 2]).dias, 3));
  test('hoy aún no cuenta, pero ayer sí: la racha sigue viva', () => {
    const r = conDias([1, 2]);
    assert.equal(r.dias, 2);
    assert.equal(r.hoyCumplido, false);
  });
  test('un día suelto sin estudiar lo salva el protector', () => assert.equal(conDias([0, 2, 3]).dias, 3));
  test('por la mañana también cuenta el primer día del historial', () => {
    reiniciar();
    const manana = new Date(2027, 0, 10, 8, 0);
    [0, 1, 2].forEach((n) => { ctx.estado.dias[fecha(new Date(2027, 0, 10 - n, 20))] = { preguntas: 10, xp: 0 }; });
    assert.equal(calcularRacha(manana).dias, 3);
  });
  test('sin estudiar desde hace días: racha a cero', () => assert.equal(conDias([10]).dias, 0));
  test('con menos del mínimo de preguntas el día no cuenta', () => assert.equal(conDias([0], 9).dias, 0));
  test('en un día difícil la meta baja y bastan 5 preguntas', () => {
    reiniciar();
    const dia = diaDeHoy();
    dia.dificil = true;
    dia.preguntas = CONFIG.minimoDiaDificil;
    assert.equal(metaHoy(), CONFIG.metaXPDiaDificil);
    assert.equal(calcularRacha().hoyCumplido, true);
  });
});
```

```js
describe('Importar archivos de preguntas', () => {
  const valido = { meta: { nombre: 'Prueba' }, preguntas: [{ id: 'p1', tipo: 'test', pregunta: '¿2+2?', opciones: ['3', '4'], correcta: 'B' }] };
  test('acepta un archivo correcto y convierte la letra en posición', () => {
    const r = procesar(JSON.stringify(valido));
    assert.equal(r.errores, undefined);
    assert.equal(r.unidad.preguntas[0].correcta, 1);
  });
  test('explica una coma de más con su número de línea', () => {
    assert.match(procesar('{\n"meta": {"nombre": "x"},\n"preguntas": [1,]\n}').errores[0], /coma de más en la línea 3/);
  });
  test('avisa de las comillas curvas copiadas de Word', () => assert.match(procesar('{“meta”: 1}').errores[0], /comillas/));
  test('quita la marca invisible BOM del principio', () => assert.equal(procesar('﻿' + JSON.stringify(valido)).errores, undefined));
  test('detecta una respuesta correcta que no existe', () => {
    const malo = structuredClone(valido);
    malo.preguntas[0].correcta = 'D';
    assert.match(procesar(JSON.stringify(malo)).errores.join(' '), /"correcta" debe ser una letra/);
  });
  test('detecta ids repetidos y preguntas sin texto', () => {
    const malo = structuredClone(valido);
    malo.preguntas.push({ id: 'p1', tipo: 'tarjeta', respuesta: 'x' });
    const errores = procesar(JSON.stringify(malo)).errores.join(' ');
    assert.match(errores, /repetido/);
    assert.match(errores, /falta el texto/);
  });
  test('una tarjeta sin respuesta da error', () => {
    assert.match(procesar(JSON.stringify({ meta: { nombre: 'T' }, preguntas: [{ tipo: 'tarjeta', pregunta: '¿?' }] })).errores[0], /necesita "respuesta"/);
  });
  test('lee CSV de Excel con test y tarjetas', () => {
    const r = procesar('pregunta;A;B;C;D;correcta;explicacion;truco\n¿2+2?;3;4;5;6;B;Suma;\n¿Capital?;;;;;;Madrid;\n', 'mates.csv');
    assert.equal(r.unidad.meta.nombre, 'mates');
    assert.equal(r.unidad.preguntas[0].correcta, 1);
    assert.equal(r.unidad.preguntas[1].respuesta, 'Madrid');
  });
  test('acepta el formato en inglés de mamrehn/flashcards', () => {
    const r = procesar(JSON.stringify({ meta: { nombre: 'Deck' }, cards: [{ question: 'Q', options: ['a', 'b'], correct: 0 }] }));
    assert.equal(r.unidad.preguntas[0].correcta, 0);
  });
});
```

```js
describe('Lecciones, XP y errores', () => {
  test('acertar suma 10 XP y cuenta para hoy', () => {
    reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), true);
    assert.deepEqual([ctx.estado.xp, diaDeHoy().preguntas, ctx.estado.errores.length], [10, 1, 0]);
  });
  test('fallar guarda el error y repite la pregunta al final de la lección', () => {
    reiniciar();
    crearSesion('leccion', 0);
    const q = preguntaActual();
    registrar(q, false);
    assert.deepEqual(ctx.estado.errores, [q.id]);
    assert.equal(ctx.sesion.cola.length, 11);
    assert.equal(ctx.sesion.cola.at(-1).q.id, q.id);
  });
  test('acertar después una pregunta fallada la quita de errores', () => {
    reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), false);
    registrar(preguntaActual(), true);
    assert.equal(ctx.estado.errores.length, 0);
  });
  test('el repaso espaciado programa la pregunta para más adelante', () => {
    reiniciar();
    crearSesion('leccion', 0);
    const q = preguntaActual();
    registrar(q, true);
    assert.ok(new Date(ctx.estado.tarjetas[q.id].due).getTime() > Date.now());
  });
  test('terminar una lección la marca como hecha, suma el bonus y cuenta en "aprendido"', () => {
    reiniciar();
    crearSesion('leccion', 0);
    let resumen = null;
    while (!resumen) { registrar(preguntaActual(), true); resumen = avanzar(); }
    assert.deepEqual(ctx.estado.hechas[ctx.unidades[0].id], [0]);
    assert.equal(ctx.estado.xp, 110);
    assert.equal(resumen.aciertos, 10);
    assert.equal(aprendido(ctx.unidades[0]), 40);
    assert.deepEqual(siguienteRecomendada('leccion'), ['leccion', 1]);
  });
  test('"Practicar errores" no empieza si no hay errores', () => {
    reiniciar();
    assert.equal(crearSesion('errores'), false);
  });
  test('el progreso se guarda y se recupera al volver a abrir la app', () => {
    const { almacen } = reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), true);
    iniciarEstado(almacen);
    assert.equal(ctx.estado.xp, 10);
  });
  test('una copia antigua sin ajustes se convierte al formato actual', () => {
    reiniciar();
    restaurar({ tarjetas: {}, xp: 30 });
    assert.equal(ctx.estado.xp, 30);
    assert.equal(ctx.estado.ajustes.letra, 'normal');
    assert.equal(normalizar(null).version, 2);
    assert.throws(() => restaurar({ hola: 1 }));
  });
  test('el tamaño de las lecciones sale de CONFIG', () => {
    reiniciar();
    assert.deepEqual(leccionesDe(ctx.unidades[0]).map((l) => l.length), [10, 10, 5]);
  });
});
```

```js
describe('Preguntas incluidas en la app', () => {
  const indice = JSON.parse(leerArchivo('preguntas/indice.json'));
  const vistos = new Set();
  for (const archivo of indice.unidades) {
    test(`${archivo} es válido y no repite ids`, () => {
      const r = procesar(leerArchivo(`preguntas/${archivo}`), archivo);
      assert.equal(r.errores, undefined, (r.errores || []).join('\n'));
      for (const q of r.unidad.preguntas) {
        assert.ok(!vistos.has(q.id), `id repetido entre temas: ${q.id}`);
        vistos.add(q.id);
        if (q.tipo === 'test') {
          assert.equal(new Set(q.opciones).size, q.opciones.length, `${q.id}: opciones repetidas`);
          assert.ok(q.explicacion, `${q.id}: falta la explicación`);
          assert.ok(q.correcta < LETRAS.length);
        }
      }
    });
  }
});
```

#### `tests/seguridad.test.js`

```js
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { archivosDelProyecto, leerArchivo, reiniciar } from './entorno.js';
import { ctx, guardar } from '../js/estado.js';
import { procesar } from '../js/importar.js';
import { pantallas } from '../js/pantallas/index.js';
import { crearSesion, preguntaActual, registrar } from '../js/sesion.js';
import { montarUnidades } from '../js/temas.js';
const CODIGO_APP = ['index.html', 'estilos.css', 'sw.js', 'manifest.json', ...archivosDelProyecto().filter((f) => f.startsWith('js/'))];
const TEXTO = /\.(js|json|html|css|md|txt|csv|yml|yaml)$/i;
const IGNORAR = (f) => f.startsWith('vendor/') || f.startsWith('fuentes/') || f.startsWith('tests/') || f === 'package-lock.json';
```

```js
describe('Tus datos no salen del móvil', () => {
  test('el código de la app no contiene direcciones de otras webs', () => {
    for (const archivo of CODIGO_APP) {
      // La vista previa para redes (og:) necesita la dirección completa de la imagen de la propia app.
      const codigo = leerArchivo(archivo).replace(/<meta property="og:(url|image)" content="https:\/\/rosmery-gallardo\.github\.io\/fidget-study\/[^"]*">/g, '');
      const enlaces = codigo.match(/(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
      assert.deepEqual(enlaces, [], `${archivo} apunta a: ${enlaces.join(', ')}`);
    }
  });

  test('las únicas peticiones de red son a archivos propios', () => {
    for (const archivo of CODIGO_APP.filter((f) => f.endsWith('.js'))) {
      for (const [, destino] of leerArchivo(archivo).matchAll(/fetch\(\s*([^)]+)\)/g)) {
        assert.doesNotMatch(destino, /https?:|\/\//, `${archivo}: fetch(${destino})`);
      }
      assert.doesNotMatch(leerArchivo(archivo), /XMLHttpRequest|sendBeacon|new WebSocket|navigator\.geolocation/, archivo);
    }
  });

  test('no hay formas de ejecutar texto como código (eval, new Function, document.write)', () => {
    for (const archivo of CODIGO_APP.filter((f) => f.endsWith('.js'))) {
      assert.doesNotMatch(leerArchivo(archivo), /\beval\s*\(|new Function\s*\(|document\.write\s*\(/, archivo);
    }
  });

  test('el service worker no guarda archivos de otras webs', () => {
    assert.match(leerArchivo('sw.js'), /origin !== self\.location\.origin/);
  });

  test('la app solo usa una clave de almacenamiento en el móvil', () => {
    const { almacen } = reiniciar();
    crearSesion('leccion', 0);
    registrar(preguntaActual(), true);
    assert.deepEqual(almacen.claves(), ['fidget-study-v1']);
  });

  test('tu nombre no está escrito en el código: se guarda solo en el móvil', () => {
    assert.doesNotMatch(leerArchivo('js/config.js'), /nombre:\s*'[^']+'/);
  });

  test('la copia de seguridad solo guarda tu progreso y tus ajustes', () => {
    reiniciar();
    assert.deepEqual(Object.keys(ctx.estado).sort(), ['ajustes', 'comodines', 'dias', 'errores', 'hechas', 'hitos', 'importadas', 'lecciones', 'simulacros', 'supuestos', 'tarjetas', 'unidadActiva', 'version', 'xp']);
  });
});
```

```js
describe('Protección contra contenido malicioso (XSS)', () => {
  const ataque = '<img src=x onerror="robar()"><script>robar()</script>';

  test('una pregunta importada con HTML se muestra como texto en todas las pantallas', () => {
    reiniciar();
    const r = procesar(JSON.stringify({
      meta: { nombre: ataque, bloque: ataque },
      preguntas: [{ id: 'x1', tipo: 'test', pregunta: ataque, opciones: [ataque, 'b'], correcta: 'A', explicacion: ataque, truco: ataque }],
    }), 'malo.json');
    ctx.estado.importadas.push(r.unidad);
    ctx.estado.unidadActiva = r.unidad.id;
    ctx.estado.ajustes.nombre = ataque;
    montarUnidades();
    guardar();
    const html = [pantallas.inicio(), pantallas.subir(), pantallas.ajustes()];
    crearSesion('leccion', 0);
    html.push(pantallas.leccion());
    registrar(preguntaActual(), true, 0);
    html.push(pantallas.leccion());
    for (const h of html) {
      assert.doesNotMatch(h, /<img src=x|<script>/);
    }
    assert.match(html.at(-1), /&lt;img src=x/);
  });

  test('el nombre del archivo y los mensajes también se escapan', () => {
    reiniciar();
    ctx.vista = { pantalla: 'subir', importacion: { errores: ['<b>x</b>'], archivo: '<b>x</b>' }, mensaje: '<i>y</i>' };
    assert.doesNotMatch(pantallas.subir(), /<i>y<\/i>|<b>x<\/b>/);
  });
});
```

```js
function luhn(texto) {
  const d = texto.replace(/\D/g, '').split('').reverse().map(Number);
  return d.reduce((s, n, i) => s + (i % 2 ? (n * 2 > 9 ? n * 2 - 9 : n * 2) : n), 0) % 10 === 0;
}
```

```js
describe('No se cuelan datos sensibles en el repositorio', () => {
  const archivos = archivosDelProyecto().filter((f) => TEXTO.test(f) && !IGNORAR(f));
  const patrones = [
    ['DNI', /\b\d{8}[- ]?[A-HJ-NP-TV-Z]\b/],
    ['NIE', /\b[XYZ]\d{7}[A-HJ-NP-TV-Z]\b/],
    ['IBAN o cuenta bancaria', /\bES\d{2}[ ]?\d{4}[ ]?\d{4}[ ]?\d{2}[ ]?\d{10}\b/],
    ['tarjeta de crédito', /\b\d{4}([ -]?)\d{4}\1\d{4}\1\d{4}\b/, luhn],
    ['teléfono', /(\+34[ ]?)?\b[67]\d{2}[ ]?\d{3}[ ]?\d{3}\b/],
    ['correo electrónico', /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i],
    ['clave de API o token', /\b(AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|ghp_[0-9A-Za-z]{36}|github_pat_\w{20,}|sk-[A-Za-z0-9_-]{20,}|xox[bp]-[\w-]{10,})\b/],
    ['clave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
    ['contraseña escrita', /\b(password|contraseña|passwd)\s*[:=]\s*['"][^'"]{3,}/i],
  ];

  test('hay archivos que revisar', () => assert.ok(archivos.length >= 15));

  for (const [nombre, patron, confirmar] of patrones) {
    test(`ningún archivo contiene: ${nombre}`, () => {
      for (const archivo of archivos) {
        const global = new RegExp(patron.source, patron.flags + 'g');
        const hallados = [...leerArchivo(archivo).matchAll(global)].map((m) => m[0]).filter((t) => !confirmar || confirmar(t));
        assert.deepEqual(hallados, [], `${archivo} parece contener ${nombre}: "${hallados[0]}"`);
      }
    });
  }

  test('no hay copias de seguridad de tu progreso en el repositorio', () => {
    assert.deepEqual(archivosDelProyecto().filter((f) => /fidget-study-copia-.*\.json$/.test(f) || /(^|\/)\.env/.test(f)), []);
  });

  test('.gitignore impide subir copias de seguridad y claves', () => {
    const ignorar = leerArchivo('.gitignore');
    for (const regla of ['fidget-study-copia-*.json', 'node_modules/', '.env']) assert.ok(ignorar.includes(regla), regla);
  });

  test('las preguntas públicas no copian exámenes del INAP', () => {
    for (const archivo of archivosDelProyecto().filter((f) => f.startsWith('preguntas/'))) {
      assert.doesNotMatch(leerArchivo(archivo), /No se permite la reproducción|COMISIÓN PERMANENTE DE SELECCIÓN|CUESTIONARIO \d+\/GSI/i, archivo);
    }
  });
});
```

#### `tests/lenguaje.test.js`

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { leerArchivo } from './entorno.js';
```

Comprueba que los textos siguen los lineamientos de LINEAMIENTOS.md. Cada regla dice qué evitar, por qué y qué usar en su lugar: si una prueba falla, el mensaje te dice cómo arreglarlo.

```js
const REGLAS = {
  'masculino genérico para la persona': [
    /\b(usuari[oa]s?|bienvenid[oa]s|todos los usuarios|el opositor|los opositores|los alumnos|los estudiantes)\b/i,
    'Habla de tú o usa términos neutros: "tú", "quien estudia", "las personas que opositan", "te damos la bienvenida".',
  ],
  'adjetivo que da por hecho tu género': [
    /\b(cansad[oa]|preparad[oa]|segur[oa]|list[oa]|motivad[oa]|concentrad[oa]|agotad[oa]|nervios[oa]|bienvenid[oa])\s*[?!.,]/i,
    'Reformula sin adjetivo: "¿Empezamos?" en vez de "¿Lista?", "Toca otra vez para quitarlo" en vez de "¿Seguro?".',
  ],
  'trato infantil o paternalista': [
    /\b(chic[oa]s?|nena|cariño|guap[oa]|campeon[a]?|mi niña|bonita)\b/i,
    'Trata a la persona como adulta: sin diminutivos ni apodos.',
  ],
  'condescendencia (da por hecho que es fácil)': [
    /\b(fácil|facilísimo|simplemente|obviamente|solo tienes que|cualquiera puede|es muy sencillo)\b/i,
    'Explica el paso sin juzgar lo difícil que es: lo que es fácil para unas personas no lo es para otras.',
  ],
  'lenguaje capacitista': [
    /\b(loc[oa]s?|locura|tont[oa]s?|subnormal|retrasad[oa]|cojo|sufre de|padece)\b/i,
    'Evita usar discapacidades como insulto o metáfora. "Tiene TDAH", no "sufre de TDAH".',
  ],
  'culpa o castigo': [
    /\b(deberías|has fracasado|fracaso|perdiste tu racha|has perdido|vag[oa]|excusas?|no te esfuerzas)\b/i,
    'Fallar es parte de aprender: describe lo que pasa y el siguiente paso, sin reproches.',
  ],
};
```

Solo las frases (lo que va entre comillas o acentos graves), no el código.

```js
const frases = (codigo) => [...codigo.matchAll(/'([^'\n]*)'|`([^`]*)`|"([^"\n]*)"/g)].map((m) => m[1] ?? m[2] ?? m[3]);
```

```js
const archivosDeTexto = [
  'js/textos.js', 'js/textos-supuestos.js', 'js/importar.js', 'js/importar-supuestos.js',
  ...fs.readdirSync(new URL('../js/pantallas/', import.meta.url)).map((f) => `js/pantallas/${f}`),
];
```

```js
describe('Lenguaje inclusivo en la interfaz', () => {
  for (const [nombre, [patron, consejo]] of Object.entries(REGLAS)) {
    test(`sin ${nombre}`, () => {
      for (const archivo of archivosDeTexto) {
        for (const frase of frases(leerArchivo(archivo))) {
          assert.doesNotMatch(frase, patron, `${archivo}: «${frase}». ${consejo}`);
        }
      }
    });
  }

  test('el README y las explicaciones de las preguntas tampoco usan lenguaje capacitista, condescendiente ni de culpa', () => {
    const textos = [['README.md', leerArchivo('README.md')]];
    for (const f of JSON.parse(leerArchivo('preguntas/indice.json')).unidades) {
      const { preguntas = [], supuestos = [] } = JSON.parse(leerArchivo(`preguntas/${f}`));
      textos.push([f, preguntas.map((q) => `${q.explicacion || ''} ${q.truco || ''}`).join('\n')]);
      textos.push([f, supuestos.flatMap((sp) => [sp.enunciado, ...sp.apartados.flatMap((a) => [a.pregunta, ...a.pasos.map((x) => `${x.texto} ${x.porque}`)])]).join('\n')]);
    }
    for (const [archivo, texto] of textos) {
      for (const regla of ['condescendencia (da por hecho que es fácil)', 'lenguaje capacitista', 'culpa o castigo', 'trato infantil o paternalista']) {
        const [patron, consejo] = REGLAS[regla];
        const m = texto.match(patron);
        assert.equal(m, null, `${archivo}: «${m?.[0]}» (${regla}). ${consejo}`);
      }
    }
  });

  test('las pantallas no tienen frases escritas a mano: todas vienen de textos.js', () => {
    for (const archivo of archivosDeTexto.filter((f) => f.startsWith('js/pantallas/'))) {
      const sueltas = [...leerArchivo(archivo).matchAll(/>([^<>${}`'"();=]*[A-Za-zÁÉÍÓÚáéíóúñ]{3,}[^<>${}`'"();=]*)</g)]
        .map((m) => m[1].trim()).filter((t) => t && !/^(XP|min)$/.test(t));
      assert.deepEqual(sueltas, [], `${archivo} tiene texto fuera de textos.js`);
    }
  });
});
```

#### `tests/arquitectura.test.js`

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { archivosDelProyecto, leerArchivo, reiniciar } from './entorno.js';
import { listaOffline } from '../scripts/lista-offline.js';
import { acciones } from '../js/acciones.js';
import { ctx } from '../js/estado.js';
import { pantallas } from '../js/pantallas/index.js';
import { crearSesion } from '../js/sesion.js';
import { crearCaso } from '../js/supuestos.js';
```

Pruebas que vigilan que el proyecto siga siendo fácil de cambiar: que cada pieza esté conectada y que nada se quede descolgado.

```js
const modulos = archivosDelProyecto().filter((f) => f.startsWith('js/') && f.endsWith('.js'));
```

```js
describe('Arquitectura escalable', () => {
  test('cada módulo es pequeño (menos de 200 líneas): si crece, toca dividirlo', () => {
    for (const m of modulos) {
      const lineas = leerArchivo(m).split('\n').length;
      assert.ok(lineas < 200, `${m} tiene ${lineas} líneas`);
    }
  });

  test('todos los botones de las pantallas tienen su acción en acciones.js', () => {
    const sinComentarios = (t) => t.replace(/^\s*\/\/.*$/gm, '');
    const usadas = new Set(modulos.flatMap((m) => [...sinComentarios(leerArchivo(m)).matchAll(/data-accion="([a-z-]+)"/g)].map((x) => x[1])));
    for (const accion of usadas) assert.ok(acciones[accion], `Falta la acción "${accion}" en js/acciones.js`);
  });

  test('todas las pantallas del registro se dibujan sin errores', () => {
    reiniciar();
    for (const nombre of Object.keys(pantallas).filter((p) => !['leccion', 'fin', 'caso'].includes(p))) {
      ctx.vista = { pantalla: nombre };
      assert.ok(pantallas[nombre]().length > 50, nombre);
    }
    crearSesion('leccion', 0);
    assert.match(pantallas.leccion(), /class="pregunta"/);
    ctx.vista = { pantalla: 'fin', resumen: { tipo: 'leccion', xp: 10, aciertos: 1, total: 1, segundos: 60 } };
    assert.match(pantallas.fin(), /celebracion/);
    for (const nivel of ['ver', 'ordenar', 'completar', 'resolver']) {
      assert.ok(crearCaso('sp-ayudas/a', nivel));
      ctx.vista = { pantalla: 'caso' };
      assert.equal((pantallas.caso().match(/<h1[\s>]/g) || []).length, 1, nivel);
    }
  });

  test('cada pantalla tiene un único título h1 (para orientarse con lector de pantalla)', () => {
    reiniciar();
    for (const nombre of ['inicio', 'subir', 'ajustes', 'escuchar', 'supuestos']) {
      ctx.vista = { pantalla: nombre };
      assert.equal((pantallas[nombre]().match(/<h1[\s>]/g) || []).length, 1, nombre);
    }
  });

  test('archivos-offline.json está al día (si falla: npm run preparar)', () => {
    assert.deepEqual(JSON.parse(leerArchivo('archivos-offline.json')), listaOffline());
  });

  test('cada archivo de preguntas/ está en indice.json y al revés', () => {
    const listados = JSON.parse(leerArchivo('preguntas/indice.json')).unidades.sort();
    const reales = fs.readdirSync(new URL('../preguntas/', import.meta.url)).filter((f) => f.endsWith('.json') && f !== 'indice.json').sort();
    assert.deepEqual(listados, reales);
  });

  test('los módulos solo tocan la pantalla dentro de funciones (se pueden importar sin navegador)', () => {
    assert.ok(Object.keys(acciones).length > 10);
  });

  test('ningún color está escrito a mano fuera de las variables del CSS', () => {
    const css = leerArchivo('estilos.css').replace(/:root[^{]*\{[^}]*\}/g, '').replace(/@media \(prefers-contrast[^]*?\n\}/, '');
    const sueltos = (css.match(/#[0-9a-f]{3,6}\b/gi) || []).filter((c) => !['#0E5E3E', '#8E1B2E'].includes(c.toUpperCase()));
    assert.deepEqual(sueltos, []);
  });
});
```

#### `tests/supuestos.test.js`

```js
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { leerArchivo, reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx } from '../js/estado.js';
import { procesar } from '../js/importar.js';
import {
  NIVELES, NOTA, comprobarOrden, crearCaso, mover, nivelSiguiente, ocultosPara,
  pendientesSupuestos, progresoDe, recomendado, terminarCaso, todosLosApartados,
} from '../js/supuestos.js';
import { pantallas } from '../js/pantallas/index.js';
```

Pruebas de la prueba escrita: el formato del archivo, los 4 niveles y sus pantallas. K es el apartado A del supuesto de ejemplo.

```js
const K = 'sp-ayudas/a';
const ordenar = () => { ctx.caso.orden.sort((a, b) => a - b); };
const marcarTodo = (nota) => { for (const i of ctx.caso.ap.pasos.keys()) ctx.caso.evaluacion[i] = nota; };
```

Que el archivo de ejemplo se lea y que los errores se expliquen.

```js
describe('Supuestos: formato del archivo', () => {
  test('el archivo de ejemplo se lee sin errores y no se mezcla con los temas de test', () => {
    const r = procesar(leerArchivo('preguntas/supuestos.json'), 'supuestos.json');
    assert.equal(r.errores, undefined);
    assert.equal(r.unidad.supuestos.length, 2);
    reiniciar();
    assert.ok(ctx.unidades.every((u) => u.preguntas.length > 0));
    assert.equal(todosLosApartados().length, 5);
  });

  test('explica en lenguaje claro lo que falta', () => {
    const malo = { meta: { nombre: 'x' }, supuestos: [{ id: 's', apartados: [{ pregunta: '¿?', pasos: [{ etiqueta: 'a', texto: 't' }] }] }] };
    const r = procesar(JSON.stringify(malo), 'x.json');
    assert.ok(r.errores.some((e) => e.includes('"titulo"')));
    assert.ok(r.errores.some((e) => e.includes('"enunciado"')));
    assert.ok(r.errores.some((e) => e.includes('entre 3 y 8 "pasos"')));
  });

  test('ids repetidos de supuestos se detectan', () => {
    const paso = { etiqueta: 'e', texto: 't' };
    const sp = { id: 'x', titulo: 't', enunciado: 'e', apartados: [{ pregunta: 'p', pasos: [paso, paso, paso] }] };
    const r = procesar(JSON.stringify({ meta: { nombre: 'n' }, supuestos: [sp, sp] }), 'n.json');
    assert.ok(r.errores.some((e) => e.includes('repetido')));
  });
});
```

Que cada nivel se desbloquee solo cuando toca y que lo pendiente vuelva.

```js
describe('Supuestos: los 4 niveles', () => {
  test('se empieza en Ver y los niveles se desbloquean en orden', () => {
    reiniciar();
    assert.equal(nivelSiguiente(K), 0);
    crearCaso(K);
    assert.equal(ctx.caso.nivel, 'ver');
    terminarCaso();
    assert.equal(progresoDe(K).nivel, 1);
    assert.equal(NIVELES[nivelSiguiente(K)], 'ordenar');
  });

  test('Ordenar: los pasos empiezan desordenados y se pueden mover', () => {
    reiniciar();
    crearCaso(K, 'ordenar', () => 0);
    assert.ok(ctx.caso.orden.some((v, i) => v !== i));
    assert.equal(mover(0, -1), false);
    const antes = [...ctx.caso.orden];
    assert.equal(mover(0, 1), true);
    assert.deepEqual(ctx.caso.orden, [antes[1], antes[0], ...antes.slice(2)]);
  });

  test('Ordenar: acertar desbloquea Completar; ver la solución no', () => {
    reiniciar();
    crearCaso(K, 'ordenar');
    ordenar();
    assert.equal(comprobarOrden(), true);
    terminarCaso();
    assert.equal(progresoDe(K).nivel, 2);

    reiniciar();
    crearCaso(K, 'ordenar');
    ordenar();
    ctx.caso.ordenVisto = true;
    terminarCaso();
    assert.equal(progresoDe(K).nivel, 0);
  });

  test('Completar: cada vez se ocultan más pasos, empezando por el final', () => {
    assert.deepEqual(ocultosPara(5, 0), [4]);
    assert.deepEqual(ocultosPara(5, 1), [3, 4]);
    assert.deepEqual(ocultosPara(5, 9), [1, 2, 3, 4]);
  });

  test('Completar: lo marcado como "me faltó" queda pendiente de repaso', () => {
    reiniciar();
    crearCaso(K, 'completar');
    const hueco = ctx.caso.ocultos[0];
    ctx.caso.evaluacion[hueco] = NOTA.falta;
    const r = terminarCaso();
    assert.deepEqual(progresoDe(K).faltan, [hueco]);
    assert.equal(r.faltan, 1);
    assert.equal(pendientesSupuestos()[0].clave, K);
    assert.equal(recomendado().clave, K);
  });

  test('Resolver: todo bien programa el repaso espaciado y no deja pendientes', () => {
    reiniciar();
    crearCaso(K, 'resolver');
    assert.equal(ctx.caso.minutos, 10);
    marcarTodo(NOTA.bien);
    const xpAntes = ctx.estado.xp;
    const r = terminarCaso();
    const p = progresoDe(K);
    assert.equal(p.nivel, NIVELES.length);
    assert.deepEqual(p.faltan, []);
    assert.ok(new Date(p.tarjeta.due).getTime() > Date.now());
    assert.equal(r.xp, CONFIG.xpSupuesto + ctx.caso.ap.pasos.length * CONFIG.xpPaso);
    assert.equal(ctx.estado.xp, xpAntes + r.xp);
  });

  test('el recomendado intercala supuestos: primero el apartado A de cada caso', () => {
    reiniciar();
    crearCaso(K, 'ver');
    terminarCaso();
    assert.equal(recomendado().clave, 'sp-ransomware/a');
  });

  test('el progreso se guarda en el móvil y sobrevive a recargar', () => {
    const { almacen } = reiniciar();
    crearCaso(K, 'ver');
    terminarCaso();
    reiniciar(almacen);
    assert.equal(progresoDe(K).nivel, 1);
  });
});
```

Seguridad y accesibilidad de lo que se dibuja.

```js
describe('Supuestos: pantallas', () => {
  test('lo que escribes se muestra escapado (sin inyectar HTML)', () => {
    reiniciar();
    crearCaso(K, 'resolver');
    ctx.caso.escrito.todo = '<img src=x onerror=alert(1)>';
    ctx.caso.comparando = true;
    ctx.vista = { pantalla: 'caso' };
    const html = pantallas.caso();
    assert.ok(!html.includes('<img src=x'));
    assert.ok(html.includes('&lt;img'));
  });

  test('Terminar está desactivado hasta marcar todos los puntos', () => {
    reiniciar();
    crearCaso(K, 'resolver');
    ctx.caso.comparando = true;
    ctx.vista = { pantalla: 'caso' };
    assert.match(pantallas.caso(), /data-accion="caso-terminar" disabled/);
    marcarTodo(NOTA.medias);
    assert.match(pantallas.caso(), /data-accion="caso-terminar" disabled/, 'faltan los criterios del tribunal');
    Object.assign(ctx.caso.criterios, { analisis: NOTA.bien, sistematica: NOTA.bien, expresion: NOTA.medias });
    assert.doesNotMatch(pantallas.caso(), /data-accion="caso-terminar" disabled/);
  });

  test('las flechas tienen nombre accesible y no se puede salir de la lista', () => {
    reiniciar();
    crearCaso(K, 'ordenar');
    ctx.vista = { pantalla: 'caso' };
    const html = pantallas.caso();
    assert.match(html, /aria-label="Subir «/);
    assert.match(html, /data-valor="0\|-1"[^>]*disabled/);
  });
});
```

#### `tests/estudio.test.js`

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx } from '../js/estado.js';
import { gruposDeTemas } from '../js/organizacion.js';
import { diasHasta, marcarHito, planSemana, recordatorioICS } from '../js/plan.js';
import { DIA_MS, fecha } from '../js/utilidades.js';
import { temasFlojos } from '../js/progreso.js';
import { crearSesion } from '../js/sesion.js';
import { leccionesDe } from '../js/temas.js';
import { corregir, crearSimulacro, marcar, notaDe, irA } from '../js/simulacro.js';
import { importarTextos } from '../js/subir-varios.js';
import { NOTA, crearCaso, notaEstimada } from '../js/supuestos.js';
import { pantallas } from '../js/pantallas/index.js';
```

Pruebas de lo añadido para preparar el examen: orden de los temas, subir varios archivos, simulacro con penalización, progreso y nota estimada.

```js
const examen = (anio, turno) => JSON.stringify({
  meta: { nombre: `Examen ${anio} ${turno}`, grupo: 'examen', anio, turno },
  preguntas: [{ id: `e${anio}${turno}-1`, tipo: 'test', pregunta: '¿2+2?', opciones: ['3', '4', '5', '6'], correcta: 'B', explicacion: 'Suma.' }],
});
```

```js
describe('Temas ordenados por prioridad y por año', () => {
  test('el temario va por bloques en orden de prioridad: I, IV, III, II', () => {
    reiniciar();
    const bloques = gruposDeTemas().filter((g) => g.tipo === 'bloque').map((g) => g.bloque);
    assert.deepEqual(bloques, ['I', 'IV', 'III', 'II']);
    const iv = gruposDeTemas().find((g) => g.bloque === 'IV').unidades.map((u) => u.meta.tema);
    assert.deepEqual(iv, [...iv].sort((a, b) => a - b));
    assert.equal(ctx.unidades[0].meta.nombre, 'Constitución Española');
  });

  test('los exámenes van del más reciente al más antiguo, y libre antes que promoción interna', () => {
    reiniciar();
    importarTextos([examen(2019, 'libre'), examen(2024, 'promocion'), examen(2024, 'libre'), examen(2022, 'libre')].map((texto, i) => ({ texto, nombre: `e${i}.json` })));
    const ex = gruposDeTemas().find((g) => g.tipo === 'examenes').unidades.map((u) => `${u.meta.anio}${u.meta.turno}`);
    assert.deepEqual(ex, ['2024libre', '2024promocion', '2022libre', '2019libre']);
  });

  test('se pueden subir varios archivos a la vez y los que fallan se explican', () => {
    reiniciar();
    const r = importarTextos([{ texto: examen(2024, 'libre'), nombre: 'a.json' }, { texto: '{"meta":{"nombre":"x"},"preguntas":[1,]}', nombre: 'malo.json' }]);
    assert.equal(r.anadidos.length, 1);
    assert.equal(r.errores[0].archivo, 'malo.json');
    assert.ok(ctx.estado.importadas.some((u) => u.meta.nombre === 'Examen 2024 libre'));
  });
});
```

```js
describe('Simulacro con penalización', () => {
  test('la nota sigue la fórmula del examen: aciertos − fallos/3 sobre 50', () => {
    assert.deepEqual(notaDe(60, 30, 100), { neta: 50, nota: 25 });
    assert.equal(notaDe(10, 90, 100).nota, 0);
    assert.equal(notaDe(100, 0, 100).nota, CONFIG.notaMaxima);
  });

  test('el simulacro completo tiene 100 preguntas de test y el corto 25', () => {
    reiniciar();
    crearSimulacro('completo', () => 0.3);
    assert.equal(ctx.sim.cola.length, CONFIG.preguntasSimulacro);
    assert.ok(ctx.sim.cola.every(({ q }) => q.tipo === 'test'));
    crearSimulacro('corto');
    assert.equal(ctx.sim.cola.length, CONFIG.preguntasSimulacroCorto);
    assert.equal(ctx.sim.minutos, CONFIG.minutosSimulacroCorto);
  });

  test('corregir cuenta aciertos, fallos y blancos, guarda el resultado y manda los fallos a practicar', () => {
    reiniciar();
    crearSimulacro('corto');
    const [q0, q1] = [ctx.sim.cola[0].q, ctx.sim.cola[1].q];
    marcar(q0.correcta);
    irA(1); marcar((q1.correcta + 1) % 4);
    irA(2); marcar('blanco');
    const r = corregir();
    assert.equal(r.aciertos, 1);
    assert.equal(r.fallos, 1);
    assert.equal(r.blancos, CONFIG.preguntasSimulacroCorto - 2);
    assert.ok(ctx.estado.errores.includes(q1.id));
    assert.equal(ctx.estado.simulacros.at(-1).nota, r.nota);
  });

  test('tocar otra vez la misma opción la desmarca', () => {
    reiniciar();
    crearSimulacro('corto');
    marcar(2); marcar(2);
    assert.equal(ctx.sim.respuestas[0], null);
  });
});
```

```js
describe('Progreso por tema', () => {
  test('los temas con más fallos salen primero para repasar', () => {
    reiniciar();
    const tema = ctx.unidades.find((u) => u.meta.bloque === 'IV');
    for (const q of tema.preguntas.slice(0, 6)) ctx.estado.tarjetas[q.id] = { due: new Date().toISOString() };
    ctx.estado.errores.push(...tema.preguntas.slice(0, 4).map((q) => q.id));
    assert.equal(temasFlojos()[0].unidad.id, tema.id);
    assert.ok(crearSesion('erroresTema', tema.id));
    assert.ok(ctx.sesion.cola.every(({ unidadId }) => unidadId === tema.id));
  });
});
```

```js
describe('Nota estimada del supuesto con los criterios del tribunal', () => {
  test('todo bien da 50 y técnica a medias con criterios bien da 35', () => {
    reiniciar();
    crearCaso('sp-ayudas/a', 'resolver');
    ctx.caso.ap.pasos.forEach((_, i) => { ctx.caso.evaluacion[i] = NOTA.bien; });
    Object.assign(ctx.caso.criterios, { analisis: NOTA.bien, sistematica: NOTA.bien, expresion: NOTA.bien });
    assert.equal(notaEstimada(), 50);
    ctx.caso.ap.pasos.forEach((_, i) => { ctx.caso.evaluacion[i] = NOTA.medias; });
    assert.equal(notaEstimada(), 35);
  });
});
```

```js
describe('Pantallas nuevas', () => {
  test('temas, simulacro y progreso tienen un único h1 y se dibujan sin errores', () => {
    reiniciar();
    for (const p of ['temas', 'simulacro', 'progreso']) {
      ctx.vista = { pantalla: p };
      assert.equal((pantallas[p]().match(/<h1[\s>]/g) || []).length, 1, p);
    }
    crearSimulacro('corto');
    ctx.vista = { pantalla: 'simulacro' };
    assert.match(pantallas.simulacro(), /data-accion="sim-marcar" data-valor="blanco"/);
    corregir();
    assert.match(pantallas.simulacro(), /celebracion/);
  });

  test('los archivos de exámenes del INAP no están en el repositorio', () => {
    const nombres = fs.readdirSync(new URL('../preguntas/', import.meta.url));
    assert.ok(nombres.every((n) => !/examen-gsi|oficiales/.test(n)));
  });
});
```

```js
describe('Plan hasta el examen, hitos y recordatorio', () => {
  test('cuenta los días que faltan y reparte los temas sin dominar por semanas', () => {
    reiniciar();
    const hoy = new Date(2027, 0, 1, 9);
    assert.equal(diasHasta('2027-01-15', hoy), 14);
    assert.equal(diasHasta('', hoy), null);
    assert.equal(planSemana(hoy), null);
    ctx.estado.ajustes.fechaExamen = '2027-01-15';
    const plan = planSemana(hoy);
    assert.equal(plan.semanas, 2);
    assert.equal(plan.porSemana, Math.ceil(plan.pendientes / 2));
    assert.equal(plan.temas[0].meta.bloque, 'I');
  });

  test('cada hito de racha se celebra una sola vez', () => {
    reiniciar();
    [0, 1, 2].forEach((n) => { ctx.estado.dias[fecha(new Date(Date.now() - n * DIA_MS))] = { preguntas: 10, xp: 0 }; });
    assert.equal(marcarHito(), 3);
    assert.equal(marcarHito(), null);
  });

  test('el recordatorio es un evento diario válido para el calendario', () => {
    const ics = recordatorioICS('08:55', 'https://ejemplo.test/', new Date(2027, 0, 1));
    assert.match(ics, /DTSTART:20270101T085500/);
    assert.match(ics, /DTEND:20270101T090500/);
    assert.match(ics, /RRULE:FREQ=DAILY/);
    assert.match(ics, /BEGIN:VALARM/);
    assert.ok(ics.split('\r\n').length > 10);
  });
});
```

```js
describe('Mapa del temario y cofres', () => {
  test('al terminar un tema la gata pasa al siguiente con lecciones pendientes', async () => {
    const { avanzarTema } = await import('../js/juego.js');
    reiniciar();
    const [primero, segundo] = ctx.unidades;
    assert.equal(avanzarTema(primero), false);
    ctx.estado.hechas[primero.id] = leccionesDe(primero).map((_, i) => i);
    assert.equal(avanzarTema(primero), true);
    assert.equal(ctx.estado.unidadActiva, segundo.id);
  });

  test('cada 3 lecciones nuevas se gana un comodín', async () => {
    const { contarLeccion, faltanParaCofre } = await import('../js/juego.js');
    reiniciar();
    assert.deepEqual([contarLeccion(), contarLeccion(), faltanParaCofre(), contarLeccion()], [false, false, 1, true]);
    assert.equal(ctx.estado.comodines, 1);
  });
});
```

```js
describe('El mapa solo enseña el temario', () => {
  test('los exámenes subidos no cuentan como paradas del mapa', async () => {
    const { unidadesDelMapa } = await import('../js/organizacion.js');
    reiniciar();
    const antes = unidadesDelMapa().length;
    importarTextos([{ texto: examen(2024, 'libre'), nombre: 'e.json' }]);
    assert.equal(unidadesDelMapa().length, antes);
    assert.ok(unidadesDelMapa().every((u) => u.meta.bloque));
  });
});
```

#### `tests/estructura.test.js`

```js
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { reiniciar } from './entorno.js';
import { CONFIG } from '../js/config.js';
import { ctx } from '../js/estado.js';
import { crearSimulacro } from '../js/simulacro.js';
import { siguientePaso } from '../js/siguiente-paso.js';
import { leccionesDe, unidadActiva } from '../js/temas.js';
import { pantallas } from '../js/pantallas/index.js';
```

Pruebas de la estructura nueva: la barra Inicio · Temas · Practicar · Progreso, el botón «Tu siguiente paso» y el simulacro con el tiempo de las bases (90 minutos).

```js
describe('Tu siguiente paso', () => {
  test('sin nada hecho, toca la primera lección del tema', () => {
    reiniciar();
    assert.deepEqual({ tipo: siguientePaso().tipo, valor: siguientePaso().valor }, { tipo: 'leccion', valor: 0 });
  });

  test('si hay repaso pendiente, el repaso va antes que la lección', () => {
    reiniciar();
    const q = unidadActiva().preguntas[0];
    ctx.estado.tarjetas[q.id] = { due: new Date(Date.now() - 1000).toISOString() };
    assert.equal(siguientePaso().tipo, 'repaso');
  });

  test('con el tema terminado, tocan los errores y, si no hay, un simulacro corto', () => {
    reiniciar();
    const u = unidadActiva();
    ctx.estado.unidadActiva = u.id;
    ctx.estado.hechas[u.id] = leccionesDe(u).map((_, i) => i);
    ctx.estado.errores = [u.preguntas[0].id];
    assert.equal(siguientePaso().tipo, 'errores');
    ctx.estado.errores = [];
    assert.equal(siguientePaso().tipo, 'simulacro');
  });
});
```

```js
describe('Barra y pantallas', () => {
  test('la barra es Inicio · Temas · Practicar · Progreso, sin Subir ni Ajustes', () => {
    reiniciar();
    const html = pantallas.inicio();
    const barra = html.slice(html.indexOf('<nav'));
    const destinos = [...barra.matchAll(/data-valor="([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(destinos, ['inicio', 'temas', 'practicar', 'progreso']);
  });

  test('el inicio tiene «Tu siguiente paso» y el engranaje de Ajustes, pero no la lista de atajos', () => {
    reiniciar();
    const html = pantallas.inicio();
    assert.match(html, /data-accion="siguiente-paso"/);
    assert.match(html, /data-accion="ir" data-valor="ajustes"/);
    assert.doesNotMatch(html, /data-accion="abrir-simulacro"/);
  });

  test('Practicar tiene todos los atajos de estudio', () => {
    reiniciar();
    const html = pantallas.practicar();
    for (const accion of ['una', 'abrir-ventanilla', 'abrir-escuchar', 'abrir-simulacro', 'prueba-escrita']) {
      assert.match(html, new RegExp(`data-accion="${accion}"`), accion);
    }
  });

  test('Ajustes tiene Subir y la copia de seguridad', () => {
    reiniciar();
    const html = pantallas.ajustes();
    assert.match(html, /data-accion="abrir-subir"/);
    assert.match(html, /data-accion="exportar"/);
    assert.match(html, /for="restaurar"/);
  });

  test('Subir vuelve a Ajustes', () => {
    reiniciar();
    assert.match(pantallas.subir(), /data-accion="ir" data-valor="ajustes"/);
  });

  test('la prueba escrita recuerda las reglas del examen', () => {
    reiniciar();
    assert.match(pantallas.supuestos(), /reglas-examen/);
  });
});
```

```js
describe('Simulacro con el tiempo de las bases', () => {
  test('el simulacro completo dura 90 minutos', () => {
    reiniciar();
    crearSimulacro('completo', () => 0.3);
    assert.equal(ctx.sim.minutos, 90);
    assert.equal(CONFIG.minutosSimulacro, 90);
  });

  test('el simulacro enseña los minutos que quedan', () => {
    reiniciar();
    crearSimulacro('completo', () => 0.3);
    ctx.vista = { pantalla: 'simulacro' };
    assert.match(pantallas.simulacro(), /id="minutos-restantes">Quedan 90 minutos/);
  });
});
```

#### `tests/e2e/accesibilidad.spec.js`

```js
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
```

Accesibilidad: axe-core revisa automáticamente las reglas de WCAG 2.2 AA (contraste, nombres de botones, etiquetas, estructura...) en cada pantalla y con cada combinación de ajustes. Lo que axe no puede ver (teclado, foco, tamaño de los botones, zoom) se comprueba a mano en las pruebas de abajo.

```js
const ETIQUETAS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
```

```js
async function revisar(page, contexto) {
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS_WCAG).analyze();
  const fallos = r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) → ${v.nodes[0]?.target}`);
  expect(fallos, contexto).toEqual([]);
}
```

```js
async function ajustar(page, ajustes) {
  await page.evaluate((a) => {
    localStorage.setItem('fidget-study-v1', JSON.stringify({ tarjetas: {}, ajustes: a }));
  }, ajustes);
  await page.reload();
  await expect(page.locator('h1')).toBeVisible();
}
```

```js
const COMBINACIONES = {
  'claro': { tema: 'claro' },
  'oscuro': { tema: 'oscuro' },
  'alto contraste claro': { tema: 'claro', contraste: true },
  'alto contraste oscuro': { tema: 'oscuro', contraste: true },
  'letra muy grande y espaciado amplio': { tema: 'claro', letra: 'muy-grande', espaciado: true },
};
```

```js
for (const [nombre, ajustes] of Object.entries(COMBINACIONES)) {
  test.describe(`WCAG 2.2 AA · ${nombre}`, () => {
    test.beforeEach(async ({ page }) => { await page.goto('/'); await ajustar(page, ajustes); });

    test('inicio, practicar, ajustes, subir y escuchar', async ({ page }) => {
      await revisar(page, 'inicio');
      await page.click('nav [data-valor=practicar]');
      await revisar(page, 'practicar');
      await page.click('nav [data-valor=inicio]');
      await page.click('[data-accion=ir][data-valor=ajustes]');
      await revisar(page, 'ajustes');
      await page.click('[data-accion=abrir-subir]');
      await revisar(page, 'subir');
      await page.click('nav [data-valor=practicar]');
      await page.click('[data-accion=abrir-escuchar]');
      await revisar(page, 'escuchar');
    });

    test('lección antes y después de responder, acierto y fallo, y celebración', async ({ page }) => {
      await page.click('[data-accion=leccion][data-valor="0"]');
      await revisar(page, 'lección sin responder');
      const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
      await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
      await revisar(page, 'lección con fallo');
      await page.click('[data-accion=siguiente]');
      const q2 = await page.evaluate(() => __fidget.ctx.sesion.cola[1].q);
      await page.click(`[data-accion=responder][data-valor="${q2.correcta}"]`);
      await revisar(page, 'lección con acierto');
      await page.evaluate(() => { const s = __fidget.ctx.sesion; s.cola = s.cola.slice(0, s.indice + 1); });
      await page.click('[data-accion=siguiente]');
      await revisar(page, 'celebración');
    });

    test('temas, progreso y simulacro', async ({ page }) => {
      await page.click('nav [data-valor=temas]');
      await revisar(page, 'lista de temas');
      await page.click('nav [data-valor=progreso]');
      await revisar(page, 'progreso');
      await page.click('nav [data-valor=practicar]');
      await page.click('[data-accion=abrir-simulacro]');
      await revisar(page, 'elegir simulacro');
      await page.click('[data-accion=simulacro-corto]');
      await page.click('[data-accion=sim-marcar][data-valor="1"]');
      await revisar(page, 'simulacro con respuesta marcada');
      await page.click('[data-accion=sim-terminar]');
      await page.click('[data-accion=sim-terminar]');
      await revisar(page, 'resultado del simulacro');
    });

    test('prueba escrita: lista y los 4 niveles', async ({ page }) => {
      await page.click('nav [data-valor=practicar]');
      await page.click('[data-accion=prueba-escrita]');
      await revisar(page, 'lista de supuestos');
      await page.click('[data-accion=caso-recomendado]');
      await revisar(page, 'nivel ver');
      await page.click('[data-accion=caso-porque]');
      await revisar(page, 'nivel ver con el porqué');
      await page.evaluate(() => { __fidget.ctx.estado.supuestos['sp-ayudas/a'] = { nivel: 3, faltan: [], completados: 0, tarjeta: null }; });
      for (const nivel of ['1', '2', '3']) {
        await page.click('[data-accion=salir-caso]');
        await page.click(`[data-accion=caso][data-valor="sp-ayudas/a|${nivel}"]`);
        await revisar(page, `nivel ${nivel}`);
      }
      await page.click('[data-accion=caso-comparar]');
      await revisar(page, 'resolver comparando');
      for (const b of await page.locator('[data-accion=caso-nota][data-valor$="|2"]').all()) await b.click();
      for (const c of ['analisis', 'sistematica', 'expresion']) await page.click(`[data-accion=caso-criterio][data-valor="${c}|2"]`);
      await revisar(page, 'criterios del tribunal');
      await page.click('[data-accion=caso-terminar]');
      await revisar(page, 'fin del apartado');
    });
  });
}
```

```js
test.describe('Teclado, foco y lectores de pantalla', () => {
  test('se puede hacer una pregunta entera solo con el teclado', async ({ page }) => {
    await page.goto('/');
    const leccion = page.locator('[data-accion=leccion][data-valor="0"]');
    await leccion.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.pregunta p')).toBeFocused();
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    for (let i = 0; i <= q.correcta + 3; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate((c) => document.activeElement?.dataset.valor === String(c) && document.activeElement?.dataset.accion === 'responder', q.correcta)) break;
    }
    await page.keyboard.press('Enter');
    await expect(page.locator('.panel h2')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-accion=siguiente]')).toBeFocused();
  });

  test('el resultado se anuncia al lector de pantalla', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
    await expect(page.locator('#anuncios')).toHaveText(/Correcto/);
  });

  test('el error no se indica solo con color: lleva icono y texto oculto', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
    await expect(page.locator('.opcion-fallada svg')).toHaveCount(1);
    await expect(page.locator('.opcion-fallada')).toContainText('(tu respuesta)');
    await expect(page.locator('.opcion-correcta')).toContainText('(correcta)');
  });

  test('el foco del teclado siempre se ve', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText(/Hola/);
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveCount(1);
    const contorno = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    expect(contorno).not.toBe('none');
  });

  test('la página está en español', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});
```

```js
test.describe('Movilidad, visión y movimiento', () => {
  test('todos los botones miden al menos 44 × 44 px (fáciles de tocar)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    for (const pantalla of ['inicio', 'leccion']) {
      if (pantalla === 'leccion') await page.click('[data-accion=leccion][data-valor="0"]');
      const pequenos = await page.evaluate(() => [...document.querySelectorAll('button, a, label.interruptor')]
        .map((b) => [b.dataset.accion || b.textContent.trim().slice(0, 20), b.getBoundingClientRect()])
        .filter(([, r]) => r.width > 0 && (r.width < 44 || r.height < 44)).map(([n]) => n));
      expect(pequenos, pantalla).toEqual([]);
    }
  });

  test('con la letra al 200 % en 320 px nada se sale de la pantalla (WCAG 1.4.4 y 1.4.10)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    for (const p of ['inicio', 'ajustes', 'practicar']) {
      if (p === 'ajustes') await page.click('[data-accion=ir][data-valor=ajustes]');
      if (p === 'practicar') await page.click('nav [data-valor=practicar]');
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0);
    }
  });

  test('con "Animaciones" desactivado no se mueve nada', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto('/');
    await ajustar(page, { animaciones: false });
    const anim = await page.locator('.nodo-actual').evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe('none');
    await ctx.close();
  });

  test('con el modo de alto contraste del sistema (forced-colors) los botones tienen borde', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/');
    const borde = await page.locator('.accion-siguiente').evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(borde).toBe('solid');
  });

  test('los ajustes se aplican y se recuerdan al volver', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=ir][data-valor=ajustes]');
    await page.check('input[value=muy-grande]');
    await page.check('[data-ajuste=contraste]');
    await page.fill('#nombre', 'Ana');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-letra', 'muy-grande');
    await expect(page.locator('html')).toHaveAttribute('data-contraste', 'alto');
    await expect(page.locator('h1')).toHaveText('Hola, Ana');
  });

  test('el día difícil baja la meta sin pedir explicaciones', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=ir][data-valor=ajustes]');
    await page.click('[data-accion=dia-dificil]');
    await expect(page.locator('[data-accion=dia-dificil]')).toHaveAttribute('aria-pressed', 'true');
    await page.click('nav [data-valor=inicio]');
    await expect(page.locator('.meta-fila')).toContainText('día difícil');
    await expect(page.locator('.meta-fila')).toContainText('/ 20 XP');
  });
});
```

#### `tests/e2e/app.spec.js`

```js
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const ORIGEN = 'http://localhost:4173';
```

```js
function vigilar(page) {
  const errores = [];
  const externas = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(ORIGEN) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) externas.push(r.url()); });
  return { errores, externas };
}
```

```js
async function responderLeccion(page) {
  while (await page.locator('.pregunta').count()) {
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[__fidget.ctx.sesion.indice].q);
    if (q.tipo === 'test') await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
    else { await page.click('[data-accion=revelar]'); await page.click('[data-accion=autoevaluar][data-valor="1"]'); }
    await page.click('[data-accion=siguiente]');
  }
}
```

Subir está dentro de Ajustes, que se abre con el engranaje del inicio.

```js
async function abrirSubir(page) {
  await page.click('nav [data-valor=inicio]');
  await page.click('[data-accion=ir][data-valor=ajustes]');
  await page.click('[data-accion=abrir-subir]');
}
```

```js
test.describe('Funciona de principio a fin', () => {
  test('carga el inicio sin errores', async ({ page }) => {
    const v = vigilar(page);
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Hola');
    await expect(page.locator('.unidad')).toContainText('Constitución Española');
    expect(v.errores).toEqual([]);
  });

  test('una lección completa suma XP, racha y marca la lección como hecha', async ({ page }) => {
    const v = vigilar(page);
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await responderLeccion(page);
    await expect(page.locator('.celebracion h1')).toHaveText('¡Lección completada!');
    await expect(page.locator('.estadistica').first()).toContainText('+110');
    await page.click('[data-accion=ir][data-valor=inicio]');
    await expect(page.locator('.chip-racha')).toContainText('1 día');
    await expect(page.locator('.pip-hecho')).toHaveCount(1);
    expect(v.errores).toEqual([]);
  });

  test('una respuesta fallada aparece en "Practicar errores"', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
    await expect(page.locator('.panel-mal')).toBeVisible();
    await page.click('[data-accion=salir]');
    await expect(page.locator('.accion-siguiente')).toContainText('Lección 1');
    await page.click('nav [data-valor=practicar]');
    await expect(page.locator('.accion-errores')).toContainText('1 pregunta que fallaste');
  });

  test('el progreso sigue ahí al recargar', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=una]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    if (q.tipo === 'test') await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
    else { await page.click('[data-accion=revelar]'); await page.click('[data-accion=autoevaluar][data-valor="1"]'); }
    await page.reload();
    await expect(page.locator('.chip-xp')).toHaveText('10 XP');
  });

  test('la espiral se llena con el tiempo y gira al tocarla', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await page.evaluate(() => { __fidget.ctx.sesion.inicio = Date.now() - 5 * 60 * 1000; });
    await page.waitForTimeout(1200);
    await expect(page.locator('#anillo')).toHaveAttribute('stroke-dashoffset', '0.0');
    await expect(page.locator('.aviso-tiempo')).toBeVisible();
    await page.click('[data-accion=girar]');
    await expect(page.locator('#giro')).toHaveAttribute('style', /rotate\(720deg\)/);
  });
});
```

```js
test.describe('Prueba escrita', () => {
  test('recorre los 4 niveles de un apartado y lo programa para repasar', async ({ page }) => {
    const { errores } = vigilar(page);
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=prueba-escrita]');
    await expect(page.locator('h1')).toHaveText('Prueba escrita');

    await page.click('[data-accion=caso-recomendado]');
    await expect(page.locator('h1')).toContainText('Ver');
    while (await page.locator('[data-accion=caso-porque], [data-accion=caso-paso]').count()) {
      await page.locator('[data-accion=caso-porque], [data-accion=caso-paso]').first().click();
    }
    await page.click('[data-accion=caso-terminar]');
    await expect(page.locator('h1')).toHaveText('¡Apartado trabajado!');

    await page.click('[data-accion=ir][data-valor=supuestos]');
    await page.click('[data-accion=caso][data-valor="sp-ayudas/a|1"]');
    const orden = await page.evaluate(() => __fidget.ctx.caso.orden);
    for (let destino = 0; destino < orden.length; destino++) {
      let pos = await page.evaluate((d) => __fidget.ctx.caso.orden.indexOf(d), destino);
      while (pos > destino) { await page.click(`[data-accion=caso-mover][data-valor="${pos}|-1"]`); pos--; }
    }
    await page.click('[data-accion=caso-comprobar]');
    await expect(page.locator('.panel h2')).toHaveText('¡Orden perfecto!');
    await page.click('[data-accion=caso-terminar]');

    await page.click('[data-accion=ir][data-valor=supuestos]');
    await page.click('[data-accion=caso][data-valor="sp-ayudas/a|2"]');
    await page.fill('textarea[data-escrito]', 'Mi respuesta');
    await page.click('[data-accion=caso-comparar]');
    await expect(page.locator('.escrito')).toContainText('Mi respuesta');
    await page.click('[data-accion=caso-nota][data-valor$="|0"]');
    await page.click('[data-accion=caso-terminar]');
    await expect(page.locator('.celebracion')).toContainText('volverá en el repaso');

    await page.click('[data-accion=ir][data-valor=supuestos]');
    await expect(page.locator('.pildora-repaso')).toHaveCount(1);
    const nivel = await page.evaluate(() => JSON.parse(localStorage.getItem('fidget-study-v1')).supuestos['sp-ayudas/a'].nivel);
    expect(nivel).toBe(2);
    expect(errores).toEqual([]);
  });

  test('se puede ordenar solo con el teclado y el foco sigue al paso', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('fidget-study-v1', JSON.stringify({ tarjetas: {}, supuestos: { 'sp-ayudas/a': { nivel: 1, faltan: [], completados: 0, tarjeta: null } } })));
    await page.reload();
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=prueba-escrita]');
    await page.click('[data-accion=caso][data-valor="sp-ayudas/a|1"]');
    await page.focus('[data-accion=caso-mover][data-valor="1|-1"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-accion=caso-mover][data-valor="0|1"]')).toBeFocused();
  });

  test('en un móvil pequeño los supuestos no se salen de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=prueba-escrita]');
    await page.click('[data-accion=caso-recomendado]');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
```

```js
test.describe('Simulacro, temas y progreso', () => {
  test('un simulacro corto se corrige con la penalización y queda en el progreso', async ({ page }) => {
    const { errores } = vigilar(page);
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=abrir-simulacro]');
    await page.click('[data-accion=simulacro-corto]');
    const q = await page.evaluate(() => __fidget.ctx.sim.cola[0].q);
    await page.click(`[data-accion=sim-marcar][data-valor="${q.correcta}"]`);
    await page.click('[data-accion=sim-ir][data-valor="1"]');
    const q2 = await page.evaluate(() => __fidget.ctx.sim.cola[1].q);
    await page.click(`[data-accion=sim-marcar][data-valor="${(q2.correcta + 1) % 4}"]`);
    await page.click('[data-accion=sim-terminar]');
    await expect(page.locator('.panel [role=status]')).toContainText('Toca otra vez');
    await page.click('[data-accion=sim-terminar]');
    await expect(page.locator('.nota-grande')).toContainText('1,33 / 50');
    await page.click('[data-accion=salir-simulacro]');
    await page.click('nav [data-valor=progreso]');
    await expect(page.locator('main, #app')).toContainText('1,33 / 50');
    expect(errores).toEqual([]);
  });

  test('elegir un tema desde la lista ordenada lo pone en el inicio', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=temas]');
    await expect(page.locator('h2.seccion').first()).toContainText('Bloque I');
    await page.locator('[data-accion=elegir-unidad]', { hasText: 'IV.8' }).click();
    await expect(page.locator('.unidad')).toContainText('IV.8 · Redes locales');
  });

  test('se pueden subir varios archivos a la vez', async ({ page }) => {
    await page.goto('/');
    await abrirSubir(page);
    const f = (n, t) => { const p = path.join(os.tmpdir(), n); fs.writeFileSync(p, t); return p; };
    const tema = (n) => JSON.stringify({ meta: { nombre: `Tema ${n}` }, preguntas: [{ tipo: 'tarjeta', pregunta: '¿Hola?', respuesta: 'Hola' }] });
    await page.setInputFiles('#archivo', [f('uno.json', tema(1)), f('dos.json', tema(2))]);
    await expect(page.locator('[role=status]').first()).toContainText('2 temas añadidos');
  });
});
```

```js
test.describe('Barra, Practicar y Ajustes', () => {
  test('la barra es Inicio · Temas · Practicar · Progreso', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('nav button')).toHaveText(['Inicio', 'Temas', 'Practicar', 'Progreso']);
  });

  test('«Tu siguiente paso» abre la lección que toca', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=siguiente-paso]');
    expect(await page.evaluate(() => [__fidget.ctx.sesion.tipo, __fidget.ctx.sesion.leccion])).toEqual(['leccion', 0]);
  });

  test('desde Ajustes se llega a Subir y se vuelve a Ajustes', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=ir][data-valor=ajustes]');
    await expect(page.locator('[data-accion=exportar]')).toBeVisible();
    await page.click('[data-accion=abrir-subir]');
    await expect(page.locator('h1')).toHaveText('Añadir contenido');
    await page.click('.titulo-pantalla [data-valor=ajustes]');
    await expect(page.locator('h1')).toHaveText('Ajustes');
  });

  test('el simulacro enseña los minutos y avisa a mitad de tiempo y al final', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=abrir-simulacro]');
    await page.click('[data-accion=simulacro-completo]');
    await expect(page.locator('#minutos-restantes')).toHaveText('Quedan 90 minutos');
    await page.evaluate(() => { __fidget.ctx.sim.inicio = Date.now() - 46 * 60 * 1000; });
    await expect(page.locator('.aviso-tiempo')).toContainText('mitad del tiempo');
    await page.evaluate(() => { __fidget.ctx.sim.inicio = Date.now() - 81 * 60 * 1000; });
    await expect(page.locator('.aviso-tiempo')).toContainText('Quedan 9 minutos');
    await expect(page.locator('#minutos-restantes')).toHaveText('Quedan 9 minutos');
  });
});
```

```js
test.describe('Subir contenido', () => {
  const temporal = (nombre, texto) => { const f = path.join(os.tmpdir(), nombre); fs.writeFileSync(f, texto); return f; };

  test('un JSON con una coma de más muestra un error claro', async ({ page }) => {
    await page.goto('/');
    await abrirSubir(page);
    await page.setInputFiles('#archivo', temporal('malo.json', '{"meta":{"nombre":"x"},"preguntas":[1,]}'));
    await expect(page.locator('.errores-lista')).toContainText('coma de más');
  });

  test('un CSV correcto crea un tema nuevo', async ({ page }) => {
    await page.goto('/');
    await abrirSubir(page);
    await page.setInputFiles('#archivo', temporal('mates.csv', 'pregunta;A;B;C;D;correcta;explicacion;truco\n¿2+2?;3;4;5;6;B;Suma;\n'));
    await page.click('[data-accion=crear-unidad]');
    await expect(page.locator('.unidad')).toContainText('mates');
  });
});
```

```js
test.describe('Seguridad y privacidad', () => {
  test('no hace ninguna petición a otras webs', async ({ page }) => {
    const v = vigilar(page);
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await responderLeccion(page);
    await page.click('[data-accion=ir][data-valor=inicio]');
    await abrirSubir(page);
    await page.click('nav [data-valor=practicar]');
    await page.click('[data-accion=abrir-escuchar]');
    expect(v.externas).toEqual([]);
  });

  test('una pregunta con código malicioso no se ejecuta', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { window.__atacado = false; });
    const ataque = '<img src=x onerror="window.__atacado=true">';
    const archivo = path.join(os.tmpdir(), 'ataque.json');
    fs.writeFileSync(archivo, JSON.stringify({ meta: { nombre: ataque }, preguntas: [{ tipo: 'test', pregunta: ataque, opciones: [ataque, 'b'], correcta: 'A', explicacion: ataque }] }));
    await abrirSubir(page);
    await page.setInputFiles('#archivo', archivo);
    await page.click('[data-accion=crear-unidad]');
    await page.click('[data-accion=leccion][data-valor="0"]');
    await page.click('[data-accion=responder][data-valor="0"]');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__atacado)).toBe(false);
    await expect(page.locator('.pregunta p')).toHaveText(ataque);
  });

  test('funciona sin internet después de la primera visita', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('h1')).toContainText('Hola');
    await context.setOffline(false);
  });
});
```

```js
test.describe('Responsive', () => {
  for (const [ancho, alto, nombre] of [[320, 568, 'móvil pequeño'], [390, 844, 'móvil'], [768, 1024, 'tablet'], [1280, 800, 'ordenador']]) {
    test(`${nombre} (${ancho} px): nada se sale de la pantalla y Continuar se ve`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto('/');
      const desborde = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(await desborde()).toBeLessThanOrEqual(0);
      await page.click('[data-accion=leccion][data-valor="0"]');
      const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
      await page.click(`[data-accion=responder][data-valor="${q.correcta}"]`);
      expect(await desborde()).toBeLessThanOrEqual(0);
      await expect(page.locator('[data-accion=siguiente]')).toBeInViewport();
    });
  }

  test('en ordenador el inicio usa dos columnas', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const estado = await page.locator('.zona-estado').boundingBox();
    const camino = await page.locator('.zona-camino').boundingBox();
    expect(camino.x).toBeGreaterThan(estado.x + estado.width - 1);
  });

  test('en ordenador la columna izquierda se queda arriba al bajar por el mapa (sin hueco)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, 500));
    const estado = await page.locator('.zona-estado').boundingBox();
    expect(estado.y).toBeGreaterThanOrEqual(0);
    expect(estado.y).toBeLessThan(100);
  });
});
```

```js
test.describe('Accesibilidad básica', () => {
  test('todos los botones tienen un nombre que se puede leer', async ({ page }) => {
    await page.goto('/');
    for (const pantalla of ['inicio', 'leccion']) {
      if (pantalla === 'leccion') await page.click('[data-accion=leccion][data-valor="0"]');
      const sinNombre = await page.evaluate(() => [...document.querySelectorAll('button')]
        .filter((b) => !(b.textContent.trim() || b.getAttribute('aria-label'))).length);
      expect(sinNombre).toBe(0);
    }
  });
});
```

#### `tests/servidor.js`

```js
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
```

Un servidor web mínimo, sin dependencias, para abrir la app en http://localhost:4173 (npm start) y para las pruebas en el navegador. Solo sirve archivos de la carpeta de la app.

```js
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = Number(process.env.PUERTO || 4173);
```

```js
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2',
};
```

```js
http.createServer((pet, res) => {
  const ruta = decodeURIComponent(new URL(pet.url, 'http://x').pathname);
  const archivo = path.normalize(path.join(RAIZ, ruta === '/' ? 'index.html' : ruta));
  if (!archivo.startsWith(RAIZ) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    res.writeHead(404); res.end('No encontrado'); return;
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream' });
  fs.createReadStream(archivo).pipe(res);
}).listen(PUERTO, () => console.log(`Fidget Study en http://localhost:${PUERTO}`));
```

#### `playwright.config.js`

```js
import { defineConfig } from '@playwright/test';
```

Pruebas en un navegador de verdad. Arranca tests/servidor.js y usa "movimiento reducido" para que las animaciones no molesten. CHROME_PATH permite usar un Chrome ya instalado en vez de descargar uno.

```js
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    reducedMotion: 'reduce',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'node tests/servidor.js',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
```

#### `package.json`

```json
{
  "name": "fidget-study",
  "version": "1.0.0",
  "private": true,
  "description": "Estudia en bucles cortitos: app de estudio para personas con TDAH",
  "scripts": {
    "start": "node tests/servidor.js",
    "preparar": "node scripts/lista-offline.js",
    "test": "node --test tests/unitarios.test.js tests/seguridad.test.js tests/lenguaje.test.js tests/arquitectura.test.js tests/supuestos.test.js tests/estudio.test.js tests/estructura.test.js",
    "test:e2e": "playwright test",
    "test:todo": "npm test && npm run test:e2e"
  },
  "devDependencies": {
    "@axe-core/playwright": "4.14.0",
    "@playwright/test": "1.65.1"
  },
  "type": "module"
}
```

#### `.github/workflows/pruebas.yml`

```yaml
name: Pruebas

on:
  push:
  pull_request:

permissions:
  contents: read

jobs:
  pruebas:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - name: Pruebas de lógica y seguridad
        run: npm test
      - run: npx playwright install --with-deps chromium
      - name: Pruebas de la app en el navegador
        run: npm run test:e2e
```

#### `.gitignore`

```text
node_modules/
test-results/
playwright-report/
fidget-study-copia-*.json
.env
.env.*
.DS_Store
Thumbs.db
```

---

## 10. El código, archivo por archivo

`vendor/ts-fsrs.umd.js` y `fuentes/` no se muestran: son copias sin cambios de proyectos de código abierto (ver `LICENSES.md`).

### Página y estilos

#### `index.html`

La única página de la app. Está casi vacía a propósito: solo tiene un contenedor `<main id="app">` donde `app.js` dibuja todas las pantallas, y carga los estilos y los scripts en el orden correcto.

```html
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Fidget Study</title>
  <meta name="description" content="Fidget Study: estudia en bucles cortitos. App de estudio pensada para personas con TDAH.">
  <meta name="theme-color" content="#FBF8F3">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Fidget Study: estudia oposiciones en bucles cortitos">
  <meta property="og:description" content="App gratuita y accesible para preparar oposiciones, pensada para personas con TDAH. Funciona sin conexión.">
  <meta property="og:url" content="https://rosmery-gallardo.github.io/fidget-study/">
  <meta property="og:image" content="https://rosmery-gallardo.github.io/fidget-study/docs/vista-previa-github.png">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="Pantalla de inicio de Fidget Study junto al título de la app">
  <meta property="og:locale" content="es_ES">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="manifest" href="manifest.json">
  <link rel="icon" href="iconos/icono-192.png" type="image/png">
  <link rel="apple-touch-icon" href="iconos/icono-192.png">
  <link rel="preload" as="image" href="iconos/fidget-carga-dormida.webp">
  <link rel="stylesheet" href="estilos.css">
</head>
<body>
  <main id="app"></main>
  <div id="anuncios" class="oculto-visual" role="status" aria-live="polite"></div>

  <script src="vendor/ts-fsrs.umd.js"></script>
  <script type="module" src="js/app.js"></script>
</body>
</html>
```

**Por qué está así:**

- viewport: que el móvil no "aleje" la página. viewport-fit=cover: usar toda la pantalla, incluida la zona de la cámara; el CSS deja margen con env(safe-area-inset-*)
- Color de la barra del navegador: el mismo crema del fondo, para que no se note el corte
- Vista previa al compartir el enlace (LinkedIn, WhatsApp…): las redes necesitan la dirección completa de la imagen
- El manifest dice al móvil cómo instalarla: nombre, icono, colores y pantalla completa
- Toda la app se dibuja dentro de este contenedor desde app.js
- Zona invisible para avisos de lectores de pantalla ("Correcto. Más 10 XP"). Está fuera de #app para que el lector no vuelva a leer toda la pantalla cada vez que se redibuja.
- ts-fsrs (repaso espaciado, licencia MIT) es una librería clásica: crea la variable global FSRS. Está copiada en vendor/ y no se carga de internet, para que funcione sin conexión.
- La app está dividida en módulos (carpeta js/). type="module" deja que cada archivo importe solo lo que necesita, sin herramientas de compilación. Los módulos se ejecutan cuando la página ya está lista, así que la página se pinta antes.

#### `estilos.css`

Todo el aspecto de la app: la paleta, la tipografía, cada pantalla y las reglas responsive para móvil pequeño, tablet y ordenador.

Paleta "lavanda y melocotón" y diseño móvil primero. Cambia los colores aquí y se cambian en toda la app.

Nunito va dentro de la app (carpeta fuentes/) y no se pide a Google Fonts: así la app no hace ninguna petición a otra web (nadie sabe cuándo estudias) y la letra también se ve sin internet.

```css
@font-face {
  font-family: 'Nunito';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('fuentes/nunito-latin-400-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Nunito';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url('fuentes/nunito-latin-600-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Nunito';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('fuentes/nunito-latin-700-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Nunito';
  font-style: normal;
  font-weight: 800;
  font-display: swap;
  src: url('fuentes/nunito-latin-800-normal.woff2') format('woff2');
}
```

Por qué variables CSS (--nombre): cada color se escribe una sola vez. Además les ponemos nombre por su SIGNIFICADO (acierto, racha, error) y no por su tono. Con TDAH ayuda que cada color signifique siempre lo mismo.

```css
:root {
  --boton: #6E66D9;
```

botón principal (foco)

```css
  --boton-oscuro: #4A43B8;
  --lavanda: #D9D6FC;
```

preguntas

```css
  --lavanda-borde: #B9B4F5;
  --lavanda-texto: #2E2870;
  --menta: #C6EEDC;
```

aciertos

```css
  --menta-borde: #5CC79A;
  --menta-texto: #0E5E3E;
  --melocoton: #FFD9BF;
```

racha y Fidget

```css
  --melocoton-borde: #E9A97F;
  --melocoton-texto: #8A3A00;
  --rosa: #F9CDD3;
```

errores (suaves)

```css
  --rosa-texto: #8E1B2E;
  --fondo: #FBF8F3;
```

fondo crema

```css
  --blanco: #FFFFFF;
  --texto: #2B2A35;
  --texto-suave: #5E5B6B;
  --linea: #ECE6DC;
  --pista: #EFEAF9;
  --anillo: #D9773A;
  --bloqueado: #EEEAE3;
  --zona-archivo: #F3F1FE;
  --fallo-borde: #C4475C;
  --sobre-boton: #FFFFFF;
```

texto encima de los botones de color: siempre blanco

```css
  --radio: 16px;
  color-scheme: light;
}
```

Tamaño de letra elegido en Ajustes. Todo el texto usa rem (relativo a esta medida), así que al cambiarla crece todo a la vez sin romper el diseño. Si en el móvil tienes la letra grande, el navegador también lo respeta.

```css
:root[data-letra="grande"] { font-size: 112.5%; }
:root[data-letra="muy-grande"] { font-size: 125%; }
```

Modo oscuro: los mismos significados de color, en versión de noche. Ayuda con la fotosensibilidad, las migrañas y a estudiar con poca luz.

```css
:root[data-tema="oscuro"] {
  --boton: #6E66D9;
  --boton-oscuro: #C9C5FF;
  --lavanda: #34306A;
  --lavanda-borde: #6E66D9;
  --lavanda-texto: #E4E1FF;
  --menta: #173D2E;
  --menta-borde: #3FAF80;
  --menta-texto: #C4F2DC;
  --melocoton: #4A2E1C;
  --melocoton-borde: #C98A5E;
  --melocoton-texto: #FFD9BF;
  --rosa: #4A2129;
  --rosa-texto: #FFD0D7;
  --fondo: #17151F;
  --blanco: #221F2E;
  --texto: #EEECF6;
  --texto-suave: #C2BED3;
  --linea: #3A3550;
  --pista: #2E2A42;
  --anillo: #FFB98A;
  --bloqueado: #2E2A42;
  --zona-archivo: #26223A;
  --fallo-borde: #FF8FA0;
  color-scheme: dark;
}
```

Alto contraste: textos casi negros, bordes marcados y fondos más claros. Se activa en Ajustes o solo, si el móvil pide más contraste.

```css
:root[data-contraste="alto"] {
  --texto: #000000;
  --texto-suave: #1F1D2B;
  --linea: #2B2A35;
  --lavanda-texto: #120E4A;
  --menta-texto: #02311E;
  --melocoton-texto: #431B00;
  --rosa-texto: #520818;
  --boton: #3F37B8;
  --boton-oscuro: #241E7A;
  --fallo-borde: #8E1B2E;
}
:root[data-contraste="alto"][data-tema="oscuro"] {
  --texto: #FFFFFF;
  --texto-suave: #EEECF6;
  --linea: #C2BED3;
  --lavanda-texto: #FFFFFF;
  --menta-texto: #FFFFFF;
  --melocoton-texto: #FFFFFF;
  --rosa-texto: #FFFFFF;
  --boton: #5148C9;
  --boton-oscuro: #FFFFFF;
  --fondo: #000000;
  --blanco: #121019;
}
:root[data-contraste="alto"] .tarjeta,
:root[data-contraste="alto"] .opcion,
:root[data-contraste="alto"] .accion,
:root[data-contraste="alto"] .pregunta,
:root[data-contraste="alto"] .unidad { border: 2px solid var(--linea); }
```

Espaciado amplio (WCAG 1.4.12): más aire entre líneas, letras y palabras. Ayuda a leer con dislexia, baja visión o cuando cuesta concentrarse.

```css
:root[data-espaciado="amplio"] body { line-height: 1.8; letter-spacing: 0.06em; word-spacing: 0.12em; }
:root[data-espaciado="amplio"] p { margin-bottom: 0.6em; }
```

box-sizing: border-box hace que el ancho incluya el relleno y el borde. Sin esto, un botón de width:100% con padding se saldría de la pantalla.

```css
* { box-sizing: border-box; }

html, body {
  margin: 0;
  background: var(--fondo);
  color: var(--texto);
  font-family: 'Nunito', system-ui, -apple-system, 'Segoe UI', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

button, input { font-family: inherit; }
button { cursor: pointer; }
```

La app ocupa como máximo el ancho de un móvil, centrada en pantallas grandes

Móvil primero: el diseño está pensado para unos 390 px de ancho. En una tableta u ordenador no se estira: se queda como un móvil centrado. 100dvh  el alto real visible en el móvil (descuenta la barra del navegador).

```css
#app {
  max-width: 480px;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}

.pantalla {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: max(16px, env(safe-area-inset-top)) 20px 0;
}
```

Oculta algo a la vista pero no a los lectores de pantalla. Lo usamos con el &lt;input type"file">: se ve la zona bonita (su &lt;label>), pero el input sigue existiendo para que funcione.

```css
.oculto-visual {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
}
```

##### Chips de arriba (racha, protector, XP)

```css
.barra-superior { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.chips { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.chip {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 6px 12px; border-radius: 999px;
  font-size: 0.875rem; font-weight: 800;
}
.chip svg { width: 16px; height: 16px; }
.chip-racha { background: var(--melocoton); color: var(--melocoton-texto); }
.chip-protector { background: var(--lavanda); color: var(--lavanda-texto); }
.chip-xp { background: var(--menta); color: var(--menta-texto); }
```

##### Saludo y meta diaria

```css
.saludo { display: flex; align-items: center; gap: 10px; margin-top: 12px; }
.saludo h1 { margin: 0; font-size: 1.5rem; font-weight: 800; }
.saludo p { margin: 0; font-size: 0.8125rem; font-weight: 700; color: var(--texto-suave); }

.tarjeta {
  background: var(--blanco); border: 1px solid var(--linea);
  border-radius: var(--radio); padding: 12px 14px;
}
.meta-fila { display: flex; justify-content: space-between; font-size: 0.875rem; font-weight: 700; }
.meta-fila span:last-child { color: var(--texto-suave); }
.barra { height: 12px; background: var(--pista); border-radius: 999px; overflow: hidden; margin-top: 8px; }
.barra > div { height: 100%; background: var(--boton); border-radius: 999px; transition: width .4s ease; }
.nota { margin: 8px 0 0; font-size: 0.8125rem; color: var(--texto-suave); }
```

##### Unidad y camino de lecciones

```css
.unidad {
  margin-top: 16px; background: var(--lavanda); border-radius: 18px;
  padding: 14px 16px; display: flex; justify-content: space-between; align-items: center;
}
.unidad small { display: block; font-size: 0.75rem; font-weight: 800; color: var(--boton-oscuro); letter-spacing: .04em; }
.unidad strong { display: block; font-size: 1.125rem; font-weight: 800; color: var(--lavanda-texto); }
.unidad { flex-wrap: wrap; gap: 8px; }
.unidad > div:first-child { flex: 1 1 160px; min-width: 0; }
.unidad strong, .saludo h1, .pregunta p, .opcion, .dato { overflow-wrap: anywhere; }
.unidad .dominio { font-size: 0.8125rem; font-weight: 800; color: var(--lavanda-texto); text-align: right; }

.camino { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 18px 0 8px; }
.nodo {
  width: 64px; height: 64px; border-radius: 50%; border: none;
  display: flex; align-items: center; justify-content: center;
}
.nodo svg { width: 26px; height: 26px; }
.nodo-hecho { background: var(--menta); color: var(--menta-texto); border: 3px solid var(--menta-borde); }
.nodo-bloqueado { background: var(--bloqueado); color: var(--texto-suave); cursor: default; }
.nodo-actual-envoltorio { display: flex; flex-direction: column; align-items: center; gap: 6px; }
```

La lección actual es más grande y "late" despacio: así la vista sabe dónde está el siguiente paso sin leer nada.

```css
.nodo-actual {
  width: 84px; height: 84px; background: var(--boton); border: 5px solid var(--lavanda-borde);
  animation: latido 2.4s ease-in-out infinite;
}
.nodo-actual svg { width: 34px; height: 34px; }
.etiqueta-empezar {
  background: var(--lavanda-texto); color: var(--blanco);
  font-size: 0.8125rem; font-weight: 800; padding: 5px 12px; border-radius: 999px;
}
@keyframes latido { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
```

##### Tarjetas de acción (errores, repaso, 1 pregunta)

```css
.accion {
  display: flex; align-items: center; gap: 12px; width: 100%;
  border: none; border-radius: var(--radio); padding: 12px 16px; margin-top: 10px;
  text-align: left; font-size: 0.9375rem;
}
.accion strong { display: block; font-weight: 800; }
.accion span.sub { display: block; font-size: 0.8125rem; font-weight: 600; }
.accion > span { flex: 1; }
.accion svg { width: 22px; height: 22px; flex: none; }
.accion-errores { background: var(--rosa); color: var(--rosa-texto); }
.accion-repaso { background: var(--menta); color: var(--menta-texto); }
.accion-una { background: var(--blanco); color: var(--lavanda-texto); border: 2px solid var(--lavanda); }
.accion-escuchar { background: var(--melocoton); color: var(--melocoton-texto); }
```

«Tu siguiente paso»: el botón más visible del inicio, del color del botón principal.

```css
.accion-siguiente { background: var(--boton); color: var(--sobre-boton); padding: 16px; margin-top: 14px; font-size: 1rem; }
.accion-siguiente strong { font-size: 1.0625rem; }
.boton-ajustes { margin-right: -8px; }
```

##### Barra de navegación inferior

sticky: la barra se queda pegada abajo al hacer scroll, sin tapar el contenido final.

```css
.nav {
  position: sticky; bottom: 0; margin-top: auto;
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  background: var(--blanco); border-top: 1px solid var(--linea);
  padding: 8px 8px max(14px, env(safe-area-inset-bottom));
}
.nav button {
  background: none; border: none; min-height: 48px; min-width: 0; overflow-wrap: anywhere; text-align: center;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  font-size: 0.75rem; font-weight: 700; color: var(--texto-suave);
}
.nav button[aria-current="page"] { color: var(--boton-oscuro); font-weight: 800; }
.nav svg { width: 24px; height: 24px; }
```

##### Lección

```css
.cabecera-leccion { display: flex; align-items: center; gap: 12px; }
.boton-icono {
  width: 44px; height: 44px; border-radius: 50%; border: none; background: none;
  display: flex; align-items: center; justify-content: center; flex: none;
}
.boton-icono { color: var(--texto-suave); }
.boton-icono svg { width: 22px; height: 22px; }
.pregunta .boton-icono { color: var(--boton-oscuro); }
.progreso { flex: 1; height: 14px; background: var(--pista); border-radius: 999px; overflow: hidden; }
.progreso > div { height: 100%; background: var(--boton); border-radius: 999px; transition: width .3s ease; }
```

La espiral de Fidget: temporizador visual + juguete antiestrés

```css
.espiral-temporizador {
  width: 52px; height: 52px; border-radius: 50%; border: none; background: var(--blanco);
  padding: 0; display: flex; align-items: center; justify-content: center; flex: none;
}
.espiral-temporizador .giro { transform-origin: 26px 26px; transition: transform 1.2s cubic-bezier(.2,.8,.2,1); }
.contexto { margin: 4px 0 0; font-size: 0.8125rem; font-weight: 700; color: var(--texto-suave); }

.pregunta {
  margin-top: 18px; background: var(--lavanda); border-radius: 20px; padding: 18px;
  display: flex; gap: 12px; align-items: flex-start;
}
.pregunta p { margin: 0; flex: 1; font-size: 1.25rem; line-height: 1.35; font-weight: 800; color: var(--lavanda-texto); }
.pregunta .boton-icono { background: var(--blanco); }

.opciones { display: flex; flex-direction: column; gap: 10px; padding-top: 18px; }
```

Respuestas grandes (56 px de alto como mínimo): fáciles de tocar con el pulgar en el bus. La guía de accesibilidad pide al menos 44 px.

```css
.opcion {
  text-align: left; padding: 14px 16px; min-height: 56px; border-radius: var(--radio);
  border: 2px solid var(--linea); background: var(--blanco); color: var(--texto);
  font-size: 1rem; font-weight: 700; display: flex; justify-content: space-between; align-items: center; gap: 8px;
}
.opcion:active { transform: scale(.98); }
.opcion-correcta { border-color: var(--menta-borde); background: var(--menta); color: var(--menta-texto); font-weight: 800; }
.opcion-fallada { border-color: var(--fallo-borde); background: var(--rosa); color: var(--rosa-texto); }
.opcion[disabled] { cursor: default; }

.respuesta-tarjeta {
  margin-top: 14px; padding: 16px; border-radius: var(--radio);
  background: var(--blanco); border: 2px dashed var(--lavanda-borde);
  font-size: 1.125rem; font-weight: 700; line-height: 1.4;
}

.espaciador { flex: 1; min-height: 16px; }
```

Panel de abajo con la explicación

Panel de explicación: sube desde abajo, cerca del pulgar, con el color del resultado (menta si aciertas, rosa suave si fallas: nunca rojo fuerte).

```css
.panel {
  margin: 16px -20px 0; padding: 18px 20px max(24px, env(safe-area-inset-bottom));
  border-radius: 24px 24px 0 0; animation: subir .25s ease-out;
}
.panel h2 { margin: 0; font-size: 1.125rem; font-weight: 800; }
.panel p { margin: 6px 0 0; font-size: 0.9375rem; line-height: 1.45; }
.panel-bien { background: var(--menta); color: var(--menta-texto); }
.panel-mal { background: var(--rosa); color: var(--rosa-texto); }
.panel-neutro { background: var(--blanco); border-top: 1px solid var(--linea); }
@keyframes subir { from { transform: translateY(30px); opacity: 0; } to { transform: none; opacity: 1; } }

.boton {
  display: flex; align-items: center; justify-content: center; width: 100%;
  min-height: 52px; border-radius: 999px; border: none; margin-top: 12px;
  background: var(--boton); color: var(--sobre-boton); font-size: 1.0625rem; font-weight: 800;
}
.boton:active { transform: scale(.98); }
a.boton { text-decoration: none; }
.boton-pequeno { min-height: 44px; font-size: 0.875rem; margin-top: 8px; }
.nota-pequena { display: block; font-size: 0.8125rem; color: inherit; }
.celebracion .nota-pequena { color: var(--texto-suave); }
.dato { display: block; font-size: 1rem; font-weight: 800; }
.icono-racha { background: var(--melocoton); color: var(--melocoton-texto); width: 44px; height: 44px; flex: none; }
.zona-archivo .circulo-icono { color: var(--lavanda-texto); }
.boton-secundario { background: var(--blanco); color: var(--boton-oscuro); border: 2px solid var(--lavanda); }
.fila-botones { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.fila-botones .boton { margin-top: 12px; }
.boton-bien { background: #0E5E3E; }
.boton-mal { background: #8E1B2E; }

.aviso-tiempo {
  margin-top: 12px; background: var(--melocoton); color: var(--melocoton-texto);
  border-radius: var(--radio); padding: 10px 14px; font-size: 0.875rem; font-weight: 700;
}
```

##### Celebración

```css
.celebracion { align-items: center; text-align: center; padding-top: 48px; }
```

Logo de Fidget: dormida en la carga y despierta en el inicio.

```css
.logo-fidget { flex: none; height: auto; }
.logo-carga { max-width: 70%; height: auto; }
.logo-despierta { animation: despertar 0.5s ease-out; }
@keyframes despertar { 0% { transform: scale(0.94); } 60% { transform: scale(1.05); } 100% { transform: scale(1); } }
.celebracion h1 { margin: 16px 0 0; font-size: 1.75rem; font-weight: 800; color: var(--lavanda-texto); }
.celebracion > p { margin: 6px 0 0; font-size: 1rem; color: var(--texto-suave); }
.estadisticas { width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 24px; }
.estadistica { border-radius: var(--radio); padding: 14px 8px; }
.estadistica small { display: block; font-size: 0.75rem; font-weight: 800; }
.estadistica strong { display: block; font-size: 1.5rem; font-weight: 800; margin-top: 4px; }
.celebracion .tarjeta { width: 100%; margin-top: 14px; display: flex; align-items: center; gap: 12px; text-align: left; }
.celebracion .pie { margin: 10px 0 max(24px, env(safe-area-inset-bottom)); font-size: 0.8125rem; color: var(--texto-suave); }
.fidget-salta { animation: salto 1s ease-in-out 2; }
@keyframes salto { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-14px); } }
```

##### Subir contenido

```css
.titulo-pantalla { display: flex; align-items: center; gap: 8px; margin-left: -8px; }
.titulo-pantalla h1 { margin: 0; font-size: 1.375rem; font-weight: 800; }
.zona-archivo {
  margin-top: 12px; border: 2px dashed var(--lavanda-borde); background: var(--zona-archivo); border-radius: 20px;
  padding: 24px 16px; display: flex; flex-direction: column; align-items: center; gap: 8px;
  color: var(--lavanda-texto); width: 100%;
}
.zona-archivo strong { font-size: 1.0625rem; }
.zona-archivo small { font-size: 0.8125rem; font-weight: 700; color: var(--boton-oscuro); }
.circulo-icono {
  width: 56px; height: 56px; border-radius: 50%; background: var(--lavanda);
  display: flex; align-items: center; justify-content: center;
}
.errores-lista {
  margin-top: 12px; background: var(--rosa); color: var(--rosa-texto); border-radius: var(--radio);
  padding: 12px 16px; font-size: 0.875rem; line-height: 1.45;
}
.errores-lista ul { margin: 6px 0 0; padding-left: 18px; }
.pildoras { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.pildora { background: var(--lavanda); color: var(--lavanda-texto); font-size: 0.8125rem; font-weight: 800; padding: 6px 12px; border-radius: 999px; min-height: 32px; display: inline-flex; align-items: center; }
button.pildora { min-height: 44px; border: none; }
label.campo { display: block; font-size: 0.875rem; font-weight: 800; margin: 14px 0 6px; }
input.texto {
  width: 100%; min-height: 48px; border-radius: 14px; border: 2px solid var(--linea);
  background: var(--blanco); padding: 0 14px; font-size: 0.9375rem; color: var(--texto);
}
input.texto:focus { border-color: var(--boton); }
.consejo {
  margin-top: 14px; background: var(--melocoton); color: var(--melocoton-texto);
  border-radius: var(--radio); padding: 12px 14px; font-size: 0.875rem; line-height: 1.45;
}
.reglas-examen ul { margin: 6px 0 0; padding-left: 18px; }
.reglas-examen li + li { margin-top: 4px; }
.lista-unidades { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }
.fila-unidad { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 0.875rem; }
.fila-unidad button { background: none; border: none; color: var(--rosa-texto); font-weight: 800; min-height: 44px; }
h2.seccion { font-size: 1rem; font-weight: 800; margin: 22px 0 0; }
```

##### Modo escuchar

```css
.escuchar { align-items: center; text-align: center; }
.escuchar h1 { font-size: 1.375rem; margin: 12px 0 0; }
.escuchar .texto-grande { font-size: 1.25rem; font-weight: 800; color: var(--lavanda-texto); line-height: 1.4; margin: 24px 0 0; min-height: 120px; }
.escuchar .texto-respuesta { font-size: 1.0625rem; font-weight: 700; color: var(--menta-texto); line-height: 1.4; min-height: 60px; }
```

Foco visible para teclado

```css
:focus-visible { outline: 3px solid var(--boton); outline-offset: 2px; }
```

Respeta a quien prefiere menos movimiento

##### Responsive

Móvil primero: todo lo de arriba es para el móvil. Estas reglas solo ADAPTAN el diseño cuando hay más (o menos) espacio. Usamos min-width para ir de pequeño a grande y no al revés.

Móviles pequeños (hasta 360 px, por ejemplo un iPhone SE): todo un poco más compacto para que nada se salga de la pantalla.

```css
@media (max-width: 360px) {
  .pantalla { padding-left: 14px; padding-right: 14px; }
  .panel { margin-left: -14px; margin-right: -14px; }
  .pregunta p { font-size: 1.125rem; }
  .saludo h1 { font-size: 1.3125rem; }
  .chip { padding: 5px 10px; font-size: 0.8125rem; }
  .estadistica strong { font-size: 1.25rem; }
  .nodo-actual { width: 76px; height: 76px; }
}
```

Tablets (desde 600 px): más aire y letras un poco más grandes, pero seguimos en una columna para no dispersar la atención.

```css
@media (min-width: 600px) {
  #app { max-width: 640px; }
  .pantalla { padding-left: 32px; padding-right: 32px; }
  .panel { margin-left: -32px; margin-right: -32px; }
  .pregunta p { font-size: 1.375rem; }
  .opciones { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .opcion { min-height: 72px; }
}
```

Ordenador (desde 960 px): el inicio pasa a dos columnas. A la izquierda, tu progreso y los atajos; a la derecha, el camino de lecciones. La lección sigue en una columna centrada: una pregunta y nada más.

```css
@media (min-width: 960px) {
  #app { max-width: 1040px; }
```

Dos columnas: tu progreso a la izquierda y el mapa a la derecha. La columna izquierda es más corta que el mapa; con sticky se queda fija arriba mientras bajas por el mapa, así no queda un hueco vacío.

```css
  .inicio {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas: "estado camino";
    column-gap: 48px; align-content: start; align-items: start; padding-top: 32px;
  }
  .zona-estado { grid-area: estado; position: sticky; top: 24px; }
  .zona-camino { grid-area: camino; background: var(--blanco); border: 1px solid var(--linea); border-radius: 24px; padding: 16px 0 24px; }
  .nav { max-width: 1040px; width: 100%; margin-left: auto; margin-right: auto; border-radius: 20px 20px 0 0; }
  .pantalla:not(.inicio) { width: 100%; max-width: 720px; margin: 0 auto; }
  .panel { margin-left: 0; margin-right: 0; border-radius: 24px; margin-bottom: 24px; }
  .celebracion .estadisticas { max-width: 520px; }
}
```

Si el móvil pide más contraste, aplicamos el alto contraste aunque no lo elijas en Ajustes.

```css
@media (prefers-contrast: more) {
  :root:not([data-contraste="normal"]) { --texto: #000000; --texto-suave: #1F1D2B; --linea: #2B2A35; --boton: #3F37B8; }
}
```

Modos de alto contraste de Windows y Android (forced-colors): el sistema pone sus propios colores, así que los bordes son lo único que separa cada botón. Les damos borde a todos y marcamos el progreso con Highlight.

```css
@media (forced-colors: active) {
  .opcion, .boton, .nodo, .accion, .chip, .espiral-temporizador, .tarjeta, .pregunta, .unidad, .panel { border: 2px solid ButtonText; }
  .opcion-correcta { border: 4px solid Highlight; }
  .opcion-fallada { border: 4px dashed ButtonText; }
  .barra > div, .progreso > div { background: Highlight; forced-color-adjust: none; }
}
```

El foco de teclado siempre se ve; el de un título enfocado por código, no.

```css
:focus:not(:focus-visible) { outline: none; }
```

Animaciones desactivadas en Ajustes.

```css
:root[data-movimiento="reducido"] *, :root[data-movimiento="reducido"] *::before, :root[data-movimiento="reducido"] *::after { animation: none !important; transition: none !important; }
```

Ajustes

```css
fieldset.grupo { border: 1px solid var(--linea); border-radius: var(--radio); padding: 12px 14px; margin: 14px 0 0; background: var(--blanco); }
fieldset.grupo legend { font-weight: 800; font-size: 0.9375rem; padding: 0 6px; }
.opciones-radio { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.opciones-radio label { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border: 2px solid var(--linea); border-radius: 999px; font-weight: 700; cursor: pointer; }
.opciones-radio input { width: 20px; height: 20px; accent-color: var(--boton); }
.opciones-radio label:has(input:checked) { border-color: var(--boton); background: var(--lavanda); color: var(--lavanda-texto); }
.interruptor { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; padding: 6px 0; border-bottom: 1px solid var(--linea); cursor: pointer; }
.interruptor:last-child { border-bottom: none; }
.interruptor span small { display: block; font-size: 0.8125rem; color: var(--texto-suave); font-weight: 600; }
.interruptor span { font-weight: 700; }
.interruptor input { width: 24px; height: 24px; flex: none; accent-color: var(--boton); }
input[type="range"] { width: 100%; accent-color: var(--boton); min-height: 44px; }
.dia-dificil { margin-top: 14px; background: var(--melocoton); color: var(--melocoton-texto); border-radius: var(--radio); padding: 14px; }
.dia-dificil p { margin: 4px 0 0; font-size: 0.875rem; }
```

Si en los ajustes del móvil pides "reducir movimiento", quitamos las animaciones.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}

.accion-escrita { background: var(--melocoton); color: var(--melocoton-texto); }
.supuesto { margin-top: 14px; }
.supuesto .seccion { margin-top: 0; }
.apartados, .pasos, .orden { list-style: none; margin: 0; padding: 0; }
.apartado { padding: 10px 0; border-top: 1px solid var(--linea); }
.apartado:first-child { border-top: none; }
.apartado p { margin: 0 0 8px; font-size: 0.9375rem; line-height: 1.45; overflow-wrap: anywhere; }
.niveles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.nivel {
  min-height: 44px; border-radius: 14px; border: 2px solid var(--lavanda-borde); background: var(--blanco);
  color: var(--lavanda-texto); font: inherit; font-size: 0.875rem; font-weight: 800;
  display: flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 8px;
}
.nivel svg { width: 18px; height: 18px; flex: none; }
.nivel-hecho { background: var(--menta); border-color: var(--menta-borde); color: var(--menta-texto); }
.nivel-actual { background: var(--boton); border-color: var(--boton); color: var(--sobre-boton); }
.nivel-bloqueado { background: var(--bloqueado); border-color: var(--bloqueado); color: var(--texto-suave); }
.pildora-repaso { background: var(--rosa); color: var(--rosa-texto); min-height: 24px; padding: 2px 10px; }
.nivel-chip { flex: 1; margin: 0; font-weight: 800; color: var(--lavanda-texto); }
.enunciado { margin-top: 12px; background: var(--blanco); border: 1px solid var(--linea); border-radius: var(--radio); padding: 4px 14px; }
.enunciado summary { min-height: 44px; display: flex; align-items: center; font-weight: 800; cursor: pointer; color: var(--boton-oscuro); }
.enunciado p { margin: 0 0 12px; line-height: 1.5; overflow-wrap: anywhere; }
.pasos { margin-top: 12px; display: grid; gap: 10px; }
.paso { background: var(--blanco); border: 1px solid var(--linea); border-radius: var(--radio); padding: 12px 14px; overflow-wrap: anywhere; }
.paso p { margin: 4px 0 0; line-height: 1.5; }
.paso-actual { border: 2px solid var(--boton); }
.paso-hueco { border: 2px dashed var(--lavanda-borde); }
.etiqueta-paso { display: block; font-weight: 800; color: var(--lavanda-texto); }
.porque { color: var(--texto-suave); }
.escrito { background: var(--zona-archivo); border-radius: 12px; padding: 10px 12px; margin: 8px 0; white-space: pre-wrap; overflow-wrap: anywhere; }
textarea.texto {
  width: 100%; margin-top: 8px; border-radius: 14px; border: 2px solid var(--linea); background: var(--blanco);
  padding: 10px 14px; font: inherit; font-size: 0.9375rem; color: var(--texto); line-height: 1.5; resize: vertical;
}
textarea.texto:focus { border-color: var(--boton); }
.orden { margin-top: 10px; display: grid; gap: 8px; }
.fila-orden {
  display: flex; align-items: center; gap: 8px; background: var(--blanco); border: 2px solid var(--linea);
  border-radius: var(--radio); padding: 8px 6px 8px 10px;
}
.fila-orden .numero { flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--lavanda); color: var(--lavanda-texto); font-weight: 800; display: flex; align-items: center; justify-content: center; }
.contenido-orden { flex: 1; min-width: 0; display: grid; gap: 2px; overflow-wrap: anywhere; }
.flechas { display: flex; flex-direction: column; flex: none; }
.flechas .boton-icono[disabled] { opacity: .35; }
.orden-bien { border-color: var(--menta-borde); background: var(--menta); color: var(--menta-texto); }
.orden-mal { border-color: var(--fallo-borde); border-style: dashed; }
.grupo-nota { border: none; margin: 10px 0 0; padding: 0; }
.grupo-nota legend { font-size: 0.875rem; font-weight: 700; padding: 0; margin-bottom: 2px; }
.notas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.notas .boton { margin-top: 4px; padding: 6px 4px; background: var(--blanco); color: var(--texto); border: 2px solid var(--linea); }
.notas .nota-bien[aria-pressed="true"] { background: var(--menta); border-color: var(--menta-borde); color: var(--menta-texto); }
.notas .nota-medias[aria-pressed="true"] { background: var(--melocoton); border-color: var(--melocoton-borde); color: var(--melocoton-texto); }
.notas .nota-falta[aria-pressed="true"] { background: var(--rosa); border-color: var(--fallo-borde); color: var(--rosa-texto); }
.notas .boton[aria-pressed="true"]::before { content: "✓ "; }
.boton[disabled] { opacity: .5; cursor: default; }
@media (min-width: 600px) { .niveles { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (forced-colors: active) {
  .nivel, .paso, .fila-orden, .enunciado, .notas .boton { border: 2px solid ButtonText; }
  .nivel-actual, .orden-bien, .notas .boton[aria-pressed="true"] { border: 4px solid Highlight; }
  .orden-mal { border: 4px dashed ButtonText; }
}

.accion-simulacro { background: var(--lavanda); color: var(--lavanda-texto); }
.minutos-restantes { margin: 4px 0 0; font-size: 0.875rem; font-weight: 800; color: var(--lavanda-texto); }
.accion-progreso { background: var(--menta); color: var(--menta-texto); }
.lista-temas { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 8px; }
.fila-tema {
  width: 100%; min-height: 56px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
  background: var(--blanco); border: 1px solid var(--linea); border-radius: var(--radio); padding: 10px 14px;
  font: inherit; color: var(--texto); text-align: left;
}
.fila-tema > span { min-width: 0; overflow-wrap: anywhere; }
.fila-tema strong { display: block; }
.fila-tema svg { width: 20px; height: 20px; flex: none; color: var(--boton-oscuro); }
.fila-tema-actual { border: 2px solid var(--boton); }
.fila-estatica { cursor: default; }
.boton-ajustado { width: auto; flex: none; padding: 0 16px; margin-top: 0; }
.opcion-elegida { border-color: var(--boton); background: var(--lavanda); color: var(--lavanda-texto); font-weight: 800; }
.nota-grande { font-size: 2.25rem; font-weight: 800; margin: 4px 0; color: var(--lavanda-texto); }
.nota-grande-caso { font-weight: 800; margin: 12px 0 0; color: var(--lavanda-texto); }
.tarjeta-bloque { margin-top: 8px; display: grid; gap: 6px; }
.barra-fina { height: 10px; margin: 0; }
.criterios { margin-top: 14px; }
@media (forced-colors: active) {
  .fila-tema, .opcion-elegida { border: 2px solid ButtonText; }
  .fila-tema-actual, .opcion-elegida { border: 4px solid Highlight; }
}
```

Plan hasta el examen

```css
.tarjeta-plan { margin-top: 10px; }
.tarjeta-plan h2 { margin: 0 0 4px; font-size: 1rem; }
.tarjeta-plan p { margin: 4px 0; }
.lista-plan { margin: 4px 0 0; padding: 0; list-style: none; }
.boton-enlace { min-height: 44px; padding: 8px 0; border: 0; background: none; color: var(--lavanda-texto); font: inherit; font-weight: 700; text-align: left; text-decoration: underline; cursor: pointer; }
```

Hito de racha

```css
.hito { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; margin-top: 12px; padding: 14px; border-radius: 16px; background: var(--melocoton); color: var(--melocoton-texto); }
.hito-numero { display: inline-flex; align-items: center; gap: 6px; font-size: 2rem; font-weight: 800; animation: latido-hito 0.6s ease-in-out 3; }
@keyframes latido-hito { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }
@media (prefers-reduced-motion: reduce) { .hito-numero { animation: none; } }
.texto[type="date"], .texto[type="time"] { display: block; width: 100%; min-width: 0; max-width: 100%; box-sizing: border-box; }
fieldset.grupo { min-width: 0; }
```

Mapa del temario

```css
.mapa-cabecera { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; width: 100%; font-weight: 700; font-size: 0.875rem; }
.chip-cofre svg { width: 16px; height: 16px; }
.chip-cofre { background: var(--melocoton); color: var(--melocoton-texto); }
.mapa { position: relative; width: 280px; max-width: 100%; margin: 8px auto 4px; }
.mapa-linea { position: absolute; inset: 0; pointer-events: none; }
.mapa-linea polyline { fill: none; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
.linea-pendiente { stroke: var(--linea); stroke-dasharray: 2 12; }
.linea-hecha { stroke: var(--menta-borde); }
.parada { position: absolute; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 4px; width: 132px; text-align: center; }
.parada .nodo { width: 64px; height: 64px; font-weight: 800; font-size: 1.1rem; }
.parada-actual .nodo { width: 84px; height: 84px; }
.parada-pendiente { background: var(--blanco); color: var(--texto-suave); border: 3px solid var(--linea); }
.parada-dominada { background: var(--melocoton); color: var(--melocoton-texto); border: 3px solid var(--melocoton-borde); }
.parada-nombre { font-size: 0.75rem; line-height: 1.25; color: var(--texto-suave); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.pips { display: flex; gap: 4px; }
.pip { width: 10px; height: 10px; border-radius: 50%; box-sizing: border-box; border: 2px solid var(--menta-borde); background: transparent; }
.pip-hecho { background: var(--menta-borde); }
.gata-mapa { position: absolute; width: 76px; height: 76px; padding: 0; border: 0; background: none; cursor: pointer; z-index: 1; }
.gata-mapa svg { display: block; width: 76px; height: 76px; }
.gata-contenta svg { animation: maullido 0.6s ease-in-out 1; }
@keyframes maullido { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-10deg) scale(1.1); } 75% { transform: rotate(10deg) scale(1.1); } }
.dato-dia { width: 100%; margin-top: 8px; border: 2px solid var(--lavanda-borde); font-size: 0.875rem; }
.dato-dia .nota-pequena { margin-top: 4px; color: var(--texto-suave); }
.unidad .boton { margin-top: 8px; }
```

Cofres y comodín

```css
.cofre-premio { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; margin-top: 12px; padding: 14px; border-radius: 16px; background: var(--melocoton); color: var(--melocoton-texto); }
.cofre-grande { animation: abrir 0.7s ease-out 1; }
@keyframes abrir { 0% { transform: scale(0.6) rotate(-10deg); } 60% { transform: scale(1.2) rotate(6deg); } 100% { transform: scale(1) rotate(0); } }
.boton-comodin { margin-top: 10px; align-self: flex-start; }
```

Ventanilla

```css
.accion-ventanilla { background: var(--menta); color: var(--menta-texto); }
.ventanilla-intro { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; margin: 8px 0 16px; }
.ficha-solicitud { margin: 8px 0 12px; padding: 16px; border-radius: 16px; border: 2px solid var(--lavanda-borde); background: var(--blanco); }
.ficha-solicitud h2 { margin: 0 0 6px; font-size: 1.1rem; }
.ficha-solicitud ul, .lista-fallos { margin: 0; padding-left: 20px; }
.ficha-solicitud li, .lista-fallos li { margin: 4px 0; }
.pregunta-ventanilla { margin: 4px 0 8px; }
```

La gata habla al terminar

```css
.fin-gata { display: flex; align-items: center; justify-content: center; gap: 4px; width: 100%; }
.bocadillo-fin { position: relative; max-width: 180px; margin: 0; padding: 10px 12px; border-radius: 16px; background: var(--blanco); border: 2px solid var(--lavanda-borde); color: var(--texto); font-size: 0.9375rem; font-weight: 700; text-align: left; }
.bocadillo-fin::before { content: ''; position: absolute; left: -9px; top: 50%; width: 14px; height: 14px; background: var(--blanco); border-left: 2px solid var(--lavanda-borde); border-bottom: 2px solid var(--lavanda-borde); transform: translateY(-50%) rotate(45deg); }
```

### Configuración y textos

#### `js/config.js`

Todos los números de la app en un solo sitio. Si quieres lecciones de 5 preguntas o una meta de 80 XP, cambias una línea aquí y nada más.

```js
export const CONFIG = {
  metaXP: 50,                 // XP para cumplir la meta del día
  preguntasPorLeccion: 10,    // tamaño de cada lección
  minimoDia: 10,              // preguntas para que el día cuente en la racha
  minutosSesion: 4,           // lo que tarda en llenarse la espiral
  xpAcierto: 10,
  xpFallo: 2,                 // también se gana algo por intentarlo
  xpLeccion: 10,              // bonus al terminar una lección
  maxErroresPorRonda: 10,
  metaXPDiaDificil: 20,       // meta reducida en un día difícil
  minimoDiaDificil: 5,        // preguntas para que cuente la racha en un día difícil
  preguntasModoEscuchar: 15,
  // Prueba escrita: minutos del nivel Resolver (si el supuesto no dice otros)
  // y XP por sesión de supuesto y por cada paso que te sale bien.
  minutosSupuesto: 10,
  xpSupuesto: 10,
  xpPaso: 2,
  preguntasSimulacro: 100,
  // Las bases de GSI dan un máximo de 90 minutos para las 100 preguntas.
  minutosSimulacro: 90,
  preguntasSimulacroCorto: 25,
  minutosSimulacroCorto: 25,
  // Aviso del simulacro cuando quedan estos minutos (además del aviso a mitad).
  minutosAvisoFinal: 10,
  penalizacionError: 1 / 3,
  notaMaxima: 50,
  notaAprobado: 25,
  minimoParaEstadistica: 5,
};
```

Los bloques del temario en orden de prioridad de estudio: primero la ley (Bloque I), luego sistemas (IV), desarrollo (III) y tecnología básica (II). Cambiar el orden aquí cambia el orden de la lista de temas.

```js
export const BLOQUES = [
  { id: 'I', titulo: 'Organización del Estado y Administración electrónica' },
  { id: 'IV', titulo: 'Sistemas y comunicaciones' },
  { id: 'III', titulo: 'Desarrollo de sistemas' },
  { id: 'II', titulo: 'Tecnología básica' },
];
```

Valores por defecto de la pantalla Ajustes. Para añadir un ajuste nuevo:
1) ponlo aquí, 2) añade su control en pantallas/ajustes.js y
3) si cambia el aspecto, aplícalo en accesibilidad.js. Nada más.

```js
export const AJUSTES_INICIALES = {
  nombre: '',
  letra: 'normal',          // normal · grande · muy-grande
  tema: 'auto',             // auto (según el móvil) · claro · oscuro
  contraste: false,
  espaciado: false,
  temporizador: true,
  animaciones: true,
  velocidadVoz: 0.95,
  fechaExamen: '',
  horaRecordatorio: '19:00',
};
```

Dónde se guarda tu progreso en el móvil. VERSION_DATOS sube si algún día cambia la forma de los datos: estado.js sabrá convertir los antiguos.

```js
export const CLAVE = 'fidget-study-v1';
export const VERSION_DATOS = 2;
```

#### `js/textos.js`

```js
import { CONFIG } from './config.js';
import { TE } from './textos-estudio.js';
import { TS } from './textos-supuestos.js';
import { TJ, TM, TV } from './textos-ventanilla.js';
import { plural } from './utilidades.js';
```

Todas las frases de la interfaz están aquí. Así:
- cambiar una palabra es cambiarla en un solo sitio;
- el vocabulario sigue los lineamientos de LINEAMIENTOS.md: segunda persona
(tú), sin masculino genérico, sin culpa, sin condescendencia;
- una prueba automática (tests/lenguaje.test.js) revisa este archivo;
- traducir la app a otro idioma sería copiar este archivo y traducirlo. Las frases que llevan números son funciones: T.racha(3) → "3 días".

```js
export const T = {
  app: 'Fidget Study',
  cargando: 'Despertando a Fidget…',

  nav: { inicio: 'Inicio', temas: 'Temas', practicar: 'Practicar', progreso: 'Progreso', etiqueta: 'Navegación' },
  volver: 'Volver al inicio',
  volverAjustes: 'Volver a Ajustes',

  inicio: {
    saludo: (nombre) => (nombre ? `Hola, ${nombre}` : 'Hola'),
    hoyCuenta: 'Hoy ya cuenta para tu racha',
    teEspera: 'Fidget te espera para una vuelta más',
    racha: (n) => plural(n, 'día', 'días'),
    protector: 'Protector de racha de esta semana',
    meta: 'Meta de hoy',
    metaDificil: 'Meta de hoy (día difícil)',
    metaCumplida: 'Meta cumplida. Todo lo que hagas ahora es extra.',
    faltaXP: (n) => `Te faltan ${n} XP: una lección corta`,
    bloque: (b, hechas, total) => `BLOQUE ${b} · ${hechas}/${total} LECCIONES`,
    aprendido: 'aprendido',
    temaCompletado: '¡Tema completado! Repite cualquier lección o sube un tema nuevo.',
    leccionHecha: (n) => `Lección ${n} completada. Repetir`,
    empezarLeccion: (n) => `Empezar lección ${n}`,
    leccionBloqueada: (n) => `Lección ${n} bloqueada`,
    empezar: (min) => `Empezar · ${min} min`,
    zonaProgreso: 'Tu progreso',
    zonaCamino: 'Camino de lecciones',
    una: 'Solo 1 pregunta',
    unaSub: 'Para arrancar cuando cuesta empezar',
    repaso: 'Repaso de hoy',
    repasoSub: (n) => `${plural(n, 'pregunta toca', 'preguntas tocan')} hoy`,
    errores: 'Practicar errores',
    erroresSub: (n) => plural(n, 'pregunta que fallaste', 'preguntas que fallaste'),
    abrirAjustes: 'Ajustes',
    // «Tu siguiente paso»: la app decide por ti qué toca ahora.
    siguientePaso: 'Tu siguiente paso',
    pasoRepaso: (n) => `Repaso de hoy · ${plural(n, 'pregunta', 'preguntas')}`,
    pasoLeccion: (n, tema) => `Lección ${n} · ${tema}`,
    pasoErrores: (n) => `Practicar errores · ${plural(n, 'pregunta', 'preguntas')}`,
    pasoSimulacro: 'Tema terminado: prueba un simulacro corto',
  },

  leccion: {
    titulo: { leccion: (n) => `Lección ${n}`, errores: 'Practicar errores', erroresTema: 'Practicar fallos del tema', repaso: 'Repaso de hoy', una: 'Solo 1 pregunta' },
    contexto: (titulo, i, total, tema) => `${titulo} · ${i} de ${total} · ${tema}`,
    salir: 'Salir de la lección',
    escuchar: 'Escuchar la pregunta',
    temporizador: `Temporizador de ${CONFIG.minutosSesion} minutos. Toca para girar la espiral`,
    girar: 'Toca para girar la espiral',
    correctaOculto: '(correcta)',
    tuRespuesta: '(tu respuesta)',
    piensa: 'Piensa la respuesta y luego dale la vuelta.',
    verRespuesta: 'Ver respuesta',
    teLaSabias: '¿Te la sabías?',
    noMeLaSe: 'No me la sé',
    meLaSe: 'Me la sé',
    bien: ['¡Bien!', '¡Eso es!', '¡Genial!', '¡Lo tienes!'],
    mal: ['Casi.', 'No pasa nada.', 'Ahora ya lo sabes.'],
    xp: (n) => `+${n} XP`,
    laCorrecta: (letra) => `La correcta es la <b>${letra}</b>:`,
    truco: 'Truco:',
    volvera: 'Te la volveré a preguntar más tarde.',
    continuar: 'Continuar',
    avisoTiempoDe: (min) => `¡Ya van ${min} minutos! Puedes salir aquí (lo hecho cuenta) o seguir.`,
    anuncioPregunta: (i, total) => `Pregunta ${i} de ${total}`,
    anuncioBien: `Correcto. Más ${CONFIG.xpAcierto} XP.`,
    anuncioMal: (letra) => `Incorrecto.${letra ? ` La correcta es la ${letra}.` : ''}`,
  },

  fin: {
    una: '¡Arrancaste!',
    leccion: '¡Lección completada!',
    ronda: '¡Ronda completada!',
    metaCumplida: 'Has cumplido tu meta de hoy',
    faltaMeta: (n) => `Te faltan ${n} XP para la meta de hoy`,
    xp: 'XP',
    aciertos: 'Aciertos',
    tiempo: 'Tiempo',
    minutos: (n) => `${n} min`,
    racha: (n) => `${plural(n, 'día', 'días')} de racha`,
    hoyCuenta: 'Hoy ya cuenta',
    faltanPreguntas: (n) => `Te faltan ${plural(n, 'pregunta', 'preguntas')} para que hoy cuente`,
    otraUna: 'Otra más',
    otra: `Una más (${CONFIG.minutosSesion} min)`,
    terminar: 'Terminar por hoy',
    pararBien: 'Parar ahora también está bien',
    pararRacha: ': la racha ya cuenta',
    frases: {
      tema: ['¡Tema terminado! Salto al siguiente en el mapa.', '¡Otro tema al saco! Te espero en la siguiente parada.'],
      perfecta: ['¡Todas bien! Esto ya es tuyo.', 'Ni un fallo. Así se construye una oposición.'],
      bien: ['¡Muy bien! Las que fallaste volverán para repasarlas.', 'Buen ritmo. Lo que falta, lo repasamos en otra vuelta.'],
      flojo: ['Los fallos también enseñan: volverán y te saldrán mejor.', 'Hoy has entrenado lo que más cuesta. Eso es avanzar.'],
    },
  },

  subir: {
    titulo: 'Añadir contenido',
    elegir: 'Elegir archivo',
    formatos: '.json o .csv · puedes elegir varios a la vez',
    noLeido: 'No he podido leer el archivo:',
    masErrores: (n) => `…y ${plural(n, 'error más', 'errores más')}.`,
    detectado: 'Archivo detectado',
    encontradas: (n) => plural(n, 'pregunta encontrada', 'preguntas encontradas'),
    leccion: (i, n) => `Lección ${i} · ${n}`,
    seDivide: `Se divide sola en lecciones cortas de ${CONFIG.preguntasPorLeccion} preguntas`,
    nombreUnidad: 'Nombre del tema',
    crear: 'Crear tema',
    consejo: '¿Tienes un PDF? Pásaselo a tu IA de confianza y pídele: «conviértelo en preguntas para Fidget Study con el formato del README».',
    ejemplo: 'Descargar archivo de ejemplo',
    tusTemas: 'Tus temas subidos',
    preguntas: (n) => plural(n, 'pregunta', 'preguntas'),
    quitar: 'Quitar',
    confirmarQuitar: 'Toca otra vez para quitarlo',
    copia: 'Copia de seguridad',
    copiaNota: 'Tu progreso se guarda solo en este móvil. Descarga una copia de vez en cuando.',
    descargar: 'Descargar copia',
    restaurar: 'Restaurar copia',
    abrir: 'Subir preguntas o supuestos',
    abrirSub: 'Archivos JSON o CSV, también los exámenes del INAP',
    restaurada: 'Copia restaurada. Tu progreso ha vuelto.',
    noEsCopia: 'Ese archivo no es una copia de Fidget Study.',
  },

  ajustes: {
    titulo: 'Ajustes',
    dificilTitulo: '¿Hoy va a ser un día difícil?',
    dificilActivo: 'Hoy es un día difícil',
    dificilTexto: `Baja la meta de hoy a ${CONFIG.metaXPDiaDificil} XP y con ${CONFIG.minimoDiaDificil} preguntas mantienes la racha. No tienes que explicar por qué.`,
    dificilActivoTexto: `Tu meta de hoy es ${CONFIG.metaXPDiaDificil} XP y con ${CONFIG.minimoDiaDificil} preguntas ya cuenta para la racha. Cuídate.`,
    activarDificil: 'Activar día difícil',
    desactivarDificil: 'Volver a la meta normal',
    anuncioDificil: 'Día difícil activado. Meta reducida.',
    anuncioNormal: 'Meta normal.',
    nombre: 'Cómo quieres que te salude',
    nombrePista: 'Tu nombre (opcional)',
    letra: 'Tamaño de letra',
    letras: { normal: 'Normal', grande: 'Grande', 'muy-grande': 'Muy grande' },
    colores: 'Colores',
    temas: { auto: 'Como el móvil', claro: 'Claro', oscuro: 'Oscuro' },
    lectura: 'Lectura y concentración',
    contraste: ['Alto contraste', 'Textos más oscuros y bordes marcados'],
    espaciado: ['Espaciado amplio', 'Más aire entre letras, palabras y líneas'],
    temporizador: ['Temporizador en la espiral', 'Desactívalo si el tiempo te agobia'],
    animaciones: ['Animaciones', 'Desactívalas si te distraen o marean'],
    voz: 'Voz del modo escuchar',
    velocidad: 'Velocidad',
    probarVoz: 'Probar la voz',
    frasePrueba: 'Hola, soy Fidget. Así sonará el modo escuchar.',
    nota: 'Los ajustes se guardan solo en este dispositivo.',
    contenido: 'Tu contenido',
  },

  supuestos: TS,
  ventanilla: TV,
  juego: TJ,
  mapa: TM,
  ...TE,

  escuchar: {
    titulo: 'Modo escuchar',
    explicacion: 'Fidget te lee las preguntas y, unos segundos después, la respuesta. Ideal para el bus.',
    invitacion: 'Pulsa empezar y guarda el móvil en el bolsillo.',
    posicion: (i, total) => `${i} de ${total}`,
    parar: 'Parar',
    siguiente: 'Siguiente',
    seguir: 'Seguir escuchando',
    empezar: 'Empezar',
    respuesta: 'Respuesta.',
    truco: 'Truco:',
    fin: 'Fin de la ronda. ¡Muy bien!',
    sinVoz: 'Este navegador no puede leer en voz alta.',
  },
};
```

#### `js/textos-supuestos.js`

```js
import { plural } from './utilidades.js';
```

Todos los textos de la prueba escrita. Están aparte para que textos.js no crezca demasiado; textos.js los incluye como T.supuestos. Mismo estilo que el resto: tú, sin adjetivos con género, sin culpa (ver LINEAMIENTOS.md).

```js
export const TS = {
  accion: 'Prueba escrita',
  accionSub: 'Supuestos prácticos en 4 niveles',
  titulo: 'Prueba escrita',
  intro: 'Cada apartado se practica en 4 niveles: primero lo ves resuelto y, poco a poco, lo resuelves tú.',
  // Los 4 niveles, de más ayuda a menos ayuda.
  niveles: { ver: 'Ver', ordenar: 'Ordenar', completar: 'Completar', resolver: 'Resolver' },
  nivelesAyuda: {
    ver: 'Lee la solución paso a paso y piensa por qué va cada paso.',
    ordenar: 'Coloca los pasos de la solución en orden.',
    completar: 'Escribe los pasos que faltan.',
    resolver: 'Escribe la solución entera o solo un esquema.',
  },
  recomendado: 'Siguiente recomendado',
  recomendadoSub: (titulo, nivel) => `${titulo} · ${nivel}`,
  pendientes: (n) => `${plural(n, 'apartado para repasar', 'apartados para repasar')}`,
  sinSupuestos: 'Todavía no hay supuestos. Sube un archivo con una lista "supuestos" desde Ajustes → Subir preguntas o supuestos.',
  // Las reglas de las bases que hacen que no te corrijan el ejercicio o te bajen nota.
  reglasTitulo: 'En el examen, recuerda',
  reglas: [
    'Resuelve solo uno de los dos supuestos. Si resuelves los dos, no te lo corrigen.',
    'No pongas tu nombre, tu firma ni nada que te identifique.',
    'Escribe sin abreviaturas ni signos raros: lo tiene que entender cualquier persona del tribunal.',
  ],
  apartado: (letra) => `Apartado ${letra}`,
  nivelBloqueado: (nivel) => `${nivel}: se desbloquea al terminar el nivel anterior`,
  empezarNivel: (nivel, apartado) => `${nivel} · apartado ${apartado}`,
  hecho: 'hecho',
  aRepasar: 'a repasar',

  // Pantalla de una sesión.
  salir: 'Salir del supuesto',
  contexto: (nivel, titulo) => `${nivel} · ${titulo}`,
  verCaso: 'Ver el caso',
  escuchar: 'Escuchar en voz alta',
  temporizador: (min) => `Temporizador de ${min} minutos. Toca para girar la espiral`,

  // Nivel Ver: pensar el porqué antes de leerlo es la autoexplicación,
  // una técnica que ayuda a entender y no solo a copiar.
  pasoDe: (i, total) => `Paso ${i} de ${total}`,
  piensaPorque: '¿Por qué crees que va este paso? Piénsalo antes de mirar.',
  verPorque: 'Ver por qué',
  porque: 'Por qué:',
  siguientePaso: 'Siguiente paso',
  terminarVer: 'Ya lo he visto entero',

  // Nivel Ordenar.
  ordenarAyuda: 'Usa las flechas para mover cada paso. Cuando creas que está bien, comprueba.',
  subir: (etiqueta) => `Subir «${etiqueta}»`,
  bajar: (etiqueta) => `Bajar «${etiqueta}»`,
  posicion: (i) => `Posición ${i}`,
  comprobar: 'Comprobar el orden',
  enSuSitio: '(en su sitio)',
  fueraDeSitio: (i) => `(va en la posición ${i})`,
  ordenBien: '¡Orden perfecto!',
  ordenMal: (n, total) => `${n} de ${total} en su sitio. Mira las marcas y prueba otra vez.`,
  verOrden: 'Ver el orden correcto',
  ordenVisto: 'Este es el orden correcto. Lo volverás a ordenar la próxima vez.',
  anuncioOrden: (n, total) => `${n} de ${total} pasos en su sitio.`,

  // Niveles Completar y Resolver. La autoevaluación es privada: nadie más la ve.
  tuTurno: 'Tu turno: escribe este paso',
  escribeAqui: (etiqueta) => `Tu respuesta para «${etiqueta}»`,
  esquemaAyuda: 'Vale con 3 a 5 palabras clave. Lo importante es recordar la idea.',
  resolverAyuda: 'Escribe tu solución. Si hoy cuesta, un esquema con palabras clave también cuenta.',
  tuSolucion: 'Tu solución',
  comparar: 'Comparar con la solución',
  comparaAyuda: 'Compara con lo que escribiste y marca cada punto con sinceridad: nadie más lo ve.',
  modelo: 'Una buena respuesta diría:',
  loQueEscribiste: 'Lo que escribiste:',
  nada: '(en blanco)',
  notas: { bien: 'Lo tengo', medias: 'A medias', falta: 'Me faltó' },
  grupoNota: (etiqueta) => `¿Cómo te salió «${etiqueta}»?`,
  terminar: 'Terminar',
  faltaEvaluar: 'Marca todos los puntos para terminar.',

  // Final de la sesión.
  finTitulo: '¡Apartado trabajado!',
  finXP: (xp) => `+${xp} XP`,
  finAciertos: (a, total) => `${a} de ${total} puntos bien`,
  finFaltan: (n) => `${plural(n, 'punto volverá', 'puntos volverán')} en el repaso.`,
  finSinFaltas: 'Nada pendiente en este apartado.',
  otroApartado: 'Siguiente apartado',
  volverLista: 'Volver a la prueba escrita',
  subirEncontrados: (n) => plural(n, 'supuesto práctico para la prueba escrita', 'supuestos prácticos para la prueba escrita'),
  anuncioFin: (xp) => `Apartado terminado. Más ${xp} XP.`,
};
```

#### `js/textos-estudio.js`

```js
import { CONFIG } from './config.js';
import { plural } from './utilidades.js';
```

Textos de la lista de temas, el simulacro, el progreso y los criterios del tribunal. Los criterios resumen lo que publicó la Comisión Permanente de Selección sobre qué valora en análisis, sistemática y expresión escrita.

```js
export const TE = {
  plan: {
    titulo: 'Tu examen',
    faltan: (n) => (n === 0 ? '¡El examen es hoy! Confía en lo que has trabajado.' : `Faltan ${plural(n, 'día', 'días')} para el examen`),
    estaSemana: (n) => `Esta semana: ${plural(n, 'tema', 'temas')}`,
    todoDominado: 'Ya dominas todos los temas del temario. Ahora, simulacros y repaso.',
    resumen: (pend, total) => `Te quedan ${pend} de ${total} temas por dominar (${80} % aprendido o más).`,
    estudiar: (nombre) => `Estudiar ${nombre}`,
    ajustes: 'Tu examen y tu recordatorio',
    fecha: 'Fecha del examen',
    fechaPista: 'Cuando la sepas. Puedes cambiarla cuando quieras.',
    hora: 'Hora del recordatorio diario',
    descargar: 'Añadir recordatorio a mi calendario',
    descargarNota: 'Se descarga un archivo .ics. Ábrelo y tu calendario creará un aviso diario a esa hora. Para quitarlo, borra el evento del calendario.',
    anuncioDescarga: 'Recordatorio descargado. Ábrelo para añadirlo a tu calendario.',
  },
  hito: {
    titulo: (n) => `¡${n} días de racha!`,
    texto: (n) => (n >= 30 ? 'Esto ya es un hábito. Tu yo del día del examen te lo agradece.' : 'Cada día que vuelves, aunque sea un ratito, cuenta.'),
  },
  temas: {
    titulo: 'Tus temas',
    abrir: 'Ver todos los temas',
    intro: 'Ordenados para estudiar de arriba abajo: primero la ley (Bloque I), luego sistemas y comunicaciones (IV), desarrollo (III) y tecnología básica (II). Los exámenes, del más reciente al más antiguo.',
    bloque: (id, nombre) => `Bloque ${id} · ${nombre}`,
    examenes: 'Exámenes oficiales · por año',
    otros: 'Otros temas',
    fila: (n, pct) => `${plural(n, 'pregunta', 'preguntas')} · ${pct}% aprendido`,
    actual: '(tema actual)',
  },

  subirVarios: {
    resumen: (n) => `${plural(n, 'tema añadido', 'temas añadidos')}.`,
    conErrores: (archivo) => `No se ha podido leer ${archivo}:`,
  },

  simulacro: {
    accion: 'Simulacro de examen',
    accionSub: `Como el real: ${CONFIG.preguntasSimulacro} preguntas en ${CONFIG.minutosSimulacro} minutos`,
    titulo: 'Simulacro de examen',
    intro: `Preguntas mezcladas de todos tus temas y exámenes. Cada error resta un tercio de un acierto y las preguntas en blanco no restan. Para aprobar hacen falta ${CONFIG.notaAprobado} de ${CONFIG.notaMaxima}.`,
    consejo: 'Con 4 opciones, contestar al azar no suma nada de media. Si puedes descartar al menos una opción, sí compensa arriesgar.',
    completo: `Completo · ${CONFIG.preguntasSimulacro} preguntas en ${CONFIG.minutosSimulacro} min`,
    completoSub: 'Con el tiempo de las bases: 90 minutos',
    corto: `Corto · ${CONFIG.preguntasSimulacroCorto} preguntas en ${CONFIG.minutosSimulacroCorto} min`,
    cortoSub: 'Para el bus o un día difícil',
    pocas: (n) => `Solo hay ${plural(n, 'pregunta de test', 'preguntas de test')} en tus temas: el simulacro usará todas.`,
    sinPreguntas: 'Todavía no hay preguntas de test. Sube un tema o un examen para hacer simulacros.',
    contexto: (i, total) => `Pregunta ${i} de ${total}`,
    salir: 'Salir del simulacro',
    temporizador: (min) => `Temporizador de ${min} minutos. Toca para girar la espiral`,
    enBlanco: 'Dejar en blanco',
    enBlancoMarcada: 'En blanco ✓',
    anterior: 'Anterior',
    siguiente: 'Siguiente',
    terminar: 'Terminar y corregir',
    confirmar: (n) => `Te quedan ${plural(n, 'pregunta sin mirar', 'preguntas sin mirar')}. Toca otra vez para corregir.`,
    confirmarListo: 'Toca otra vez para corregir.',
    respondidas: (r, total) => `${r} de ${total} respondidas`,
    finTiempo: 'Se ha acabado el tiempo del examen real. Puedes seguir, pero en el examen ya no contaría.',
    // Los avisos de tiempo, como en el aula: a mitad y al final.
    quedan: (min) => `Quedan ${plural(min, 'minuto', 'minutos')}`,
    avisoMitad: (min) => `Vas por la mitad del tiempo: quedan ${plural(min, 'minuto', 'minutos')}. Mira cuántas te faltan.`,
    avisoFinal: (min) => `Quedan ${plural(min, 'minuto', 'minutos')}. Repasa las que dejaste en blanco.`,
    resultado: 'Tu resultado',
    nota: (n) => `${n} / ${CONFIG.notaMaxima}`,
    aprobado: 'Por encima del 25: ¡aprobarías el primer ejercicio!',
    noAprobado: (falta) => `Te faltan ${falta} puntos para el 25. Repasa los fallos y vuelve a probar otro día.`,
    aciertos: 'Aciertos',
    fallos: 'Fallos',
    blancos: 'En blanco',
    neta: (n) => `Puntuación directa: ${n} (aciertos − fallos ÷ 3)`,
    porTema: 'Por bloque',
    filaTema: (a, total) => `${a} de ${total} bien`,
    revisar: 'Revisar los fallos',
    laCorrecta: (letra, texto) => `Correcta: ${letra} · ${texto}`,
    tuRespuesta: (letra) => `Tu respuesta: ${letra}`,
    practicar: 'Practicar los fallos',
    volver: 'Volver al inicio',
    anuncioFin: (nota) => `Simulacro corregido. Nota: ${nota} de ${CONFIG.notaMaxima}.`,
    elegida: '(elegida)',
  },

  // La pestaña Practicar: todos los atajos de estudio en un solo sitio.
  practicar: {
    titulo: 'Practicar',
    intro: 'Elige cómo quieres estudiar hoy.',
    rapido: 'Para un rato corto',
    examen: 'Como en el examen',
    escuchar: 'Modo escuchar',
    escucharSub: 'Fidget te lee las preguntas. Ideal para el bus',
  },

  progreso: {
    accion: 'Tu progreso',
    accionSub: 'Qué temas te cuestan más',
    titulo: 'Tu progreso',
    flojos: 'Para repasar primero',
    flojosIntro: `Temas con más fallos pendientes (cuenta a partir de ${CONFIG.minimoParaEstadistica} preguntas respondidas).`,
    sinDatos: 'Todavía no hay suficientes respuestas. Haz unas lecciones y aquí verás qué temas te cuestan más.',
    fila: (vistas, total, fallos) => `${vistas} de ${total} vistas · ${plural(fallos, 'fallo pendiente', 'fallos pendientes')}`,
    practicar: (nombre) => `Practicar fallos de ${nombre}`,
    practicarCorto: 'Practicar',
    simulacros: 'Tus simulacros',
    sinSimulacros: 'Aún no has hecho ningún simulacro.',
    filaSimulacro: (fecha, nota, n) => `${fecha} · ${nota} / ${CONFIG.notaMaxima} · ${n} preguntas`,
    supuestos: 'Prueba escrita: nota estimada',
    sinSupuestos: 'Cuando termines un apartado en el nivel Resolver, verás aquí su nota estimada.',
    filaSupuesto: (titulo, letra, nota) => `${titulo} · apartado ${letra}: ${nota} / ${CONFIG.notaMaxima}`,
    porBloque: 'Por bloque',
  },

  criterios: {
    titulo: 'Los otros 20 puntos del tribunal',
    intro: 'Además de la parte técnica (30 puntos), el tribunal valora en conjunto estos tres criterios. Marca cómo te ha salido:',
    analisis: 'Capacidad de análisis (10 puntos)',
    analisisAyuda: 'He usado los datos del enunciado, he planteado alternativas y he justificado la que elijo.',
    sistematica: 'Sistemática (5 puntos)',
    sistematicaAyuda: 'La respuesta sigue un orden lógico, está completa y es coherente.',
    expresion: 'Expresión escrita (5 puntos)',
    expresionAyuda: 'Frases claras y bien construidas, sin faltas de ortografía ni abreviaturas raras.',
    si: 'Sí', medias: 'A medias', no: 'No',
    nota: (n) => `Nota estimada de este apartado: ${n} / ${CONFIG.notaMaxima}`,
    falta: 'Marca también los tres criterios para terminar.',
  },
};
```

#### `js/textos-ventanilla.js`

```js
import { plural } from './utilidades.js';
```

```js
export const TV = {
  titulo: 'Ventanilla',
  accion: 'Ventanilla (Bloque I)',
  accionSub: 'Decide qué haces con cada solicitud',
  intro: 'Hoy atiendes el registro. Llegan solicitudes una a una: decide si la admites, si pides que la subsanen o si la inadmites. Después verás el porqué y el artículo.',
  empezar: 'Abrir la ventanilla',
  contador: (n, total) => `Solicitud ${n} de ${total}`,
  pregunta: '¿Qué haces con esta solicitud?',
  decisiones: { admitir: 'Admitir', subsanar: 'Pedir que la subsane', inadmitir: 'Inadmitir' },
  bien: '¡Bien resuelto!',
  mal: 'Esta no era la decisión',
  loCorrecto: (d) => `Lo correcto: ${d}.`,
  norma: 'Dónde lo dice:',
  siguiente: 'Siguiente solicitud',
  verResultado: 'Cerrar la ventanilla',
  finTitulo: 'Turno terminado',
  finAciertos: (a, t) => `Has resuelto bien ${a} de ${plural(t, 'solicitud', 'solicitudes')}.`,
  finTodo: 'Ni un error. El registro funciona gracias a ti.',
  finRepasa: 'Repasa estas:',
  otroTurno: 'Otro turno',
  volver: 'Volver al inicio',
  anuncio: (bien) => (bien ? 'Correcto.' : 'Incorrecto.'),
};
```

```js
export const TM = {
  progreso: (n, total) => `Tema ${n} de ${total}`,
  cofre: (n) => (n === 1 ? 'Cofre en 1 lección' : `Cofre en ${n} lecciones`),
  empezar: (tema, n, total) => (total > 1 ? `Empezar ${tema}, lección ${n} de ${total}` : `Empezar ${tema}`),
  dominado: 'dominado',
  terminado: 'terminado, aún sin dominar',
  pendiente: 'por empezar',
  tocar: 'Toca a Fidget: dato del día',
  datoTitulo: 'Dato del día:',
  sinDato: 'Sube un tema con trucos y aquí verás uno cada día.',
  verTodo: 'Ver todos los temas',
  seguir: 'Seguir aquí',
  volver: (tema) => `Volver al temario: ${tema}`,
  practicando: 'Estás practicando fuera del temario',
  empezarFuera: (n, total) => `Empezar lección ${n} de ${total}`,
};
```

```js
export const TJ = {
  cofreTitulo: '¡Cofre abierto!',
  cofreTexto: 'Has ganado un comodín 50/50. Úsalo en una pregunta difícil y quitará dos opciones incorrectas.',
  usarComodin: (n) => `Usar comodín 50/50 (te quedan ${n})`,
  anuncioComodin: 'Comodín usado: quedan dos opciones.',
};
```

Casos escritos para Fidget Study. Normativa vigente a 3 de diciembre de 2026.

```js
export const CASOS = [
  { id: 'v01', tramite: 'Solicitud de subvención', datos: ['La presenta una sociedad limitada.', 'Llega en papel, en la oficina de registro.'],
    decision: 'subsanar', porque: 'Las personas jurídicas están obligadas a relacionarse por medios electrónicos. Se les requiere que la presenten por vía electrónica, y cuenta como fecha la de esa presentación.', norma: 'Ley 39/2015, artículos 14.2.a y 68.4' },
  { id: 'v02', tramite: 'Solicitud de una ayuda', datos: ['La presenta una persona física, en su propio nombre.', 'Llega en papel, en la oficina de registro, firmada.'],
    decision: 'admitir', porque: 'Las personas físicas pueden elegir en cada momento si se relacionan con la Administración en papel o por vía electrónica.', norma: 'Ley 39/2015, artículo 14.1' },
  { id: 'v03', tramite: 'Solicitud de inscripción en un registro', datos: ['La presenta una persona física por la sede electrónica.', 'Falta la firma o la acreditación de la voluntad de quien la presenta.'],
    decision: 'subsanar', porque: 'Si la solicitud no reúne los requisitos, se requiere a la persona interesada para que subsane en 10 días. Si no lo hace, se le tiene por desistida.', norma: 'Ley 39/2015, artículos 66 y 68.1' },
  { id: 'v04', tramite: 'Recurso de alzada', datos: ['Contra una resolución expresa notificada hace dos meses y medio.', 'La resolución no pone fin a la vía administrativa.'],
    decision: 'inadmitir', porque: 'Contra un acto expreso, el plazo del recurso de alzada es de un mes. Haber pasado el plazo es causa de inadmisión.', norma: 'Ley 39/2015, artículos 116.d y 122.1' },
  { id: 'v05', tramite: 'Recurso de alzada', datos: ['Contra una resolución expresa notificada hace tres semanas.', 'La resolución no pone fin a la vía administrativa.', 'Lo presenta la persona afectada, identificada y con firma.'],
    decision: 'admitir', porque: 'Está dentro del plazo de un mes y el acto admite alzada porque no pone fin a la vía administrativa.', norma: 'Ley 39/2015, artículos 121 y 122.1' },
  { id: 'v06', tramite: '«Recurso de reposición»', datos: ['Contra una resolución de una Dirección General que no pone fin a la vía administrativa.', 'Presentado dentro del mes.'],
    decision: 'admitir', porque: 'Equivocarse al nombrar el recurso no impide tramitarlo si se deduce su verdadero carácter: se tramita como recurso de alzada.', norma: 'Ley 39/2015, artículo 115.2' },
  { id: 'v07', tramite: 'Solicitud de acceso a información pública', datos: ['Pide los contratos menores de un ministerio del último año.', 'La persona se identifica, pero no explica para qué los quiere.'],
    decision: 'admitir', porque: 'No hace falta motivar una solicitud de acceso a la información. La falta de motivación no es causa de rechazo.', norma: 'Ley 19/2013, artículo 17.3' },
  { id: 'v08', tramite: 'Solicitud de acceso a información pública', datos: ['Pide un informe que el ministerio todavía está redactando.'],
    decision: 'inadmitir', porque: 'Se inadmiten las solicitudes sobre información que esté en curso de elaboración o de publicación general.', norma: 'Ley 19/2013, artículo 18.1.a' },
  { id: 'v09', tramite: 'Recurso de alzada', datos: ['Contra el escrito que le comunica que se abre el plazo de alegaciones.', 'Es un acto de trámite: no decide el fondo, no le impide continuar ni le causa indefensión.'],
    decision: 'inadmitir', porque: 'Los actos de trámite solo se pueden recurrir si son cualificados: si deciden el fondo, impiden continuar el procedimiento o causan indefensión o perjuicio irreparable.', norma: 'Ley 39/2015, artículos 112.1 y 116.c' },
  { id: 'v10', tramite: 'Escrito de alegaciones', datos: ['Lo presenta una abogada en nombre de su cliente, como parte de su trabajo.', 'Llega en papel, en la oficina de registro.'],
    decision: 'subsanar', porque: 'Quienes ejercen una actividad profesional con colegiación obligatoria están obligados a usar medios electrónicos en los trámites de esa actividad. Se le requiere la presentación electrónica.', norma: 'Ley 39/2015, artículos 14.2.c y 68.4' },
  { id: 'v11', tramite: 'Reclamación ante el Consejo de Transparencia y Buen Gobierno', datos: ['Contra una resolución expresa que le denegó el acceso.', 'La resolución se le notificó hace tres meses.'],
    decision: 'inadmitir', porque: 'La reclamación se presenta en el plazo de un mes desde la notificación de la resolución. Fuera de plazo se inadmite.', norma: 'Ley 19/2013, artículo 24.2' },
  { id: 'v12', tramite: 'Solicitud dirigida a un ministerio', datos: ['La envía una persona física por Correos, en sobre abierto para sellarla con fecha.', 'Llega firmada y completa.'],
    decision: 'admitir', porque: 'Las oficinas de Correos son uno de los lugares donde se pueden presentar documentos dirigidos a las Administraciones.', norma: 'Ley 39/2015, artículo 16.4.b' },
];
```

### Datos

#### `js/estado.js`

```js
import { AJUSTES_INICIALES, CLAVE, VERSION_DATOS } from './config.js';
import { fecha } from './utilidades.js';
```

Todos los datos vivos de la app están en este único objeto "ctx". Cualquier módulo lo importa y lee de aquí: no hay variables globales sueltas, y se ve de un vistazo qué información maneja la app.
`estado:    lo que se guarda en el móvil (tu progreso y tus ajustes)`
`vista:     qué pantalla se ve y sus datos temporales (no se guarda)`
`sesion:    la lección en curso (no se guarda)`
`incluidas: los temas de la carpeta preguntas/`
`unidades:  incluidas + los temas que subes tú`

```js
export const ctx = {
  estado: estadoInicial(),
  vista: { pantalla: 'cargando' },
  sesion: null,
  incluidas: [],
  unidades: [],
  // Lista de supuestos de todos los temas y la sesión de supuesto abierta.
  supuestos: [],
  caso: null,
  sim: null,
  vent: null,
  almacen: null,
};
```

```js
export function estadoInicial() {
  return {
    version: VERSION_DATOS,
    importadas: [], hechas: {}, tarjetas: {}, errores: [], xp: 0, dias: {}, supuestos: {}, simulacros: [], hitos: [], lecciones: 0, comodines: 0,
    unidadActiva: null, ajustes: { ...AJUSTES_INICIALES },
  };
}
```

Convierte datos guardados (o una copia de seguridad) al formato actual. Si un día cambia la estructura, la conversión se añade aquí y los datos viejos siguen funcionando: nadie pierde su progreso al actualizar.

```js
export function normalizar(datos) {
  const base = Object.assign(estadoInicial(), datos || {});
  base.ajustes = { ...AJUSTES_INICIALES, ...(datos?.ajustes || {}) };
  base.version = VERSION_DATOS;
  return base;
}
```

El almacén se pasa desde fuera (localStorage en el móvil, uno en memoria en las pruebas). try/catch porque localStorage puede fallar en modo incógnito o con datos estropeados: entonces empezamos de cero.

```js
export function iniciarEstado(almacen = globalThis.localStorage) {
  ctx.almacen = almacen;
  try {
    ctx.estado = normalizar(JSON.parse(almacen?.getItem(CLAVE)));
  } catch {
    ctx.estado = estadoInicial();
  }
  return ctx.estado;
}
export function guardar() {
  try { ctx.almacen?.setItem(CLAVE, JSON.stringify(ctx.estado)); } catch { /* sin espacio o modo privado */ }
}
```

```js
export function restaurar(datos) {
  if (!datos || typeof datos.tarjetas !== 'object') throw new Error('No es una copia de Fidget Study');
  ctx.estado = normalizar(datos);
  guardar();
}
```

El registro de hoy, creado si aún no existe.

```js
export function diaDeHoy() {
  const f = fecha();
  if (!ctx.estado.dias[f]) ctx.estado.dias[f] = { preguntas: 0, xp: 0 };
  return ctx.estado.dias[f];
}
```

### Lógica (sin pantalla)

#### `js/utilidades.js`

Funciones pequeñas que usan varias partes de la app. No tocan la pantalla ni los datos guardados, así se pueden probar solas.

```js
export const DIA_MS = 24 * 60 * 60 * 1000;
```

esc() "escapa" el texto: convierte &lt; > & " ' en códigos HTML. Todo texto que no escribimos nosotras (preguntas subidas, nombres...) pasa por aquí antes de pintarse. Sin esto, un archivo con &lt;script> se ejecutaría (XSS).

```js
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
```

Singular o plural según el número: plural(1, 'día', 'días') → "1 día".

```js
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
```

Fecha local en formato AAAA-MM-DD. No usamos toISOString() porque da la hora UTC: a las 00:30 en España diría que aún es "ayer".

```js
export function fecha(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
```

El lunes de la semana de esa fecha: sirve como "nombre" de la semana.

```js
export function semana(d) {
  const copia = new Date(d);
  copia.setDate(copia.getDate() - ((copia.getDay() + 6) % 7));
  return fecha(copia);
}
```

#### `js/racha.js`

```js
import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { DIA_MS, fecha, semana } from './utilidades.js';
```

"Día difícil": ese día la meta es más pequeña y la racha cuenta con menos preguntas. No preguntamos el motivo (cansancio, cuidados, salud, la regla...): es tu vida y tu dato, y no hace falta saberlo para ayudarte.

```js
export const esDiaDificil = (f = fecha()) => Boolean(ctx.estado.dias[f]?.dificil);
export const metaHoy = () => (esDiaDificil() ? CONFIG.metaXPDiaDificil : CONFIG.metaXP);
export const minimoDe = (f) => (esDiaDificil(f) ? CONFIG.minimoDiaDificil : CONFIG.minimoDia);
```

Racha: días seguidos llegando al mínimo de preguntas. Cada semana hay 1 protector que salva un día suelto sin estudiar. Empezamos en hoy (o en ayer, si hoy aún no llegas, para no "romper" la racha a media mañana) y vamos hacia atrás. No guardamos la racha: se calcula siempre desde estado.dias, así nunca se desincroniza.

```js
export function calcularRacha(hoy = new Date()) {
  const { dias } = ctx.estado;
  const cumple = (f) => (dias[f]?.preguntas || 0) >= minimoDe(f);
  const fechas = Object.keys(dias).filter(cumple).sort();
  if (fechas.length === 0) return { dias: 0, protector: true, hoyCumplido: false };
  const usados = new Set();
  const hoyCumplido = cumple(fecha(hoy));
  let d = hoyCumplido ? new Date(hoy) : new Date(hoy.getTime() - DIA_MS);
  let racha = 0;
  // Comparamos fechas en texto (AAAA-MM-DD): así la hora del día no importa.
  while (fecha(d) >= fechas[0]) {
    if (cumple(fecha(d))) racha++;
    else if (!usados.has(semana(d))) usados.add(semana(d));
    else break;
    d = new Date(d.getTime() - DIA_MS);
  }
  // Si no hay racha que salvar, el protector sigue disponible
  return { dias: racha, protector: racha === 0 || !usados.has(semana(hoy)), hoyCumplido };
}
```

#### `js/temas.js`

```js
import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { gruposDeTemas } from './organizacion.js';
```

Todo lo que se pregunta sobre los temas y sus preguntas. Las pantallas leen de aquí en vez de recorrer los datos ellas mismas: si mañana cambia cómo se guardan, solo se toca este archivo.

```js
export function montarUnidades() {
  // Un tema que solo trae supuestos no sale en el camino de lecciones.
  // Los temas quedan ordenados por prioridad de estudio y los exámenes por año (organizacion.js).
  const conPreguntas = [...ctx.incluidas, ...ctx.estado.importadas].filter((u) => u.preguntas.length > 0);
  ctx.unidades = gruposDeTemas(conPreguntas).flatMap((g) => g.unidades);
}
```

Parte un tema en grupos de 10 preguntas: cada grupo es una lección del camino.

```js
export function leccionesDe(unidad) {
  const n = CONFIG.preguntasPorLeccion, grupos = [];
  for (let i = 0; i < unidad.preguntas.length; i += n) grupos.push(unidad.preguntas.slice(i, i + n));
  return grupos;
}
export function unidadActiva() {
  return ctx.unidades.find((u) => u.id === ctx.estado.unidadActiva) || ctx.unidades.find((u) => leccionActual(u) !== -1) || ctx.unidades[0];
}
export const leccionesHechas = (unidad) => ctx.estado.hechas[unidad.id] || [];
export const leccionActual = (unidad) => leccionesDe(unidad).findIndex((_, i) => !leccionesHechas(unidad).includes(i));
```

% de preguntas del tema acertadas al menos una vez y que no están en errores.

```js
export function aprendido(unidad) {
  const { tarjetas, errores } = ctx.estado;
  const hechas = unidad.preguntas.filter((q) => tarjetas[q.id] && !errores.includes(q.id)).length;
  return Math.round((hechas / unidad.preguntas.length) * 100);
}
```

Todas las preguntas, recordando de qué tema viene cada una.

```js
export function todasLasPreguntas() {
  return ctx.unidades.flatMap((u) => u.preguntas.map((q) => ({ unidadId: u.id, q })));
}
```

Las que toca repasar hoy según el repaso espaciado. Las que están en errores se excluyen porque ya salen en "Practicar errores".

```js
export function pendientesDeRepaso(ahora = Date.now()) {
  const { tarjetas, errores } = ctx.estado;
  return todasLasPreguntas().filter(({ q }) => tarjetas[q.id] && new Date(tarjetas[q.id].due).getTime() <= ahora && !errores.includes(q.id));
}
export function preguntasConError() {
  return todasLasPreguntas().filter(({ q }) => ctx.estado.errores.includes(q.id));
}
```

#### `js/repaso.js`

El repaso espaciado, en un solo sitio. Usa la librería ts-fsrs (vendor/ts-fsrs.umd.js), que crea la variable global FSRS. Si algún día quieres otro algoritmo, solo cambias este archivo.

```js
let planificador = null;
const fsrs = () => globalThis.FSRS;
```

Devuelve la tarjeta actualizada: cuándo debe volver a salir la pregunta. Usamos solo 2 de las 4 notas de FSRS (Good si aciertas, Again si fallas) para que no tengas que decidir "cuánto te costó". Al guardar en el móvil las fechas se vuelven texto; aquí las convertimos otra vez en fechas de verdad.

```js
export function siguienteTarjeta(anterior, correcta, ahora = new Date()) {
  planificador ??= fsrs().fsrs({ enable_fuzz: true });
  const tarjeta = anterior
    ? { ...anterior, due: new Date(anterior.due), last_review: anterior.last_review ? new Date(anterior.last_review) : undefined }
    : fsrs().createEmptyCard(ahora);
  return planificador.next(tarjeta, ahora, correcta ? fsrs().Rating.Good : fsrs().Rating.Again).card;
}
```

#### `js/sesion.js`

```js
import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';
import { leccionActual, leccionesDe, pendientesDeRepaso, preguntasConError, todasLasPreguntas, unidadActiva } from './temas.js';
import { azar } from './utilidades.js';
```

La lógica de una ronda de estudio, sin nada de pantalla. Por eso se puede probar sola y por eso, si cambias el diseño, esto no se toca. Tipos de ronda. Para añadir uno nuevo (por ejemplo "simulacro"), añade aquí cómo se elige su cola de preguntas y su título en textos.js.

```js
const COLAS = {
  leccion: (valor) => {
    const unidad = unidadActiva();
    return leccionesDe(unidad)[Number(valor)].map((q) => ({ unidadId: unidad.id, q }));
  },
  errores: () => preguntasConError().slice(0, CONFIG.maxErroresPorRonda),
  erroresTema: (valor) => preguntasConError().filter(({ unidadId }) => unidadId === valor).slice(0, CONFIG.maxErroresPorRonda),
  repaso: () => pendientesDeRepaso().slice(0, CONFIG.preguntasPorLeccion),
  // "Solo 1 pregunta": lo más útil primero (repaso o error) y, si no hay, una nueva.
  una: () => {
    const unidad = unidadActiva();
    const nuevas = unidad.preguntas.filter((q) => !ctx.estado.tarjetas[q.id]).map((q) => ({ unidadId: unidad.id, q }));
    return [[...pendientesDeRepaso(), ...preguntasConError()][0] || nuevas[0] || azar(todasLasPreguntas())];
  },
};
```

Crea la sesión y la deja en ctx.sesion. Devuelve false si no hay preguntas.

```js
export function crearSesion(tipo, valor) {
  const cola = COLAS[tipo](valor).filter(Boolean);
  if (!cola.length) return false;
  ctx.sesion = {
    tipo, leccion: tipo === 'leccion' ? Number(valor) : null, cola, indice: 0,
    aciertos: 0, intentos: 0, xp: 0, inicio: Date.now(),
    respuesta: null, revelada: false, reintentos: new Set(), avisado: false,
  };
  return true;
}
export const preguntaActual = () => ctx.sesion.cola[ctx.sesion.indice].q;
```

Se llama cada vez que respondes:
1. el repaso espaciado decide cuándo vuelve a salir la pregunta;
2. la pregunta entra o sale de "errores";
3. si fallas en una lección, la pregunta vuelve al final (una sola vez);
4. se suman los XP, cuenta para la racha de hoy y se guarda.

```js
export function registrar(q, correcta, elegida) {
  const { estado, sesion } = ctx;
  estado.tarjetas[q.id] = siguienteTarjeta(estado.tarjetas[q.id], correcta);

  const reintento = sesion.reintentos.has(q.id);
  if (!reintento) { sesion.intentos++; if (correcta) sesion.aciertos++; }

  if (correcta) {
    estado.errores = estado.errores.filter((id) => id !== q.id);
  } else {
    if (!estado.errores.includes(q.id)) estado.errores.push(q.id);
    if (sesion.tipo === 'leccion' && !reintento) {
      sesion.cola.push(sesion.cola[sesion.indice]);
      sesion.reintentos.add(q.id);
    }
  }
  const xp = correcta ? CONFIG.xpAcierto : CONFIG.xpFallo;
  const dia = diaDeHoy();
  dia.preguntas++; dia.xp += xp; estado.xp += xp; sesion.xp += xp;
  sesion.respuesta = { correcta, elegida };
  guardar();
}
```

Pasa a la siguiente pregunta. Si era la última, cierra la ronda (marca la lección como hecha y suma el bonus) y devuelve el resumen para la celebración.

```js
export function avanzar() {
  const { estado, sesion } = ctx;
  sesion.indice++;
  sesion.respuesta = null;
  sesion.revelada = false;
  if (sesion.indice < sesion.cola.length) return null;
  if (sesion.tipo === 'leccion') {
    const id = unidadActiva().id;
    estado.hechas[id] = [...new Set([...(estado.hechas[id] || []), sesion.leccion])];
    estado.xp += CONFIG.xpLeccion; diaDeHoy().xp += CONFIG.xpLeccion; sesion.xp += CONFIG.xpLeccion;
    guardar();
  }
  return { tipo: sesion.tipo, xp: sesion.xp, aciertos: sesion.aciertos, total: sesion.intentos, segundos: (Date.now() - sesion.inicio) / 1000 };
}
```

"Una más": decide lo siguiente más útil sin que tengas que pensar (siguiente lección → errores → repaso → una pregunta suelta).

```js
export function siguienteRecomendada(tipoAnterior) {
  if (tipoAnterior === 'una') return ['una'];
  const siguiente = leccionActual(unidadActiva());
  if (tipoAnterior === 'leccion' && siguiente !== -1) return ['leccion', siguiente];
  if (preguntasConError().length) return ['errores'];
  if (pendientesDeRepaso().length) return ['repaso'];
  return ['una'];
}
```

#### `js/importar.js`

Lee un archivo de preguntas (.json o .csv), lo revisa y devuelve un tema listo para usar o una lista de errores explicados en español. Exporta `procesar()` y `LETRAS`.

Lee un archivo de preguntas (.json o .csv), lo revisa y devuelve un tema listo para usar o una lista de errores explicados en español. Se usa para tus archivos y también para los temas incluidos en la app. Los supuestos prácticos (prueba escrita) se revisan en su propio módulo.

```js
import { revisarSupuestos } from './importar-supuestos.js';
```

En el archivo la respuesta correcta es una letra (más fácil de escribir a mano), pero por dentro usamos su posición: A=0, B=1... porque así se buscan las opciones.

```js
export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];
```

Convierte una posición del texto en número de línea (para los mensajes de error)

```js
function lineaDe(texto, posicion) {
  return texto.slice(0, posicion).split('\n').length;
}
```

Intenta leer el JSON y, si falla, explica el error de forma clara JSON.parse da errores en inglés y poco claros. Aquí detectamos los fallos más típicos al escribir a mano y los explicamos con la línea exacta.

```js
function leerJSON(texto) {
  try {
    return { datos: JSON.parse(texto) };
  } catch (e) {
    // Error típico: una coma de más antes de ] o }
    const coma = /,\s*[\]}]/.exec(texto);
    if (coma) {
      return { error: `Hay una coma de más en la línea ${lineaDe(texto, coma.index)}. En JSON no puede haber una coma justo antes de ] o }.` };
    }
    // Comillas tipográficas copiadas de Word
    const comillas = /[“”]/.exec(texto);
    if (comillas) {
      return { error: `En la línea ${lineaDe(texto, comillas.index)} hay comillas “curvas”. JSON solo acepta comillas rectas (").` };
    }
    const pos = /position (\d+)/.exec(e.message);
    const donde = pos ? ` (cerca de la línea ${lineaDe(texto, Number(pos[1]))})` : '';
    return { error: `El archivo no es un JSON válido${donde}. Revisa que no falten comillas, comas o llaves.` };
  }
}
```

CSV separado por punto y coma (como lo exporta Excel en español): pregunta;A;B;C;D;correcta;explicacion;truco Para tarjetas: deja A-D vacías y pon la respuesta en "explicacion".

```js
function leerCSV(texto, nombreArchivo) {
  const filas = texto.split(/\r?\n/).filter((f) => f.trim() !== '');
  if (filas.length < 2) return { error: 'El CSV necesita una fila de títulos y al menos una pregunta.' };
  const sep = filas[0].includes(';') ? ';' : ',';
  const preguntas = filas.slice(1).map((fila, i) => {
    const c = fila.split(sep).map((v) => v.trim().replace(/^"|"$/g, ''));
    const opciones = c.slice(1, 5).filter(Boolean);
    if (opciones.length === 0) {
      return { id: `csv-${i + 1}`, tipo: 'tarjeta', pregunta: c[0], respuesta: c[6] || '', truco: c[7] || '' };
    }
    return { id: `csv-${i + 1}`, tipo: 'test', pregunta: c[0], opciones, correcta: (c[5] || '').toUpperCase(), explicacion: c[6] || '', truco: c[7] || '' };
  });
  return { datos: { meta: { nombre: nombreArchivo.replace(/\.[^.]+$/, '') }, preguntas } };
}
```

Revisa cada pregunta y devuelve la unidad o los errores Revisamos TODO antes de aceptar el archivo y juntamos todos los errores a la vez: es mejor ver "faltan 3 cosas" de golpe que arreglar una, subir y descubrir otra. Acepta también los nombres en inglés (question, options, answer...) para poder importar mazos del proyecto mamrehn/flashcards.

```js
function revisar(datos) {
  const errores = [];
  if (!datos || typeof datos !== 'object') return { errores: ['El archivo está vacío.'] };
  const meta = datos.meta || {};
  // También acepta el formato de mamrehn/flashcards ("cards"). Un archivo puede
  // tener solo "supuestos" (para la prueba escrita), por eso la lista puede estar vacía.
  const lista = datos.preguntas || datos.cards || [];
  if (!meta.nombre) errores.push('Falta "meta.nombre": el nombre del tema.');
  const supuestos = datos.supuestos ? revisarSupuestos(datos.supuestos, errores) : [];
  if (!Array.isArray(lista) || (lista.length === 0 && supuestos.length === 0)) {
    errores.push('Falta la lista "preguntas" (o "supuestos") o está vacía.');
    return { errores };
  }

  const ids = new Set();
  const preguntas = lista.map((q, i) => {
    const n = `Pregunta ${i + 1}`;
    const id = q.id || `${(meta.nombre || 'tema').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i + 1}`;
    if (ids.has(id)) errores.push(`${n}: el id "${id}" está repetido.`);
    ids.add(id);
    const texto = q.pregunta || q.question;
    if (!texto) errores.push(`${n}: falta el texto de "pregunta".`);

    const opciones = q.opciones || q.options;
    const tipo = q.tipo || (opciones ? 'test' : 'tarjeta');

    if (tipo === 'test') {
      if (!Array.isArray(opciones) || opciones.length < 2) {
        errores.push(`${n}: un test necesita al menos 2 "opciones".`);
      } else if (opciones.length > LETRAS.length) {
        errores.push(`${n}: como máximo ${LETRAS.length} opciones.`);
      }
      let correcta = q.correcta ?? q.correct;
      if (typeof correcta === 'number') correcta = LETRAS[correcta];
      correcta = String(correcta || '').trim().toUpperCase();
      const indice = LETRAS.indexOf(correcta);
      if (indice === -1 || (opciones && indice >= opciones.length)) {
        errores.push(`${n}: "correcta" debe ser una letra entre A y ${LETRAS[(opciones || []).length - 1] || 'D'}.`);
      }
      return { id, tipo, pregunta: texto, opciones, correcta: indice, explicacion: q.explicacion || q.explanation || '', truco: q.truco || '' };
    }
    if (tipo === 'tarjeta') {
      const respuesta = q.respuesta || q.answer;
      if (!respuesta) errores.push(`${n}: una tarjeta necesita "respuesta".`);
      return { id, tipo, pregunta: texto, respuesta, truco: q.truco || '' };
    }
    errores.push(`${n}: "tipo" debe ser "test" o "tarjeta".`);
    return null;
  });

  if (errores.length) return { errores };
  return {
    unidad: {
      id: (meta.nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'),
      meta,
      preguntas,
      supuestos,
    },
  };
}
```

Función principal: recibe el texto del archivo y su nombre \uFEFF es una marca invisible (BOM) que algunos programas, como el Bloc de notas, ponen al principio del archivo. Si no la quitamos, JSON.parse falla.

```js
export function procesar(texto, nombreArchivo = 'archivo.json') {
  const esCSV = /\.(csv|txt)$/i.test(nombreArchivo);
  const leido = esCSV ? leerCSV(texto, nombreArchivo) : leerJSON(texto.replace(/^\uFEFF/, ''));
  if (leido.error) return { errores: [leido.error] };
  return revisar(leido.datos);
}
```

#### `js/importar-supuestos.js`

Revisa la parte "supuestos" de un archivo: la prueba escrita. Cada supuesto es un caso (enunciado) con varios apartados, y cada apartado es una solución modelo partida en pasos con nombre ("etiqueta"). Ponerle nombre a cada paso es una técnica con evidencia (subgoal labels): ayuda a ver la estructura de la solución y reduce la carga de memoria. Entre 3 y 8 pasos: con menos no hay nada que ordenar y con más el apartado se vuelve largo para una sesión corta.

```js
export const MIN_PASOS = 3;
export const MAX_PASOS = 8;
```

Un paso necesita su nombre corto y su contenido. "porque" es opcional: es la explicación que aparece en el nivel Ver para pensar por qué va ahí.

```js
function revisarPaso(p, donde, errores) {
  const texto = p?.texto || p?.text;
  if (!p?.etiqueta) errores.push(`${donde}: falta "etiqueta" (el nombre corto del paso).`);
  if (!texto) errores.push(`${donde}: falta "texto" (lo que diría una buena respuesta).`);
  return { etiqueta: String(p?.etiqueta || ''), texto: String(texto || ''), porque: String(p?.porque || '') };
}
```

Si el apartado no trae id, se le pone una letra: a, b, c...

```js
function revisarApartado(a, i, donde, errores) {
  const aqui = `${donde}, apartado ${i + 1}`;
  if (!a?.pregunta) errores.push(`${aqui}: falta "pregunta".`);
  const pasos = Array.isArray(a?.pasos) ? a.pasos : [];
  if (pasos.length < MIN_PASOS || pasos.length > MAX_PASOS) {
    errores.push(`${aqui}: necesita entre ${MIN_PASOS} y ${MAX_PASOS} "pasos" (tiene ${pasos.length}).`);
  }
  return {
    id: String(a?.id || String.fromCharCode(97 + i)),
    pregunta: String(a?.pregunta || ''),
    pasos: pasos.map((p, j) => revisarPaso(p, `${aqui}, paso ${j + 1}`, errores)),
  };
}
```

Devuelve los supuestos limpios y va añadiendo los errores a la misma lista que usan las preguntas, para enseñarlos todos juntos en la pantalla Subir.

```js
export function revisarSupuestos(lista, errores) {
  if (!Array.isArray(lista)) {
    errores.push('"supuestos" tiene que ser una lista de casos entre corchetes [ ].');
    return [];
  }
  const ids = new Set();
  return lista.map((s, i) => {
    const donde = `Supuesto ${i + 1}`;
    const id = String(s?.id || `supuesto-${i + 1}`);
    if (ids.has(id)) errores.push(`${donde}: el id "${id}" está repetido.`);
    ids.add(id);
    if (!s?.titulo) errores.push(`${donde}: falta "titulo".`);
    if (!s?.enunciado) errores.push(`${donde}: falta "enunciado" (el caso que se plantea).`);
    const apartados = Array.isArray(s?.apartados) ? s.apartados : [];
    if (!apartados.length) errores.push(`${donde}: falta la lista "apartados".`);
    return {
      id,
      titulo: String(s?.titulo || ''),
      enunciado: String(s?.enunciado || ''),
      // Minutos del temporizador en el nivel Resolver (si no se indica, los de config.js).
      minutos: Number(s?.minutos) > 0 ? Number(s.minutos) : null,
      apartados: apartados.map((a, j) => revisarApartado(a, j, donde, errores)),
    };
  });
}
```

#### `js/supuestos.js`

```js
import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';
```

La lógica de la prueba escrita, sin pantalla (por eso se puede probar en Node). Cada apartado se practica en 4 niveles que van quitando ayuda poco a poco, como recomienda la investigación sobre ejemplos resueltos:
`ver        → ejemplo resuelto: lees la solución y piensas por qué va cada paso`
`ordenar    → problema de Parsons: colocas los pasos desordenados`
`completar  → ejemplo que se desvanece: escribes los pasos que faltan`
`resolver   → lo escribes todo, con temporizador, como en el examen`

```js
export const NIVELES = ['ver', 'ordenar', 'completar', 'resolver'];
```

Las tres respuestas de la autoevaluación: lo tengo, a medias, me faltó.

```js
export const NOTA = { bien: 2, medias: 1, falta: 0 };
export const CRITERIOS = { analisis: 10, sistematica: 5, expresion: 5 };
const PUNTOS_TECNICA = 30;
```

Junta los supuestos de todos los temas (incluidos y subidos) en una lista. Se guarda de qué tema viene cada uno, por si hace falta.

```js
export function montarSupuestos() {
  ctx.supuestos = [...ctx.incluidas, ...ctx.estado.importadas]
    .flatMap((u) => (u.supuestos || []).map((s) => ({ ...s, unidadId: u.id })));
}
```

Cada apartado se identifica como "supuesto/apartado", por ejemplo "sp-ayudas/a". Con esa clave se guarda su progreso en estado.supuestos.

```js
export const clave = (sup, ap) => `${sup.id}/${ap.id}`;
```

Lista plana de apartados con su posición (s = supuesto, a = apartado), que sirve para ordenar y para intercalar.

```js
export function todosLosApartados() {
  const filas = [];
  ctx.supuestos.forEach((sup, s) => sup.apartados.forEach((ap, a) => filas.push({ sup, ap, clave: clave(sup, ap), s, a })));
  return filas;
}
```

Progreso de un apartado. Si nunca se ha tocado, empieza en el nivel 0.
`nivel       → cuántos niveles están superados (4 = todos)`
`faltan      → pasos que marcaste como "me faltó" la última vez`
`completados → veces que hiciste Completar (para ocultar más pasos cada vez)`
`tarjeta     → repaso espaciado con FSRS, como las preguntas`

```js
export const progresoDe = (k) => ctx.estado.supuestos[k] || { nivel: 0, faltan: [], completados: 0, tarjeta: null };
```

El nivel que toca. Con todo superado se queda en Resolver para repasar.

```js
export function nivelSiguiente(k) {
  return Math.min(progresoDe(k).nivel, NIVELES.length - 1);
}
```

Apartados que toca repasar: tienen pasos pendientes o su fecha de repaso ya llegó.

```js
export function pendientesSupuestos(ahora = Date.now()) {
  return todosLosApartados().filter(({ clave: k }) => {
    const p = progresoDe(k);
    return p.faltan.length > 0 || (p.tarjeta && new Date(p.tarjeta.due).getTime() <= ahora);
  });
}
```

El "siguiente recomendado". Primero lo pendiente de repaso. Si no hay, el apartado con menos niveles hechos. A igualdad, el orden mira antes la posición del apartado que la del supuesto: así salen el A de cada caso, luego el B de cada caso... Practicar intercalando casos ayuda a distinguir cuándo usar cada solución (práctica intercalada).

```js
export function recomendado() {
  const pendiente = pendientesSupuestos()[0];
  if (pendiente) return pendiente;
  const filas = todosLosApartados();
  const sinTerminar = filas.filter((f) => progresoDe(f.clave).nivel < NIVELES.length);
  const orden = (f) => progresoDe(f.clave).nivel * 1000 + f.a * 100 + f.s;
  return [...(sinTerminar.length ? sinTerminar : filas)].sort((x, y) => orden(x) - orden(y))[0] || null;
}
```

Baraja los pasos (Fisher-Yates) asegurando que no salgan ya en orden. "azar" se puede cambiar en las pruebas para que el resultado sea fijo.

```js
function desordenar(n, azar = Math.random) {
  const base = [...Array(n).keys()];
  for (let intento = 0; intento < 10; intento++) {
    const o = [...base];
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    if (o.some((v, i) => v !== i)) return o;
  }
  return [...base.slice(1), base[0]];
}
```

Completar: cuántos pasos se ocultan. La primera vez solo el último; cada vez que lo haces, uno más, empezando por el final (desvanecimiento hacia atrás). El primer paso siempre se queda visible como punto de partida.

```js
export function ocultosPara(totalPasos, vecesCompletado) {
  const cuantos = Math.min(totalPasos - 1, 1 + vecesCompletado);
  return [...Array(cuantos).keys()].map((i) => totalPasos - 1 - i).reverse();
}
```

Prepara una sesión de un apartado en un nivel. Todo lo de la sesión vive en ctx.caso, igual que la lección vive en ctx.sesion.

```js
export function crearCaso(k, nivel = nivelSiguiente(k), azar = Math.random) {
  const fila = todosLosApartados().find((f) => f.clave === k);
  if (!fila) return false;
  const n = fila.ap.pasos.length;
  const nombre = typeof nivel === 'string' ? nivel : NIVELES[nivel];
  ctx.caso = {
    clave: k, sup: fila.sup, ap: fila.ap, nivel: nombre,
    paso: 0, porqueVisto: false,
    orden: desordenar(n, azar), comprobado: false, intentosOrden: 0, ordenVisto: false,
    ocultos: nombre === 'completar' ? ocultosPara(n, progresoDe(k).completados) : [],
    escrito: {}, evaluacion: {}, criterios: {}, comparando: false, terminado: null,
    inicio: Date.now(), avisado: false,
    minutos: nombre === 'resolver' ? (fila.sup.minutos || CONFIG.minutosSupuesto) : CONFIG.minutosSesion,
  };
  return true;
}
```

Mueve un paso arriba (-1) o abajo (+1). Se hace con botones y no arrastrando: así funciona con teclado, lector de pantalla y poca precisión en el dedo (WCAG 2.2, criterio 2.5.7 Movimientos de arrastre).

```js
export function mover(posicion, direccion) {
  const c = ctx.caso;
  const destino = posicion + direccion;
  if (destino < 0 || destino >= c.orden.length) return false;
  [c.orden[posicion], c.orden[destino]] = [c.orden[destino], c.orden[posicion]];
  c.comprobado = false;
  return true;
}
```

Comprueba el orden: es correcto si cada paso está en su posición original.

```js
export function comprobarOrden() {
  const c = ctx.caso;
  c.comprobado = true;
  c.intentosOrden++;
  return c.orden.every((v, i) => v === i);
}
export const ordenCorrecto = () => ctx.caso.orden.every((v, i) => v === i);
```

En Completar solo se evalúan los pasos que escribiste; en Resolver, todos.

```js
export const pasosAEvaluar = () => (ctx.caso.nivel === 'completar' ? ctx.caso.ocultos : ctx.caso.ap.pasos.map((_, i) => i));
export const pasosEvaluados = () => pasosAEvaluar().every((i) => ctx.caso.evaluacion[i] !== undefined);
export const criteriosMarcados = () => Object.keys(CRITERIOS).every((k) => ctx.caso.criterios[k] !== undefined);
export const todoEvaluado = () => pasosEvaluados() && (ctx.caso.nivel !== 'resolver' || criteriosMarcados());
```

```js
export function notaEstimada(c = ctx.caso) {
  const pasos = c.ap.pasos.map((_, i) => c.evaluacion[i] ?? 0);
  const tecnica = (pasos.reduce((a, b) => a + b, 0) / (2 * pasos.length)) * PUNTOS_TECNICA;
  const resto = Object.entries(CRITERIOS).reduce((a, [k, peso]) => a + ((c.criterios[k] ?? 0) / 2) * peso, 0);
  return Math.round((tecnica + resto) * 10) / 10;
}
```

Suma XP y cuenta los pasos trabajados para la meta y la racha del día.

```js
function sumarXP(xp, pasos) {
  const dia = diaDeHoy();
  dia.xp += xp; dia.preguntas += pasos; ctx.estado.xp += xp;
}
```

Cierra la sesión: actualiza el nivel, lo pendiente, el repaso espaciado y los XP. Solo se sube de nivel si se supera de verdad: ver la solución del orden no cuenta.

```js
export function terminarCaso() {
  const c = ctx.caso;
  const p = { ...progresoDe(c.clave) };
  const n = c.ap.pasos.length;
  const indice = NIVELES.indexOf(c.nivel);
  let aciertos = n;
  if (c.nivel === 'ordenar') {
    aciertos = c.orden.filter((v, i) => v === i).length;
    if (ordenCorrecto() && !c.ordenVisto) p.nivel = Math.max(p.nivel, indice + 1);
  } else if (c.nivel === 'ver') {
    p.nivel = Math.max(p.nivel, 1);
  } else {
    const evaluados = pasosAEvaluar();
    const faltan = evaluados.filter((i) => c.evaluacion[i] === NOTA.falta);
    aciertos = evaluados.filter((i) => c.evaluacion[i] === NOTA.bien).length;
    p.faltan = faltan;
    if (c.nivel === 'completar') p.completados = (p.completados || 0) + 1;
    // Para pasar a Resolver hay que hacer Completar varias veces, hasta escribir
    // casi todos los pasos (todos menos el primero).
    if (c.nivel === 'completar' && p.completados >= Math.max(1, n - 2)) p.nivel = Math.max(p.nivel, indice + 1);
    // Resolver cuenta como repaso: bien si no te faltó ningún paso.
    if (c.nivel === 'resolver') {
      p.nivel = NIVELES.length;
      p.tarjeta = siguienteTarjeta(p.tarjeta, faltan.length === 0);
      p.notaEstimada = notaEstimada(c);
    }
  }
  const total = c.nivel === 'completar' ? c.ocultos.length : n;
  const xp = CONFIG.xpSupuesto + aciertos * CONFIG.xpPaso;
  sumarXP(xp, total);
  ctx.estado.supuestos[c.clave] = p;
  guardar();
  c.terminado = { xp, aciertos, total, faltan: p.faltan.length, nota: c.nivel === 'resolver' ? p.notaEstimada : null };
  return c.terminado;
}
```

#### `js/organizacion.js`

```js
import { BLOQUES } from './config.js';
import { ctx } from './estado.js';
```

Ordena los temas para estudiar de arriba abajo: el temario por bloques en el orden de BLOQUES (config.js) y, dentro de cada bloque, por número de tema; los exámenes oficiales del más reciente al más antiguo, ingreso libre antes que promoción interna.

```js
const posBloque = (b) => {
  const i = BLOQUES.findIndex((x) => x.id === b);
  return i === -1 ? BLOQUES.length : i;
};
```

Cada archivo dice su grupo en meta.grupo: temario, examen o supuestos.

```js
const grupoDe = (u) => u.meta.grupo || (u.meta.anio ? 'examen' : 'temario');
```

Devuelve los grupos con su título y sus temas, listos para dibujar la lista.

```js
export function gruposDeTemas(unidades = ctx.unidades) {
  const temario = unidades.filter((u) => grupoDe(u) === 'temario' && u.meta.bloque);
  const examenes = unidades.filter((u) => grupoDe(u) === 'examen');
  const otros = unidades.filter((u) => !temario.includes(u) && !examenes.includes(u));
  const grupos = BLOQUES.map((b) => ({
    tipo: 'bloque', bloque: b.id, nombre: b.titulo,
    unidades: temario.filter((u) => u.meta.bloque === b.id).sort((a, c) => (a.meta.tema || 0) - (c.meta.tema || 0)),
  })).filter((g) => g.unidades.length);
  const sinBloque = temario.filter((u) => posBloque(u.meta.bloque) === BLOQUES.length);
  if (examenes.length) {
    grupos.push({
      tipo: 'examenes',
      unidades: examenes.sort((a, c) => (c.meta.anio || 0) - (a.meta.anio || 0) || String(a.meta.turno).localeCompare(String(c.meta.turno))),
    });
  }
  if (otros.length || sinBloque.length) grupos.push({ tipo: 'otros', unidades: [...sinBloque, ...otros] });
  return grupos;
}
export const esTemario = (u) => Boolean(u) && grupoDe(u) === 'temario' && Boolean(u.meta.bloque);
```

Las paradas del mapa: el temario. Si no hay temario (temas propios sin bloque), todos.

```js
export const unidadesDelMapa = (unidades = ctx.unidades) => (unidades.some(esTemario) ? unidades.filter(esTemario) : unidades);
export const unidadesOrdenadas = () => gruposDeTemas().flatMap((g) => g.unidades);
```

#### `js/simulacro.js`

```js
import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { siguienteTarjeta } from './repaso.js';
import { todasLasPreguntas } from './temas.js';
import { fecha } from './utilidades.js';
```

Simulacro de examen: preguntas de test mezcladas de todos los temas, sin corrección inmediata, con temporizador y con la misma nota que el examen real.

```js
export const preguntasDeTest = () => todasLasPreguntas().filter(({ q }) => q.tipo === 'test');
```

Baraja (Fisher-Yates) y se queda con las primeras n.

```js
function muestra(lista, n, azar) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, n);
}
```

Completo: 100 preguntas en 100 minutos, como el examen de 2026. Corto: 25 en 25.

```js
export function crearSimulacro(tipo = 'completo', azar = Math.random) {
  const corto = tipo === 'corto';
  const cola = muestra(preguntasDeTest(), corto ? CONFIG.preguntasSimulacroCorto : CONFIG.preguntasSimulacro, azar);
  if (!cola.length) return false;
  ctx.sim = {
    tipo, cola, respuestas: cola.map(() => null), indice: 0,
    inicio: Date.now(), avisado: false, confirmar: false, resultado: null,
    minutos: corto ? CONFIG.minutosSimulacroCorto : CONFIG.minutosSimulacro,
  };
  return true;
}
```

Cada respuesta es la posición de la opción, 'blanco' o null (sin mirar). Tocar otra vez la misma opción la desmarca.

```js
export function marcar(opcion) {
  const s = ctx.sim;
  s.respuestas[s.indice] = s.respuestas[s.indice] === opcion ? null : opcion;
  s.confirmar = false;
}
```

```js
export function irA(indice) {
  const s = ctx.sim;
  s.indice = Math.max(0, Math.min(s.cola.length - 1, indice));
  s.confirmar = false;
}
export const respondidas = () => ctx.sim.respuestas.filter((r) => r !== null && r !== 'blanco').length;
```

La fórmula del primer ejercicio: aciertos − fallos/3, pasado a una nota sobre 50.

```js
export const notaDe = (aciertos, fallos, total) => {
  const neta = aciertos - fallos * CONFIG.penalizacionError;
  return { neta: Math.round(neta * 100) / 100, nota: Math.round(Math.max(0, neta) / total * CONFIG.notaMaxima * 100) / 100 };
};
```

Corrige, actualiza el repaso espaciado y la lista de fallos, suma XP y guarda el resultado en el historial (los 30 últimos).

```js
export function corregir() {
  const { estado, sim } = ctx;
  let aciertos = 0, fallos = 0, blancos = 0;
  const porUnidad = {};
  sim.cola.forEach(({ unidadId, q }, i) => {
    const r = sim.respuestas[i];
    const fila = (porUnidad[unidadId] ||= { aciertos: 0, total: 0 });
    fila.total++;
    if (r === null || r === 'blanco') { blancos++; return; }
    const bien = r === q.correcta;
    estado.tarjetas[q.id] = siguienteTarjeta(estado.tarjetas[q.id], bien);
    if (bien) {
      aciertos++; fila.aciertos++;
      estado.errores = estado.errores.filter((id) => id !== q.id);
    } else {
      fallos++;
      if (!estado.errores.includes(q.id)) estado.errores.push(q.id);
    }
  });
  const total = sim.cola.length;
  const { neta, nota } = notaDe(aciertos, fallos, total);
  const xp = CONFIG.xpLeccion + aciertos * CONFIG.xpFallo;
  const dia = diaDeHoy();
  dia.preguntas += aciertos + fallos; dia.xp += xp; estado.xp += xp;
  estado.simulacros = [...estado.simulacros, { fecha: fecha(), total, aciertos, fallos, blancos, nota }].slice(-30);
  guardar();
  sim.resultado = { total, aciertos, fallos, blancos, neta, nota, xp, porUnidad, aprobado: nota >= CONFIG.notaAprobado };
  return sim.resultado;
}
```

#### `js/progreso.js`

```js
import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { gruposDeTemas } from './organizacion.js';
import { aprendido } from './temas.js';
```

Datos para la pantalla Progreso, calculados con lo que ya se guarda: qué preguntas has visto (tarjetas) y cuáles tienes falladas (errores).

```js
export function estadisticaDe(unidad) {
  const { tarjetas, errores } = ctx.estado;
  const vistas = unidad.preguntas.filter((q) => tarjetas[q.id]).length;
  const fallos = unidad.preguntas.filter((q) => errores.includes(q.id)).length;
  return { unidad, total: unidad.preguntas.length, vistas, fallos, aprendido: aprendido(unidad), tasaFallo: vistas ? fallos / vistas : 0 };
}
export const estadisticasPorGrupo = () =>
  gruposDeTemas().map((g) => ({ ...g, filas: g.unidades.map(estadisticaDe) }));
```

Los temas con más proporción de fallos, solo si ya has respondido al menos unas cuantas preguntas (para no sacar conclusiones con dos respuestas).

```js
export function temasFlojos(cuantos = 3) {
  return ctx.unidades.map(estadisticaDe)
    .filter((e) => e.vistas >= CONFIG.minimoParaEstadistica && e.fallos > 0)
    .sort((a, b) => b.tasaFallo - a.tasaFallo || b.fallos - a.fallos)
    .slice(0, cuantos);
}
export const ultimosSimulacros = (n = 5) => [...ctx.estado.simulacros].slice(-n).reverse();
```

```js
export function notasDeSupuestos() {
  return ctx.supuestos.flatMap((sup) => sup.apartados.map((ap) => ({ sup, ap, p: ctx.estado.supuestos[`${sup.id}/${ap.id}`] })))
    .filter(({ p }) => p && typeof p.notaEstimada === 'number');
}
```

#### `js/siguiente-paso.js`

```js
import { leccionActual, pendientesDeRepaso, preguntasConError, unidadActiva } from './temas.js';
import { T } from './textos.js';
```

«Tu siguiente paso»: un solo botón en el inicio que decide por ti qué toca ahora. Decidir por dónde empezar es lo que más cuesta con TDAH, así que la app lo decide con este orden:
1. el repaso de hoy, porque son preguntas que estás a punto de olvidar;
2. la siguiente lección del tema que estás estudiando;
3. si ya terminaste el tema, practicar los errores;
4. si no hay nada pendiente, un simulacro corto. Se calcula otra vez al tocar el botón, así nunca abre algo que ya no toca.

```js
export function siguientePaso() {
  const unidad = unidadActiva();
  if (!unidad) return null;
  const repaso = pendientesDeRepaso().length;
  if (repaso) return { tipo: 'repaso', texto: T.inicio.pasoRepaso(repaso) };
  const actual = leccionActual(unidad);
  if (actual !== -1) return { tipo: 'leccion', valor: actual, texto: T.inicio.pasoLeccion(actual + 1, unidad.meta.nombre) };
  const errores = preguntasConError().length;
  if (errores) return { tipo: 'errores', texto: T.inicio.pasoErrores(errores) };
  return { tipo: 'simulacro', texto: T.inicio.pasoSimulacro };
}
```

#### `js/subir-varios.js`

```js
import { ctx, guardar } from './estado.js';
import { procesar } from './importar.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';
```

Subir varios archivos a la vez (por ejemplo, todos los exámenes) sin tener que confirmar uno a uno. Los que fallan se explican y los demás se añaden.

```js
export function anadirUnidad(u) {
  u.id = u.id.startsWith('subida-') ? u.id : `subida-${u.id}`;
  ctx.estado.importadas = [...ctx.estado.importadas.filter((x) => x.id !== u.id), u];
  return u;
}
```

FileReader con promesa, para leer todos los archivos a la vez.

```js
const leerTexto = (archivo) => new Promise((ok, mal) => {
  const lector = new FileReader();
  lector.onload = () => ok(String(lector.result));
  lector.onerror = () => mal(lector.error);
  lector.readAsText(archivo, 'utf-8');
});
```

```js
export function importarTextos(lista) {
  const anadidos = [], errores = [];
  for (const { texto, nombre } of lista) {
    const r = procesar(texto, nombre);
    if (r.unidad) anadidos.push(anadirUnidad(r.unidad).meta.nombre);
    else errores.push({ archivo: nombre, errores: r.errores });
  }
  guardar();
  montarUnidades();
  montarSupuestos();
  return { anadidos, errores };
}
```

```js
export async function importarArchivos(archivos) {
  const lista = await Promise.all([...archivos].map(async (a) => ({ texto: await leerTexto(a), nombre: a.name })));
  return importarTextos(lista);
}
```

#### `js/plan.js`

Plan hasta el examen, hitos de racha y recordatorio para el calendario. Todo se calcula en el móvil: no hace falta servidor.

```js
import { ctx, guardar } from './estado.js';
import { unidadesOrdenadas } from './organizacion.js';
import { calcularRacha } from './racha.js';
import { aprendido } from './temas.js';
import { DIA_MS, fecha } from './utilidades.js';
export const HITOS = [3, 7, 14, 30, 50, 100, 200, 365];
export const DOMINADO = 80;
```

Días enteros que faltan desde hoy hasta la fecha del examen (AAAA-MM-DD).

```js
export function diasHasta(fechaExamen, hoy = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaExamen || '')) return null;
  const desde = new Date(fecha(hoy) + 'T12:00:00');
  const hasta = new Date(fechaExamen + 'T12:00:00');
  return Math.round((hasta - desde) / DIA_MS);
}
```

Reparte los temas del temario que aún no dominas entre las semanas que quedan.

```js
export function planSemana(hoy = new Date()) {
  const dias = diasHasta(ctx.estado.ajustes.fechaExamen, hoy);
  if (dias === null || dias < 0) return null;
  const temario = unidadesOrdenadas().filter((u) => (u.meta.grupo || 'temario') === 'temario' && u.meta.bloque);
  const pendientes = temario.filter((u) => aprendido(u) < DOMINADO);
  const semanas = Math.max(1, Math.ceil(dias / 7));
  const porSemana = Math.ceil(pendientes.length / semanas);
  return { dias, semanas, porSemana, pendientes: pendientes.length, total: temario.length, temas: pendientes.slice(0, porSemana) };
}
```

Si la racha acaba de llegar a un hito que aún no se ha celebrado, lo guarda y lo devuelve.

```js
export function marcarHito() {
  const n = calcularRacha().dias;
  const hechos = ctx.estado.hitos || (ctx.estado.hitos = []);
  if (!HITOS.includes(n) || hechos.includes(n)) return null;
  hechos.push(n);
  guardar();
  return n;
}
```

Evento diario que se repite, con aviso, en formato iCalendar (.ics).

```js
export function recordatorioICS(hora = '19:00', url = '', hoy = new Date()) {
  const [h, m] = /^\d{2}:\d{2}$/.test(hora) ? hora.split(':') : ['19', '00'];
  const dia = fecha(hoy).replaceAll('-', '');
  const inicio = `${dia}T${h}${m}00`;
  const finMin = (Number(h) * 60 + Number(m) + 10) % (24 * 60);
  const fin = `${dia}T${String(Math.floor(finMin / 60)).padStart(2, '0')}${String(finMin % 60).padStart(2, '0')}00`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fidget Study//ES', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:fidget-study-${dia}@fidget-study`, `DTSTAMP:${dia}T000000Z`,
    `DTSTART:${inicio}`, `DTEND:${fin}`, 'RRULE:FREQ=DAILY',
    'SUMMARY:Fidget Study: una vuelta corta', `DESCRIPTION:Con 10 preguntas ya cuenta para tu racha. ${url}`.trim(), url ? `URL:${url}` : '',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Fidget Study', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n') + '\r\n';
}
```

#### `js/juego.js`

```js
import { movimientoReducido } from './accesibilidad.js';
import { ctx, guardar } from './estado.js';
import { unidadesDelMapa } from './organizacion.js';
import { leccionActual, unidadActiva } from './temas.js';
import { T } from './textos.js';
import { fecha } from './utilidades.js';
export const CADA_COFRE = 3;
export const faltanParaCofre = () => CADA_COFRE - ((ctx.estado.lecciones || 0) % CADA_COFRE);
```

Cada 3 lecciones nuevas, de cualquier tema, se abre un cofre: un comodín 50/50.

```js
export function contarLeccion() {
  const e = ctx.estado;
  e.lecciones = (e.lecciones || 0) + 1;
  const cofre = e.lecciones % CADA_COFRE === 0;
  if (cofre) e.comodines = (e.comodines || 0) + 1;
  guardar();
  return cofre;
}
```

Cuando terminas un tema, la gata pasa al siguiente que tenga lecciones pendientes.

```js
export function avanzarTema(unidad = unidadActiva()) {
  const lista = unidadesDelMapa();
  const i = lista.indexOf(unidad);
  if (i === -1) return false;
  if (leccionActual(lista[i]) !== -1) return false;
  const siguiente = [...lista.slice(i + 1), ...lista.slice(0, i)].find((u) => leccionActual(u) !== -1);
  if (!siguiente) return false;
  ctx.estado.unidadActiva = siguiente.id;
  guardar();
  return true;
}
```

Dato del día: un truco de tu temario, el mismo durante todo el día.

```js
export function datoDelDia(hoy = fecha()) {
  const con = ctx.unidades.flatMap((u) => u.preguntas.filter((q) => q.truco).map((q) => ({ texto: q.truco, tema: u.meta.nombre })));
  if (!con.length) return { texto: T.mapa.sinDato, tema: '' };
  const n = [...hoy].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return con[n % con.length];
}
export const ocultasDe = (s) => (s?.ocultas?.indice === s?.indice ? s.ocultas.lista : []);
export const puedeComodin = (s, q) => q.tipo === 'test' && !s.respuesta && (ctx.estado.comodines || 0) > 0 && !ocultasDe(s).length;
```

El comodín quita dos opciones incorrectas de la pregunta actual.

```js
export function usarComodin(azar = Math.random) {
  const s = ctx.sesion;
  const q = s?.cola[s.indice]?.q;
  if (!q || !puedeComodin(s, q)) return false;
  const malas = q.opciones.map((_, i) => i).filter((i) => i !== q.correcta);
  for (let i = malas.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [malas[i], malas[j]] = [malas[j], malas[i]]; }
  s.ocultas = { indice: s.indice, lista: malas.slice(0, 2) };
  ctx.estado.comodines--;
  guardar();
  return true;
}
```

La gata salta de un tema al siguiente y el camino se pinta hasta ella.

```js
let anterior = null;
```

```js
export function animarGata() {
  const gata = typeof document === 'undefined' ? null : document.getElementById('gata-mapa');
  if (!gata) return;
  const paso = Number(gata.dataset.paso);
  const r = gata.getBoundingClientRect();
  const ahora = { paso, x: r.left + scrollX, y: r.top + scrollY };
  if (anterior && anterior.paso < paso && !movimientoReducido() && gata.animate) {
    const dx = anterior.x - ahora.x;
    const dy = anterior.y - ahora.y;
    gata.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 50}px) scale(0.95, 1.08)`, offset: 0.5 },
      { transform: 'translate(0, 4px) scale(1.12, 0.88)', offset: 0.85 },
      { transform: 'translate(0, 0)' },
    ], { duration: 900, easing: 'ease-in-out' });
    const linea = document.getElementById('linea-hecha');
    const fin = Number(linea?.getAttribute('stroke-dashoffset'));
    const tramo = Number(linea?.dataset.segmento);
    if (linea?.animate && tramo) linea.animate([{ strokeDashoffset: fin + tramo }, { strokeDashoffset: fin }], { duration: 700, easing: 'ease-out' });
  }
  anterior = ahora;
}
```

#### `js/ventanilla.js`

```js
import { CONFIG } from './config.js';
import { ctx, diaDeHoy, guardar } from './estado.js';
import { CASOS } from './textos-ventanilla.js';
export const DECISIONES = ['admitir', 'subsanar', 'inadmitir'];
export const CASOS_POR_TURNO = 6;
```

```js
function barajar(lista, azar) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}
```

```js
export function crearTurno(azar = Math.random) {
  ctx.vent = { cola: barajar(CASOS, azar).slice(0, CASOS_POR_TURNO), indice: 0, respuesta: null, aciertos: 0, fallos: [], xp: 0, terminado: false };
  return ctx.vent;
}
export const casoActual = () => ctx.vent?.cola[ctx.vent.indice];
```

```js
export function decidir(decision) {
  const v = ctx.vent;
  if (!v || v.respuesta || v.terminado || !DECISIONES.includes(decision)) return null;
  const caso = casoActual();
  const bien = caso.decision === decision;
  v.respuesta = { elegida: decision, bien };
  const xp = bien ? CONFIG.xpAcierto : CONFIG.xpFallo;
  const dia = diaDeHoy();
  dia.preguntas++; dia.xp += xp; ctx.estado.xp += xp; v.xp += xp;
  if (bien) v.aciertos++; else v.fallos.push(caso);
  guardar();
  return bien;
}
```

```js
export function siguienteCaso() {
  const v = ctx.vent;
  if (!v?.respuesta) return;
  v.indice++;
  v.respuesta = null;
  if (v.indice >= v.cola.length) v.terminado = true;
}
```

#### `js/lectura.js`

```js
import { LETRAS } from './importar.js';
import { T } from './textos.js';
```

Cómo se lee en voz alta una pregunta y su respuesta. Va aparte de voz.js porque también lo usa la pantalla Escuchar para enseñar el texto.

```js
export function textoPregunta(q) {
  if (q.tipo !== 'test') return q.pregunta;
  return `${q.pregunta} ${q.opciones.map((o, i) => `${LETRAS[i]}: ${o}.`).join(' ')}`;
}
```

```js
export function textoRespuesta(q) {
  const base = q.tipo === 'test' ? `${LETRAS[q.correcta]}: ${q.opciones[q.correcta]}.` : q.respuesta;
  return `${base}${q.truco ? ` ${T.escuchar.truco} ${q.truco}` : ''}`;
}
```

### Pantallas

#### `js/dibujos.js`

Los dibujos de la app: Fidget, los iconos y la espiral. Todo es SVG hecho con código: pesa casi nada, se ve nítido a cualquier tamaño y toma los colores del tema (claro, oscuro, alto contraste). El logo de Fidget: el dibujo de la gata asomada en su círculo lavanda. Es una imagen (webp, ligera) porque es un dibujo detallado; el SVG de abajo sigue sirviendo para las escenas con movimiento (mapa, fin de lección…). width y height reservan el hueco antes de que cargue: así nada salta.

```js
export function logo(tamano = 52) {
  const alto = Math.round(tamano * 131 / 120);
  return `<img class="logo-fidget" src="iconos/fidget-despierta.webp" width="${tamano}" height="${alto}" alt="Fidget, la gata">`;
}
```

Pantalla de carga: Fidget dormida. Cuando la app termina de cargar, app.js cambia la imagen por la despierta (despertar) antes de entrar.

```js
export function logoCarga(tamano = 206) {
  const alto = Math.round(tamano * 309 / 412);
  return `<img class="logo-carga" id="logo-carga" src="iconos/fidget-carga-dormida.webp" width="${tamano}" height="${alto}" alt="Fidget, la gata, dormida">`;
}
```

Fidget está dibujada en SVG (dibujo hecho con código), no en imagen PNG: pesa casi nada, se ve nítida a cualquier tamaño y podemos cambiarle la expresión (normal, feliz, dormida) cambiando solo los ojos y la boca. Todas las expresiones comparten el mismo cuerpo para que sea reconocible.

```js
export function fidget(tamano = 52, expresion = 'normal') {
  const ojos = {
    normal: '<circle cx="68" cy="62" r="5.5" fill="#2E2870"/><circle cx="92" cy="62" r="5.5" fill="#2E2870"/><circle cx="70" cy="60" r="1.8" fill="#fff"/><circle cx="94" cy="60" r="1.8" fill="#fff"/>',
    feliz: '<path d="M62 64 Q68 56 74 64 M86 64 Q92 56 98 64" stroke="#2E2870" stroke-width="3" fill="none" stroke-linecap="round"/>',
    dormida: '<path d="M62 63 Q68 67 74 63 M86 63 Q92 67 98 63" stroke="#2E2870" stroke-width="3" fill="none" stroke-linecap="round"/>',
  }[expresion];
  const boca = expresion === 'feliz'
    ? '<path d="M72 76 Q80 88 88 76 Z" fill="#2E2870"/>'
    : '<path d="M80 75 Q76 80 72 77 M80 75 Q84 80 88 77" stroke="#2E2870" stroke-width="2" fill="none" stroke-linecap="round"/>';
  const brazos = expresion === 'feliz'
    ? '<ellipse cx="40" cy="92" rx="8" ry="12" fill="#FFD9BF" transform="rotate(-30 40 92)"/><ellipse cx="120" cy="92" rx="8" ry="12" fill="#FFD9BF" transform="rotate(30 120 92)"/>'
    : '';
  const brillo = expresion === 'feliz'
    ? '<path d="M80 118 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0" stroke="#D9D6FC" stroke-width="8" fill="none" stroke-linecap="round"/>'
    : '';
  const zz = expresion === 'dormida'
    ? '<path d="M118 30 h10 l-10 12 h10 M134 16 h7 l-7 9 h7" stroke="#6E66D9" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    : '';
  return `<svg width="${tamano}" height="${tamano}" viewBox="0 0 160 160" role="img" aria-label="Fidget, la gata">
    <g stroke="#E9A97F" stroke-width="2">
      <path d="M116 130 Q150 122 140 94 Q134 82 126 90" stroke="#E9A97F" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M116 130 Q150 122 140 94 Q134 82 126 90" stroke="#FFD9BF" stroke-width="9" fill="none" stroke-linecap="round"/>
      <ellipse cx="80" cy="114" rx="40" ry="36" fill="#FFD9BF"/>${brazos}
      <ellipse cx="64" cy="148" rx="11" ry="6" fill="#FFD9BF"/><ellipse cx="96" cy="148" rx="11" ry="6" fill="#FFD9BF"/>
      <polygon points="52,42 49,14 73,32" fill="#FFD9BF" stroke-linejoin="round"/><polygon points="108,42 111,14 87,32" fill="#FFD9BF" stroke-linejoin="round"/>
      <circle cx="80" cy="62" r="34" fill="#FFD9BF"/>
    </g>
    <ellipse cx="80" cy="118" rx="25" ry="23" fill="#FBF8F3"/>${brillo}
    <path d="M80 118 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0" stroke="#6E66D9" stroke-width="3" fill="none" stroke-linecap="round"/>
    <polygon points="55,36 53,22 66,31" fill="#F9CDD3"/><polygon points="105,36 107,22 94,31" fill="#F9CDD3"/>
    <path d="M74 31 L76 39 M80 29 L80 38 M86 31 L84 39" stroke="#E9A97F" stroke-width="3" stroke-linecap="round"/>
    ${ojos}
    <circle cx="58" cy="74" r="5" fill="#F9CDD3"/><circle cx="102" cy="74" r="5" fill="#F9CDD3"/>
    <path d="M77 72 L83 72 L80 75 Z" fill="#8E1B2E"/>${boca}${zz}
  </svg>`;
}
```

Iconos en SVG de trazo. stroke="currentColor" hace que el icono tome el color del texto que lo rodea: el mismo icono sirve en un chip naranja o lila. aria-hidden="true" porque son decorativos: el lector de pantalla lee el texto.

```js
export const ICONO = {
  llama: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/></svg>',
  estrella: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  candado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  repetir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  atras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  altavoz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>',
  casa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
  cascos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>',
  subir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/></svg>',
  equis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  // Flechas para ordenar pasos y lápiz para la prueba escrita.
  arriba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  abajo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  lapiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg>',
  reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  grafica: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  cofre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 5 0 0 1 16 0v9H4z"/><path d="M4 12h16M11 11h2v3h-2z"/></svg>',
  sello: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6v5l-1 3h4v4H6v-4h4l-1-3z"/><path d="M5 20h14"/></svg>',
  bandera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
  libro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></svg>',
  diana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
  engranaje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  rayo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
};
```

La espiral que se llena con el tiempo (temporizador visual) y gira al tocarla Temporizador visual: dos círculos. El de fondo es la pista y el de color se va "dibujando" con stroke-dashoffset (cuánto del borde está oculto). C es la longitud del círculo (2·π·radio): con offset = C no se ve nada, con 0 está completo. temporizador.js lo va moviendo. Es un &lt;button> real para poder tocarlo (girar la espiral) y usarlo con teclado.

```js
export const CIRCUNFERENCIA = 2 * Math.PI * 19;
```

```js
export function espiralTemporizador(conTiempo, etiqueta) {
  const C = CIRCUNFERENCIA.toFixed(1);
  const anillo = conTiempo
    ? `<circle cx="26" cy="26" r="19" fill="none" style="stroke:var(--pista)" stroke-width="5"/>
      <circle id="anillo" cx="26" cy="26" r="19" fill="none" style="stroke:var(--anillo)" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 26 26)"/>`
    : '';
  return `<button class="espiral-temporizador" data-accion="girar" aria-label="${etiqueta}">
    <svg width="48" height="48" viewBox="0 0 52 52" aria-hidden="true">${anillo}
      <g class="giro" id="giro"><path d="M26 26 a1.5 1.5 0 0 1 3 0 a3 3 0 0 1 -6 0 a4.5 4.5 0 0 1 9 0 a6 6 0 0 1 -12 0 a7.5 7.5 0 0 1 15 0" style="stroke:var(--boton)" stroke-width="2" fill="none" stroke-linecap="round"/></g>
    </svg></button>`;
}
```

Un icono con tamaño fijo (los iconos base no lo llevan y toman el del CSS).

```js
export const icono = (nombre, tam) => ICONO[nombre].replace('<svg', `<svg width="${tam}" height="${tam}"`);
```

#### `js/pantallas/index.js`

```js
import { logoCarga } from '../dibujos.js';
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
```

El registro de pantallas. Cada una es una función que devuelve HTML a partir de ctx. Para añadir una pantalla nueva: crea su archivo en esta carpeta, impórtala aquí y añádela a la lista. render() la encontrará sola.

```js
export const pantallas = {
  cargando: () => `<div class="pantalla celebracion">${logoCarga()}<p>${T.cargando}</p></div>`,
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
```

#### `js/pantallas/componentes.js`

```js
import { ICONO } from '../dibujos.js';
import { T } from '../textos.js';
```

Piezas que se repiten en varias pantallas. Si cambias la barra de abajo o la cabecera aquí, cambia en todas a la vez. Las pantallas de la barra inferior. Para añadir una: una línea aquí y su archivo en esta carpeta (registrado en index.js). Son 4 porque es lo que cabe bien en un móvil pequeño. Ajustes no está en la barra: se abre con el engranaje del inicio y dentro tiene Subir y la copia de seguridad, que se usan poco.

```js
const SECCIONES = [
  ['inicio', 'casa'], ['temas', 'libro'], ['practicar', 'diana'], ['progreso', 'grafica'],
];
```

aria-current="page" marca la pantalla activa: el CSS la pinta en lila y los lectores de pantalla dicen "página actual".

```js
export function nav(actual) {
  const botones = SECCIONES.map(([id, ico]) =>
    `<button data-accion="ir" data-valor="${id}" ${actual === id ? 'aria-current="page"' : ''}>${ICONO[ico]}${T.nav[id]}</button>`).join('');
  return `<nav class="nav" aria-label="${T.nav.etiqueta}">${botones}</nav>`;
}
```

La flecha de volver lleva al inicio, salvo en pantallas que cuelgan de otra (Subir cuelga de Ajustes): entonces se le pasa adónde volver.

```js
export const cabecera = (titulo, destino = 'inicio', etiqueta = T.volver) =>
  `<div class="titulo-pantalla"><button class="boton-icono" data-accion="ir" data-valor="${destino}" aria-label="${etiqueta}">${ICONO.atras}</button><h1>${titulo}</h1></div>`;
```

Botón grande de atajo del inicio (Solo 1 pregunta, Repaso, Errores).

```js
export const botonAccion = (accion, clase, icono, titulo, sub) =>
  `<button class="accion ${clase}" data-accion="${accion}">${ICONO[icono]}<span><strong>${titulo}</strong><span class="sub">${sub}</span></span>${ICONO.flecha}</button>`;
```

Las reglas de las bases que hacen que no te corrijan el supuesto o te bajen nota. Salen en la lista de supuestos y antes de escribir en Resolver.

```js
export const reglasExamen = () => `<div class="consejo reglas-examen"><strong>${T.supuestos.reglasTitulo}</strong>
  <ul>${T.supuestos.reglas.map((r) => `<li>${r}</li>`).join('')}</ul></div>`;
export const espacioFinal = '<div style="height:16px"></div>';
```

#### `js/pantallas/inicio.js`

```js
import { ctx, diaDeHoy } from '../estado.js';
import { ICONO, logo } from '../dibujos.js';
import { calcularRacha, esDiaDificil, metaHoy } from '../racha.js';
import { planSemana } from '../plan.js';
import { mapa } from './mapa.js';
import { esTemario } from '../organizacion.js';
import { siguientePaso } from '../siguiente-paso.js';
import { aprendido, leccionActual, leccionesDe, leccionesHechas, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, espacioFinal, nav } from './componentes.js';
import { copiaSeguridad, cuerpoSubir } from './subir.js';
```

INICIO: tu progreso, el botón «Tu siguiente paso» y el mapa del temario (en mapa.js). Los demás atajos están en la pestaña Practicar. En ordenador se ve en dos columnas (lo decide el CSS con las dos &lt;section>).

```js
function tarjetaPlan() {
  const plan = planSemana();
  if (!plan) return '';
  const temas = plan.temas.map((u) => `<li><button class="boton-enlace" data-accion="elegir-unidad" data-valor="${esc(u.id)}">${esc(T.plan.estudiar(u.meta.nombre))}</button></li>`).join('');
  return `<div class="tarjeta tarjeta-plan">
    <h2>${T.plan.titulo}</h2>
    <p class="dato">${T.plan.faltan(plan.dias)}</p>
    ${plan.pendientes ? `<p class="nota">${T.plan.resumen(plan.pendientes, plan.total)}</p>
    <p><strong>${T.plan.estaSemana(plan.temas.length)}</strong></p><ul class="lista-plan">${temas}</ul>` : `<p class="nota">${T.plan.todoDominado}</p>`}
  </div>`;
}
```

```js
export function inicio() {
  const { estado, unidades } = ctx;
  const unidad = unidadActiva();
  // Sin ningún tema todavía: subir uno o recuperar una copia (por ejemplo, en un móvil nuevo).
  if (!unidad) return `<div class="pantalla">${cuerpoSubir()}${copiaSeguridad()}</div>`;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const lecciones = leccionesDe(unidad);
  const hechas = leccionesHechas(unidad);
  const actual = leccionActual(unidad);
  const meta = metaHoy();
  const hechoHoy = Math.min(dia.xp, meta);
  const paso = siguientePaso();

  return `<div class="pantalla inicio">
    <section class="zona-estado" aria-label="${T.inicio.zonaProgreso}">
      <div class="barra-superior">
        <div class="chips">
          <span class="chip chip-racha">${ICONO.llama}${T.inicio.racha(racha.dias)}</span>
          <span class="chip chip-protector" title="${T.inicio.protector}"><span class="oculto-visual">${T.inicio.protector}:</span>${ICONO.escudo}${racha.protector ? 1 : 0}</span>
        </div>
        <div class="chips">
          <span class="chip chip-xp">${ICONO.estrella}${estado.xp} XP</span>
          <button class="boton-icono boton-ajustes" data-accion="ir" data-valor="ajustes" aria-label="${T.inicio.abrirAjustes}">${ICONO.engranaje}</button>
        </div>
      </div>

      <div class="saludo">${logo(52)}<div>
        <h1>${esc(T.inicio.saludo(estado.ajustes.nombre))}</h1>
        <p>${racha.hoyCumplido ? T.inicio.hoyCuenta : T.inicio.teEspera}</p>
      </div></div>

      ${botonAccion('siguiente-paso', 'accion-siguiente', 'play', T.inicio.siguientePaso, esc(paso.texto))}

      <div class="tarjeta" style="margin-top:10px">
        <div class="meta-fila"><span>${esDiaDificil() ? T.inicio.metaDificil : T.inicio.meta}</span><span>${hechoHoy} / ${meta} XP</span></div>
        <div class="barra" role="progressbar" aria-label="${T.inicio.meta}" aria-valuemin="0" aria-valuemax="${meta}" aria-valuenow="${hechoHoy}"><div style="width:${(hechoHoy / meta) * 100}%"></div></div>
        <p class="nota">${dia.xp >= meta ? T.inicio.metaCumplida : T.inicio.faltaXP(meta - dia.xp)}</p>
      </div>

      <div class="unidad">
        <div><small>${esTemario(unidad) ? T.inicio.bloque(esc(unidad.meta.bloque), hechas.length, lecciones.length) : T.mapa.practicando}</small><strong>${esc(unidad.meta.nombre)}</strong>
        ${esTemario(unidad) ? '' : `<button class="boton boton-pequeno" data-accion="leccion" data-valor="${actual === -1 ? 0 : actual}">${T.mapa.empezarFuera((actual === -1 ? 0 : actual) + 1, lecciones.length)}</button>`}</div>
        <div class="dominio">${aprendido(unidad)}%<br><span style="font-weight:600">${T.inicio.aprendido}</span></div>
      </div>
      ${tarjetaPlan()}
    </section>

    <section class="zona-camino" aria-label="${T.inicio.zonaCamino}">
      ${mapa()}
      <button class="boton boton-secundario boton-pequeno" data-accion="ir" data-valor="temas">${T.mapa.verTodo}</button>
    </section>

    ${espacioFinal}
  </div>${nav('inicio')}`;
}
```

#### `js/pantallas/mapa.js`

```js
import { ctx } from '../estado.js';
import { ICONO, fidget, icono } from '../dibujos.js';
import { datoDelDia, faltanParaCofre } from '../juego.js';
import { unidadesDelMapa } from '../organizacion.js';
import { DOMINADO } from '../plan.js';
import { aprendido, leccionActual, leccionesDe, leccionesHechas, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
const ZIG = [0, 70, 0, -70];
const ANCHO = 280;
const ALTO = 150;
const punto = (i) => ({ x: ANCHO / 2 + ZIG[i % ZIG.length], y: i * ALTO + 44 });
```

```js
function parada(u, i, esActual, jugable) {
  const { x, y } = punto(i);
  const estilo = `style="left:${x}px;top:${y}px"`;
  const nombre = `<span class="parada-nombre">${esc(u.meta.nombre)}</span>`;
  if (esActual && !jugable) {
    return `<div class="parada parada-actual" ${estilo}><button class="nodo nodo-actual" data-accion="elegir-unidad" data-valor="${esc(u.id)}" aria-label="${esc(T.mapa.volver(u.meta.nombre))}">${ICONO.play}</button>
      <span class="etiqueta-empezar">${T.mapa.seguir}</span>${nombre}</div>`;
  }
  if (esActual) {
    const lecciones = leccionesDe(u);
    const hechas = leccionesHechas(u);
    const actual = leccionActual(u);
    const siguiente = actual === -1 ? 0 : actual;
    const minutos = Math.max(2, Math.round((lecciones[siguiente]?.length || 10) * 0.4));
    const pips = lecciones.length > 1 ? `<span class="pips" aria-hidden="true">${lecciones.map((_, k) => `<span class="pip${hechas.includes(k) ? ' pip-hecho' : ''}"></span>`).join('')}</span>` : '';
    return `<div class="parada parada-actual" ${estilo}>
      <button class="nodo nodo-actual" data-accion="leccion" data-valor="${siguiente}" aria-label="${esc(T.mapa.empezar(u.meta.nombre, siguiente + 1, lecciones.length))}">${ICONO.play}</button>
      <span class="etiqueta-empezar">${T.inicio.empezar(minutos)}</span>${pips}${nombre}</div>`;
  }
  const dominado = aprendido(u) >= DOMINADO;
  const terminado = leccionActual(u) === -1;
  const clase = dominado ? 'parada-dominada' : terminado ? 'nodo-hecho' : 'parada-pendiente';
  const contenido = dominado ? icono('bandera', 26) : terminado ? ICONO.check : `<span>${u.meta.tema || i + 1}</span>`;
  const estado = dominado ? T.mapa.dominado : terminado ? T.mapa.terminado : T.mapa.pendiente;
  return `<div class="parada" ${estilo}><button class="nodo ${clase}" data-accion="elegir-unidad" data-valor="${esc(u.id)}" aria-label="${esc(`${u.meta.nombre}: ${estado}`)}">${contenido}</button>${nombre}</div>`;
}
```

```js
export function mapa() {
  const todas = unidadesDelMapa();
  const activa = unidadActiva();
  const jugable = todas.includes(activa);
  const enMapa = jugable ? activa : todas.find((u) => leccionActual(u) !== -1) || todas[0];
  const indice = Math.max(0, todas.indexOf(enMapa));
  const desde = Math.max(0, indice - 1);
  const ventana = todas.slice(desde, desde + 5);
  const actualEnVentana = indice - desde;
  const puntos = ventana.map((_, i) => punto(i));
  const linea = puntos.map((p) => `${p.x},${p.y + 32}`).join(' ');
  const largo = puntos.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - puntos[i].x, p.y - puntos[i].y), 0);
  const hecho = puntos.slice(1, actualEnVentana + 1).reduce((s, p, i) => s + Math.hypot(p.x - puntos[i].x, p.y - puntos[i].y), 0);
  const gata = punto(actualEnVentana);
  const dato = ctx.vista.dato ? datoDelDia() : null;
  return `<div class="mapa-cabecera"><span>${T.mapa.progreso(indice + 1, todas.length)}</span><span class="chip chip-cofre">${ICONO.cofre}${T.mapa.cofre(faltanParaCofre())}</span></div>
    <div role="status">${dato ? `<div class="tarjeta dato-dia"><strong>${T.mapa.datoTitulo}</strong> ${esc(dato.texto)}<span class="nota-pequena">${esc(dato.tema)}</span></div>` : ''}</div>
    <div class="mapa" style="height:${ventana.length * ALTO + 20}px">
      <svg class="mapa-linea" width="${ANCHO}" height="${ventana.length * ALTO + 20}" aria-hidden="true">
        <polyline points="${linea}" class="linea-pendiente"/>
        <polyline id="linea-hecha" points="${linea}" class="linea-hecha" stroke-dasharray="${largo}" stroke-dashoffset="${largo - hecho}" data-segmento="${actualEnVentana ? Math.hypot(puntos[actualEnVentana].x - puntos[actualEnVentana - 1].x, puntos[actualEnVentana].y - puntos[actualEnVentana - 1].y) : 0}"/>
      </svg>
      ${ventana.map((u, i) => parada(u, i, i === actualEnVentana, jugable)).join('')}
      <button class="gata-mapa${dato ? ' gata-contenta' : ''}" id="gata-mapa" data-clave="mapa" data-paso="${indice}" style="left:${gata.x + (ZIG[actualEnVentana % ZIG.length] > 0 ? -122 : 50)}px;top:${gata.y - 6}px" data-accion="tocar-gata" aria-label="${T.mapa.tocar}" aria-expanded="${Boolean(dato)}">${fidget(76, dato ? 'feliz' : 'normal')}</button>
    </div>`;
}
```

#### `js/pantallas/practicar.js`

```js
import { ctx } from '../estado.js';
import { pendientesDeRepaso, preguntasConError } from '../temas.js';
import { T } from '../textos.js';
import { botonAccion, cabecera, espacioFinal, nav } from './componentes.js';
```

PRACTICAR: todos los atajos de estudio en una sola pestaña. Antes estaban en el inicio, debajo del mapa, y había que bajar mucho para verlos. Están en dos grupos: lo que sirve para un rato corto y lo que se parece al examen. Repaso y errores solo salen si hay algo pendiente.

```js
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
```

#### `js/pantallas/leccion.js`

```js
import { ctx } from '../estado.js';
import { ICONO, espiralTemporizador, icono } from '../dibujos.js';
import { LETRAS } from '../importar.js';
import { T } from '../textos.js';
import { azar, esc } from '../utilidades.js';
import { CONFIG } from '../config.js';
import { ocultasDe, puedeComodin } from '../juego.js';
```

LECCIÓN: una pregunta cada vez, a pantalla completa, sin distracciones. Tres momentos: sin responder → respondida (panel con explicación) → siguiente.

```js
function opciones(q, s) {
  const ocultas = ocultasDe(s);
  return `<div class="opciones">${q.opciones.map((op, i) => {
    if (!s.respuesta && ocultas.includes(i)) return '';
    let clase = 'opcion';
    let marca = '';
    // El resultado no se indica solo con color: lleva icono y un texto para lectores de pantalla
    if (s.respuesta && i === q.correcta) { clase += ' opcion-correcta'; marca = `<span class="oculto-visual">${T.leccion.correctaOculto}</span>${icono('check', 22)}`; }
    else if (s.respuesta && i === s.respuesta.elegida) { clase += ' opcion-fallada'; marca = `<span class="oculto-visual">${T.leccion.tuRespuesta}</span>${icono('equis', 22)}`; }
    return `<button class="${clase}" data-accion="responder" data-valor="${i}" ${s.respuesta ? 'disabled' : ''}>${LETRAS[i]} · ${esc(op)}${marca}</button>`;
  }).join('')}</div>`;
}
```

```js
function panelTarjeta(s) {
  if (s.respuesta) return '';
  if (!s.revelada) {
    return `<div class="panel panel-neutro"><p style="margin:0">${T.leccion.piensa}</p>
      <button class="boton" data-accion="revelar">${T.leccion.verRespuesta}</button></div>`;
  }
  return `<div class="panel panel-neutro"><h2>${T.leccion.teLaSabias}</h2>
    <div class="fila-botones"><button class="boton boton-mal" data-accion="autoevaluar" data-valor="0">${T.leccion.noMeLaSe}</button>
    <button class="boton boton-bien" data-accion="autoevaluar" data-valor="1">${T.leccion.meLaSe}</button></div></div>`;
}
```

```js
function panelResultado(q, bien) {
  const titular = `${azar(bien ? T.leccion.bien : T.leccion.mal)} ${T.leccion.xp(bien ? CONFIG.xpAcierto : CONFIG.xpFallo)}`;
  const correcta = !bien && q.tipo === 'test' ? `<p>${T.leccion.laCorrecta(LETRAS[q.correcta])} ${esc(q.opciones[q.correcta])}.</p>` : '';
  return `<div class="panel ${bien ? 'panel-bien' : 'panel-mal'}">
    <h2>${titular}</h2>${correcta}
    ${q.explicacion ? `<p>${esc(q.explicacion)}</p>` : ''}
    ${q.truco ? `<p><b>${T.leccion.truco}</b> ${esc(q.truco)}</p>` : ''}
    ${!bien ? `<p class="nota-pequena">${T.leccion.volvera}</p>` : ''}
    <button class="boton" data-accion="siguiente">${T.leccion.continuar}</button></div>`;
}
```

```js
export function leccion() {
  const s = ctx.sesion;
  const { q, unidadId } = s.cola[s.indice];
  const total = s.cola.length;
  const tituloTipo = T.leccion.titulo[s.tipo];
  const titulo = typeof tituloTipo === 'function' ? tituloTipo(s.leccion + 1) : tituloTipo;
  const tema = ctx.unidades.find((u) => u.id === unidadId)?.meta.nombre || '';
  const conTiempo = ctx.estado.ajustes.temporizador;

  const cuerpo = q.tipo === 'test'
    ? opciones(q, s) + (puedeComodin(s, q) ? `<button class="boton boton-secundario boton-pequeno boton-comodin" data-accion="comodin">${T.juego.usarComodin(ctx.estado.comodines)}</button>` : '')
    : (s.revelada || s.respuesta ? `<div class="respuesta-tarjeta">${esc(q.respuesta)}</div>` : '');
  const panel = s.respuesta ? panelResultado(q, s.respuesta.correcta) : (q.tipo === 'test' ? '' : panelTarjeta(s));

  return `<div class="pantalla" style="padding-bottom:0">
    <div class="cabecera-leccion">
      <button class="boton-icono" data-accion="salir" aria-label="${T.leccion.salir}">${ICONO.cerrar}</button>
      <div class="progreso" role="progressbar" aria-label="${esc(titulo)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${s.indice}"><div style="width:${(s.indice / total) * 100}%"></div></div>
      ${espiralTemporizador(conTiempo, conTiempo ? T.leccion.temporizador : T.leccion.girar)}
    </div>
    <h1 class="contexto">${esc(T.leccion.contexto(titulo, s.indice + 1, total, tema))}</h1>
    <div id="aviso-tiempo"></div>
    <div class="pregunta"><p>${esc(q.pregunta)}</p>
      <button class="boton-icono" data-accion="leer" aria-label="${T.leccion.escuchar}">${ICONO.altavoz}</button></div>
    ${cuerpo}
    <div class="espaciador"></div>
    ${panel}
  </div>`;
}
```

#### `js/pantallas/fin.js`

```js
import { ctx, diaDeHoy } from '../estado.js';
import { fidget, icono } from '../dibujos.js';
import { calcularRacha, metaHoy, minimoDe } from '../racha.js';
import { T } from '../textos.js';
import { fecha } from '../utilidades.js';
```

CELEBRACIÓN: refuerzo positivo inmediato (lo que mejor funciona con TDAH) y dos botones del mismo tamaño, seguir o parar. Parar no se esconde.

```js
const estadistica = (fondo, texto, etiqueta, valor) =>
  `<div class="estadistica" style="background:var(${fondo});color:var(${texto})"><small>${etiqueta}</small><strong>${valor}</strong></div>`;
```

```js
function frase(r) {
  const f = T.fin.frases;
  const pct = r.total ? r.aciertos / r.total : 1;
  const grupo = ctx.vista.tema ? f.tema : pct === 1 ? f.perfecta : pct >= 0.7 ? f.bien : f.flojo;
  return grupo[(r.aciertos + r.total) % grupo.length];
}
```

```js
export function fin() {
  const r = ctx.vista.resumen;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const meta = metaHoy();
  const titulo = r.tipo === 'una' ? T.fin.una : r.tipo === 'leccion' ? T.fin.leccion : T.fin.ronda;
  const faltanPreguntas = Math.max(0, minimoDe(fecha()) - (dia.preguntas || 0));
  return `<div class="pantalla celebracion">
    <div class="fin-gata"><div class="fidget-salta">${fidget(150, 'feliz')}</div><p class="bocadillo-fin" role="status">${frase(r)}</p></div>
    <h1>${titulo}</h1>
    ${ctx.vista.cofre ? `<div class="cofre-premio" role="status"><span class="cofre-grande">${icono('cofre', 48)}</span><strong>${T.juego.cofreTitulo}</strong><span>${T.juego.cofreTexto}</span></div>` : ''}
    ${ctx.vista.hito ? `<div class="hito" role="status"><span class="hito-numero">${icono('llama', 28)}${ctx.vista.hito}</span><strong>${T.hito.titulo(ctx.vista.hito)}</strong><span>${T.hito.texto(ctx.vista.hito)}</span></div>` : ''}
    <p>${dia.xp >= meta ? T.fin.metaCumplida : T.fin.faltaMeta(meta - dia.xp)}</p>
    <div class="estadisticas">
      ${estadistica('--menta', '--menta-texto', T.fin.xp, `+${r.xp}`)}
      ${estadistica('--lavanda', '--lavanda-texto', T.fin.aciertos, `${r.aciertos}/${r.total}`)}
      ${estadistica('--melocoton', '--melocoton-texto', T.fin.tiempo, T.fin.minutos(Math.max(1, Math.round(r.segundos / 60))))}
    </div>
    <div class="tarjeta">
      <span class="circulo-icono icono-racha">${icono('llama', 24)}</span>
      <span><strong class="dato">${T.fin.racha(racha.dias)}</strong>
      <span class="nota-pequena">${racha.hoyCumplido ? T.fin.hoyCuenta : T.fin.faltanPreguntas(faltanPreguntas)}</span></span>
    </div>
    <div class="espaciador"></div>
    <button class="boton" data-accion="otra">${r.tipo === 'una' ? T.fin.otraUna : T.fin.otra}</button>
    <button class="boton boton-secundario" data-accion="ir" data-valor="inicio">${T.fin.terminar}</button>
    <p class="pie">${T.fin.pararBien}${racha.hoyCumplido ? T.fin.pararRacha : ''}</p>
  </div>`;
}
```

#### `js/pantallas/subir.js`

```js
import { CONFIG } from '../config.js';
import { ctx } from '../estado.js';
import { icono } from '../dibujos.js';
import { leccionesDe } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';
```

SUBIR: elegir un archivo, ver qué ha encontrado la app (o sus errores) y tus temas subidos. Se abre desde Ajustes. El cuerpo se reutiliza en el inicio cuando todavía no hay ningún tema. La copia de seguridad está en su propia función porque sale en Ajustes y en ese inicio vacío (para recuperar tu progreso en un móvil nuevo).

```js
function resultado(p) {
  if (p?.errores) {
    return `<div class="errores-lista" role="alert"><strong>${T.subir.noLeido}</strong><ul>${p.errores.slice(0, 8).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      ${p.errores.length > 8 ? `<p>${T.subir.masErrores(p.errores.length - 8)}</p>` : ''}</div>`;
  }
  if (!p?.unidad) return '';
  return `<div class="tarjeta" style="margin-top:12px">
      <p class="nota" style="margin:0;font-weight:800">${T.subir.detectado}</p>
      <p class="dato" style="margin:6px 0 0">${esc(p.archivo)}</p>
      ${p.unidad.preguntas.length ? `<p class="nota" style="margin-top:2px">${T.subir.encontradas(p.unidad.preguntas.length)}</p>` : ''}
      ${p.unidad.supuestos.length ? `<p class="nota" style="margin-top:2px">${T.supuestos.subirEncontrados(p.unidad.supuestos.length)}</p>` : ''}
      ${p.unidad.preguntas.length ? `<div class="pildoras">${leccionesDe(p.unidad).map((g, i) => `<span class="pildora">${T.subir.leccion(i + 1, g.length)}</span>`).join('')}</div>
      <p class="nota">${T.subir.seDivide}</p>` : ''}
    </div>
    <label class="campo" for="nombre-unidad">${T.subir.nombreUnidad}</label>
    <input class="texto" id="nombre-unidad" value="${esc(p.unidad.meta.nombre)}">
    <button class="boton" data-accion="crear-unidad">${T.subir.crear}</button>`;
}
```

```js
function varios(r) {
  if (!r) return '';
  return `<div class="tarjeta" role="status" style="margin-top:12px">
    <p class="dato" style="margin:0">${T.subirVarios.resumen(r.anadidos.length)}</p>
    ${r.anadidos.length ? `<ul class="nota">${r.anadidos.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${r.errores.map((e) => `<div class="errores-lista"><strong>${esc(T.subirVarios.conErrores(e.archivo))}</strong><ul>${e.errores.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}
  </div>`;
}
```

```js
export function cuerpoSubir() {
  const { vista, estado } = ctx;
  const propias = estado.importadas;
  return `
    <label class="zona-archivo" for="archivo">
      <span class="circulo-icono">${icono('subir', 28)}</span>
      <strong>${T.subir.elegir}</strong><small>${T.subir.formatos}</small>
    </label>
    <input type="file" id="archivo" accept=".json,.csv,.txt,application/json,text/csv" class="oculto-visual" data-cambio="archivo" multiple>
    ${resultado(vista.importacion)}
    ${varios(vista.varios)}
    <div class="consejo">${T.subir.consejo}</div>
    <a class="boton boton-secundario" href="preguntas/constitucion.json" download="ejemplo-fidget-study.json">${T.subir.ejemplo}</a>

    ${propias.length ? `<h2 class="seccion">${T.subir.tusTemas}</h2><div class="lista-unidades">${propias.map((u) => `
      <div class="fila-unidad"><span>${esc(u.meta.nombre)} · ${u.preguntas.length ? T.subir.preguntas(u.preguntas.length) : T.supuestos.subirEncontrados((u.supuestos || []).length)}</span>
      <button data-accion="quitar-unidad" data-valor="${esc(u.id)}">${vista.confirmarQuitar === u.id ? T.subir.confirmarQuitar : T.subir.quitar}</button></div>`).join('')}</div>` : ''}`;
}
```

```js
export function copiaSeguridad() {
  const { vista } = ctx;
  return `
    <h2 class="seccion">${T.subir.copia}</h2>
    <p class="nota">${T.subir.copiaNota}</p>
    <div class="fila-botones">
      <button class="boton boton-secundario" data-accion="exportar">${T.subir.descargar}</button>
      <label class="boton boton-secundario" for="restaurar">${T.subir.restaurar}</label>
    </div>
    <input type="file" id="restaurar" accept=".json,application/json" class="oculto-visual" data-cambio="restaurar">
    ${vista.mensaje ? `<p class="nota" role="status" style="font-weight:800">${esc(vista.mensaje)}</p>` : ''}
    ${espacioFinal}`;
}
```

Subir cuelga de Ajustes: la flecha vuelve allí y ninguna pestaña de la barra queda marcada.

```js
export const subir = () => `<div class="pantalla">${cabecera(T.subir.titulo, 'ajustes', T.volverAjustes)}${cuerpoSubir()}${espacioFinal}</div>${nav('')}`;
```

#### `js/pantallas/ajustes.js`

```js
import { ctx } from '../estado.js';
import { esDiaDificil } from '../racha.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, cabecera, nav } from './componentes.js';
import { copiaSeguridad } from './subir.js';
```

AJUSTES: accesibilidad y comodidad. Son controles de formulario de verdad (radio, checkbox, range) con su &lt;label>, para que funcionen con teclado, lector de pantalla y control por voz. data-ajuste="clave" conecta cada control con estado.ajustes (lo gestiona acciones.js sin redibujar, para que el foco se quede donde está). Al final están Subir y la copia de seguridad: se usan poco y por eso no ocupan sitio en la barra de abajo.

```js
const radio = (grupo, valor, texto, actual) =>
  `<label><input type="radio" name="${grupo}" value="${valor}" data-ajuste="${grupo}" ${actual === valor ? 'checked' : ''}>${texto}</label>`;
```

```js
const grupoRadio = (grupo, leyenda, opciones, actual) =>
  `<fieldset class="grupo"><legend>${leyenda}</legend><div class="opciones-radio">
    ${Object.entries(opciones).map(([valor, texto]) => radio(grupo, valor, texto, actual)).join('')}
  </div></fieldset>`;
const interruptor = (clave, [texto, detalle], activo) =>
  `<label class="interruptor"><span>${texto}<small>${detalle}</small></span><input type="checkbox" data-ajuste="${clave}" ${activo ? 'checked' : ''}></label>`;
```

```js
export function ajustes() {
  const a = ctx.estado.ajustes;
  const t = T.ajustes;
  const dificil = esDiaDificil();
  return `<div class="pantalla">
    ${cabecera(t.titulo)}

    <div class="dia-dificil">
      <strong>${dificil ? t.dificilActivo : t.dificilTitulo}</strong>
      <p>${dificil ? t.dificilActivoTexto : t.dificilTexto}</p>
      <button class="boton ${dificil ? 'boton-secundario' : ''}" data-accion="dia-dificil" aria-pressed="${dificil}">${dificil ? t.desactivarDificil : t.activarDificil}</button>
    </div>

    <label class="campo" for="nombre">${t.nombre}</label>
    <input class="texto" id="nombre" data-ajuste="nombre" value="${esc(a.nombre)}" autocomplete="nickname" maxlength="30" placeholder="${t.nombrePista}">

    <fieldset class="grupo"><legend>${T.plan.ajustes}</legend>
      <label class="campo" for="fecha-examen">${T.plan.fecha}</label>
      <input class="texto" type="date" id="fecha-examen" data-ajuste="fechaExamen" value="${esc(a.fechaExamen)}" aria-describedby="fecha-examen-pista">
      <p class="nota" id="fecha-examen-pista">${T.plan.fechaPista}</p>
      <label class="campo" for="hora-recordatorio">${T.plan.hora}</label>
      <input class="texto" type="time" id="hora-recordatorio" data-ajuste="horaRecordatorio" value="${esc(a.horaRecordatorio)}">
      <button class="boton boton-secundario" data-accion="descargar-recordatorio">${T.plan.descargar}</button>
      <p class="nota">${T.plan.descargarNota}</p>
    </fieldset>

    ${grupoRadio('letra', t.letra, t.letras, a.letra)}
    ${grupoRadio('tema', t.colores, t.temas, a.tema)}

    <fieldset class="grupo"><legend>${t.lectura}</legend>
      ${['contraste', 'espaciado', 'temporizador', 'animaciones'].map((k) => interruptor(k, t[k], a[k])).join('')}
    </fieldset>

    <fieldset class="grupo"><legend>${t.voz}</legend>
      <label for="velocidad" class="meta-fila"><span>${t.velocidad}</span><output id="velocidad-valor" for="velocidad">${Number(a.velocidadVoz).toFixed(2)}×</output></label>
      <input type="range" id="velocidad" data-ajuste="velocidadVoz" min="0.6" max="1.4" step="0.05" value="${a.velocidadVoz}">
      <button class="boton boton-secundario" data-accion="probar-voz">${t.probarVoz}</button>
    </fieldset>
    <p class="nota">${t.nota}</p>

    <h2 class="seccion">${t.contenido}</h2>
    ${botonAccion('abrir-subir', 'accion-una', 'subir', T.subir.abrir, T.subir.abrirSub)}
    ${copiaSeguridad()}
  </div>${nav('')}`;
}
```

#### `js/pantallas/escuchar.js`

```js
import { ctx } from '../estado.js';
import { fidget } from '../dibujos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { textoRespuesta } from '../lectura.js';
import { espacioFinal, nav } from './componentes.js';
```

ESCUCHAR: modo manos libres para el bus. El texto también se ve en pantalla, para quien no puede o no quiere usar el audio.

```js
export function escuchar() {
  const e = ctx.vista.escucha;
  const q = e?.cola[e.indice]?.q;
  const t = T.escuchar;
  return `<div class="pantalla escuchar">
    ${fidget(110, e?.activo ? 'normal' : 'dormida')}
    <h1>${t.titulo}</h1>
    <p class="nota">${t.explicacion}</p>
    ${q ? `<p class="texto-grande">${esc(q.pregunta)}</p>
      <p class="texto-respuesta">${e.fase === 'respuesta' ? esc(textoRespuesta(q)) : ''}</p>
      <p class="nota">${t.posicion(e.indice + 1, e.cola.length)}</p>` : `<p class="texto-grande">${t.invitacion}</p>`}
    <div class="espaciador"></div>
    ${e?.activo
      ? `<div class="fila-botones" style="width:100%"><button class="boton boton-secundario" data-accion="escucha-parar">${t.parar}</button><button class="boton" data-accion="escucha-saltar">${t.siguiente}</button></div>`
      : `<button class="boton" data-accion="escucha-empezar">${q ? t.seguir : t.empezar}</button>`}
    ${espacioFinal}
  </div>${nav('practicar')}`;
}
```

#### `js/pantallas/supuestos.js`

```js
import { ctx } from '../estado.js';
import { ICONO } from '../dibujos.js';
import { NIVELES, nivelSiguiente, pendientesSupuestos, progresoDe, recomendado } from '../supuestos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, cabecera, espacioFinal, nav, reglasExamen } from './componentes.js';
```

Pantalla "Prueba escrita": la lista de supuestos con sus apartados y, para cada apartado, un botón por nivel.

```js
const S = T.supuestos;
```

Un nivel puede estar hecho (con ✓), ser el que toca (morado) o estar bloqueado (con candado). El bloqueado no es un botón: es una imagen con texto para el lector de pantalla, igual que las lecciones bloqueadas.

```js
function botonNivel(fila, i) {
  const p = progresoDe(fila.clave);
  const nombre = S.niveles[NIVELES[i]];
  const letra = fila.ap.id.toUpperCase();
  if (i > p.nivel) {
    return `<span class="nivel nivel-bloqueado" role="img" aria-label="${esc(S.nivelBloqueado(nombre))}">${ICONO.candado}<span aria-hidden="true">${nombre}</span></span>`;
  }
  const hecho = i < p.nivel;
  return `<button class="nivel${hecho ? ' nivel-hecho' : ''}${i === nivelSiguiente(fila.clave) ? ' nivel-actual' : ''}"
    data-accion="caso" data-valor="${esc(fila.clave)}|${i}"
    aria-label="${esc(S.empezarNivel(nombre, letra))}${hecho ? ` (${S.hecho})` : ''}">${hecho ? ICONO.check : ''}<span>${nombre}</span></button>`;
}
```

Si el apartado tiene pasos pendientes, lleva la etiqueta "a repasar".

```js
function apartado(fila) {
  const p = progresoDe(fila.clave);
  return `<li class="apartado">
    <p><strong>${S.apartado(esc(fila.ap.id.toUpperCase()))}</strong>${p.faltan.length ? ` <span class="pildora pildora-repaso">${S.aRepasar}</span>` : ''}<br>${esc(fila.ap.pregunta)}</p>
    <div class="niveles">${NIVELES.map((_, i) => botonNivel(fila, i)).join('')}</div>
  </li>`;
}
```

Cada supuesto es una sección con su título h2, para que el lector de pantalla pueda saltar de un caso a otro.

```js
function supuesto(sup, s) {
  const filas = sup.apartados.map((ap, a) => ({ sup, ap, clave: `${sup.id}/${ap.id}`, s, a }));
  return `<section class="tarjeta supuesto" aria-labelledby="sup-${s}">
    <h2 id="sup-${s}" class="seccion">${esc(sup.titulo)}</h2>
    <ul class="apartados">${filas.map(apartado).join('')}</ul>
  </section>`;
}
```

El botón de arriba abre el siguiente recomendado: así no hay que decidir por dónde empezar, que es justo lo que más cuesta con TDAH.

```js
export function supuestos() {
  const casos = ctx.supuestos;
  if (!casos.length) {
    return `<div class="pantalla">${cabecera(S.titulo)}<p class="nota">${S.sinSupuestos}</p></div>${nav('practicar')}`;
  }
  const rec = recomendado();
  const pendientes = pendientesSupuestos().length;
  const recSub = rec ? S.recomendadoSub(esc(rec.sup.titulo), S.niveles[NIVELES[nivelSiguiente(rec.clave)]]) : '';
  return `<div class="pantalla">${cabecera(S.titulo)}
    <p class="nota">${S.intro}</p>
    ${rec ? botonAccion('caso-recomendado', 'accion-una', 'rayo', S.recomendado, `${recSub}${pendientes ? ` · ${S.pendientes(pendientes)}` : ''}`) : ''}
    ${casos.map(supuesto).join('')}
    ${reglasExamen()}
    ${espacioFinal}
  </div>${nav('practicar')}`;
}
```

#### `js/pantallas/caso.js`

```js
import { ctx } from '../estado.js';
import { ICONO, espiralTemporizador, fidget } from '../dibujos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { NIVEL_PANTALLA } from './caso-niveles.js';
```

Pantalla de una sesión de supuesto. Arriba siempre lo mismo que en una lección (salir, nivel, espiral); debajo, el caso y el apartado; y al final, el nivel que toca (cada uno en caso-niveles.js).

```js
const S = T.supuestos;
```

Al terminar: celebración, XP y qué queda pendiente. Sin reproches.

```js
function final(c) {
  const r = c.terminado;
  return `<div class="pantalla celebracion">
    <div class="fidget-salta">${fidget(130, 'feliz')}</div>
    <h1>${S.finTitulo}</h1>
    <p><strong>${S.finXP(r.xp)}</strong> · ${S.finAciertos(r.aciertos, r.total)}</p>
    <p>${r.faltan ? S.finFaltan(r.faltan) : S.finSinFaltas}</p>
    ${r.nota !== null && r.nota !== undefined ? `<p><strong>${T.criterios.nota(r.nota.toLocaleString('es-ES'))}</strong></p>` : ''}
    <div class="espaciador"></div>
    <button class="boton" data-accion="caso-recomendado">${S.otroApartado}</button>
    <button class="boton boton-secundario" data-accion="ir" data-valor="supuestos">${S.volverLista}</button>
  </div>`;
}
```

```js
export function caso() {
  const c = ctx.caso;
  if (c.terminado) return final(c);
  const nombre = S.niveles[c.nivel];
  const conTiempo = ctx.estado.ajustes.temporizador;
  // El caso se ve abierto en Ver (hay que leerlo) y plegado en los demás
  // niveles para dejar sitio. <details> se abre y cierra con teclado sin código.
  const abierto = c.nivel === 'ver';
  return `<div class="pantalla" style="padding-bottom:0">
    <div class="cabecera-leccion">
      <button class="boton-icono" data-accion="salir-caso" aria-label="${S.salir}">${ICONO.cerrar}</button>
      <p class="nivel-chip">${nombre}</p>
      ${espiralTemporizador(conTiempo, conTiempo ? S.temporizador(c.minutos) : T.leccion.girar)}
    </div>
    <h1 class="contexto">${esc(S.contexto(nombre, c.sup.titulo))}</h1>
    <div id="aviso-tiempo"></div>
    <details class="enunciado"${abierto ? ' open' : ''}>
      <summary>${S.verCaso}</summary>
      <p>${esc(c.sup.enunciado)}</p>
    </details>
    <div class="pregunta"><p>${S.apartado(esc(c.ap.id.toUpperCase()))}: ${esc(c.ap.pregunta)}</p>
      <button class="boton-icono" data-accion="caso-leer" aria-label="${S.escuchar}">${ICONO.altavoz}</button></div>
    <p class="nota-pequena">${S.nivelesAyuda[c.nivel]}</p>
    ${NIVEL_PANTALLA[c.nivel](c)}
  </div>`;
}
```

#### `js/pantallas/caso-niveles.js`

```js
import { icono } from '../dibujos.js';
import { CRITERIOS, NOTA, notaEstimada, pasosAEvaluar, pasosEvaluados, todoEvaluado } from '../supuestos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { reglasExamen } from './componentes.js';
```

Cómo se dibuja cada uno de los 4 niveles. Un nivel = una función. Para añadir un nivel nuevo: su función aquí, su nombre en NIVEL_PANTALLA y en NIVELES (supuestos.js), y sus textos en textos-supuestos.js.

```js
const S = T.supuestos;
```

Un paso con su nombre, su texto y, si toca, su porqué.

```js
const pasoCompleto = (p, conPorque) => `<strong class="etiqueta-paso">${esc(p.etiqueta)}</strong>
  <p>${esc(p.texto)}</p>${conPorque && p.porque ? `<p class="porque"><b>${S.porque}</b> ${esc(p.porque)}</p>` : ''}`;
```

Ver: los pasos aparecen de uno en uno. Antes de leer el porqué se pide pensarlo. Los pasos anteriores quedan visibles para no tener que recordarlos.

```js
export function nivelVer(c) {
  const pasos = c.ap.pasos;
  const ultimo = c.paso === pasos.length - 1;
  const vistos = pasos.slice(0, c.paso + 1).map((p, i) => {
    const actual = i === c.paso;
    return `<li class="paso${actual ? ' paso-actual' : ''}"${actual ? ' id="paso-actual"' : ''}>
      <span class="nota-pequena">${S.pasoDe(i + 1, pasos.length)}</span>${pasoCompleto(p, !actual || c.porqueVisto)}</li>`;
  }).join('');
  const panel = !c.porqueVisto && pasos[c.paso].porque
    ? `<div class="panel panel-neutro"><p style="margin:0">${S.piensaPorque}</p><button class="boton" data-accion="caso-porque">${S.verPorque}</button></div>`
    : `<div class="panel panel-neutro"><button class="boton" data-accion="${ultimo ? 'caso-terminar' : 'caso-paso'}">${ultimo ? S.terminarVer : S.siguientePaso}</button></div>`;
  return `<ol class="pasos">${vistos}</ol><div class="espaciador"></div>${panel}`;
}
```

Una fila de Ordenar. Al comprobar, cada fila lleva marca de bien o mal con icono y texto oculto, no solo color (WCAG 1.4.1).

```js
function filaOrden(c, original, pos) {
  const p = c.ap.pasos[original];
  const bien = original === pos;
  const marca = c.comprobado
    ? (bien ? `<span class="oculto-visual">${S.enSuSitio}</span>${icono('check', 20)}` : `<span class="oculto-visual">${S.fueraDeSitio(original + 1)}</span>${icono('equis', 20)}`)
    : '';
  const clase = c.comprobado ? (bien ? ' orden-bien' : ' orden-mal') : '';
  return `<li class="fila-orden${clase}">
    <span class="numero" aria-hidden="true">${pos + 1}</span>
    <span class="contenido-orden"><span class="oculto-visual">${S.posicion(pos + 1)}:</span><strong>${esc(p.etiqueta)}</strong><span class="nota-pequena">${esc(p.texto)}</span></span>
    ${marca}
    <span class="flechas">
      <button class="boton-icono" data-accion="caso-mover" data-valor="${pos}|-1" aria-label="${esc(S.subir(p.etiqueta))}" ${pos === 0 ? 'disabled' : ''}>${icono('arriba', 20)}</button>
      <button class="boton-icono" data-accion="caso-mover" data-valor="${pos}|1" aria-label="${esc(S.bajar(p.etiqueta))}" ${pos === c.orden.length - 1 ? 'disabled' : ''}>${icono('abajo', 20)}</button>
    </span></li>`;
}
```

Ordenar: si fallas, dice cuántos están en su sitio y deja volver a probar.

```js
export function nivelOrdenar(c) {
  const enSitio = c.orden.filter((v, i) => v === i).length;
  const total = c.orden.length;
  let panel = `<div class="panel panel-neutro"><button class="boton" data-accion="caso-comprobar">${S.comprobar}</button></div>`;
  if (c.ordenVisto) {
    panel = `<div class="panel panel-neutro"><h2>${S.ordenVisto}</h2><button class="boton" data-accion="caso-terminar">${S.terminar}</button></div>`;
  } else if (c.comprobado && enSitio === total) {
    panel = `<div class="panel panel-bien"><h2>${S.ordenBien}</h2><button class="boton" data-accion="caso-terminar">${S.terminar}</button></div>`;
  } else if (c.comprobado) {
    panel = `<div class="panel panel-mal"><h2>${S.ordenMal(enSitio, total)}</h2>
      <div class="fila-botones"><button class="boton boton-secundario" data-accion="caso-ver-orden">${S.verOrden}</button>
      <button class="boton" data-accion="caso-comprobar">${S.comprobar}</button></div></div>`;
  }
  return `<p class="nota">${S.ordenarAyuda}</p><ol class="orden">${c.orden.map((o, pos) => filaOrden(c, o, pos)).join('')}</ol>
    <div class="espaciador"></div>${panel}`;
}
```

Los tres botones de autoevaluación de un paso, agrupados con fieldset y legend. aria-pressed dice al lector de pantalla cuál está marcado.

```js
function botonesNota(c, i) {
  const p = c.ap.pasos[i];
  const boton = (clave, clase) => `<button class="boton boton-pequeno ${clase}" data-accion="caso-nota" data-valor="${i}|${NOTA[clave]}"
    aria-pressed="${c.evaluacion[i] === NOTA[clave]}">${S.notas[clave]}</button>`;
  return `<fieldset class="grupo-nota"><legend>${esc(S.grupoNota(p.etiqueta))}</legend>
    <div class="notas">${boton('bien', 'nota-bien')}${boton('medias', 'nota-medias')}${boton('falta', 'nota-falta')}</div></fieldset>`;
}
const escrito = (texto) => `<p class="escrito"><b>${S.loQueEscribiste}</b> ${texto ? esc(texto) : S.nada}</p>`;
```

Nivel Resolver: los tres criterios que el tribunal valora juntos (20 puntos) y la nota estimada sobre 50.

```js
function criterios(c) {
  if (!pasosEvaluados()) return '';
  const C = T.criterios;
  const grupo = (k) => {
    const b = (v, etiqueta, clase) => `<button class="boton boton-pequeno ${clase}" data-accion="caso-criterio" data-valor="${k}|${v}" aria-pressed="${c.criterios[k] === v}">${etiqueta}</button>`;
    return `<fieldset class="grupo-nota"><legend>${C[k]}</legend><span class="nota-pequena">${C[`${k}Ayuda`]}</span>
      <div class="notas">${b(NOTA.bien, C.si, 'nota-bien')}${b(NOTA.medias, C.medias, 'nota-medias')}${b(NOTA.falta, C.no, 'nota-falta')}</div></fieldset>`;
  };
  const listos = Object.keys(CRITERIOS).every((k) => c.criterios[k] !== undefined);
  return `<section class="tarjeta criterios" aria-labelledby="titulo-criterios"><h2 class="seccion" id="titulo-criterios">${C.titulo}</h2>
    <p class="nota-pequena">${C.intro}</p>${Object.keys(CRITERIOS).map(grupo).join('')}
    ${listos ? `<p class="nota-grande-caso" role="status">${C.nota(notaEstimada(c).toLocaleString('es-ES'))}</p>` : ''}</section>`;
}
```

Terminar no se activa hasta marcar todos los puntos.

```js
function panelComparar(c) {
  if (!c.comparando) return `<div class="panel panel-neutro"><button class="boton" data-accion="caso-comparar">${S.comparar}</button></div>`;
  const todoMarcado = todoEvaluado();
  const aviso = !pasosEvaluados() ? S.faltaEvaluar : T.criterios.falta;
  return `<div class="panel panel-neutro">${todoMarcado ? '' : `<p style="margin:0">${aviso}</p>`}
    <button class="boton" data-accion="caso-terminar" ${todoMarcado ? '' : 'disabled'}>${S.terminar}</button></div>`;
}
```

Completar: los pasos ocultos se cambian por un cuadro de texto. Al comparar, se ve lo que escribiste junto a la respuesta modelo.

```js
export function nivelCompletar(c) {
  const filas = c.ap.pasos.map((p, i) => {
    if (!c.ocultos.includes(i)) return `<li class="paso">${pasoCompleto(p, false)}</li>`;
    if (!c.comparando) {
      return `<li class="paso paso-hueco"><label class="etiqueta-paso" for="escrito-${i}">${esc(p.etiqueta)}</label>
        <span class="nota-pequena" id="ayuda-${i}">${S.tuTurno}. ${S.esquemaAyuda}</span>
        <textarea class="texto" id="escrito-${i}" data-escrito="${i}" rows="3" aria-describedby="ayuda-${i}">${esc(c.escrito[i] || '')}</textarea></li>`;
    }
    return `<li class="paso paso-hueco">${escrito(c.escrito[i])}<p class="nota-pequena">${S.modelo}</p>${pasoCompleto(p, true)}${botonesNota(c, i)}</li>`;
  }).join('');
  return `${c.comparando ? `<p class="nota">${S.comparaAyuda}</p>` : ''}<ol class="pasos">${filas}</ol>
    <div class="espaciador"></div>${panelComparar(c)}`;
}
```

Resolver: un solo cuadro para toda la solución. Vale un esquema.

```js
export function nivelResolver(c) {
  if (!c.comparando) {
    return `${reglasExamen()}<label class="campo" for="escrito-todo">${S.tuSolucion}</label>
      <p class="nota-pequena" id="ayuda-todo">${S.resolverAyuda}</p>
      <textarea class="texto" id="escrito-todo" data-escrito="todo" rows="10" aria-describedby="ayuda-todo">${esc(c.escrito.todo || '')}</textarea>
      <div class="espaciador"></div>${panelComparar(c)}`;
  }
  const filas = pasosAEvaluar().map((i) => `<li class="paso">${pasoCompleto(c.ap.pasos[i], true)}${botonesNota(c, i)}</li>`).join('');
  return `${escrito(c.escrito.todo)}<p class="nota">${S.comparaAyuda}</p>
    <p class="nota-pequena">${S.modelo}</p><ol class="pasos">${filas}</ol>${criterios(c)}<div class="espaciador"></div>${panelComparar(c)}`;
}
```

Registro: el nombre del nivel → la función que lo dibuja.

```js
export const NIVEL_PANTALLA = { ver: nivelVer, ordenar: nivelOrdenar, completar: nivelCompletar, resolver: nivelResolver };
```

#### `js/pantallas/temas.js`

```js
import { ctx } from '../estado.js';
import { ICONO } from '../dibujos.js';
import { gruposDeTemas } from '../organizacion.js';
import { aprendido, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';
```

Pantalla «Tus temas»: todos los temas agrupados y ordenados (organizacion.js). Cada fila es un botón con el nombre visible, sin aria-label, para que el nombre accesible coincida con lo que se ve (WCAG 2.5.3).

```js
const titulo = (g) => (g.tipo === 'bloque' ? T.temas.bloque(g.bloque, g.nombre) : g.tipo === 'examenes' ? T.temas.examenes : T.temas.otros);
```

```js
function fila(u, activa) {
  const es = u.id === activa;
  return `<li><button class="fila-tema${es ? ' fila-tema-actual' : ''}" data-accion="elegir-unidad" data-valor="${esc(u.id)}" ${es ? 'aria-current="true"' : ''}>
    <span><strong>${esc(u.meta.nombre)}</strong><span class="nota-pequena">${T.temas.fila(u.preguntas.length, aprendido(u))}${es ? ` <span class="oculto-visual">${T.temas.actual}</span>` : ''}</span></span>
    ${es ? ICONO.check : ICONO.flecha}</button></li>`;
}
```

```js
export function temas() {
  const activa = unidadActiva()?.id;
  const grupos = gruposDeTemas();
  return `<div class="pantalla">${cabecera(T.temas.titulo)}
    <p class="nota">${T.temas.intro}</p>
    ${grupos.map((g, i) => `<section aria-labelledby="grupo-${i}">
      <h2 class="seccion" id="grupo-${i}">${esc(titulo(g))}</h2>
      <ul class="lista-temas">${g.unidades.map((u) => fila(u, activa)).join('')}</ul></section>`).join('')}
    ${espacioFinal}
  </div>${nav('temas')}`;
}
```

#### `js/pantallas/simulacro.js`

```js
import { ctx } from '../estado.js';
import { ICONO, espiralTemporizador, icono } from '../dibujos.js';
import { LETRAS } from '../importar.js';
import { preguntasDeTest, respondidas } from '../simulacro.js';
import { CONFIG } from '../config.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, cabecera, espacioFinal, nav } from './componentes.js';
import { resultadoSimulacro } from './simulacro-resultado.js';
const S = T.simulacro;
```

Pantalla del simulacro: elegir tipo, hacer el examen y ver el resultado.

```js
function eleccion() {
  const n = preguntasDeTest().length;
  if (!n) return `<div class="pantalla">${cabecera(S.titulo)}<p class="nota">${S.sinPreguntas}</p></div>${nav('practicar')}`;
  return `<div class="pantalla">${cabecera(S.titulo)}
    <p class="nota">${S.intro}</p>
    <div class="consejo">${S.consejo}</div>
    ${n < CONFIG.preguntasSimulacro ? `<p class="nota">${S.pocas(n)}</p>` : ''}
    ${botonAccion('simulacro-completo', 'accion-simulacro', 'reloj', S.completo, S.completoSub)}
    ${botonAccion('simulacro-corto', 'accion-una', 'rayo', S.corto, S.cortoSub)}
    ${espacioFinal}
  </div>${nav('practicar')}`;
}
```

```js
function opciones(q, elegida) {
  return `<div class="opciones">${q.opciones.map((op, i) => `<button class="opcion${elegida === i ? ' opcion-elegida' : ''}"
    data-accion="sim-marcar" data-valor="${i}" aria-pressed="${elegida === i}">${LETRAS[i]} · ${esc(op)}${elegida === i ? `<span class="oculto-visual">${S.elegida}</span>${icono('check', 22)}` : ''}</button>`).join('')}</div>`;
}
```

Durante el examen no se dice si aciertas: se marca la opción (aria-pressed) y se puede volver atrás, dejar en blanco o terminar cuando quieras.

```js
function examen(s) {
  const { q } = s.cola[s.indice];
  const r = s.respuestas[s.indice];
  const total = s.cola.length;
  const ultima = s.indice === total - 1;
  const sinMirar = s.respuestas.filter((x) => x === null).length;
  const conTiempo = ctx.estado.ajustes.temporizador;
  return `<div class="pantalla" style="padding-bottom:0">
    <div class="cabecera-leccion">
      <button class="boton-icono" data-accion="salir-simulacro" aria-label="${S.salir}">${ICONO.cerrar}</button>
      <div class="progreso" role="progressbar" aria-label="${esc(S.respondidas(respondidas(), total))}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${respondidas()}"><div style="width:${(respondidas() / total) * 100}%"></div></div>
      ${espiralTemporizador(conTiempo, conTiempo ? S.temporizador(s.minutos) : T.leccion.girar)}
    </div>
    <h1 class="contexto">${esc(S.contexto(s.indice + 1, total))} · ${esc(S.respondidas(respondidas(), total))}</h1>
    ${conTiempo ? `<p class="minutos-restantes" id="minutos-restantes">${esc(S.quedan(s.minutos))}</p>` : ''}
    <div id="aviso-tiempo"></div>
    <div class="pregunta"><p>${esc(q.pregunta)}</p></div>
    ${opciones(q, r)}
    <button class="boton boton-secundario boton-pequeno" data-accion="sim-marcar" data-valor="blanco" aria-pressed="${r === 'blanco'}">${r === 'blanco' ? S.enBlancoMarcada : S.enBlanco}</button>
    <div class="espaciador"></div>
    <div class="panel panel-neutro">
      <div class="fila-botones">
        <button class="boton boton-secundario" data-accion="sim-ir" data-valor="-1" ${s.indice === 0 ? 'disabled' : ''}>${S.anterior}</button>
        <button class="boton${ultima ? ' boton-secundario' : ''}" data-accion="sim-ir" data-valor="1" ${ultima ? 'disabled' : ''}>${S.siguiente}</button>
      </div>
      ${s.confirmar ? `<p role="status" style="margin:10px 0 0">${sinMirar ? S.confirmar(sinMirar) : S.confirmarListo}</p>` : ''}
      <button class="boton${ultima ? '' : ' boton-secundario'}" data-accion="sim-terminar">${S.terminar}</button>
    </div>
  </div>`;
}
```

```js
export function simulacro() {
  const s = ctx.sim;
  if (!s) return eleccion();
  return s.resultado ? resultadoSimulacro(s) : examen(s);
}
```

#### `js/pantallas/simulacro-resultado.js`

```js
import { ctx } from '../estado.js';
import { fidget } from '../dibujos.js';
import { LETRAS } from '../importar.js';
import { BLOQUES, CONFIG } from '../config.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
const S = T.simulacro;
```

Resultado del simulacro: nota, aciertos, fallos y blancos, resumen por bloque y los fallos con su respuesta correcta para revisarlos.

```js
const estadistica = (fondo, texto, etiqueta, valor) =>
  `<div class="estadistica" style="background:var(${fondo});color:var(${texto})"><small>${etiqueta}</small><strong>${valor}</strong></div>`;
```

```js
function fallos(s) {
  const fallados = s.cola.map((c, i) => ({ ...c, r: s.respuestas[i] })).filter(({ q, r }) => typeof r === 'number' && r !== q.correcta);
  if (!fallados.length) return '';
  return `<details class="enunciado"><summary>${S.revisar} (${fallados.length})</summary><ol class="pasos">${fallados.map(({ q, r }) => `<li class="paso">
    <p><strong>${esc(q.pregunta)}</strong></p>
    <p>${esc(S.tuRespuesta(LETRAS[r]))}</p>
    <p>${esc(S.laCorrecta(LETRAS[q.correcta], q.opciones[q.correcta]))}</p>
    ${q.explicacion ? `<p class="porque">${esc(q.explicacion)}</p>` : ''}</li>`).join('')}</ol></details>`;
}
```

```js
export function resultadoSimulacro(s) {
  const r = s.resultado;
  const grupo = (id) => {
    const u = ctx.unidades.find((x) => x.id === id);
    if (u?.meta.bloque) return T.temas.bloque(u.meta.bloque, BLOQUES.find((b) => b.id === u.meta.bloque)?.titulo || '');
    return u?.meta.grupo === 'examen' || u?.meta.anio ? T.temas.examenes : (u?.meta.nombre || id);
  };
  const juntos = {};
  for (const [id, f] of Object.entries(r.porUnidad)) {
    const g = (juntos[grupo(id)] ||= { aciertos: 0, total: 0 });
    g.aciertos += f.aciertos; g.total += f.total;
  }
  const temas = Object.entries(juntos).sort((a, b) => a[1].aciertos / a[1].total - b[1].aciertos / b[1].total);
  return `<div class="pantalla celebracion">
    <div class="fidget-salta">${fidget(110, r.aprobado ? 'feliz' : 'normal')}</div>
    <h1>${S.resultado}</h1>
    <p class="nota-grande">${S.nota(r.nota.toLocaleString('es-ES'))}</p>
    <p>${r.aprobado ? S.aprobado : S.noAprobado((CONFIG.notaAprobado - r.nota).toLocaleString('es-ES', { maximumFractionDigits: 2 }))}</p>
    <div class="estadisticas">
      ${estadistica('--menta', '--menta-texto', S.aciertos, r.aciertos)}
      ${estadistica('--rosa', '--rosa-texto', S.fallos, r.fallos)}
      ${estadistica('--lavanda', '--lavanda-texto', S.blancos, r.blancos)}
    </div>
    <p class="nota-pequena">${esc(S.neta(r.neta.toLocaleString('es-ES')))}</p>
    <h2 class="seccion">${S.porTema}</h2>
    <ul class="lista-temas">${temas.map(([g, f]) => `<li class="fila-tema fila-estatica"><span><strong>${esc(g)}</strong><span class="nota-pequena">${S.filaTema(f.aciertos, f.total)}</span></span></li>`).join('')}</ul>
    ${fallos(s)}
    <div class="espaciador"></div>
    ${r.fallos ? `<button class="boton" data-accion="errores">${S.practicar}</button>` : ''}
    <button class="boton boton-secundario" data-accion="salir-simulacro">${S.volver}</button>
  </div>`;
}
```

#### `js/pantallas/progreso.js`

```js
import { estadisticasPorGrupo, notasDeSupuestos, temasFlojos, ultimosSimulacros } from '../progreso.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';
const P = T.progreso;
```

Pantalla «Tu progreso»: temas para repasar primero, avance por bloque, historial de simulacros y notas estimadas de la prueba escrita.

```js
const barra = (pct, etiqueta) =>
  `<div class="barra barra-fina" role="progressbar" aria-label="${esc(etiqueta)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div style="width:${pct}%"></div></div>`;
```

```js
function flojos() {
  const flojosDe = temasFlojos();
  if (!flojosDe.length) return `<p class="nota">${P.sinDatos}</p>`;
  return `<p class="nota">${P.flojosIntro}</p><ul class="lista-temas">${flojosDe.map((e) => `<li class="fila-tema fila-estatica">
    <span><strong>${esc(e.unidad.meta.nombre)}</strong><span class="nota-pequena">${P.fila(e.vistas, e.total, e.fallos)}</span></span>
    <button class="boton boton-pequeno boton-ajustado" data-accion="practicar-tema" data-valor="${esc(e.unidad.id)}" aria-label="${esc(P.practicar(e.unidad.meta.nombre))}">${P.practicarCorto}</button></li>`).join('')}</ul>`;
}
```

```js
function bloques() {
  return estadisticasPorGrupo().map((g) => {
    const total = g.filas.reduce((a, f) => a + f.total, 0);
    const vistas = g.filas.reduce((a, f) => a + f.vistas, 0);
    const pct = total ? Math.round((vistas / total) * 100) : 0;
    const titulo = g.tipo === 'bloque' ? T.temas.bloque(g.bloque, g.nombre) : g.tipo === 'examenes' ? T.temas.examenes : T.temas.otros;
    return `<div class="tarjeta tarjeta-bloque"><strong>${esc(titulo)}</strong>${barra(pct, titulo)}<span class="nota-pequena">${P.fila(vistas, total, g.filas.reduce((a, f) => a + f.fallos, 0))}</span></div>`;
  }).join('');
}
```

```js
function simulacros() {
  const ultimos = ultimosSimulacros();
  if (!ultimos.length) return `<p class="nota">${P.sinSimulacros}</p>`;
  return `<ul class="lista-temas">${ultimos.map((s) => `<li class="fila-tema fila-estatica"><span>${esc(P.filaSimulacro(new Date(`${s.fecha}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }), s.nota.toLocaleString('es-ES'), s.total))}</span></li>`).join('')}</ul>`;
}
```

```js
function supuestos() {
  const notas = notasDeSupuestos();
  if (!notas.length) return `<p class="nota">${P.sinSupuestos}</p>`;
  return `<ul class="lista-temas">${notas.map(({ sup, ap, p }) => `<li class="fila-tema fila-estatica"><span>${esc(P.filaSupuesto(sup.titulo, ap.id.toUpperCase(), p.notaEstimada.toLocaleString('es-ES')))}</span></li>`).join('')}</ul>`;
}
```

```js
export const progreso = () => `<div class="pantalla">${cabecera(P.titulo)}
  <h2 class="seccion">${P.flojos}</h2>${flojos()}
  <h2 class="seccion">${P.porBloque}</h2>${bloques()}
  <h2 class="seccion">${P.simulacros}</h2>${simulacros()}
  <h2 class="seccion">${P.supuestos}</h2>${supuestos()}
  ${espacioFinal}
</div>${nav('progreso')}`;
```

#### `js/pantallas/ventanilla.js`

```js
import { ctx } from '../estado.js';
import { fidget, icono } from '../dibujos.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { DECISIONES, casoActual } from '../ventanilla.js';
import { cabecera, espacioFinal } from './componentes.js';
const t = () => T.ventanilla;
```

```js
function intro() {
  return `<div class="pantalla">${cabecera(t().titulo)}
    <div class="ventanilla-intro">${fidget(110)}<p>${t().intro}</p></div>
    <button class="boton" data-accion="vent-empezar">${t().empezar}</button>${espacioFinal}</div>`;
}
```

```js
function final(v) {
  const fallos = v.fallos.map((c) => `<li><strong>${esc(c.tramite)}</strong>: ${esc(t().decisiones[c.decision])}. ${esc(c.porque)} <span class="nota-pequena">${esc(c.norma)}</span></li>`).join('');
  return `<div class="pantalla">${cabecera(t().finTitulo)}
    <div class="ventanilla-intro">${fidget(110, 'feliz')}<p class="dato">${t().finAciertos(v.aciertos, v.cola.length)}</p></div>
    ${v.fallos.length ? `<h2>${t().finRepasa}</h2><ul class="lista-fallos">${fallos}</ul>` : `<p>${t().finTodo}</p>`}
    <button class="boton" data-accion="vent-empezar">${t().otroTurno}</button>
    <button class="boton boton-secundario" data-accion="ir" data-valor="inicio">${t().volver}</button>${espacioFinal}</div>`;
}
```

```js
function boton(d, v, caso) {
  let clase = 'opcion';
  if (v.respuesta && d === caso.decision) clase += ' opcion-correcta';
  else if (v.respuesta && d === v.respuesta.elegida) clase += ' opcion-fallada';
  return `<button class="${clase}" data-accion="vent-decidir" data-valor="${d}" ${v.respuesta ? 'disabled' : ''}>${t().decisiones[d]}${v.respuesta && d === caso.decision ? icono('check', 22) : ''}</button>`;
}
```

```js
export function ventanilla() {
  const v = ctx.vent;
  if (!v) return intro();
  if (v.terminado) return final(v);
  const caso = casoActual();
  const r = v.respuesta;
  const ultimo = v.indice === v.cola.length - 1;
  return `<div class="pantalla">${cabecera(t().titulo)}
    <p class="nota">${t().contador(v.indice + 1, v.cola.length)}</p>
    <article class="ficha-solicitud"><h2>${esc(caso.tramite)}</h2><ul>${caso.datos.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></article>
    <p class="pregunta-ventanilla"><strong>${t().pregunta}</strong></p>
    <div class="opciones">${DECISIONES.map((d) => boton(d, v, caso)).join('')}</div>
    ${r ? `<div class="panel ${r.bien ? 'panel-bien' : 'panel-mal'}"><h2>${r.bien ? t().bien : t().mal}</h2>
      ${r.bien ? '' : `<p>${t().loCorrecto(t().decisiones[caso.decision])}</p>`}
      <p>${esc(caso.porque)}</p><p class="nota-pequena"><b>${t().norma}</b> ${esc(caso.norma)}</p>
      <button class="boton" data-accion="vent-siguiente">${ultimo ? t().verResultado : t().siguiente}</button></div>` : ''}
    ${espacioFinal}</div>`;
}
```

### Conexión

#### `js/navegacion.js`

```js
import { animarGata } from './juego.js';
import { enfocarDespues, moverFoco, movimientoReducido } from './accesibilidad.js';
import { ctx } from './estado.js';
import { pantallas } from './pantallas/index.js';
import { actualizarAnillo } from './temporizador.js';
```

Dibujar la pantalla y cambiar de pantalla. Es el único sitio que escribe en &lt;main id="app">. El patrón es siempre el mismo:
`cambiar datos en ctx  →  render()  →  la pantalla sale bien sola.`
Pantallas que llevan la espiral con temporizador: la lección, el supuesto y el simulacro.

```js
export const CON_TEMPORIZADOR = ['leccion', 'caso', 'simulacro'];
const contenedor = () => document.getElementById('app');
```

```js
export function render() {
  const app = contenedor();
  app.innerHTML = pantallas[ctx.vista.pantalla]();
  if (CON_TEMPORIZADOR.includes(ctx.vista.pantalla)) { actualizarAnillo(); mostrarPanel(app); }
  moverFoco(app);
  animarGata();
}
```

Cosas que deben pararse al salir de una pantalla (el temporizador, la voz…). Cada módulo registra la suya; así ir() no necesita conocerlos a todos.

```js
const limpiezas = [];
export const alSalir = (fn) => limpiezas.push(fn);
```

enfocar: false al abrir la app, para no marcar el título con un recuadro antes de que hayas tocado nada.

```js
export function ir(pantalla, extra = {}, { enfocar = true } = {}) {
  limpiezas.forEach((fn) => fn(pantalla));
  ctx.vista = { pantalla, ...extra };
  if (enfocar) enfocarDespues('h1');
  render();
  window.scrollTo(0, 0);
}
```

En móviles pequeños el panel de la explicación puede quedar por debajo de la pantalla: lo traemos a la vista para que Continuar siempre se vea.

```js
function mostrarPanel(app) {
  const panel = app.querySelector('.panel');
  if (panel && panel.getBoundingClientRect().bottom > window.innerHeight) {
    panel.scrollIntoView({ block: 'end', behavior: movimientoReducido() ? 'auto' : 'smooth' });
  }
}
```

#### `js/acciones.js`

```js
import { accionesEstudio } from './acciones-estudio.js';
import { accionesSupuestos } from './acciones-supuestos.js';
import { anunciar, aplicarAjustes, enfocarDespues } from './accesibilidad.js';
import { ctx, diaDeHoy, guardar, restaurar } from './estado.js';
import { LETRAS, procesar } from './importar.js';
import { textoPregunta } from './lectura.js';
import { marcarHito, recordatorioICS } from './plan.js';
import { avanzarTema, contarLeccion, usarComodin } from './juego.js';
import { leccionesHechas, unidadActiva } from './temas.js';
import { ir, render } from './navegacion.js';
import { avanzar, crearSesion, preguntaActual, registrar, siguienteRecomendada } from './sesion.js';
import { anadirUnidad, importarArchivos } from './subir-varios.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';
import { girarEspiral, iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { fecha } from './utilidades.js';
import { callar, empezarEscucha, hablar, hayVoz, pararEscucha, saltarEscucha } from './voz.js';
```

Qué pasa al tocar cada botón. Cada botón lleva data-accion="nombre" y aquí hay una función con ese nombre. Para añadir un botón nuevo: ponle data-accion="algo" en la pantalla y añade "algo" a esta lista. (Antes era un switch gigante; así cada acción es corta y se encuentra rápido.) Se exporta porque acciones-estudio.js también empieza rondas (fallos de un tema).

```js
export function empezar(tipo, valor) {
  if (!crearSesion(tipo, valor)) return;
  ctx.vista = { pantalla: 'leccion' };
  enfocarDespues('.pregunta p');
  render();
  iniciarTemporizador();
}
```

```js
function responder(correcta, elegida) {
  const q = preguntaActual();
  registrar(q, correcta, elegida);
  navigator.vibrate?.(correcta ? 20 : [10, 40, 10]);
  enfocarDespues('.panel h2');
  render();
  anunciar(correcta ? T.leccion.anuncioBien : T.leccion.anuncioMal(q.tipo === 'test' ? LETRAS[q.correcta] : ''));
}
```

```js
export const acciones = {
  // Las acciones de la prueba escrita viven en su propio archivo y se juntan aquí.
  ...accionesSupuestos,
  ...accionesEstudio,
  ir: (valor) => ir(valor),
  'prueba-escrita': () => ir('supuestos'),
  'descargar-recordatorio': () => descargarRecordatorio(),
  leccion: (valor) => empezar('leccion', valor),
  una: () => empezar('una'),
  repaso: () => empezar('repaso'),
  errores: () => empezar('errores'),
  otra: () => empezar(...siguienteRecomendada(ctx.vista.resumen.tipo)),
  salir: () => { pararTemporizador(); ctx.sesion = null; ir('inicio'); },
  girar: () => girarEspiral(),
  leer: () => { callar(); hablar(textoPregunta(preguntaActual())); },

  responder: (valor) => responder(Number(valor) === preguntaActual().correcta, Number(valor)),
  'tocar-gata': () => { ctx.vista.dato = !ctx.vista.dato; render(); },
  comodin: () => { if (usarComodin()) { enfocarDespues('.opciones button'); render(); anunciar(T.juego.anuncioComodin); } },
  revelar: () => { ctx.sesion.revelada = true; enfocarDespues('.respuesta-tarjeta'); render(); },
  autoevaluar: (valor) => responder(valor === '1'),
  siguiente: () => {
    const s = ctx.sesion;
    const unidad = unidadActiva();
    const nueva = s.tipo === 'leccion' && s.indice === s.cola.length - 1 && !leccionesHechas(unidadActiva()).includes(s.leccion);
    const resumen = avanzar();
    if (!resumen) {
      window.scrollTo(0, 0);
      enfocarDespues('.pregunta p');
      render();
      anunciar(T.leccion.anuncioPregunta(ctx.sesion.indice + 1, ctx.sesion.cola.length));
      return;
    }
    pararTemporizador();
    const cofre = nueva && contarLeccion();
    const tema = resumen.tipo === 'leccion' && avanzarTema(unidad);
    ir('fin', { resumen, hito: marcarHito(), cofre, tema });
  },

  'crear-unidad': () => {
    const u = ctx.vista.importacion.unidad;
    u.meta.nombre = document.getElementById('nombre-unidad').value.trim() || u.meta.nombre;
    anadirUnidad(u);
    ctx.estado.unidadActiva = u.id;
    guardar();
    montarUnidades();
    montarSupuestos();
    ir(u.preguntas.length ? 'inicio' : 'supuestos');
  },
  // Quitar pide dos toques: evita borrar por accidente sin usar ventanas emergentes.
  'quitar-unidad': (valor) => {
    if (ctx.vista.confirmarQuitar !== valor) { ctx.vista.confirmarQuitar = valor; render(); return; }
    ctx.estado.importadas = ctx.estado.importadas.filter((x) => x.id !== valor);
    if (ctx.estado.unidadActiva === valor) ctx.estado.unidadActiva = null;
    guardar(); montarUnidades(); montarSupuestos(); ctx.vista.confirmarQuitar = null; render();
  },
  exportar: () => exportar(),

  'dia-dificil': () => {
    const dia = diaDeHoy();
    dia.dificil = !dia.dificil;
    guardar();
    render();
    anunciar(dia.dificil ? T.ajustes.anuncioDificil : T.ajustes.anuncioNormal);
  },
  'probar-voz': () => { callar(); hablar(T.ajustes.frasePrueba); },

  'escucha-empezar': () => { if (hayVoz()) empezarEscucha(); else anunciar(T.escuchar.sinVoz); },
  'escucha-parar': () => { pararEscucha(); render(); },
  'escucha-saltar': () => saltarEscucha(),
};
```

Ajustes: se guardan y se aplican al momento, sin redibujar (así no se pierde el foco).

```js
export function cambiarAjuste(el) {
  const clave = el.dataset.ajuste;
  let valor = el.type === 'checkbox' ? el.checked : el.value;
  if (clave === 'velocidadVoz') {
    valor = Number(valor);
    const salida = document.getElementById('velocidad-valor');
    if (salida) salida.textContent = `${valor.toFixed(2)}×`;
  }
  if (clave === 'nombre') valor = String(valor).slice(0, 30);
  ctx.estado.ajustes[clave] = valor;
  guardar();
  aplicarAjustes();
}
```

FileReader lee el archivo dentro del navegador: nunca sale de tu móvil.

```js
function leerArchivo(input, alLeer) {
  const archivo = input.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = () => alLeer(String(lector.result), archivo.name);
  lector.readAsText(archivo, 'utf-8');
}
```

```js
export const cambios = {
  archivo: (input) => {
    if (input.files.length > 1) {
      importarArchivos(input.files).then((resumen) => { ctx.vista.varios = resumen; ctx.vista.importacion = null; render(); });
      return;
    }
    leerArchivo(input, (texto, nombre) => {
      ctx.vista.importacion = { ...procesar(texto, nombre), archivo: nombre };
      ctx.vista.mensaje = null;
      ctx.vista.varios = null;
      render();
    });
  },
  restaurar: (input) => leerArchivo(input, (texto) => {
    try {
      restaurar(JSON.parse(texto));
      montarUnidades();
      montarSupuestos();
      aplicarAjustes();
      ctx.vista.mensaje = T.subir.restaurada;
    } catch {
      ctx.vista.mensaje = T.subir.noEsCopia;
    }
    render();
  }),
};
```

Recordatorio: un evento diario en formato .ics que abre el calendario del móvil.

```js
function descargarRecordatorio() {
  const url = location.href.split(/[?#]/)[0];
  const blob = new Blob([recordatorioICS(ctx.estado.ajustes.horaRecordatorio, url)], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'fidget-study-recordatorio.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  anunciar(T.plan.anuncioDescarga);
}
```

Copia de seguridad: tu progreso en un archivo .json que se descarga.

```js
function exportar() {
  const blob = new Blob([JSON.stringify(ctx.estado, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fidget-study-copia-${fecha()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
```

#### `js/acciones-supuestos.js`

```js
import { anunciar, enfocarDespues } from './accesibilidad.js';
import { ctx } from './estado.js';
import { ir, render } from './navegacion.js';
import { comprobarOrden, crearCaso, mover, recomendado, nivelSiguiente, terminarCaso } from './supuestos.js';
import { iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { callar, hablar } from './voz.js';
```

Botones de la pantalla de una sesión. Cada nivel tiene su propia acción porque hace cosas distintas, pero todas siguen el mismo patrón: cambiar ctx.caso → render() → avisar al lector de pantalla si hace falta.

```js
const S = T.supuestos;
```

Abre un apartado en un nivel y arranca la espiral.

```js
function abrir(clave, nivel) {
  if (!crearCaso(clave, nivel)) return;
  ir('caso');
  iniciarTemporizador();
}
```

Copia lo que escribiste en los cuadros de texto a ctx.caso antes de comparar. Se lee aquí y no en cada tecla para no redibujar la pantalla mientras escribes.

```js
function guardarEscrito() {
  document.querySelectorAll('[data-escrito]').forEach((el) => { ctx.caso.escrito[el.dataset.escrito] = el.value; });
}
```

Lo que lee el altavoz: el caso, el apartado y, en Ver, los pasos ya vistos.

```js
function textoEnVoz(c) {
  const pasos = c.nivel === 'ver' ? c.ap.pasos.slice(0, c.paso + 1).map((p) => `${p.etiqueta}. ${p.texto}`) : [];
  return [c.sup.enunciado, `${S.apartado(c.ap.id.toUpperCase())}. ${c.ap.pregunta}`, ...pasos].join(' ');
}
```

```js
export const accionesSupuestos = {
  // El valor del botón es "clave|nivel", por ejemplo "sp-ayudas/a|2".
  caso: (valor) => {
    const [clave, nivel] = String(valor).split('|');
    abrir(clave, Number(nivel));
  },
  'caso-recomendado': () => {
    const fila = recomendado();
    if (fila) abrir(fila.clave, nivelSiguiente(fila.clave));
  },
  'salir-caso': () => { pararTemporizador(); callar(); ctx.caso = null; ir('supuestos'); },
  'caso-leer': () => { callar(); hablar(textoEnVoz(ctx.caso)); },

  'caso-porque': () => { ctx.caso.porqueVisto = true; enfocarDespues('#paso-actual .porque'); render(); },
  'caso-paso': () => {
    ctx.caso.paso++;
    ctx.caso.porqueVisto = false;
    enfocarDespues('#paso-actual');
    render();
    anunciar(S.pasoDe(ctx.caso.paso + 1, ctx.caso.ap.pasos.length));
  },

  // Después de mover, el foco sigue al paso en su nueva posición (en el mismo
  // botón de flecha, o en el otro si ese ya no se puede usar), para que con
  // teclado o lector de pantalla no pierdas el sitio.
  'caso-mover': (valor) => {
    const [pos, dir] = String(valor).split('|').map(Number);
    if (!mover(pos, dir)) return;
    const destino = pos + dir;
    const boton = dir < 0 && destino === 0 ? 1 : dir > 0 && destino === ctx.caso.orden.length - 1 ? -1 : dir;
    enfocarDespues(`[data-valor="${destino}|${boton}"]`);
    render();
    anunciar(S.posicion(destino + 1));
  },
  'caso-comprobar': () => {
    const bien = comprobarOrden();
    const enSitio = ctx.caso.orden.filter((v, i) => v === i).length;
    navigator.vibrate?.(bien ? 20 : [10, 40, 10]);
    enfocarDespues('.panel h2');
    render();
    anunciar(S.anuncioOrden(enSitio, ctx.caso.orden.length));
  },
  // Enseña el orden correcto si te atascas, pero así no se sube de nivel.
  'caso-ver-orden': () => {
    ctx.caso.orden.sort((a, b) => a - b);
    ctx.caso.ordenVisto = true;
    ctx.caso.comprobado = true;
    enfocarDespues('.panel h2');
    render();
  },

  'caso-comparar': () => {
    guardarEscrito();
    ctx.caso.comparando = true;
    enfocarDespues('.grupo-nota legend');
    render();
  },
  // El valor es "paso|nota". El foco se queda en el botón que pulsaste.
  'caso-nota': (valor) => {
    const [i, nota] = String(valor).split('|').map(Number);
    ctx.caso.evaluacion[i] = nota;
    enfocarDespues(`[data-valor="${i}|${nota}"]`);
    render();
  },
  'caso-criterio': (valor) => {
    const [clave, nota] = String(valor).split('|');
    ctx.caso.criterios[clave] = Number(nota);
    enfocarDespues(`[data-valor="${clave}|${nota}"]`);
    render();
  },
  'caso-terminar': () => {
    pararTemporizador();
    const r = terminarCaso();
    window.scrollTo(0, 0);
    enfocarDespues('h1');
    render();
    anunciar(S.anuncioFin(r.xp));
  },
};
```

#### `js/acciones-estudio.js`

```js
import { empezar } from './acciones.js';
import { anunciar, enfocarDespues } from './accesibilidad.js';
import { ctx, guardar } from './estado.js';
import { ir, render } from './navegacion.js';
import { corregir, crearSimulacro, irA, marcar } from './simulacro.js';
import { siguientePaso } from './siguiente-paso.js';
import { iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { crearTurno, decidir, siguienteCaso } from './ventanilla.js';
```

Botones de la lista de temas, el simulacro y el progreso.

```js
function empezarSimulacro(tipo) {
  if (!crearSimulacro(tipo)) return;
  ir('simulacro', {}, { enfocar: false });
  enfocarDespues('.pregunta p');
  render();
  iniciarTemporizador();
}
```

```js
export const accionesEstudio = {
  // El botón «Tu siguiente paso» del inicio (la decisión está en siguiente-paso.js).
  'siguiente-paso': () => {
    const paso = siguientePaso();
    if (!paso) return;
    if (paso.tipo === 'simulacro') empezarSimulacro('corto');
    else empezar(paso.tipo, paso.valor);
  },
  'abrir-escuchar': () => ir('escuchar'),
  'abrir-subir': () => ir('subir'),
  'abrir-ventanilla': () => { ctx.vent = null; ir('ventanilla'); },
  'vent-empezar': () => { crearTurno(); ir('ventanilla', {}, { enfocar: false }); enfocarDespues('.ficha-solicitud h2'); render(); },
  'vent-decidir': (valor) => { const bien = decidir(valor); enfocarDespues('.panel h2'); render(); anunciar(T.ventanilla.anuncio(bien)); },
  'vent-siguiente': () => { siguienteCaso(); window.scrollTo(0, 0); enfocarDespues(ctx.vent.terminado ? 'h1' : '.ficha-solicitud h2'); render(); },
  'elegir-unidad': (valor) => { ctx.estado.unidadActiva = valor; guardar(); ir('inicio'); },

  'abrir-progreso': () => ir('progreso'),
  'practicar-tema': (valor) => empezar('erroresTema', valor),

  'abrir-simulacro': () => { ctx.sim = null; ir('simulacro'); },
  'simulacro-completo': () => empezarSimulacro('completo'),
  'simulacro-corto': () => empezarSimulacro('corto'),
  'salir-simulacro': () => { pararTemporizador(); ctx.sim = null; ir('inicio'); },
  'sim-marcar': (valor) => {
    marcar(valor === 'blanco' ? 'blanco' : Number(valor));
    enfocarDespues(`[data-accion="sim-marcar"][data-valor="${valor}"]`);
    render();
  },
  'sim-ir': (valor) => {
    irA(ctx.sim.indice + Number(valor));
    window.scrollTo(0, 0);
    enfocarDespues('.pregunta p');
    render();
    anunciar(T.simulacro.contexto(ctx.sim.indice + 1, ctx.sim.cola.length));
  },
  // Terminar pide confirmación con un segundo toque, para no corregir por error.
  'sim-terminar': () => {
    if (!ctx.sim.confirmar) { ctx.sim.confirmar = true; enfocarDespues('[data-accion="sim-terminar"]'); render(); return; }
    pararTemporizador();
    const r = corregir();
    window.scrollTo(0, 0);
    enfocarDespues('h1');
    render();
    anunciar(T.simulacro.anuncioFin(r.nota.toLocaleString('es-ES')));
  },
};
```

#### `js/accesibilidad.js`

```js
import { ctx } from './estado.js';
```

Todo lo que ayuda a usar la app con distintas necesidades: ajustes visuales, avisos para lectores de pantalla y gestión del foco. Aplica los ajustes como atributos en &lt;html> (data-letra, data-tema...). El CSS hace el resto. "auto" sigue el modo claro u oscuro del móvil.

```js
export function aplicarAjustes() {
  const a = ctx.estado.ajustes;
  const raiz = document.documentElement;
  const oscuroDelMovil = matchMedia('(prefers-color-scheme: dark)').matches;
  raiz.dataset.letra = a.letra;
  raiz.dataset.tema = a.tema === 'auto' ? (oscuroDelMovil ? 'oscuro' : 'claro') : a.tema;
  raiz.dataset.contraste = a.contraste ? 'alto' : 'normal';
  raiz.dataset.espaciado = a.espaciado ? 'amplio' : 'normal';
  raiz.dataset.movimiento = a.animaciones ? 'normal' : 'reducido';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', raiz.dataset.tema === 'oscuro' ? '#17151F' : '#FBF8F3');
}
export function vigilarTemaDelMovil() {
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarAjustes);
}
export const movimientoReducido = () => !ctx.estado.ajustes.animaciones || matchMedia('(prefers-reduced-motion: reduce)').matches;
```

Avisos para lectores de pantalla: un texto corto en una zona invisible con aria-live (está en index.html, fuera de #app). Así se anuncia "Correcto. Más 10 XP" sin que el lector vuelva a leer la pantalla entera.

```js
export function anunciar(texto) {
  const zona = document.getElementById('anuncios');
  if (!zona) return;
  zona.textContent = '';
  setTimeout(() => { zona.textContent = texto; }, 50);
}
```

Foco: al cambiar de pantalla o de pregunta, el foco va al título nuevo. Con teclado o lector de pantalla sabes al momento dónde estás.

```js
let pendiente = null;
export const enfocarDespues = (selector) => { pendiente = selector; };
```

```js
export function moverFoco(contenedor) {
  if (!pendiente) return;
  const el = contenedor.querySelector(pendiente);
  pendiente = null;
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !/^(BUTTON|A|INPUT)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}
```

#### `js/temporizador.js`

```js
import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { CIRCUNFERENCIA } from './dibujos.js';
import { T } from './textos.js';
```

La espiral que se llena en 4 minutos. Solo actualiza el anillo, sin redibujar la pantalla, para no interrumpir lo que estés tocando. Avisa una vez al llegar al tiempo, sin cortar: con TDAH, cortar a la fuerza frustra.

```js
let reloj = null;
let vueltas = 0;
```

```js
export function iniciarTemporizador() {
  pararTemporizador();
  reloj = setInterval(actualizarAnillo, 1000);
}
```

```js
export function pararTemporizador() {
  if (reloj) clearInterval(reloj);
  reloj = null;
}
```

```js
export function actualizarAnillo() {
  const anillo = document.getElementById('anillo');
  // La espiral sirve para la lección, el supuesto y el simulacro; cada uno tiene sus minutos.
  // Con el simulacro ya corregido no hay nada que contar.
  const s = { caso: ctx.caso, simulacro: ctx.sim }[ctx.vista.pantalla] ?? ctx.sesion;
  if (s?.resultado) return;
  if (!s || !anillo) return;
  const minutos = s.minutos || CONFIG.minutosSesion;
  const frac = Math.min(1, (Date.now() - s.inicio) / (minutos * 60 * 1000));
  anillo.setAttribute('stroke-dashoffset', (CIRCUNFERENCIA * (1 - frac)).toFixed(1));
  if (ctx.vista.pantalla === 'simulacro') avisosSimulacro(s, minutos, frac);
  if (frac >= 1 && !s.avisado) {
    s.avisado = true;
    avisar(ctx.vista.pantalla === 'simulacro' ? T.simulacro.finTiempo : T.leccion.avisoTiempoDe(minutos));
  }
}
```

```js
const avisar = (texto) => {
  const aviso = document.getElementById('aviso-tiempo');
  if (aviso) aviso.innerHTML = `<div class="aviso-tiempo" role="status">${texto}</div>`;
};
```

En el simulacro, como en el aula: los minutos que quedan con número y dos avisos, uno a mitad de tiempo y otro cuando quedan pocos minutos. Cada aviso sale una sola vez (s.avisos guarda los que ya salieron). Si has desactivado el temporizador en Ajustes, no se muestra nada de esto.

```js
function avisosSimulacro(s, minutos, frac) {
  const reloj = document.getElementById('minutos-restantes');
  if (!reloj) return;
  const quedan = Math.ceil(minutos * (1 - frac));
  const texto = T.simulacro.quedan(quedan);
  if (reloj.textContent !== texto) reloj.textContent = texto;
  if (frac >= 1) return;
  s.avisos = s.avisos || {};
  if (quedan <= CONFIG.minutosAvisoFinal && !s.avisos.final) {
    s.avisos.final = s.avisos.mitad = true;
    avisar(T.simulacro.avisoFinal(quedan));
  } else if (frac >= 0.5 && !s.avisos.mitad) {
    s.avisos.mitad = true;
    avisar(T.simulacro.avisoMitad(quedan));
  }
}
```

Juguete antiestrés: cada toque suma 2 vueltas; la transición CSS las hace suaves y una vibración corta da sensación táctil (si el móvil la permite).

```js
export function girarEspiral() {
  vueltas += 2;
  const g = document.getElementById('giro');
  if (g) g.style.transform = `rotate(${vueltas * 360}deg)`;
  navigator.vibrate?.(15);
}
```

#### `js/voz.js`

```js
import { CONFIG } from './config.js';
import { ctx } from './estado.js';
import { textoPregunta, textoRespuesta } from './lectura.js';
import { render } from './navegacion.js';
import { pendientesDeRepaso, preguntasConError, unidadActiva } from './temas.js';
import { T } from './textos.js';
```

La voz usa la Web Speech API del navegador: gratis, sin internet en la mayoría de móviles y sin ninguna IA externa.

```js
export const hayVoz = () => 'speechSynthesis' in globalThis;
```

```js
function vozEspanola() {
  const voces = speechSynthesis.getVoices();
  return voces.find((v) => v.lang === 'es-ES') || voces.find((v) => v.lang.startsWith('es'));
}
```

```js
export function hablar(texto, alTerminar) {
  if (!hayVoz()) { alTerminar?.(); return; }
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'es-ES';
  u.rate = Number(ctx.estado.ajustes.velocidadVoz) || 0.95;
  const voz = vozEspanola();
  if (voz) u.voice = voz;
  u.onend = () => alTerminar?.();
  speechSynthesis.speak(u);
}
export function callar() { if (hayVoz()) speechSynthesis.cancel(); }
```

Modo escuchar: lee la pregunta, espera 4 s para que pienses y lee la respuesta. "turno" sube cada vez que paras o saltas: las esperas viejas comprueban su turno y, si ya no es el suyo, no hacen nada. Así una pregunta antigua nunca habla encima de la nueva.

```js
let turno = 0;
let espera = null;
```

```js
export function pararEscucha() {
  turno++;
  clearTimeout(espera);
  callar();
  if (ctx.vista.escucha) ctx.vista.escucha.activo = false;
}
```

```js
function paso() {
  const e = ctx.vista.escucha;
  const mio = ++turno;
  if (e.indice >= e.cola.length) { e.activo = false; e.indice = 0; render(); hablar(T.escuchar.fin); return; }
  const { q } = e.cola[e.indice];
  e.fase = 'pregunta'; render();
  hablar(textoPregunta(q), () => {
    if (mio !== turno) return;
    espera = setTimeout(() => {
      if (mio !== turno) return;
      e.fase = 'respuesta'; render();
      hablar(`${T.escuchar.respuesta} ${textoRespuesta(q)}`, () => {
        if (mio !== turno) return;
        espera = setTimeout(() => { if (mio === turno) { e.indice++; paso(); } }, 2500);
      });
    }, 4000);
  });
}
```

```js
export function empezarEscucha() {
  if (!ctx.vista.escucha?.cola.length) {
    const unidad = unidadActiva();
    const vistos = new Set();
    const cola = [...pendientesDeRepaso(), ...preguntasConError(), ...unidad.preguntas.map((q) => ({ unidadId: unidad.id, q }))]
      .filter(({ q }) => !vistos.has(q.id) && vistos.add(q.id))
      .slice(0, CONFIG.preguntasModoEscuchar);
    ctx.vista.escucha = { cola, indice: 0 };
  }
  ctx.vista.escucha.activo = true;
  paso();
}
```

```js
export function saltarEscucha() {
  pararEscucha();
  ctx.vista.escucha.indice++;
  ctx.vista.escucha.activo = true;
  paso();
}
```

#### `js/app.js`

El punto de entrada. Conecta los eventos con `acciones.js`, carga los temas y arranca. Es corto a propósito: cada tarea vive en su propio módulo.

```js
import { acciones, cambiarAjuste, cambios } from './acciones.js';
import { aplicarAjustes, movimientoReducido, vigilarTemaDelMovil } from './accesibilidad.js';
import { ctx, iniciarEstado } from './estado.js';
import { procesar } from './importar.js';
import { CON_TEMPORIZADOR, alSalir, ir, render } from './navegacion.js';
import { montarSupuestos } from './supuestos.js';
import { montarUnidades } from './temas.js';
import { pararTemporizador } from './temporizador.js';
import { pararEscucha } from './voz.js';
```

El punto de entrada: conecta las piezas y arranca. Si buscas "qué pasa al tocar X", está en acciones.js; "cómo se ve X", en pantallas/. Un solo escuchador por tipo de evento en el contenedor (delegación de eventos): render() reemplaza el HTML, pero este escuchador no se pierde.

```js
function conectarEventos() {
  const app = document.getElementById('app');
  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-accion]');
    if (!el || el.disabled) return;
    acciones[el.dataset.accion]?.(el.dataset.valor);
  });
  app.addEventListener('input', (ev) => { if (ev.target.dataset.ajuste) cambiarAjuste(ev.target); });
  app.addEventListener('change', (ev) => cambios[ev.target.dataset.cambio]?.(ev.target));
}
```

Carga los temas de preguntas/ (la lista está en indice.json) con el mismo importador que tus archivos. Un archivo con errores avisa en la consola en vez de romper la app.

```js
async function cargarTemasIncluidos() {
  try {
    const indice = await fetch('preguntas/indice.json').then((r) => r.json());
    // Se piden todos a la vez: uno detrás de otro, el arranque tardaba varios segundos.
    // Promise.all respeta el orden del índice.
    const textos = await Promise.all(indice.unidades.map((a) => fetch(`preguntas/${a}`).then((x) => x.text()).catch(() => '')));
    for (const [i, archivo] of indice.unidades.entries()) {
      const r = procesar(textos[i], archivo);
      if (r.unidad) ctx.incluidas.push(r.unidad);
      else console.warn(`Errores en ${archivo}:`, r.errores);
    }
  } catch (e) {
    console.warn('No se pudieron cargar las preguntas incluidas', e);
  }
}
```

Al terminar de cargar, Fidget abre los ojos un momento antes de entrar. Si las animaciones están desactivadas, se entra directamente.

```js
async function despertar() {
  const img = document.getElementById('logo-carga');
  if (!img || movimientoReducido()) return;
  img.src = 'iconos/fidget-carga-despierta.webp';
  img.alt = 'Fidget, la gata, despierta';
  img.classList.add('logo-despierta');
  await new Promise((listo) => setTimeout(listo, 700));
}
```

```js
export async function arrancar() {
  iniciarEstado(globalThis.localStorage);
  aplicarAjustes();
  vigilarTemaDelMovil();
  conectarEventos();
  alSalir((destino) => { if (!CON_TEMPORIZADOR.includes(destino)) pararTemporizador(); });
  alSalir((destino) => { if (destino !== 'escuchar') pararEscucha(); });
  render();
  await cargarTemasIncluidos();
  await despertar();
  montarUnidades();
  // También se juntan los supuestos de todos los temas.
  montarSupuestos();
  ir(ctx.unidades.length || ctx.supuestos.length ? 'inicio' : 'subir', {}, { enfocar: false });
}
```

Para depurar desde la consola (F12): __fidget.ctx muestra todos los datos. No hay nada secreto: son los mismos datos que ya tienes en tu móvil.

```js
globalThis.__fidget = { ctx };
```

El service worker guarda la app para usarla sin internet. Se registra después de cargar para no retrasar el primer dibujo.

```js
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
arrancar();
```

### Sin internet

#### `sw.js`

El *service worker*: un pequeño programa que el navegador ejecuta aparte y que guarda una copia de la app para que funcione sin internet. Lee qué guardar de `archivos-offline.json` y de `preguntas/indice.json`.

El service worker guarda la app en el móvil para que funcione sin internet. Qué guarda: los archivos de archivos-offline.json (se genera solo con `npm run preparar`) y los temas que diga preguntas/indice.json. No hay ninguna lista que escribir a mano.

```js
const CACHE = 'fidget-study';
const leer = (ruta) => fetch(ruta).then((r) => r.json());
```

INSTALL: la primera vez guarda la app y todos los temas. skipWaiting() activa la versión nueva sin esperar a cerrar la app.

```js
self.addEventListener('install', (e) => {
  e.waitUntil(
    Promise.all([leer('archivos-offline.json'), leer('preguntas/indice.json')])
      .then(([archivos, indice]) => [...archivos, ...indice.unidades.map((u) => `preguntas/${u}`)])
      .then((todo) => caches.open(CACHE).then((c) => c.addAll(todo)))
      .then(() => self.skipWaiting()),
  );
});
```

ACTIVATE: borra las cachés de versiones antiguas de la app.

```js
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k.startsWith('fidget-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
```

FETCH: "primero la red". Con internet siempre tienes lo último y la copia se actualiza sola, así que tus cambios en GitHub se ven sin hacer nada más. Sin internet (el túnel del bus) se usa la copia guardada.

```js
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Solo guardamos archivos de la propia app, nunca de otras webs
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    // no-cache: pregunta siempre al servidor si el archivo ha cambiado, para
    // que una versión nueva se vea al momento y no a los 10 minutos.
    fetch(e.request, { cache: 'no-cache' })
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
```

#### `scripts/lista-offline.js`

```js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
```

Genera archivos-offline.json: la lista de archivos de la app que el service worker guarda para usarla sin internet. Ejecútalo con `npm run preparar` cuando añadas o quites archivos de código. Una prueba avisa si te olvidas. Los temas de preguntas/ no van aquí: el service worker los lee de preguntas/indice.json, así que añadir un tema no obliga a tocar nada más.

```js
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS = ['js', 'fuentes', 'iconos', 'vendor'];
const EXTENSIONES = /\.(js|json|css|html|png|svg|webp|woff2)$/;
```

```js
function recorrer(dir) {
  return fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${dir}/${e.name}`;
    return e.isDirectory() ? recorrer(ruta) : EXTENSIONES.test(e.name) ? [ruta] : [];
  });
}
export function listaOffline() {
  return ['./', 'index.html', 'estilos.css', 'manifest.json', 'preguntas/indice.json', ...CARPETAS.flatMap(recorrer)].sort();
}
```

```js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const archivos = listaOffline();
  fs.writeFileSync(path.join(RAIZ, 'archivos-offline.json'), JSON.stringify(archivos, null, 2) + '\n');
  console.log(`archivos-offline.json: ${archivos.length} archivos`);
}
```

#### `manifest.json`

Le dice al móvil cómo instalar la app: el nombre, el icono, los colores y que se abra a pantalla completa (`standalone`) y en vertical. JSON no admite comentarios, por eso se explica aquí.

```json
{
  "name": "Fidget Study",
  "short_name": "Fidget Study",
  "description": "Estudia en bucles cortitos. App de estudio pensada para personas con TDAH.",
  "lang": "es",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#FBF8F3",
  "theme_color": "#FBF8F3",
  "icons": [
    { "src": "iconos/icono-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "iconos/icono-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

#### `preguntas/indice.json`

La lista de temas incluidos en la app. Para añadir uno, sube su archivo a `preguntas/` y escribe aquí su nombre.

```json
{
  "unidades": [
    "constitucion.json",
    "i-02-cortes-generales-tribunal-constitucional.json",
    "i-03-el-gobierno-composicion-nombramiento-ces.json",
    "i-04-transparencia-acceso-a-la-informacion-y.json",
    "i-05-igualdad-violencia-de-genero-lgtbi-disca.json",
    "i-06-sociedad-de-la-informacion-identidad-y-f.json",
    "i-07-proteccion-de-datos-derechos-digitales-y.json",
    "i-08-procedimiento-administrativo-regimen-jur.json",
    "i-09-acceso-electronico-ens-eni-y-reutilizaci.json",
    "i-10-cooperacion-entre-administraciones-e-inf.json",
    "iv-01-administracion-del-sistema-operativo-y-s.json",
    "iv-02-administracion-de-sistemas-de-gestion-de.json",
    "iv-03-mantenimiento-de-equipos-e-incidencias.json",
    "iv-04-gestion-de-la-configuracion-cambios-moni.json",
    "iv-05-almacenamiento-y-virtualizacion.json",
    "iv-06-centros-de-proceso-de-datos-y-continuida.json",
    "iv-07-medios-de-transmision-y-cableado-estruct.json",
    "iv-08-redes-locales.json",
    "iv-09-administracion-de-redes-locales-y-snmp.json",
    "iv-10-redes-de-area-extensa-y-encaminamiento.json",
    "iv-11-redes-inalambricas.json",
    "iv-12-seguridad-en-redes.json",
    "iv-13-internet-e-iot.json",
    "iv-14-redes-de-nueva-generacion-y-voip.json",
    "iv-15-comunicaciones-moviles-y-gestion-de-disp.json",
    "iv-16-sistemas-de-videoconferencia.json",
    "iii-01-ciclo-de-vida-de-los-sistemas.json",
    "iii-02-gestion-y-planificacion-del-desarrollo.json",
    "iii-03-determinacion-de-requisitos.json",
    "iii-04-modelado-de-datos-y-diseno-de-bases-de-d.json",
    "iii-05-tipos-abstractos-de-datos-estructuras-y.json",
    "iii-06-construccion-integracion-continua-y-devo.json",
    "iii-07-pruebas.json",
    "iii-08-instalacion-cambio-y-mantenimiento.json",
    "iii-09-orientacion-a-objetos-uml-y-patrones.json",
    "iii-10-arquitectura-java-ee-jakarta-ee.json",
    "iii-11-plataforma-net.json",
    "iii-12-aplicaciones-web.json",
    "iii-13-calidad-del-software.json",
    "iii-14-accesibilidad-diseno-universal-y-usabili.json",
    "iii-15-mineria-de-datos-big-data-y-nosql.json",
    "ii-01-tecnologias-actuales-de-ordenadores-y-co.json",
    "ii-02-sistemas-operativos-tambien-para-disposi.json",
    "ii-03-lenguajes-y-paradigmas-de-programacion.json",
    "ii-04-inteligencia-de-negocio-almacenes-de-dat.json",
    "ii-05-bases-de-datos-relacionales-ansi-sparc-y.json",
    "ii-06-arquitecturas-cliente-servidor-multicapa.json",
    "ii-07-contenedores-y-microservicios.json",
    "ii-08-modelos-tcp-ip-y-osi-direccionamiento-y.json",
    "ii-09-lenguajes-de-marcas-y-de-script-sgml-htm.json",
    "ii-10-analisis-y-gestion-de-riesgos-de-los-sis.json",
    "ii-11-auditoria-informatica-del-ens-de-protecc.json",
    "ii-12-atencion-a-usuarios-centros-de-contacto.json",
    "ii-13-seguridad-fisica-y-logica-ciberseguridad.json",
    "ii-14-software-libre-y-propietario-licencias-y.json",
    "ii-15-planificacion-de-proyectos-alternativas.json",
    "ii-16-gestion-documental-y-de-contenidos-sindi.json",
    "ii-17-fundamentos-de-inteligencia-artificial-t.json",
    "supuestos.json"
  ]
}
```

#### `archivos-offline.json`

Lo genera `npm run preparar`. No lo edites a mano.

```json
[
  "./",
  "estilos.css",
  "fuentes/nunito-latin-400-normal.woff2",
  "fuentes/nunito-latin-600-normal.woff2",
  "fuentes/nunito-latin-700-normal.woff2",
  "fuentes/nunito-latin-800-normal.woff2",
  "iconos/fidget-carga-despierta.webp",
  "iconos/fidget-carga-dormida.webp",
  "iconos/fidget-despierta.webp",
  "iconos/icono-192.png",
  "iconos/icono-512.png",
  "iconos/icono.svg",
  "index.html",
  "js/accesibilidad.js",
  "js/acciones-estudio.js",
  "js/acciones-supuestos.js",
  "js/acciones.js",
  "js/app.js",
  "js/config.js",
  "js/dibujos.js",
  "js/estado.js",
  "js/importar-supuestos.js",
  "js/importar.js",
  "js/juego.js",
  "js/lectura.js",
  "js/navegacion.js",
  "js/organizacion.js",
  "js/pantallas/ajustes.js",
  "js/pantallas/caso-niveles.js",
  "js/pantallas/caso.js",
  "js/pantallas/componentes.js",
  "js/pantallas/escuchar.js",
  "js/pantallas/fin.js",
  "js/pantallas/index.js",
  "js/pantallas/inicio.js",
  "js/pantallas/leccion.js",
  "js/pantallas/mapa.js",
  "js/pantallas/practicar.js",
  "js/pantallas/progreso.js",
  "js/pantallas/simulacro-resultado.js",
  "js/pantallas/simulacro.js",
  "js/pantallas/subir.js",
  "js/pantallas/supuestos.js",
  "js/pantallas/temas.js",
  "js/pantallas/ventanilla.js",
  "js/plan.js",
  "js/progreso.js",
  "js/racha.js",
  "js/repaso.js",
  "js/sesion.js",
  "js/siguiente-paso.js",
  "js/simulacro.js",
  "js/subir-varios.js",
  "js/supuestos.js",
  "js/temas.js",
  "js/temporizador.js",
  "js/textos-estudio.js",
  "js/textos-supuestos.js",
  "js/textos-ventanilla.js",
  "js/textos.js",
  "js/utilidades.js",
  "js/ventanilla.js",
  "js/voz.js",
  "manifest.json",
  "preguntas/indice.json",
  "vendor/ts-fsrs.umd.js"
]
```

---

## 11. Cómo buscar fallos

En el ordenador, ejecuta `npm start`, abre `http://localhost:4173` y pulsa **F12**:

- **Consola:** escribe `__fidget.ctx` y pulsa Enter para ver todos los datos en vivo (estado, vista, sesión). Aquí también salen los avisos si un archivo de `preguntas/` tiene errores.
- **Application → Local Storage:** la clave `fidget-study-v1` guarda tu progreso. Para empezar de cero: `localStorage.removeItem('fidget-study-v1')` y recarga.
- **Ver la app como en el móvil:** Ctrl+Mayús+M y prueba 320, 390, 768 y 1280 px.
- **Probar el modo oscuro o el alto contraste del sistema:** pestaña **Rendering** → *Emulate CSS media feature*.
- **Si no ves tus cambios:** en **Application → Service Workers**, marca **Update on reload**.
- **Antes de subir un cambio:** ejecuta `npm run test:todo`.
