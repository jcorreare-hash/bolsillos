"""Arma Cuentas Claras: junta src/ en un solo index.html dentro de dist/, listo para subir.

Uso:
  python3 herramientas/armar.py            arma dist/ (index.html, sw.js, manifest, icons, fonts)
  python3 herramientas/armar.py --dividir <index.html>   (una sola vez) parte un index.html en src/

src/pagina.html   el esqueleto: <head>, el HTML de las pantallas y dos marcas, /*@estilos*/ y /*@app*/
src/estilos.txt   el orden de las hojas de estilo de src/estilos/
src/app.txt       el orden de los archivos de JavaScript (todos comparten un solo ámbito)
src/version.txt   la versión de la app (VERSION_APP) que va en la página y en sw.js

La app publicada sigue siendo un solo index.html: funciona sin internet y sin servidor propio.
"""
import base64, hashlib, os, re, shutil, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DIST = os.path.join(RAIZ, 'src'), os.path.join(RAIZ, 'dist')

# Cómo se partió el index.html de la 16.3 limpio (líneas de inicio de cada archivo).
ESTILOS = [(63, 'base'), (646, 'por-repartir'), (664, 'cafetal'), (831, 'cielo'), (961, 'encabezado'), (978, 'hoy'),
           (1058, 'barra'), (1067, 'hojas'), (1142, 'faceid'), (1158, 'tarjetas-credito'), (1261, 'plata'),
           (1328, 'pago-cajita'), (1352, 'metas'), (1576, 'grafica-cajita'), (1611, 'mes')]
APP = [(1934, 'base/estado'), (2108, 'motor/datos'), (2305, 'motor/modelo'), (2888, 'pantallas/hoy'),
       (3098, 'motor/tarjetas-credito'), (3238, 'pantallas/render'), (3524, 'componentes/anotar'),
       (3924, 'pantallas/plata-ingresos'), (4092, 'pantallas/pago'), (4213, 'pantallas/metas'),
       (4494, 'pantallas/mes'), (4836, 'pantallas/ajustes'), (4959, 'motor/conectar'),
       (4979, 'pantallas/primera-vez'), (5147, 'base/eventos'), (5820, 'seguridad/faceid'),
       (5886, 'base/arranque'), (5908, 'pantallas/metas-ahorro'), (6167, 'componentes/hojas-ahorro'),
       (6386, 'pantallas/ajustes-plan'), (6457, 'pantallas/bolsas-editables'), (6505, 'componentes/grafica-cajita'),
       (6549, 'pantallas/metas-deudas'), (6720, 'pantallas/mes-lineas'), (6762, 'pantallas/metas-planes'),
       (6944, 'pantallas/deudas-pagadas'), (6996, 'pantallas/pago-cajita'), (7017, 'pantallas/plata'),
       (7186, 'motor/proyeccion-fondo'), (7291, 'base/cifras-y-arranque')]


def leer(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def escribir(p, t):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(t)


def dividir(origen):
    L = leer(origen).split('\n')
    # Líneas (1-based): <style> 62 … </style> 1667; script principal 1932 '(function () {', 1933 'use strict', fin 7309 '})();'
    assert L[61] == '<style>' and L[1666] == '</style>' and L[1931] == '(function () {' and L[7308] == '})();', 'el archivo no es el esperado'
    tramos = lambda partes, fin: [(ini, partes[i + 1][0] if i + 1 < len(partes) else fin, n) for i, (ini, n) in enumerate(partes)]
    for ini, fin, n in tramos(ESTILOS, 1667):
        escribir(os.path.join(SRC, 'estilos', n + '.css'), '\n'.join(L[ini - 1:fin - 1]) + '\n')
    for ini, fin, n in tramos(APP, 7309):
        escribir(os.path.join(SRC, n + '.js'), '\n'.join(L[ini - 1:fin - 1]) + '\n')
    pagina = L[:62] + ['/*@estilos*/'] + L[1666:1933] + ['/*@app*/'] + L[7308:]
    escribir(os.path.join(SRC, 'pagina.html'), '\n'.join(pagina))
    escribir(os.path.join(SRC, 'estilos.txt'), '\n'.join('estilos/' + n + '.css' for _, n in ESTILOS) + '\n')
    escribir(os.path.join(SRC, 'app.txt'), '\n'.join(n + '.js' for _, n in APP) + '\n')
    print('src/ listo:', len(ESTILOS), 'hojas de estilo y', len(APP), 'archivos de JavaScript')


def lista(nombre):
    return [l.strip() for l in leer(os.path.join(SRC, nombre)).split('\n') if l.strip() and not l.startswith('#')]


def armar():
    version = leer(os.path.join(SRC, 'version.txt')).strip() if os.path.exists(os.path.join(SRC, 'version.txt')) else None
    css = ''.join(leer(os.path.join(SRC, f)) for f in lista('estilos.txt'))
    js = ''.join(leer(os.path.join(SRC, f)) for f in lista('app.txt'))
    pag = leer(os.path.join(SRC, 'pagina.html'))
    assert pag.count('/*@estilos*/') == 1 and pag.count('/*@app*/') == 1
    html = pag.replace('/*@estilos*/\n', css, 1).replace('/*@app*/\n', js, 1)
    if version:
        html = re.sub(r"var VERSION_APP = '[^']*'", "var VERSION_APP = '%s'" % version, html)
    # Política de seguridad (CSP): los scripts de la página se permiten por su huella exacta.
    if '<!--@csp-->' in html:
        huellas = []
        for m in re.finditer(r'<script>(.*?)</script>', html, re.S):
            huellas.append("'sha256-%s'" % base64.b64encode(hashlib.sha256(m.group(1).encode('utf-8')).digest()).decode())
        csp = ("default-src 'self'; script-src %s; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
               "font-src 'self'; connect-src 'self' https://script.google.com https://script.googleusercontent.com; "
               "manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'") % ' '.join(huellas)
        html = html.replace('<!--@csp-->', '<meta http-equiv="Content-Security-Policy" content="%s">' % csp, 1)
    if os.path.exists(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)
    escribir(os.path.join(DIST, 'index.html'), html)
    sw = leer(os.path.join(SRC, 'sw.js'))
    if version:
        sw = re.sub(r"const VERSION = '[^']*'", "const VERSION = 'cuentas-claras-v%s'" % version.replace('.', '-'), sw)
    escribir(os.path.join(DIST, 'sw.js'), sw)
    shutil.copy(os.path.join(RAIZ, 'manifest.webmanifest'), DIST)
    shutil.copytree(os.path.join(RAIZ, 'icons'), os.path.join(DIST, 'icons'))
    shutil.copytree(os.path.join(RAIZ, 'fonts'), os.path.join(DIST, 'fonts'))
    shutil.copytree(os.path.join(RAIZ, 'fondos'), os.path.join(DIST, 'fondos'))  # 17.1: el cielo de noche
    # Para la revisión automática: el JavaScript principal tal como corre.
    escribir(os.path.join(DIST, 'app.js'), '(function () {\n  \'use strict\';\n' + js + '})();\n')
    print('dist/ armado: index.html de %d KB%s' % (len(html.encode('utf-8')) // 1024, ' · versión ' + version if version else ''))


if __name__ == '__main__':
    if '--dividir' in sys.argv:
        dividir(sys.argv[sys.argv.index('--dividir') + 1])
    else:
        armar()
