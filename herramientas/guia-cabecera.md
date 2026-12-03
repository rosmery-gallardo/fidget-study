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

