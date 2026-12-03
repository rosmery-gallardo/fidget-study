import sys, json
# uso: comentar.py origen destino comentarios.json  (lista de [inicio_de_linea, comentario])
src, dst, spec = sys.argv[1:4]
lineas = open(src).read().split('\n')
pendientes = json.load(open(spec))
out = []
for l in lineas:
    for item in list(pendientes):
        pref, com = item
        if l.strip().startswith(pref):
            ind = l[:len(l) - len(l.lstrip())]
            out += [ind + '// ' + c if c else '' for c in com.split('\n')]
            pendientes.remove(item)
            break
    out.append(l)
if pendientes: sys.exit('sin colocar: ' + str([p[0] for p in pendientes]))
open(dst, 'w').write('\n'.join(out))
