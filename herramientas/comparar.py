"""Compara dos corridas de probar.py.

Uso:  python3 herramientas/comparar.py <antes> <despues> [--solo-texto]

Texto: debe ser idéntico (mismas cifras y palabras). Imagen: cuenta los píxeles distintos.
Sale con código 1 si algo cambió.
"""
import difflib, os, sys

A, B = sys.argv[1], sys.argv[2]
SOLO_TEXTO = '--solo-texto' in sys.argv
mal = 0
for f in sorted(os.listdir(os.path.join(A, 'texto'))):
    ta = open(os.path.join(A, 'texto', f)).read()
    pb = os.path.join(B, 'texto', f)
    if not os.path.exists(pb):
        print('FALTA', f); mal += 1; continue
    tb = open(pb).read()
    if ta != tb:
        mal += 1
        print('TEXTO CAMBIÓ:', f)
        for l in list(difflib.unified_diff(ta.splitlines(), tb.splitlines(), lineterm='', n=0))[2:14]:
            print('   ', l[:150])
if not SOLO_TEXTO:
    from PIL import Image, ImageChops
    for f in sorted(os.listdir(os.path.join(A, 'img'))):
        pb = os.path.join(B, 'img', f)
        if not os.path.exists(pb):
            continue
        ia, ib = Image.open(os.path.join(A, 'img', f)).convert('RGB'), Image.open(pb).convert('RGB')
        if ia.size != ib.size:
            print('IMAGEN CAMBIÓ DE TAMAÑO:', f, ia.size, ib.size); mal += 1; continue
        bbox = ImageChops.difference(ia, ib).getbbox()
        if bbox:
            d = ImageChops.difference(ia, ib).convert('L').point(lambda v: 255 if v > 0 else 0)
            n = sum(1 for v in d.tobytes() if v)
            print('IMAGEN CAMBIÓ:', f, n, 'píxeles en', bbox); mal += 1
eb = os.path.join(B, 'errores.txt')
if os.path.exists(eb) and open(eb).read().strip():
    print('ERRORES en', B + ':'); print(open(eb).read()[:800]); mal += 1
print('IGUALES' if not mal else 'DIFERENCIAS: %d' % mal)
sys.exit(1 if mal else 0)
