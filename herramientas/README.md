# Herramientas

Scripts para mantener Fidget Study. **No forman parte de la app**: la app no los carga.

| Archivo | Para qué sirve |
|---|---|
| `generar_preguntas.py` | Crea los archivos de `preguntas/` de los Bloques I a IV a partir de `datos_b1.py` … `datos_b4.py` y `explicaciones_extra.py`. Mezcla las opciones con una semilla fija, así la respuesta correcta no cae siempre en la misma letra. |
| `datos_b*.py` | Las preguntas escritas para Fidget Study, tema a tema. Para corregir una pregunta, cámbiala aquí y vuelve a generar. |
| `generar-guia.mjs` | Crea `GUIA-DEL-CODIGO.md` a partir de `fuente-comentada/`, el mismo código de la app con sus comentarios explicativos. |
| `fuente-comentada/` | El código de la app **con** comentarios. El código de la raíz es esta misma copia sin comentarios. |
| `guia-cabecera.md`, `guia-pruebas.md`, `intros.json` | Los textos fijos de la guía. |
| `comentar.py` | Ayuda a insertar comentarios en un archivo nuevo de `fuente-comentada/`. |

## Corregir o añadir preguntas

```bash
python3 herramientas/generar_preguntas.py
npm run preparar
npm test
```

## Cambiar el código y la guía

1. Haz el cambio en `herramientas/fuente-comentada/` (con sus comentarios).
2. Escribe el código sin comentarios en la raíz y regenera la guía:

```bash
npm install --no-save acorn
node herramientas/generar-guia.mjs --quitar
npm run test:todo
```

## Lo que no está aquí, a propósito

Los exámenes y supuestos oficiales del INAP no se pueden reproducir («No se permite la reproducción total o parcial de este cuestionario»). Ni los PDF, ni los JSON convertidos, ni los scripts que los convierten están en este repositorio: se cargan solo en tu móvil desde **Subir**.
