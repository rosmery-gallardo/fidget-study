# Lineamientos de diseño de Fidget Study

Accesibilidad, perspectiva feminista y vocabulario. Este documento dice **cómo tiene que ser la app** para que cualquier cambio futuro (un texto, una pantalla, una función) mantenga lo que la hace especial. Las pruebas automáticas comprueban buena parte de estas reglas.

## Índice

1. [A quién está dedicada](#1-a-quién-está-dedicada)
2. [Principios de UX con perspectiva feminista](#2-principios-de-ux-con-perspectiva-feminista)
3. [Accesibilidad: WCAG 2.2 nivel AA](#3-accesibilidad-wcag-22-nivel-aa)
4. [Vocabulario](#4-vocabulario)
5. [Lista de comprobación antes de cambiar algo](#5-lista-de-comprobación-antes-de-cambiar-algo)
6. [Cómo se comprueba](#6-cómo-se-comprueba)
7. [Referencias](#7-referencias)

---

## 1. A quién está dedicada

La app es para cualquier persona con TDAH que estudia, y está diseñada pensando especialmente en **mujeres adultas que estudian mientras trabajan y cuidan**. Eso tiene consecuencias de diseño:

- **Tiempo partido:** se estudia en ratos sueltos (el bus, una pausa), no en tardes enteras.
- **Carga mental:** la app no debe ser una tarea más que planificar.
- **Culpa aprendida:** muchas mujeres con TDAH recibieron el diagnóstico tarde, después de años oyendo "eres despistada" o "no te esfuerzas". La app no repite ese mensaje.
- **Privacidad y seguridad:** las apps que rastrean datos personales pueden usarse para controlar a las mujeres. Esta app no recoge nada.
- **Diversidad funcional:** baja visión, dislexia, migrañas, sensibilidad al movimiento, problemas de movilidad en las manos… La accesibilidad no es un extra.

---

## 2. Principios de UX con perspectiva feminista

| Principio | Qué significa | Cómo se aplica en la app |
|---|---|---|
| **Nombrar sin excluir** | Sin masculino genérico. La persona no tiene que traducirse a sí misma | Todo en segunda persona (tú) y con términos neutros. Ningún texto da por hecho tu género (no hay "¿Lista?" ni "¿Seguro?") |
| **Autonomía** | Tú decides. Nada se activa sin que lo elijas | Sin notificaciones insistentes: los recordatorios los pones tú en tu calendario. "Terminar por hoy" está siempre al mismo nivel que "Una más" |
| **Sin culpa ni castigo** | Fallar es parte de aprender, y los días malos existen | El protector semanal de racha. El "día difícil", que baja la meta sin pedir explicaciones. Los errores en rosa suave. Frases como "Ahora ya lo sabes" |
| **Respeto por la carga mental** | La app ahorra decisiones en vez de añadirlas | Lecciones de 4 minutos. "Solo 1 pregunta". "Una más" elige por ti lo siguiente más útil. El camino siempre marca el próximo paso |
| **Privacidad por diseño** | Tus datos son tuyos y no salen de tu móvil | Sin cuenta, sin servidor, sin analítica, sin anuncios, sin ubicación, sin cámara. El nombre es opcional. El "día difícil" no pregunta el motivo (salud, cuidados, la regla, cansancio): no hace falta saberlo para ayudarte |
| **Sin comparación** | Aprender no es una competición | No hay rankings, ligas ni comparaciones con otras personas. Solo tu progreso contra tu propio pasado |
| **Tono adulto** | Trato de igual a igual, sin paternalismo | Sin apodos ("campeona", "chica"), sin "¡qué fácil!" y sin diminutivos dirigidos a la persona |
| **Representación sin estereotipos** | La identidad visual no refuerza clichés de género | Fidget es una gata no sexualizada y sin accesorios "de chica". La paleta pastel se eligió por calma y legibilidad, no por ser "femenina" |
| **Diseñar con, no solo para** | Las personas usuarias validan el diseño | Antes de dar por buena una función nueva, pruébala con 2-3 personas con TDAH y apunta qué les cuesta |

**Sobre el contenido de las preguntas:** los nombres oficiales de órganos y leyes se citan tal cual, porque es lo que entra en el examen (por ejemplo, "Defensor del Pueblo" o "el Rey"). Las explicaciones y los trucos, en cambio, sí siguen estos lineamientos.

---

## 3. Accesibilidad: WCAG 2.2 nivel AA

En Europa, la norma EN 301 549 exige WCAG 2.1 nivel AA. Fidget Study va un paso más allá y cumple **WCAG 2.2 AA**, que incluye todo lo de la 2.1.

| Necesidad | Criterio WCAG | Cómo se cumple | Dónde está |
|---|---|---|---|
| Baja visión | 1.4.3 Contraste mínimo (4,5:1) | Todos los colores de texto se han comprobado en claro, oscuro y alto contraste | `estilos.css` (variables) |
| Baja visión | 1.4.4 Cambio de tamaño del texto | Letra Normal, Grande y Muy grande, y todo en `rem`, así que también respeta el tamaño de letra del móvil | Ajustes, `accesibilidad.js` |
| Baja visión | 1.4.10 Reajuste (320 px) | Nada se sale de la pantalla ni con la letra al 200 % | `@media` en `estilos.css` |
| Baja visión / daltonismo | 1.4.1 Uso del color | Acierto y fallo llevan icono (✓ / ✗) y texto oculto, no solo color | `pantallas/leccion.js` |
| Baja visión | 1.4.11 Contraste de elementos gráficos (3:1) | Anillo del temporizador, candados y bordes con contraste suficiente | `--anillo`, `--texto-suave` |
| Dislexia / concentración | 1.4.12 Espaciado del texto | Opción "Espaciado amplio": más interlineado y más espacio entre letras y palabras | Ajustes |
| Migraña / fotosensibilidad | — | Modo oscuro y colores pastel de poca saturación | Ajustes |
| Alto contraste del sistema | — | Compatible con `forced-colors` (Windows/Android) y con `prefers-contrast` | `estilos.css` |
| Vestibular / distracción | 2.3.3 Animación por interacción | Respeta "reducir movimiento" del móvil y tiene su propio interruptor de Animaciones | Ajustes |
| Ansiedad por el tiempo | 2.2.1 Tiempo ajustable | El temporizador nunca corta: solo avisa. Además se puede ocultar | Ajustes, `temporizador.js` |
| Movilidad en las manos | 2.5.8 Tamaño del objetivo | Todos los botones miden 44 × 44 px o más (la norma pide 24) | `estilos.css` |
| Teclado | 2.1.1 Teclado y 2.4.7 Foco visible | Todo se puede hacer con el teclado y el foco siempre se ve | `:focus-visible` |
| Teclado / lector de pantalla | 2.4.3 Orden del foco | Al cambiar de pantalla o de pregunta, el foco va al título nuevo | `accesibilidad.js` (`moverFoco`) |
| Lector de pantalla | 4.1.3 Mensajes de estado | "Correcto. Más 10 XP" se anuncia en una zona `aria-live` aparte | `index.html` (`#anuncios`) |
| Lector de pantalla | 1.3.1 Información y relaciones | Un `h1` por pantalla, `fieldset`/`legend` en Ajustes, `label` en cada control y barras con `role="progressbar"` | `pantallas/` |
| Lector de pantalla | 4.1.2 Nombre, función y valor | Los botones de icono tienen `aria-label`; "Día difícil" usa `aria-pressed` | `pantallas/` |
| Comprensión | 3.1.1 Idioma de la página | `lang="es"` | `index.html` |
| Comprensión | 3.3.1 Identificación de errores | Los errores al subir un archivo dicen qué falla y en qué línea | `importar.js` |
| Visión o lectura | — | El modo escuchar lee preguntas y respuestas, y también las muestra en pantalla | `voz.js` |

**Nota:** las pruebas automáticas detectan la mayoría de los problemas, pero no todos. De vez en cuando, prueba la app con TalkBack (el lector de pantalla de Android), solo con teclado y con la letra al máximo.

---

## 4. Vocabulario

### Evitar → usar

| Evitar | Usar | Por qué |
|---|---|---|
| usuario, los usuarios | tú, quien estudia, las personas | El masculino genérico deja fuera a la mitad de la gente que usa la app |
| bienvenido | te damos la bienvenida, hola | No da por hecho tu género |
| ¿Seguro? ¿Lista? ¿Preparado? | Toca otra vez para quitarlo · ¿Empezamos? | El adjetivo obliga a elegir un género; el verbo no |
| el opositor, los opositores | quien oposita, las personas que opositan | Igual que arriba |
| ¡Qué fácil! · simplemente · solo tienes que | (describe el paso, sin valorarlo) | Lo que es fácil para unas personas no lo es para otras, y con TDAH oír "es fácil" hace sentir peor |
| chica, campeona, cariño, guapa | (nada, o tu nombre si lo has puesto) | Trato adulto, sin paternalismo |
| Has fallado · Perdiste tu racha · Deberías | Casi · Ahora ya lo sabes · Te la volveré a preguntar | Describe lo que pasa y el siguiente paso, sin reproche |
| sufre de TDAH, padece | tiene TDAH, personas con TDAH | El TDAH no es una tragedia ni un defecto de carácter |
| loco, tonto, cojo (como metáfora) | (otra palabra) | Las discapacidades no son insultos ni metáforas |
| No puedes · Prohibido | Puedes… · Para hacerlo, … | Formula en positivo: qué sí se puede hacer |

### Tono

- **Tú, no usted:** cercano y respetuoso.
- **Frases cortas**, de una idea cada una, con la acción al principio: "Elige un archivo", no "Para continuar, deberás elegir un archivo".
- **Celebrar sin exagerar:** "¡Eso es!", y no "¡ERES INCREÍBLE!".
- **El error es información:** "La correcta es la B", y no "Incorrecto, vuelve a intentarlo".
- **Parar es válido:** "Parar ahora también está bien".

---

## 5. Lista de comprobación antes de cambiar algo

**Si añades o cambias un texto:**
- [ ] Está en `js/textos.js`, no escrito en una pantalla.
- [ ] Habla de tú y no da por hecho el género de la persona.
- [ ] No juzga si algo es fácil o difícil.
- [ ] Si es un error, dice qué ha pasado y qué hacer.

**Si añades una pantalla o un botón:**
- [ ] Tiene un único `h1`.
- [ ] Cada botón tiene texto visible o `aria-label`.
- [ ] Mide al menos 44 × 44 px.
- [ ] No usa colores escritos a mano: usa las variables (`var(--menta)`…).
- [ ] La información no depende solo del color.
- [ ] Se ve bien en 320 px con la letra Muy grande y en el modo oscuro.

**Si añades una función:**
- [ ] No pide datos que no necesita.
- [ ] No envía nada fuera del móvil.
- [ ] No añade presión (cuentas atrás que cortan, castigos, comparaciones).
- [ ] Se puede desactivar si a alguien le molesta.

---

## 6. Cómo se comprueba

| Prueba | Qué vigila |
|---|---|
| `tests/lenguaje.test.js` | Que los textos no usen masculino genérico, adjetivos con género, paternalismo, condescendencia, lenguaje capacitista ni culpa. Que las pantallas no tengan frases escritas fuera de `textos.js` |
| `tests/e2e/accesibilidad.spec.js` | axe-core revisa WCAG 2.2 AA en todas las pantallas con 5 combinaciones (claro, oscuro, alto contraste claro y oscuro, letra muy grande con espaciado). Además: teclado, foco, avisos al lector de pantalla, error sin depender del color, botones de 44 px, letra al 200 % en 320 px, animaciones, `forced-colors`, ajustes y día difícil |
| `tests/seguridad.test.js` | Privacidad: nada sale del móvil y el repositorio no contiene datos personales |
| `tests/arquitectura.test.js` | Que no haya colores escritos a mano en el CSS y que cada pantalla tenga un solo `h1` |

---

## 7. Referencias

- **Guía de lenguaje inclusivo para la Administración** (Instituto de las Mujeres e INAP, 2026). Es la que se usa en la Administración General del Estado, así que te servirá también como futura funcionaria.
- **Guía para el uso de un lenguaje más inclusivo e igualitario** (Ministerio de Justicia, 2023).
- **Guías para el uso no sexista del lenguaje** del Instituto de las Mujeres, recopiladas por la Oficina de Igualdad de la UNED.
- **WCAG 2.2** (W3C) y la norma europea **EN 301 549**.
