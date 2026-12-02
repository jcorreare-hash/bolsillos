"""Pasa los estilos en línea fijos (style="margin:0" dentro del JavaScript) a clases del sistema de diseño.

Uso: python3 herramientas/estilos_en_linea.py   (modifica src/**/*.js y escribe src/estilos/utilidades.css)

Solo toca los estilos sin partes calculadas. Las clases llevan !important para conservar la
prioridad que tenía el estilo en línea. Los que tienen valores calculados (anchos, colores por
tipo) se quedan en línea porque dependen de los datos.
"""
import glob, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESTILO = re.compile(r'style="([^"\'+]*)"')
clases, cambios, saltados = {}, 0, 0


def nombre(decl):
    s = re.sub(r'[^a-z0-9]+', '-', decl.lower().replace('%', 'pct').replace('.', 'p')).strip('-')
    return 'e-' + s[:48]


def convertir(t):
    global cambios, saltados
    out, pos = [], 0
    for m in ESTILO.finditer(t):
        decl = m.group(1).strip().rstrip(';')
        ini = t.rfind('<', 0, m.start())
        fin = t.find('>', m.end())
        etiqueta = t[ini:fin]
        if ini < 0 or fin < 0 or '\n' in etiqueta or "'" in t[ini:m.start()] or "'" in t[m.end():fin]:
            saltados += 1
            continue  # la etiqueta se arma con partes calculadas: se deja igual
        cn = clases.setdefault(decl, nombre(decl))
        cm = re.search(r' class="([^"]*)"', etiqueta)
        out.append(t[pos:ini])
        if cm:
            nueva = etiqueta.replace(m.group(0), '').replace(cm.group(0), ' class="%s %s"' % (cm.group(1), cn), 1)
            nueva = re.sub(r'  +', ' ', nueva).replace(' >', '>')
        else:
            nueva = etiqueta.replace(m.group(0), 'class="%s"' % cn, 1)
        out.append(nueva)
        pos = fin
        cambios += 1
    out.append(t[pos:])
    return ''.join(out)


for p in glob.glob(os.path.join(RAIZ, 'src', '**', '*.js'), recursive=True):
    t = open(p, encoding='utf-8').read()
    n = convertir(t)
    if n != t:
        open(p, 'w', encoding='utf-8').write(n)
css = ['/* Utilidades del sistema de diseño: los ajustes de espacio y alineación que antes iban en línea. */']
for decl, cn in sorted(clases.items(), key=lambda x: x[1]):
    css.append('.%s { %s; }' % (cn, '; '.join(d.strip() + ' !important' for d in decl.split(';') if d.strip())))
open(os.path.join(RAIZ, 'src', 'estilos', 'utilidades.css'), 'w').write('\n'.join(css) + '\n')
orden = os.path.join(RAIZ, 'src', 'estilos.txt')
if 'utilidades.css' not in open(orden).read():
    open(orden, 'a').write('estilos/utilidades.css\n')
print('pasados a clases:', cambios, '· clases:', len(clases), '· dejados en línea (calculados):', saltados)
