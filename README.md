# Fidget Study 🐱🌀

[![Pruebas](https://github.com/rosmery-gallardo/fidget-study/actions/workflows/pruebas.yml/badge.svg)](https://github.com/rosmery-gallardo/fidget-study/actions) [![Licencia MIT](https://img.shields.io/badge/licencia-MIT-7c5cd6)](LICENSE) ![WCAG 2.2 AA](https://img.shields.io/badge/accesibilidad-WCAG%202.2%20AA-2f8a5b)

### [▶ Pruébala en el móvil](https://rosmery-gallardo.github.io/fidget-study/)

<img src="docs/captura-inicio.png" alt="Pantalla de inicio de Fidget Study: racha, meta de hoy, cuenta atrás hasta el examen y temas de la semana" width="300" align="right">

> **In English:** a free, offline, accessible (WCAG 2.2 AA) study app for Spanish civil-service exams, designed for people with ADHD: 4-minute lessons, spaced repetition (FSRS), exam simulations with penalties and step-by-step practice for written case studies. Vanilla JavaScript PWA, no backend, 200+ automated tests.

**Estudia en bucles cortitos.** Fidget Study es una app de estudio para el móvil pensada para personas con TDAH: lecciones de 4 minutos, racha diaria, puntos de experiencia (XP), repaso espaciado y una gata, Fidget, que nunca te regaña.

La primera versión viene preparada para la oposición **GSI (Gestión de Sistemas e Informática del Estado)**, pero sirve para cualquier tema: sube tus preguntas y se convierten en lecciones.

- 100 % gratis, sin anuncios y sin IA dentro de la app.
- Funciona sin internet una vez instalada (ideal para el bus).
- Tu progreso se guarda solo en tu móvil: no hay servidor ni base de datos, y la app no hace ninguna petición a otras webs.
- Se adapta al móvil, a la tablet y al ordenador, y cumple las pautas de accesibilidad WCAG 2.2 AA (letra grande, modo oscuro, alto contraste, teclado, lector de pantalla).
- Habla de tú, sin masculino genérico y sin culpa. Lee [LINEAMIENTOS.md](LINEAMIENTOS.md).

---

## Índice

1. [Cómo instalarla](#1-cómo-instalarla)
2. [Cómo usarla](#2-cómo-usarla)
3. [Cómo añadir preguntas](#3-cómo-añadir-preguntas)
4. [Ajustes que puedes cambiar](#4-ajustes-que-puedes-cambiar)
5. [Qué hay en cada archivo](#5-qué-hay-en-cada-archivo)
6. [Pruebas](#6-pruebas)
7. [Créditos y licencias](#7-créditos-y-licencias)

---

## 1. Cómo instalarla

Lo haces una sola vez. Son 4 partes y tardas unos 15 minutos.

### Parte A · Crear el repositorio en GitHub (desde el ordenador)

1. Entra en **https://github.com/new** con tu cuenta `rosmery-gallardo`.
2. En **Repository name** escribe: `fidget-study`
3. Marca **Public**. Tiene que ser público para que GitHub Pages sea gratis.
4. No marques nada más. Pulsa el botón verde **Create repository**.

### Parte B · Subir los archivos

1. En la página del repositorio recién creado, haz clic en el enlace **uploading an existing file**. Si no lo ves, pulsa **Add file** → **Upload files**.
2. Abre en tu ordenador la carpeta `fidget-study` (la que descomprimiste del .zip).
3. Selecciona **todo lo que hay dentro**, incluidas las carpetas `iconos`, `preguntas` y `vendor`, y arrástralo a la página de GitHub.
4. Espera a que aparezcan todos los archivos en la lista.
5. Abajo, en **Commit changes**, escribe: `Primera versión de Fidget Study`
6. Pulsa **Commit changes**.

### Parte C · Activar GitHub Pages (publicar la web)

1. En el repositorio, pulsa **Settings** (la rueda dentada de arriba).
2. En el menú de la izquierda, pulsa **Pages**.
3. En **Source**, elige **Deploy from a branch**.
4. En **Branch**, elige `main`, deja la carpeta en `/ (root)` y pulsa **Save**.
5. Espera 1-2 minutos y recarga la página. Arriba aparecerá:
   **Your site is live at** `https://rosmery-gallardo.github.io/fidget-study/`

### Parte D · Instalarla en el móvil

1. En tu móvil, abre la dirección `https://rosmery-gallardo.github.io/fidget-study/` en **Edge** o en **Chrome**.
2. Abre el menú del navegador:
   - **Edge**: el botón **···** de abajo → **Añadir al teléfono** (o **Instalar aplicación**).
   - **Chrome**: el botón **⋮** de arriba → **Añadir a pantalla de inicio** → **Instalar**.
3. Ya tienes el icono de Fidget en la pantalla de inicio. Ábrela desde ahí: se ve a pantalla completa y funciona sin internet.

> Si el menú no muestra la opción de instalar, recarga la página una vez y espera unos segundos: el navegador necesita cargarla completa la primera vez.

---

## 2. Cómo usarla

### La barra de abajo

- **🏠 Inicio:** tu racha, tu meta de hoy, el botón **Tu siguiente paso** y el mapa del temario.
- **📚 Temas:** todos los temas, ordenados para estudiar de arriba abajo.
- **🎯 Practicar:** todos los atajos de estudio: Solo 1 pregunta, Repaso de hoy, Practicar errores, Ventanilla, Modo escuchar, Simulacro y Prueba escrita.
- **📈 Progreso:** qué temas te cuestan más, tus simulacros y tus supuestos.

**Ajustes** se abre con el engranaje de arriba a la derecha del inicio. Dentro están también **Subir preguntas o supuestos** y la **copia de seguridad**.

### Pantalla de inicio

- **▶ Tu siguiente paso:** el botón grande de arriba. La app decide por ti qué toca: primero el repaso de hoy, luego la siguiente lección, luego tus errores y, si no queda nada, un simulacro corto.

- **🔥 Racha:** los días seguidos que has estudiado. Un día cuenta en cuanto respondes **10 preguntas**. Al llegar a 3, 7, 14, 30, 50, 100, 200 y 365 días, Fidget lo celebra.
- **🛡 Protector:** cada semana tienes 1. Si un día no estudias, el protector salva tu racha automáticamente.
- **⭐ XP:** ganas 10 XP por cada acierto, 2 XP por cada fallo (por intentarlo) y 10 XP extra al terminar una lección.
- **Meta de hoy:** 50 XP. Es una lección corta.
- **El mapa del temario:** cada parada es un tema, en el orden de estudio. Pulsa el círculo grande lavanda para empezar la lección que toca. Al terminar un tema, Fidget salta al siguiente y el camino se pinta de verde. Los temas terminados llevan una marca verde, y los que dominas (80 % aprendido o más), una banderita. Puedes tocar cualquier parada para ir a ese tema.
- **Toca a Fidget:** te da el **dato del día**, un truco de una pregunta de tu temario.
- **Cofres:** cada 3 lecciones nuevas se abre un cofre con un **comodín 50/50**, que quita dos opciones incorrectas en una pregunta de test.
- **% aprendido:** las preguntas del tema que ya has acertado.

### Botones de ayuda para el TDAH (en Practicar)

- **⚡ Solo 1 pregunta:** para cuando cuesta arrancar. Respondes una y decides si sigues.
- **🔁 Repaso de hoy:** las preguntas que el algoritmo de repaso espaciado calcula que estás a punto de olvidar.
- **🔁 Practicar errores:** las preguntas que fallaste. Desaparecen de aquí en cuanto las aciertas.

### Durante una lección

- **La espiral de arriba a la derecha** se va llenando en 4 minutos, así ves el tiempo sin mirar números. **Tócala y gira**: es tu juguete antiestrés mientras piensas.
- **El altavoz** te lee la pregunta y las opciones en voz alta.
- **Preguntas de test:** toca una opción. Verás al momento si es correcta, la explicación y un truco para recordarla.
- **Tarjetas:** piensa la respuesta, pulsa **Ver respuesta** y di si te la sabías.
- Si fallas una pregunta, vuelve a salir al final de la lección.
- **La X** te saca de la lección cuando quieras. Lo que hayas respondido ya cuenta.

### Tus temas 📚

Pulsa **Temas** en la barra de abajo (o **Ver todos los temas** debajo del mapa). Están ordenados para estudiar de arriba abajo:
1. **Bloque I** (la ley): puntos seguros en el test y la base de cualquier supuesto. Están los 10 temas de 2026.
2. **Bloque IV** (sistemas y comunicaciones), **Bloque III** (desarrollo) y **Bloque II** (tecnología básica, con el tema nuevo II.17 de Inteligencia Artificial): 10 preguntas por tema, con explicación y truco.
3. **Exámenes oficiales**, del más reciente al más antiguo (si los has subido).

### Ventanilla 🏛️

Un juego del Bloque I: atiendes el registro y decides con cada solicitud si la admites, si pides que la subsanen o si la inadmites. Después ves el porqué y el artículo de la ley (Leyes 39/2015 y 19/2013). Cada turno son 6 solicitudes.

### Simulacro de examen ⏱️

En **Practicar** → **Simulacro de examen**. Como el primer ejercicio según las bases: **100 preguntas en 90 minutos**, cada error resta un tercio y las preguntas en blanco no restan. Al final ves tu nota sobre 50 (se aprueba con 25), el resumen por bloque y los fallos con su respuesta. También hay un **simulacro corto** de 25 preguntas en 25 minutos.

Debajo de la pregunta ves **los minutos que quedan**, y la app te avisa **a mitad de tiempo** y cuando **quedan 10 minutos**, como en el aula. Si has desactivado el temporizador en Ajustes, no sale nada de esto.

### Tu progreso 📈

Te dice qué temas te cuestan más (**Para repasar primero**), cuánto llevas de cada bloque, tus simulacros y la nota estimada de tus supuestos.

### Prueba escrita ✍️

En **Practicar**, pulsa **Prueba escrita**. Cada supuesto práctico tiene varios apartados y cada apartado se practica en **4 niveles**, de más ayuda a menos:

1. **Ver:** lees la solución paso a paso. Antes de ver el porqué de cada paso, piensa tú por qué va ahí.
2. **Ordenar:** los pasos salen desordenados. Muévelos con las flechas y pulsa **Comprobar el orden**.
3. **Completar:** faltan algunos pasos y los escribes tú. Cada vez faltan más, empezando por el final.
4. **Resolver:** escribes la solución entera, con temporizador de 10 minutos. Vale un esquema con palabras clave.

En Resolver, además, marcas los tres criterios que el tribunal valora en conjunto (análisis, sistemática y expresión escrita) y ves una **nota estimada sobre 50**. En Completar y Resolver comparas lo que escribiste con una buena respuesta y marcas cada punto: **Lo tengo**, **A medias** o **Me faltó**. Lo que te faltó vuelve más tarde para repasarlo. Si no sabes por dónde empezar, pulsa **Siguiente recomendado**.

Debajo de los supuestos y antes de escribir en Resolver verás **las reglas del examen**: resuelve solo uno de los dos supuestos, no pongas nada que te identifique y escribe sin abreviaturas. Si no las cumples, en el examen pueden no corregirte el ejercicio.

### Modo escuchar 🎧

En **Practicar**, pulsa **Modo escuchar** y luego **Empezar**. Fidget lee la pregunta, espera 4 segundos para que pienses y luego lee la respuesta con el truco. Puedes guardar el móvil en el bolsillo.

### Copia de seguridad

Tu progreso se guarda solo en el navegador de tu móvil. Si borras los datos del navegador, se pierde. Por eso, de vez en cuando:
**Ajustes** (el engranaje del inicio) → **Descargar copia**. Para recuperarla: **Ajustes** → **Restaurar copia**.

---

## 3. Cómo añadir preguntas

Hay dos formas:

| | Desde la app (**Ajustes** → **Subir preguntas o supuestos**) | En el repositorio de GitHub |
|---|---|---|
| Dónde queda | Solo en tu móvil | En la web, para todos los dispositivos |
| Ideal para | Preguntas privadas, como las de exámenes del INAP | Preguntas escritas por ti |
| Pasos | 3 | 4 |

> ⚠️ **Importante:** los exámenes antiguos del INAP llevan escrito «No se permite la reproducción total o parcial de este cuestionario». Como el repositorio es público, **no subas a GitHub preguntas copiadas de esos exámenes**. Súbelas solo desde la app: así se quedan en tu móvil.

### El formato del archivo (.json)

```json
{
  "meta": {
    "nombre": "Ley 39/2015",
    "bloque": "I",
    "tema": 5,
    "descripcion": "Procedimiento administrativo común",
    "autor": "Rosmery",
    "legislacion_a_fecha": "2027-01-15"
  },
  "preguntas": [
    {
      "id": "l39-001",
      "tipo": "test",
      "pregunta": "¿Cuál es el plazo máximo general para resolver si la norma no fija otro?",
      "opciones": ["1 mes", "3 meses", "6 meses", "1 año"],
      "correcta": "B",
      "explicacion": "Si la norma no fija plazo, es de tres meses (artículo 21.3).",
      "truco": "Sin plazo fijado: 3 meses, como una estación del año."
    },
    {
      "id": "l39-002",
      "tipo": "tarjeta",
      "pregunta": "¿Qué regula la Ley 39/2015?",
      "respuesta": "El Procedimiento Administrativo Común de las Administraciones Públicas.",
      "truco": "39 = procedimiento; 40 = régimen jurídico del sector público."
    }
  ]
}
```

**Campos de `meta`:**

| Campo | ¿Obligatorio? | Para qué sirve |
|---|---|---|
| `nombre` | ✅ Sí | El nombre del tema, que sale en la app |
| `bloque` | No | El bloque del temario (I, II, III o IV) |
| `tema` | No | El número de tema |
| `descripcion` | No | Una frase sobre el tema |
| `autor` | No | Quién escribió las preguntas |
| `legislacion_a_fecha` | No | La fecha de la ley que usaste, para saber si se ha quedado antigua |

**Campos de cada pregunta:**

| Campo | Tipo `test` | Tipo `tarjeta` | Qué poner |
|---|---|---|---|
| `id` | Recomendado | Recomendado | Un código único, como `l39-001`. Si lo dejas vacío, la app pone uno. |
| `tipo` | `"test"` | `"tarjeta"` | El tipo de pregunta |
| `pregunta` | ✅ | ✅ | El texto de la pregunta |
| `opciones` | ✅ (de 2 a 6) | — | Las respuestas posibles, en orden A, B, C, D… |
| `correcta` | ✅ | — | La letra de la correcta: `"A"`, `"B"`, `"C"`… |
| `respuesta` | — | ✅ | La respuesta de la tarjeta |
| `explicacion` | Opcional | — | Sale al responder |
| `truco` | Opcional | Opcional | Una regla para memorizar. Sale en verde al responder. |

**Errores típicos (la app te avisa de ellos):**
- Una **coma de más** antes de `]` o `}`. ❌ `"truco": "x",}` ✅ `"truco": "x"}`
- **Comillas curvas** copiadas de Word (`“ ”`). Usa siempre comillas rectas `"`.
- Olvidar la **coma** entre dos preguntas: `} {` tiene que ser `}, {`.

### También acepta CSV (Excel)

Guarda la hoja como **CSV separado por punto y coma** con estas columnas, en este orden:

```
pregunta;A;B;C;D;correcta;explicacion;truco
¿Plazo general para resolver?;1 mes;3 meses;6 meses;1 año;B;Artículo 21.3;Como una estación
¿Qué regula la Ley 39/2015?;;;;;;El Procedimiento Administrativo Común;
```

Puedes elegir **varios archivos a la vez** en **Ajustes** → **Subir preguntas o supuestos**: se añaden todos de golpe.

Si dejas vacías las columnas A, B, C y D, la fila se convierte en una **tarjeta** y su respuesta es la columna `explicacion`. El nombre del tema será el nombre del archivo.

### Supuestos prácticos para la prueba escrita

Un archivo puede llevar, además de `preguntas` (o en vez de ellas), una lista `supuestos`:

```json
{
  "meta": { "nombre": "Supuestos de seguridad" },
  "supuestos": [
    {
      "id": "sp-copias",
      "titulo": "Copias de seguridad de un organismo",
      "minutos": 10,
      "enunciado": "El organismo X no tiene copias fuera de línea y…",
      "apartados": [
        {
          "id": "a",
          "pregunta": "Propón una política de copias de seguridad.",
          "pasos": [
            { "etiqueta": "Inventario", "texto": "Qué sistemas y datos hay que copiar y con qué prioridad.", "porque": "No se puede proteger lo que no se conoce." },
            { "etiqueta": "RPO y RTO", "texto": "Cuántos datos se pueden perder y en cuánto tiempo hay que recuperar.", "porque": "Deciden cada cuánto copiar." },
            { "etiqueta": "Regla 3-2-1", "texto": "Tres copias, en dos soportes y una fuera de línea.", "porque": "La copia fuera de línea resiste al ransomware." }
          ]
        }
      ]
    }
  ]
}
```

| Campo | ¿Obligatorio? | Qué poner |
|---|---|---|
| `titulo` | ✅ | El nombre corto del caso |
| `enunciado` | ✅ | El caso tal y como lo plantearía el tribunal |
| `minutos` | No | El tiempo del nivel Resolver (si no, 10) |
| `apartados` | ✅ | Las preguntas del caso; cada una con su `pregunta` y sus `pasos` |
| `pasos` | ✅ (de 3 a 8) | La solución, en orden. Cada paso con `etiqueta` (nombre corto), `texto` y, opcional, `porque` |

El orden de los pasos en el archivo es el orden correcto: la app los desordena sola en el nivel Ordenar.

### Convertir un PDF en preguntas con tu IA de confianza

Sube el PDF del tema a un chat con tu IA de confianza y escribe:

> Convierte este tema en 20 preguntas para Fidget Study, en el formato JSON del README (meta + preguntas). Mezcla tests de 4 opciones y algunas tarjetas. Pon una explicación corta y un truco para memorizar en cada una. La legislación es la vigente a fecha de hoy.

Para un supuesto práctico:

> Escribe la solución de este supuesto en el formato "supuestos" del README de Fidget Study: un apartado por pregunta, de 3 a 6 pasos por apartado, cada paso con una etiqueta corta, el texto y el porqué. Cita las leyes con su artículo.

Revisa siempre lo que te devuelva antes de estudiarlo: una IA también se equivoca.

Guarda lo que te devuelva en un archivo `.json` y súbelo en **Ajustes** → **Subir preguntas o supuestos**.

### Opción A · Añadir preguntas desde la app

1. Abre Fidget Study → el engranaje del inicio (**Ajustes**) → **Subir preguntas o supuestos** → **Elegir archivo**.
2. Elige tu `.json` o `.csv`. La app lo revisa y te dice cuántas preguntas ha encontrado o qué error tiene.
3. Cambia el nombre del tema si quieres y pulsa **Crear tema**.
4. Pulsa **Temas** en la barra de abajo para moverte entre temas.

### Opción B · Añadir preguntas al repositorio (para siempre)

1. En GitHub, entra en la carpeta `preguntas` → **Add file** → **Upload files** y sube tu archivo, por ejemplo `ley-39-2015.json`.
2. Abre `preguntas/indice.json` → el lápiz ✏️ (**Edit**) → añade el nombre del archivo a la lista:
   ```json
   { "unidades": ["constitucion.json", "ley-39-2015.json"] }
   ```
3. Pulsa **Commit changes**. En 1-2 minutos estará en la app: ábrela una vez con internet y se guardará también para usarla sin conexión.

No hay que tocar nada más. Las pruebas de GitHub (pestaña **Actions**) comprueban que el archivo es correcto y que está en `indice.json`.

---

## 4. Ajustes que puedes cambiar

### Desde la app (pantalla **Ajustes**, con el engranaje del inicio)

- **Día difícil:** baja la meta de hoy a 20 XP, y con 5 preguntas mantienes la racha. No pide explicaciones.
- **Tu nombre:** para el saludo. Es opcional y solo se guarda en tu móvil.
- **Tamaño de letra:** Normal, Grande o Muy grande.
- **Colores:** como el móvil, claro u oscuro.
- **Alto contraste**, **Espaciado amplio** (ayuda con la dislexia), **Temporizador** (puedes ocultarlo si te agobia) y **Animaciones**.
- **Tu examen y tu recordatorio:** escribe la fecha del examen y en el inicio verás cuántos días faltan y qué temas te tocan esta semana. Elige una hora y pulsa **Añadir recordatorio a mi calendario**: se descarga un archivo que crea un aviso diario en tu calendario.
- **Velocidad de la voz** del modo escuchar.

### En el código

| Quiero cambiar… | Archivo | Qué tocar |
|---|---|---|
| La meta, el tamaño de las lecciones o los minutos | `js/config.js` | El bloque `CONFIG` |
| Una frase de la app | `js/textos.js` | Todas las frases están ahí, ordenadas por pantalla |
| Un color | `estilos.css` | Las variables del principio (`--menta`, `--lavanda`…) |
| El aspecto de una pantalla | `js/pantallas/` | Hay un archivo por pantalla |
| Qué hace un botón | `js/acciones.js` | Una función por botón, con el mismo nombre que su `data-accion` |

En [GUIA-DEL-CODIGO.md](GUIA-DEL-CODIGO.md#5-cómo-añadir-cosas-sin-tocar-todo) tienes recetas paso a paso para añadir una pantalla, un botón, un ajuste o un tipo de ronda nuevos.

Lee [LINEAMIENTOS.md](LINEAMIENTOS.md) antes de cambiar textos o pantallas: explica el lenguaje, la accesibilidad y la perspectiva de género de la app.

---

## 5. Qué hay en cada archivo

```
fidget-study/
├── index.html            la estructura de la página
├── estilos.css           colores, temas (claro, oscuro, alto contraste) y diseño responsive
├── js/                   la app, en módulos pequeños:
│   ├── app.js            el arranque: conecta todas las piezas
│   ├── config.js         los números (meta, lecciones, minutos…) y los ajustes por defecto
│   ├── textos.js         todas las frases de la app
│   ├── estado.js         tus datos: cargar, guardar y restaurar copias
│   ├── racha.js          la racha, el protector y el día difícil
│   ├── temas.js          los temas, las lecciones y qué toca repasar
│   ├── sesion.js         una ronda de estudio: preguntas, aciertos, XP
│   ├── repaso.js         el repaso espaciado (usa ts-fsrs)
│   ├── importar.js       lee y revisa tus archivos .json y .csv
│   ├── importar-supuestos.js  revisa los supuestos prácticos de un archivo
│   ├── supuestos.js      la prueba escrita: los 4 niveles, el progreso y el repaso
│   ├── organizacion.js   el orden de los temas: por prioridad y por año
│   ├── simulacro.js      el simulacro de examen con penalización
│   ├── progreso.js       los datos de la pantalla Tu progreso
│   ├── siguiente-paso.js qué abre el botón «Tu siguiente paso»
│   ├── subir-varios.js   subir varios archivos a la vez
│   ├── textos-estudio.js las frases de temas, simulacro y progreso
│   ├── textos-supuestos.js    las frases de la prueba escrita
│   ├── acciones.js       qué hace cada botón
│   ├── acciones-supuestos.js  qué hace cada botón de la prueba escrita
│   ├── acciones-estudio.js    qué hace cada botón de temas, simulacro y progreso
│   ├── navegacion.js     dibujar la pantalla y cambiar de pantalla
│   ├── accesibilidad.js  ajustes visuales, foco y avisos para lectores de pantalla
│   ├── temporizador.js   la espiral que se llena y gira
│   ├── voz.js            el modo escuchar
│   ├── lectura.js        cómo se lee en voz alta una pregunta
│   ├── dibujos.js        Fidget, los iconos y la espiral
│   └── pantallas/        una pantalla por archivo (inicio, lección, fin, practicar, subir, ajustes, escuchar, supuestos, caso, temas, simulacro y progreso)
├── preguntas/
│   ├── indice.json       la lista de temas incluidos
│   ├── constitucion.json 25 preguntas de la Constitución Española
│   ├── iv-*.json         16 temas del Bloque IV (160 preguntas)
│   ├── iii-*.json        15 temas del Bloque III (150 preguntas)
│   └── supuestos.json    2 supuestos prácticos de ejemplo (organismos inventados)
├── vendor/
│   └── ts-fsrs.umd.js    el algoritmo de repaso espaciado (FSRS)
├── fuentes/              la tipografía Nunito, para no depender de Google Fonts
├── iconos/               el icono de Fidget para el móvil
├── manifest.json         permite instalarla como app
├── sw.js                 permite usarla sin internet
├── archivos-offline.json lo que se guarda para usarla sin internet (lo genera `npm run preparar`)
├── scripts/              herramientas (generar archivos-offline.json)
├── tests/                las pruebas automáticas
├── .github/workflows/    hace que GitHub ejecute las pruebas en cada cambio
├── package.json          los comandos de las pruebas (npm test…)
├── playwright.config.js  la configuración de las pruebas en el navegador
├── .gitignore            lo que nunca se debe subir (copias de seguridad, claves…)
├── LINEAMIENTOS.md       accesibilidad, perspectiva feminista y vocabulario
├── LICENSES.md           las licencias de lo que usamos de otros
├── GUIA-DEL-CODIGO.md    cómo está hecho el código y por qué
└── README.md             este archivo
```

Está hecha con HTML, CSS y JavaScript normal, con módulos del propio navegador: sin frameworks y sin nada que compilar.

¿Quieres entender el código? Lee [GUIA-DEL-CODIGO.md](GUIA-DEL-CODIGO.md).

---

## 6. Pruebas

Hay **176 pruebas automáticas**:

| Qué comprueban | Archivo | Cuántas |
|---|---|---|
| **Lógica:** racha, protector, día difícil, XP, errores, repaso espaciado, importar JSON y CSV, copias de seguridad y cada archivo de preguntas incluido | `tests/unitarios.test.js` | 60 |
| **Seguridad y privacidad:** nada sale del móvil, el código malicioso de un archivo no se ejecuta, y no hay DNI, tarjetas, teléfonos, correos, claves, copias ni exámenes del INAP en el repositorio | `tests/seguridad.test.js` | 22 |
| **Lenguaje inclusivo:** sin masculino genérico, paternalismo, condescendencia, lenguaje capacitista ni culpa | `tests/lenguaje.test.js` | 8 |
| **Prueba escrita:** formato de los supuestos, los 4 niveles, cuándo se desbloquea cada uno, que lo que te faltó vuelva al repaso, el intercalado y que lo que escribes no pueda inyectar código | `tests/supuestos.test.js` | 14 |
| **Preparación del examen:** orden de los temas, subir varios archivos, simulacro con la fórmula del examen, progreso por tema y nota estimada del supuesto | `tests/estudio.test.js` | 11 |
| **Arquitectura:** módulos pequeños, cada botón con su acción, cada pantalla con su título, lista para usar sin internet al día, sin colores sueltos | `tests/arquitectura.test.js` | 8 |
| **Accesibilidad WCAG 2.2 AA (axe-core)** en todas las pantallas, con 5 combinaciones de colores y letra, más teclado, foco, lector de pantalla, botones de 44 px y letra al 200 %, incluidas la prueba escrita, los temas, el progreso y el simulacro | `tests/e2e/accesibilidad.spec.js` | 31 |
| **La app en un navegador:** lección completa, los 4 niveles de un supuesto, ordenar solo con teclado, un simulacro corregido, elegir tema, subir varios archivos, sin internet y responsive en 320, 390, 768 y 1280 px | `tests/e2e/app.spec.js` | 22 |

Para ejecutarlas necesitas Node.js 20 o superior:

```bash
npm install
npx playwright install chromium
npm run test:todo
```

En GitHub se ejecutan solas cada vez que subes un cambio (pestaña **Actions**). Todos los detalles están en [GUIA-DEL-CODIGO.md](GUIA-DEL-CODIGO.md#9-las-pruebas).

---

## 7. Créditos y licencias

- **El código** es de [Rosmery Gallardo](https://github.com/rosmery-gallardo) y se publica con licencia [MIT](LICENSE): puedes usarlo y modificarlo siempre que mantengas el aviso de autoría.
- **Fidget**, la gata, y el diseño de la app son originales de este proyecto.
- **ts-fsrs** (licencia MIT), de Open Spaced Repetition: el algoritmo que decide cuándo repasar cada pregunta.
- **Nunito** (SIL Open Font License), la tipografía, incluida en la carpeta `fuentes/`.
- El formato de preguntas se inspira en **mamrehn/flashcards** (Unlicense, dominio público).

Las mecánicas (racha, XP, camino de lecciones) son ideas de juego comunes y no copian el diseño, la marca ni los personajes de ninguna otra app.

Más detalles en [LICENSES.md](LICENSES.md).
