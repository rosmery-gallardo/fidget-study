"""Genera los archivos de preguntas/ de los Bloques I a IV a partir de datos_b*.py.

Uso, desde la raíz del proyecto:  python3 herramientas/generar_preguntas.py
Después: npm run preparar  y  npm test.
"""
import json, os, random, re, sys, unicodedata
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from datos_b1 import B1, B2 as B2_17
from datos_b2 import B2X
from datos_b3 import B3
from datos_b4 import B4
from explicaciones_extra import EXTRA
DEST = os.path.join(AQUI, '..', 'preguntas') + os.sep
L = 'ABCD'
FECHA = os.environ.get('FECHA', '2026-12-02')
def slug(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:40].strip('-')
def generar(bloque, datos, prioridad_base):
    archivos = []
    for n, (titulo, qs) in sorted(datos.items()):
        rnd = random.Random(f'{bloque}-{n}')
        preguntas = []
        for i, q in enumerate(qs, 1):
            pid = f'b{bloque.lower()}t{n:02d}-{i:02d}'
            if q[0] == 'T':
                _, preg, resp, truco = q
                preguntas.append({'id': pid, 'tipo': 'tarjeta', 'pregunta': preg, 'respuesta': resp, 'truco': truco})
                continue
            preg, ops, corr, expl, truco = q
            expl = expl or EXTRA[(bloque, n, i)]
            correcta = ops[L.index(corr)]
            orden = ops[:]; rnd.shuffle(orden)
            preguntas.append({'id': pid, 'tipo': 'test', 'pregunta': preg, 'opciones': orden, 'correcta': L[orden.index(correcta)],
                              'explicacion': expl, 'truco': truco})
        nombre = f'{bloque}.{n} · {titulo}'
        f = f'{bloque.lower()}-{n:02d}-{slug(titulo)}.json'
        json.dump({'meta': {'nombre': nombre, 'grupo': 'temario', 'bloque': bloque, 'tema': n, 'prioridad': prioridad_base + n,
                            'descripcion': f'Refuerzo del Bloque {bloque}, tema {n}: preguntas escritas para Fidget Study.', 'autor': 'Fidget Study', 'legislacion_a_fecha': FECHA},
                   'preguntas': preguntas}, open(DEST + f, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        archivos.append(f)
    return archivos

if __name__ == '__main__':
    hechos = generar('I', B1, 100) + generar('II', {**B2X, **B2_17}, 400) + generar('III', B3, 300) + generar('IV', B4, 200)
    print(len(hechos), 'archivos escritos en preguntas/. Revisa preguntas/indice.json si hay temas nuevos.')
