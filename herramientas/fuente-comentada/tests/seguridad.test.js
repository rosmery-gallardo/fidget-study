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

function luhn(texto) {
  const d = texto.replace(/\D/g, '').split('').reverse().map(Number);
  return d.reduce((s, n, i) => s + (i % 2 ? (n * 2 > 9 ? n * 2 - 9 : n * 2) : n), 0) % 10 === 0;
}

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
