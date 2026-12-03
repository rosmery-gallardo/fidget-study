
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

