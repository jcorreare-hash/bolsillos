"""Genera el cielo de noche (negro de universo + nebulosa + estrellas) a 2x del iPhone 14 Pro Max (860x1864).

Uso: python3 herramientas/cielo-noche.py nebulosa 7 fondos/noche.webp
Siempre sale igual con la misma semilla. Las otras variantes (lactea, aurora) quedan para comparar.
"""
import numpy as np, sys
from PIL import Image, ImageFilter
W, H = 860, 1864
rng = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 7)

def ruido(esc, oct=6, pers=0.55):
    out = np.zeros((H, W)); amp = 1; tot = 0
    for o in range(oct):
        s = max(2, int(esc / 2 ** o))
        r = rng.random((H // s + 2, W // s + 2))
        im = Image.fromarray((r * 255).astype(np.uint8)).resize((W + 2 * s, H + 2 * s), Image.BICUBIC)
        out += amp * (np.asarray(im, float)[s:s + H, s:s + W] / 255); tot += amp; amp *= pers
    out /= tot
    return (out - out.min()) / (out.max() - out.min())

yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None] if False else np.mgrid[0:H, 0:W]
X, Y = xx / W, yy / H

def blob(cx, cy, rx, ry):
    return np.exp(-(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2))

def banda(x0, y0, x1, y1, ancho):
    dx, dy = x1 - x0, y1 - y0; L = np.hypot(dx, dy)
    d = np.abs((X - x0) * dy - (Y - y0) * dx) / L
    t = ((X - x0) * dx + (Y - y0) * dy) / L ** 2
    return np.exp(-(d / ancho) ** 2), t

def col(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255

img = np.zeros((H, W, 3))
EXTRA_ESTRELLAS = None
n1, n2, n3 = ruido(420), ruido(180), ruido(90, 5, 0.6)
var = sys.argv[1]
if var == 'nebulosa':
    # v17.1 · Más negro: las nubes se concentran en dos zonas y dejan huecos oscuros entre ellas.
    corte = lambda n, c: np.clip((n - c) / (1 - c), 0, 1)
    a = blob(0.84, 0.14, 0.50, 0.19) * corte(n1, 0.2) ** 1.6 * 1.6
    b = blob(0.10, 0.42, 0.38, 0.15) * corte(n2, 0.24) ** 1.7 * 1.35
    c = blob(0.60, 0.80, 0.60, 0.14) * corte(n1, 0.35) ** 2 * 0.65
    img += a[..., None] * col('#C43BFF') * 0.8 + (a * n3)[..., None] * col('#FF4FA3') * 0.7
    img += b[..., None] * col('#1FB8FF') * 0.7 + (b * n3)[..., None] * col('#3DFFD2') * 0.3
    img += c[..., None] * col('#6B4DFF') * 0.5
    nucleo = blob(0.87, 0.11, 0.12, 0.05) * n2
    img += nucleo[..., None] * col('#FFD6F0') * 0.5
elif var == 'lactea':
    g, t = banda(-0.2, 0.98, 1.2, 0.0, 0.21)
    core = np.exp(-((t - 0.6) / 0.24) ** 2)
    dist = (ruido(160, 4, 0.5) - 0.5) * 0.06
    lane = np.exp(-((((X - (-0.2)) * (0.0 - 0.98) - (Y + dist - 0.98) * (1.4)) / np.hypot(1.4, 0.98)) / 0.028) ** 2)
    polvo = np.clip(1 - 0.7 * lane * ruido(70, 5, 0.6) ** 0.8 - 0.3 * g * np.clip((ruido(60, 5, 0.6) - 0.5) * 3, 0, 1), 0, 1)
    base = g * (0.4 + 0.6 * n2 ** 1.1) * polvo
    img += base[..., None] * col('#6E58FF') * 0.5
    img += (base * core)[..., None] * col('#FF7F6B') * 0.6 + (base * core ** 2 * n3)[..., None] * col('#FFD98A') * 0.6
    img += (blob(0.88, 0.1, 0.45, 0.22) * n1 ** 2)[..., None] * col('#2A9BFF') * 0.3
    EXTRA_ESTRELLAS = g
elif var == 'aurora':
    fase = 0.05 * np.sin(X * 3.6 + 0.8) + 0.025 * np.sin(X * 9.5 + 2)
    cy = 0.24 + fase
    bajo = np.exp(-np.clip(Y - cy, 0, None) / 0.035)          # borde inferior nítido
    alto = np.exp(-np.clip(cy - Y, 0, None) / 0.22)           # se desvanece hacia arriba
    rayos = np.asarray(Image.fromarray((rng.random((1, W // 14)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3)), float) / 255
    a = bajo * alto * (0.55 + 0.7 * rayos ** 1.3) * (0.6 + 0.4 * ruido(200, 3, 0.5))
    arriba = np.clip((cy - Y) / 0.24, 0, 1)
    img += (np.exp(-((Y - cy - 0.02) / 0.06) ** 2) * (0.6 + 0.4 * rayos))[..., None] * col('#1FD89A') * 0.22
    img += (a * (1 - arriba))[..., None] * col('#2DFFB0') * 0.7
    img += (a * arriba)[..., None] * col('#8F5CFF') * 0.85 + (a * arriba ** 2)[..., None] * col('#FF5FB8') * 0.45
    img += (blob(0.25, 0.72, 0.6, 0.2) * n1 ** 2)[..., None] * col('#3B2AA8') * 0.4
# Viñeta y negro de base (más oscuro abajo, donde va el contenido)
img *= (1 - 0.35 * np.clip((Y - 0.55) / 0.45, 0, 1))[..., None]
# Estrellas
st = np.zeros((H, W, 3))
n = 2600
xs, ys = rng.integers(0, W, n), rng.integers(0, H, n)
br = rng.random(n) ** 4
tint = np.stack([np.ones(n), np.ones(n), np.ones(n)], 1)
k = rng.random(n); tint[k < 0.18] = col('#A9C8FF'); tint[(k > 0.88)] = col('#FFE2B8')
for x, y, b, c in zip(xs, ys, br, tint): st[y, x] = np.maximum(st[y, x], c * (0.35 + 1.6 * b))
if EXTRA_ESTRELLAS is not None:
    m = 5000; ex, ey = rng.integers(0, W, m), rng.integers(0, H, m); keep = rng.random(m) < EXTRA_ESTRELLAS[ey, ex]
    for x, y in zip(ex[keep], ey[keep]): st[y, x] = np.maximum(st[y, x], 0.35 + 0.6 * rng.random())
glow = np.asarray(Image.fromarray((np.clip(st, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)), float) / 255
grandes = np.zeros((H, W, 3))
for _ in range(16):
    x, y = rng.integers(20, W - 20), rng.integers(20, int(H * 0.8)); c = tint[rng.integers(0, n)]
    r2 = (X * W - x) ** 2 + (Y * H - y) ** 2
    grandes += np.exp(-r2 / 6)[..., None] * c * 1.4 + np.exp(-r2 / 90)[..., None] * c * 0.25
img = img + st + glow * 1.8 + grandes
img = 1 - np.exp(-img * 1.15)  # tono suave, sin quemar
out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
out.save(sys.argv[3] if len(sys.argv) > 3 else f'{var}.jpg', quality=78)
