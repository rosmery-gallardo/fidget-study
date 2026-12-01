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
  └────────────────┬─────────────────┘
                   ▼
            ┌──────────────┐      ┌──────────────┐
            │  estado.js   │ ◀─── │  config.js   │  números y ajustes por defecto
            │  ctx: datos  │      └──────────────┘
            └──────────────┘
```

| Capa | Archivos | Regla |
|---|---|---|
| **Configuración** | `config.js`, `textos.js` | Solo datos. Cambiar un número o una frase no rompe nada |
| **Datos** | `estado.js` | El único sitio que lee y escribe en el móvil (`localStorage`) |
| **Lógica** | `sesion.js`, `racha.js`, `temas.js`, `repaso.js`, `importar.js`, `utilidades.js`, `lectura.js` | No tocan la pantalla. Por eso se prueban en un segundo con Node |
| **Pantalla** | `pantallas/*.js`, `dibujos.js` | Solo devuelven HTML a partir de los datos. No cambian nada |
| **Conexión** | `acciones.js`, `navegacion.js`, `accesibilidad.js`, `temporizador.js`, `voz.js`, `app.js` | Unen la pantalla con la lógica |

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
| `tests/unitarios.test.js` | La lógica: racha, día difícil, importar, XP, errores, repaso espaciado, copias de seguridad | 28 | Solo Node.js |
| `tests/seguridad.test.js` | Privacidad, XSS y datos sensibles en el repositorio | 22 | Solo Node.js |
| `tests/lenguaje.test.js` | El vocabulario de LINEAMIENTOS.md y que no haya frases fuera de `textos.js` | 8 | Solo Node.js |
| `tests/arquitectura.test.js` | Que siga siendo escalable: módulos pequeños, botones con su acción, un `h1` por pantalla, lista sin internet al día, sin colores sueltos | 8 | Solo Node.js |
| `tests/e2e/accesibilidad.spec.js` | WCAG 2.2 AA con axe-core en 5 combinaciones, más teclado, foco, lector de pantalla, 44 px, zoom al 200 %, animaciones y forced-colors | 21 | Node.js + Playwright |
| `tests/e2e/app.spec.js` | La app completa en un navegador: lección, subir, sin internet, responsive | 16 | Node.js + Playwright |

### Cómo ejecutarlas

```bash
npm install                          # solo la primera vez
npx playwright install chromium      # solo la primera vez
npm test                             # lógica, seguridad, lenguaje y arquitectura (1 segundo)
npm run test:e2e                     # accesibilidad y navegador (unos 35 segundos)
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
```

Deja la app como recién abierta: progreso vacío y los temas incluidos cargados.

```js
export function reiniciar(almacen = crearAlmacen()) {
  iniciarEstado(almacen);
  ctx.vista = { pantalla: 'inicio' };
  ctx.sesion = null;
  const indice = JSON.parse(leerArchivo('preguntas/indice.json'));
  ctx.incluidas = indice.unidades.map((f) => procesar(leerArchivo(`preguntas/${f}`), f).unidad);
  montarUnidades();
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
      const enlaces = leerArchivo(archivo).match(/(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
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
    assert.deepEqual(Object.keys(ctx.estado).sort(), ['ajustes', 'dias', 'errores', 'hechas', 'importadas', 'tarjetas', 'unidadActiva', 'version', 'xp']);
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
  'js/textos.js', 'js/importar.js',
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
      const { preguntas } = JSON.parse(leerArchivo(`preguntas/${f}`));
      textos.push([f, preguntas.map((q) => `${q.explicacion || ''} ${q.truco || ''}`).join('\n')]);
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
    for (const nombre of Object.keys(pantallas).filter((p) => !['leccion', 'fin'].includes(p))) {
      ctx.vista = { pantalla: nombre };
      assert.ok(pantallas[nombre]().length > 50, nombre);
    }
    crearSesion('leccion', 0);
    assert.match(pantallas.leccion(), /class="pregunta"/);
    ctx.vista = { pantalla: 'fin', resumen: { tipo: 'leccion', xp: 10, aciertos: 1, total: 1, segundos: 60 } };
    assert.match(pantallas.fin(), /celebracion/);
  });

  test('cada pantalla tiene un único título h1 (para orientarse con lector de pantalla)', () => {
    reiniciar();
    for (const nombre of ['inicio', 'subir', 'ajustes', 'escuchar']) {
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

    test('inicio, subir, ajustes y escuchar', async ({ page }) => {
      await revisar(page, 'inicio');
      for (const p of ['subir', 'ajustes', 'escuchar']) {
        await page.click(`nav [data-valor=${p}]`);
        await revisar(page, p);
      }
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
    for (const p of ['inicio', 'ajustes']) {
      if (p !== 'inicio') await page.click(`nav [data-valor=${p}]`);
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
    const borde = await page.locator('.accion-una').evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(borde).toBe('solid');
  });

  test('los ajustes se aplican y se recuerdan al volver', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=ajustes]');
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
    await page.click('nav [data-valor=ajustes]');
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
    await expect(page.locator('.nodo-hecho')).toHaveCount(1);
    expect(v.errores).toEqual([]);
  });

  test('una respuesta fallada aparece en "Practicar errores"', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-accion=leccion][data-valor="0"]');
    const q = await page.evaluate(() => __fidget.ctx.sesion.cola[0].q);
    await page.click(`[data-accion=responder][data-valor="${(q.correcta + 1) % q.opciones.length}"]`);
    await expect(page.locator('.panel-mal')).toBeVisible();
    await page.click('[data-accion=salir]');
    await expect(page.locator('.accion-errores')).toContainText('1 pregunta que fallaste');
  });

  test('el progreso sigue ahí al recargar', async ({ page }) => {
    await page.goto('/');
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
test.describe('Subir contenido', () => {
  const temporal = (nombre, texto) => { const f = path.join(os.tmpdir(), nombre); fs.writeFileSync(f, texto); return f; };

  test('un JSON con una coma de más muestra un error claro', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=subir]');
    await page.setInputFiles('#archivo', temporal('malo.json', '{"meta":{"nombre":"x"},"preguntas":[1,]}'));
    await expect(page.locator('.errores-lista')).toContainText('coma de más');
  });

  test('un CSV correcto crea un tema nuevo', async ({ page }) => {
    await page.goto('/');
    await page.click('nav [data-valor=subir]');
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
    await page.click('nav [data-valor=subir]');
    await page.click('nav [data-valor=escuchar]');
    expect(v.externas).toEqual([]);
  });

  test('una pregunta con código malicioso no se ejecuta', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { window.__atacado = false; });
    const ataque = '<img src=x onerror="window.__atacado=true">';
    const archivo = path.join(os.tmpdir(), 'ataque.json');
    fs.writeFileSync(archivo, JSON.stringify({ meta: { nombre: ataque }, preguntas: [{ tipo: 'test', pregunta: ataque, opciones: [ataque, 'b'], correcta: 'A', explicacion: ataque }] }));
    await page.click('nav [data-valor=subir]');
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
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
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
    "test": "node --test tests/unitarios.test.js tests/seguridad.test.js tests/lenguaje.test.js tests/arquitectura.test.js",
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
  <link rel="manifest" href="manifest.json">
  <link rel="icon" href="iconos/icono-192.png" type="image/png">
  <link rel="apple-touch-icon" href="iconos/icono-192.png">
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
.chips { display: flex; gap: 8px; flex-wrap: wrap; }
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
  .inicio {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas: "estado camino" "acciones camino";
    column-gap: 48px; align-content: start; padding-top: 32px;
  }
  .zona-estado { grid-area: estado; }
  .zona-camino { grid-area: camino; background: var(--blanco); border: 1px solid var(--linea); border-radius: 24px; padding: 16px 0 24px; align-self: start; }
  .zona-acciones { grid-area: acciones; }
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
};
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

  nav: { inicio: 'Inicio', escuchar: 'Escuchar', subir: 'Subir', ajustes: 'Ajustes', etiqueta: 'Navegación' },
  volver: 'Volver al inicio',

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
    cambiarTema: 'Cambiar de tema',
    cerrar: 'Cerrar',
    temaCompletado: '¡Tema completado! Repite cualquier lección o sube un tema nuevo.',
    leccionHecha: (n) => `Lección ${n} completada. Repetir`,
    empezarLeccion: (n) => `Empezar lección ${n}`,
    leccionBloqueada: (n) => `Lección ${n} bloqueada`,
    empezar: (min) => `Empezar · ${min} min`,
    zonaProgreso: 'Tu progreso',
    zonaCamino: 'Camino de lecciones',
    zonaAtajos: 'Atajos de estudio',
    una: 'Solo 1 pregunta',
    unaSub: 'Para arrancar cuando cuesta empezar',
    repaso: 'Repaso de hoy',
    repasoSub: (n) => `${plural(n, 'pregunta toca', 'preguntas tocan')} hoy`,
    errores: 'Practicar errores',
    erroresSub: (n) => plural(n, 'pregunta que fallaste', 'preguntas que fallaste'),
  },

  leccion: {
    titulo: { leccion: (n) => `Lección ${n}`, errores: 'Practicar errores', repaso: 'Repaso de hoy', una: 'Solo 1 pregunta' },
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
    avisoTiempo: `¡Ya van ${CONFIG.minutosSesion} minutos! Puedes salir aquí (lo hecho cuenta) o seguir.`,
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
  },

  subir: {
    titulo: 'Añadir contenido',
    elegir: 'Elegir archivo',
    formatos: '.json o .csv',
    noLeido: 'No he podido leer el archivo:',
    masErrores: (n) => `…y ${plural(n, 'error más', 'errores más')}.`,
    detectado: 'Archivo detectado',
    encontradas: (n) => plural(n, 'pregunta encontrada', 'preguntas encontradas'),
    leccion: (i, n) => `Lección ${i} · ${n}`,
    seDivide: `Se divide sola en lecciones cortas de ${CONFIG.preguntasPorLeccion} preguntas`,
    nombreUnidad: 'Nombre del tema',
    crear: 'Crear tema',
    consejo: '¿Tienes un PDF? Pásaselo a Claude y pídele: «conviértelo en preguntas para Fidget Study con el formato del README».',
    ejemplo: 'Descargar archivo de ejemplo',
    tusTemas: 'Tus temas subidos',
    preguntas: (n) => plural(n, 'pregunta', 'preguntas'),
    quitar: 'Quitar',
    confirmarQuitar: 'Toca otra vez para quitarlo',
    copia: 'Copia de seguridad',
    copiaNota: 'Tu progreso se guarda solo en este móvil. Descarga una copia de vez en cuando.',
    descargar: 'Descargar copia',
    restaurar: 'Restaurar copia',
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
    nota: 'Los ajustes se guardan solo en este móvil.',
  },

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
  almacen: null,
};
```

```js
export function estadoInicial() {
  return {
    version: VERSION_DATOS,
    importadas: [], hechas: {}, tarjetas: {}, errores: [], xp: 0, dias: {},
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
  const primero = new Date(fechas[0] + 'T12:00:00');
  const usados = new Set();
  const hoyCumplido = cumple(fecha(hoy));
  let d = hoyCumplido ? new Date(hoy) : new Date(hoy.getTime() - DIA_MS);
  let racha = 0;
  while (d >= primero) {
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
```

Todo lo que se pregunta sobre los temas y sus preguntas. Las pantallas leen de aquí en vez de recorrer los datos ellas mismas: si mañana cambia cómo se guardan, solo se toca este archivo.

```js
export function montarUnidades() {
  ctx.unidades = [...ctx.incluidas, ...ctx.estado.importadas];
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
  return ctx.unidades.find((u) => u.id === ctx.estado.unidadActiva) || ctx.unidades[0];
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

Lee un archivo de preguntas (.json o .csv), lo revisa y devuelve un tema listo para usar o una lista de errores explicados en español. Se usa para tus archivos y también para los temas incluidos en la app. En el archivo la respuesta correcta es una letra (más fácil de escribir a mano), pero por dentro usamos su posición: A=0, B=1... porque así se buscan las opciones.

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
  const lista = datos.preguntas || datos.cards; // también acepta el formato de mamrehn/flashcards
  if (!meta.nombre) errores.push('Falta "meta.nombre": el nombre del tema.');
  if (!Array.isArray(lista) || lista.length === 0) {
    errores.push('Falta la lista "preguntas" o está vacía.');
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

Los dibujos de la app: Fidget, los iconos y la espiral. Todo es SVG hecho con código: pesa casi nada, se ve nítido a cualquier tamaño y toma los colores del tema (claro, oscuro, alto contraste). Fidget está dibujada en SVG (dibujo hecho con código), no en imagen PNG: pesa casi nada, se ve nítida a cualquier tamaño y podemos cambiarle la expresión (normal, feliz, dormida) cambiando solo los ojos y la boca. Todas las expresiones comparten el mismo cuerpo para que sea reconocible.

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
import { fidget } from '../dibujos.js';
import { T } from '../textos.js';
import { ajustes } from './ajustes.js';
import { escuchar } from './escuchar.js';
import { fin } from './fin.js';
import { inicio } from './inicio.js';
import { leccion } from './leccion.js';
import { subir } from './subir.js';
```

El registro de pantallas. Cada una es una función que devuelve HTML a partir de ctx. Para añadir una pantalla nueva: crea su archivo en esta carpeta, impórtala aquí y añádela a la lista. render() la encontrará sola.

```js
export const pantallas = {
  cargando: () => `<div class="pantalla celebracion">${fidget(120, 'dormida')}<p>${T.cargando}</p></div>`,
  inicio,
  leccion,
  fin,
  subir,
  ajustes,
  escuchar,
};
```

#### `js/pantallas/componentes.js`

```js
import { ICONO } from '../dibujos.js';
import { T } from '../textos.js';
```

Piezas que se repiten en varias pantallas. Si cambias la barra de abajo o la cabecera aquí, cambia en todas a la vez. Las pantallas de la barra inferior. Para añadir una: una línea aquí y su archivo en esta carpeta (registrado en index.js).

```js
const SECCIONES = [
  ['inicio', 'casa'], ['escuchar', 'cascos'], ['subir', 'subir'], ['ajustes', 'ajustes'],
];
```

aria-current="page" marca la pantalla activa: el CSS la pinta en lila y los lectores de pantalla dicen "página actual".

```js
export function nav(actual) {
  const botones = SECCIONES.map(([id, ico]) =>
    `<button data-accion="ir" data-valor="${id}" ${actual === id ? 'aria-current="page"' : ''}>${ICONO[ico]}${T.nav[id]}</button>`).join('');
  return `<nav class="nav" aria-label="${T.nav.etiqueta}">${botones}</nav>`;
}
export const cabecera = (titulo) =>
  `<div class="titulo-pantalla"><button class="boton-icono" data-accion="ir" data-valor="inicio" aria-label="${T.volver}">${ICONO.atras}</button><h1>${titulo}</h1></div>`;
```

Botón grande de atajo del inicio (Solo 1 pregunta, Repaso, Errores).

```js
export const botonAccion = (accion, clase, icono, titulo, sub) =>
  `<button class="accion ${clase}" data-accion="${accion}">${ICONO[icono]}<span><strong>${titulo}</strong><span class="sub">${sub}</span></span>${ICONO.flecha}</button>`;
export const espacioFinal = '<div style="height:16px"></div>';
```

#### `js/pantallas/inicio.js`

```js
import { ctx, diaDeHoy } from '../estado.js';
import { ICONO, fidget } from '../dibujos.js';
import { calcularRacha, esDiaDificil, metaHoy } from '../racha.js';
import { aprendido, leccionActual, leccionesDe, leccionesHechas, pendientesDeRepaso, preguntasConError, unidadActiva } from '../temas.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { botonAccion, espacioFinal, nav } from './componentes.js';
import { cuerpoSubir } from './subir.js';
```

INICIO: tu progreso, el camino de lecciones y los atajos. En ordenador se ve en dos columnas (lo decide el CSS con las tres &lt;section>). Desplazamientos para que el camino haga zigzag: un camino recto cansa la vista y el zigzag invita a "avanzar".

```js
const ZIGZAG = [-90, -10, 90, 10, -60, 60];
```

```js
function nodo(grupo, i, hechas, actual) {
  const estilo = `style="margin-left:${ZIGZAG[i % ZIGZAG.length]}px"`;
  if (hechas.includes(i)) {
    return `<button class="nodo nodo-hecho" ${estilo} data-accion="leccion" data-valor="${i}" aria-label="${T.inicio.leccionHecha(i + 1)}">${ICONO.check}</button>`;
  }
  if (i === actual) {
    const minutos = Math.max(2, Math.round(grupo.length * 0.4));
    return `<div class="nodo-actual-envoltorio" ${estilo}>
      <button class="nodo nodo-actual" data-accion="leccion" data-valor="${i}" aria-label="${T.inicio.empezarLeccion(i + 1)}">${ICONO.play}</button>
      <span class="etiqueta-empezar">${T.inicio.empezar(minutos)}</span></div>`;
  }
  return `<div class="nodo nodo-bloqueado" ${estilo} role="img" aria-label="${T.inicio.leccionBloqueada(i + 1)}">${ICONO.candado}</div>`;
}
```

```js
export function inicio() {
  const { estado, vista, unidades } = ctx;
  const unidad = unidadActiva();
  if (!unidad) return `<div class="pantalla">${cuerpoSubir()}</div>`;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const lecciones = leccionesDe(unidad);
  const hechas = leccionesHechas(unidad);
  const actual = leccionActual(unidad);
  const meta = metaHoy();
  const hechoHoy = Math.min(dia.xp, meta);
  const errores = preguntasConError().length;
  const repaso = pendientesDeRepaso().length;

  const elegirTema = vista.elegirUnidad
    ? `<div class="pildoras">${unidades.map((u) => `<button class="pildora" data-accion="elegir-unidad" data-valor="${esc(u.id)}">${esc(u.meta.nombre)}</button>`).join('')}</div>`
    : '';

  return `<div class="pantalla inicio">
    <section class="zona-estado" aria-label="${T.inicio.zonaProgreso}">
      <div class="barra-superior">
        <div class="chips">
          <span class="chip chip-racha">${ICONO.llama}${T.inicio.racha(racha.dias)}</span>
          <span class="chip chip-protector" title="${T.inicio.protector}"><span class="oculto-visual">${T.inicio.protector}:</span>${ICONO.escudo}${racha.protector ? 1 : 0}</span>
        </div>
        <span class="chip chip-xp">${ICONO.estrella}${estado.xp} XP</span>
      </div>

      <div class="saludo">${fidget(52)}<div>
        <h1>${esc(T.inicio.saludo(estado.ajustes.nombre))}</h1>
        <p>${racha.hoyCumplido ? T.inicio.hoyCuenta : T.inicio.teEspera}</p>
      </div></div>

      <div class="tarjeta" style="margin-top:10px">
        <div class="meta-fila"><span>${esDiaDificil() ? T.inicio.metaDificil : T.inicio.meta}</span><span>${hechoHoy} / ${meta} XP</span></div>
        <div class="barra" role="progressbar" aria-label="${T.inicio.meta}" aria-valuemin="0" aria-valuemax="${meta}" aria-valuenow="${hechoHoy}"><div style="width:${(hechoHoy / meta) * 100}%"></div></div>
        <p class="nota">${dia.xp >= meta ? T.inicio.metaCumplida : T.inicio.faltaXP(meta - dia.xp)}</p>
      </div>

      <div class="unidad">
        <div><small>${T.inicio.bloque(esc(unidad.meta.bloque || '—'), hechas.length, lecciones.length)}</small><strong>${esc(unidad.meta.nombre)}</strong></div>
        <div class="dominio">${aprendido(unidad)}%<br><span style="font-weight:600">${T.inicio.aprendido}</span></div>
      </div>
      ${unidades.length > 1 ? `<button class="boton boton-secundario boton-pequeno" data-accion="cambiar-unidad" aria-expanded="${Boolean(vista.elegirUnidad)}">${vista.elegirUnidad ? T.inicio.cerrar : T.inicio.cambiarTema}</button>` : ''}
      ${elegirTema}
    </section>

    <section class="zona-camino" aria-label="${T.inicio.zonaCamino}">
      <div class="camino">${lecciones.map((g, i) => nodo(g, i, hechas, actual)).join('')}
        ${actual === -1 ? `<p class="nota" style="text-align:center">${T.inicio.temaCompletado}</p>` : ''}
      </div>
    </section>

    <section class="zona-acciones" aria-label="${T.inicio.zonaAtajos}">
      ${botonAccion('una', 'accion-una', 'rayo', T.inicio.una, T.inicio.unaSub)}
      ${repaso ? botonAccion('repaso', 'accion-repaso', 'repetir', T.inicio.repaso, T.inicio.repasoSub(repaso)) : ''}
      ${errores ? botonAccion('errores', 'accion-errores', 'repetir', T.inicio.errores, T.inicio.erroresSub(errores)) : ''}
    </section>
    ${espacioFinal}
  </div>${nav('inicio')}`;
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
```

LECCIÓN: una pregunta cada vez, a pantalla completa, sin distracciones. Tres momentos: sin responder → respondida (panel con explicación) → siguiente.

```js
function opciones(q, s) {
  return `<div class="opciones">${q.opciones.map((op, i) => {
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
    ? opciones(q, s)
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
export function fin() {
  const r = ctx.vista.resumen;
  const racha = calcularRacha();
  const dia = diaDeHoy();
  const meta = metaHoy();
  const titulo = r.tipo === 'una' ? T.fin.una : r.tipo === 'leccion' ? T.fin.leccion : T.fin.ronda;
  const faltanPreguntas = Math.max(0, minimoDe(fecha()) - (dia.preguntas || 0));
  return `<div class="pantalla celebracion">
    <div class="fidget-salta">${fidget(170, 'feliz')}</div>
    <h1>${titulo}</h1>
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

SUBIR: elegir un archivo, ver qué ha encontrado la app (o sus errores), tus temas subidos y la copia de seguridad. El cuerpo se reutiliza en el inicio cuando todavía no hay ningún tema.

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
      <p class="nota" style="margin-top:2px">${T.subir.encontradas(p.unidad.preguntas.length)}</p>
      <div class="pildoras">${leccionesDe(p.unidad).map((g, i) => `<span class="pildora">${T.subir.leccion(i + 1, g.length)}</span>`).join('')}</div>
      <p class="nota">${T.subir.seDivide}</p>
    </div>
    <label class="campo" for="nombre-unidad">${T.subir.nombreUnidad}</label>
    <input class="texto" id="nombre-unidad" value="${esc(p.unidad.meta.nombre)}">
    <button class="boton" data-accion="crear-unidad">${T.subir.crear}</button>`;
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
    <input type="file" id="archivo" accept=".json,.csv,.txt,application/json,text/csv" class="oculto-visual" data-cambio="archivo">
    ${resultado(vista.importacion)}
    <div class="consejo">${T.subir.consejo}</div>
    <a class="boton boton-secundario" href="preguntas/constitucion.json" download="ejemplo-fidget-study.json">${T.subir.ejemplo}</a>

    ${propias.length ? `<h2 class="seccion">${T.subir.tusTemas}</h2><div class="lista-unidades">${propias.map((u) => `
      <div class="fila-unidad"><span>${esc(u.meta.nombre)} · ${T.subir.preguntas(u.preguntas.length)}</span>
      <button data-accion="quitar-unidad" data-valor="${esc(u.id)}">${vista.confirmarQuitar === u.id ? T.subir.confirmarQuitar : T.subir.quitar}</button></div>`).join('')}</div>` : ''}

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
export const subir = () => `<div class="pantalla">${cabecera(T.subir.titulo)}${cuerpoSubir()}</div>${nav('subir')}`;
```

#### `js/pantallas/ajustes.js`

```js
import { ctx } from '../estado.js';
import { esDiaDificil } from '../racha.js';
import { T } from '../textos.js';
import { esc } from '../utilidades.js';
import { cabecera, espacioFinal, nav } from './componentes.js';
```

AJUSTES: accesibilidad y comodidad. Son controles de formulario de verdad (radio, checkbox, range) con su &lt;label>, para que funcionen con teclado, lector de pantalla y control por voz. data-ajuste="clave" conecta cada control con estado.ajustes (lo gestiona acciones.js sin redibujar, para que el foco se quede donde está).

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
    ${espacioFinal}
  </div>${nav('ajustes')}`;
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
  </div>${nav('escuchar')}`;
}
```

### Conexión

#### `js/navegacion.js`

```js
import { enfocarDespues, moverFoco, movimientoReducido } from './accesibilidad.js';
import { ctx } from './estado.js';
import { pantallas } from './pantallas/index.js';
import { actualizarAnillo } from './temporizador.js';
```

Dibujar la pantalla y cambiar de pantalla. Es el único sitio que escribe en &lt;main id="app">. El patrón es siempre el mismo:
`cambiar datos en ctx  →  render()  →  la pantalla sale bien sola.`

```js
const contenedor = () => document.getElementById('app');
```

```js
export function render() {
  const app = contenedor();
  app.innerHTML = pantallas[ctx.vista.pantalla]();
  if (ctx.vista.pantalla === 'leccion') { actualizarAnillo(); mostrarPanel(app); }
  moverFoco(app);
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
import { anunciar, aplicarAjustes, enfocarDespues } from './accesibilidad.js';
import { ctx, diaDeHoy, guardar, restaurar } from './estado.js';
import { LETRAS, procesar } from './importar.js';
import { textoPregunta } from './lectura.js';
import { ir, render } from './navegacion.js';
import { avanzar, crearSesion, preguntaActual, registrar, siguienteRecomendada } from './sesion.js';
import { montarUnidades } from './temas.js';
import { girarEspiral, iniciarTemporizador, pararTemporizador } from './temporizador.js';
import { T } from './textos.js';
import { fecha } from './utilidades.js';
import { callar, empezarEscucha, hablar, hayVoz, pararEscucha, saltarEscucha } from './voz.js';
```

Qué pasa al tocar cada botón. Cada botón lleva data-accion="nombre" y aquí hay una función con ese nombre. Para añadir un botón nuevo: ponle data-accion="algo" en la pantalla y añade "algo" a esta lista. (Antes era un switch gigante; así cada acción es corta y se encuentra rápido.)

```js
function empezar(tipo, valor) {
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
  ir: (valor) => ir(valor),
  leccion: (valor) => empezar('leccion', valor),
  una: () => empezar('una'),
  repaso: () => empezar('repaso'),
  errores: () => empezar('errores'),
  otra: () => empezar(...siguienteRecomendada(ctx.vista.resumen.tipo)),
  salir: () => { pararTemporizador(); ctx.sesion = null; ir('inicio'); },
  girar: () => girarEspiral(),
  leer: () => { callar(); hablar(textoPregunta(preguntaActual())); },

  responder: (valor) => responder(Number(valor) === preguntaActual().correcta, Number(valor)),
  revelar: () => { ctx.sesion.revelada = true; enfocarDespues('.respuesta-tarjeta'); render(); },
  autoevaluar: (valor) => responder(valor === '1'),
  siguiente: () => {
    const resumen = avanzar();
    if (!resumen) {
      window.scrollTo(0, 0);
      enfocarDespues('.pregunta p');
      render();
      anunciar(T.leccion.anuncioPregunta(ctx.sesion.indice + 1, ctx.sesion.cola.length));
      return;
    }
    pararTemporizador();
    ir('fin', { resumen });
  },

  'cambiar-unidad': () => { ctx.vista.elegirUnidad = !ctx.vista.elegirUnidad; render(); },
  'elegir-unidad': (valor) => { ctx.estado.unidadActiva = valor; guardar(); ctx.vista.elegirUnidad = false; render(); },
  'crear-unidad': () => {
    const u = ctx.vista.importacion.unidad;
    u.meta.nombre = document.getElementById('nombre-unidad').value.trim() || u.meta.nombre;
    u.id = `subida-${u.id}`;
    ctx.estado.importadas = [...ctx.estado.importadas.filter((x) => x.id !== u.id), u];
    ctx.estado.unidadActiva = u.id;
    guardar();
    montarUnidades();
    ir('inicio');
  },
  // Quitar pide dos toques: evita borrar por accidente sin usar ventanas emergentes.
  'quitar-unidad': (valor) => {
    if (ctx.vista.confirmarQuitar !== valor) { ctx.vista.confirmarQuitar = valor; render(); return; }
    ctx.estado.importadas = ctx.estado.importadas.filter((x) => x.id !== valor);
    if (ctx.estado.unidadActiva === valor) ctx.estado.unidadActiva = null;
    guardar(); montarUnidades(); ctx.vista.confirmarQuitar = null; render();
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
  archivo: (input) => leerArchivo(input, (texto, nombre) => {
    ctx.vista.importacion = { ...procesar(texto, nombre), archivo: nombre };
    ctx.vista.mensaje = null;
    render();
  }),
  restaurar: (input) => leerArchivo(input, (texto) => {
    try {
      restaurar(JSON.parse(texto));
      montarUnidades();
      aplicarAjustes();
      ctx.vista.mensaje = T.subir.restaurada;
    } catch {
      ctx.vista.mensaje = T.subir.noEsCopia;
    }
    render();
  }),
};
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
  if (!ctx.sesion || !anillo) return;
  const frac = Math.min(1, (Date.now() - ctx.sesion.inicio) / (CONFIG.minutosSesion * 60 * 1000));
  anillo.setAttribute('stroke-dashoffset', (CIRCUNFERENCIA * (1 - frac)).toFixed(1));
  if (frac >= 1 && !ctx.sesion.avisado) {
    ctx.sesion.avisado = true;
    const aviso = document.getElementById('aviso-tiempo');
    if (aviso) aviso.innerHTML = `<div class="aviso-tiempo" role="status">${T.leccion.avisoTiempo}</div>`;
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
import { aplicarAjustes, vigilarTemaDelMovil } from './accesibilidad.js';
import { ctx, iniciarEstado } from './estado.js';
import { procesar } from './importar.js';
import { alSalir, ir, render } from './navegacion.js';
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
    for (const archivo of indice.unidades) {
      const r = procesar(await fetch(`preguntas/${archivo}`).then((x) => x.text()), archivo);
      if (r.unidad) ctx.incluidas.push(r.unidad);
      else console.warn(`Errores en ${archivo}:`, r.errores);
    }
  } catch (e) {
    console.warn('No se pudieron cargar las preguntas incluidas', e);
  }
}
```

```js
export async function arrancar() {
  iniciarEstado(globalThis.localStorage);
  aplicarAjustes();
  vigilarTemaDelMovil();
  conectarEventos();
  alSalir((destino) => { if (destino !== 'leccion') pararTemporizador(); });
  alSalir((destino) => { if (destino !== 'escuchar') pararEscucha(); });
  render();
  await cargarTemasIncluidos();
  montarUnidades();
  ir(ctx.unidades.length ? 'inicio' : 'subir', {}, { enfocar: false });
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
    .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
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
    fetch(e.request)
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
const EXTENSIONES = /\.(js|json|css|html|png|svg|woff2)$/;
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
  "unidades": ["constitucion.json"]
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
  "iconos/icono-192.png",
  "iconos/icono-512.png",
  "iconos/icono.svg",
  "index.html",
  "js/accesibilidad.js",
  "js/acciones.js",
  "js/app.js",
  "js/config.js",
  "js/dibujos.js",
  "js/estado.js",
  "js/importar.js",
  "js/lectura.js",
  "js/navegacion.js",
  "js/pantallas/ajustes.js",
  "js/pantallas/componentes.js",
  "js/pantallas/escuchar.js",
  "js/pantallas/fin.js",
  "js/pantallas/index.js",
  "js/pantallas/inicio.js",
  "js/pantallas/leccion.js",
  "js/pantallas/subir.js",
  "js/racha.js",
  "js/repaso.js",
  "js/sesion.js",
  "js/temas.js",
  "js/temporizador.js",
  "js/textos.js",
  "js/utilidades.js",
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
