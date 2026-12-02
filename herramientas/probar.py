"""Pruebas de Cuentas Claras con datos reales, sin tocar la hoja.

Uso:  python3 herramientas/probar.py <carpeta_app> <datos.json> <salida> [--sin-fotos]

Carga la app en Chrome con la hora congelada, responde al puente con los datos del json
(nunca llama a Google) y recorre las pantallas. Por cada una guarda:
  <salida>/texto/<pantalla>.txt   el texto visible (todas las cifras)
  <salida>/img/<pantalla>.png     la imagen de la pantalla completa
  <salida>/errores.txt            errores de JavaScript (debe quedar vacío)

Los datos reales NO van al repositorio: se pasan como archivo aparte.
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

APP, DATOS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
FOTOS = '--sin-fotos' not in sys.argv
HORA = os.environ.get('CC_HORA', '2026-12-01T10:00:00-05:00')
PUERTO = int(os.environ.get('CC_PUERTO', '8766'))
D = json.load(open(DATOS))
URL_PUENTE = 'https://script.google.com/macros/s/PRUEBA/exec'

# Cada pantalla: (nombre, código que deja el estado listo). __cc lo agrega el probador, no la app.
PANTALLAS = [
    ('hoy', "S.tab='hoy'"),
    ('plata', "S.tab='plata'"),
    ('pago', "S.tab='pago'"),
    ('metas-ahorro', "S.tab='metas';S.metasVista='ahorro'"),
    ('metas-deudas', "S.tab='metas';S.metasVista='deudas'"),
    ('metas-planes', "S.tab='metas';S.metasVista='planes'"),
    ('mes-resumen', "S.tab='mes';S.mesVista='resumen'"),
    ('mes-graficos', "S.tab='mes';S.mesVista='graficos'"),
    ('mes-viene', "S.tab='mes';S.mesVista='viene'"),
    ('mes-renta', "S.tab='mes';S.mesVista='renta'"),
    ('ajustes', "S.tab='ajustes'"),
    ('metas-ahorro-plan', "S.tab='metas';S.metasVista='ahorro';S.planAbierto=true"),
]
EXTRA = json.loads(os.environ.get('CC_EXTRA', '[]'))  # pantallas adicionales [[nombre, js], ...]


async def main():
    import functools, http.server, threading
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=APP)
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PUERTO), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    os.makedirs(os.path.join(OUT, 'texto'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 'img'), exist_ok=True)
    errores = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 430, 'height': 932}, device_scale_factor=1,
                                  timezone_id='America/Bogota', locale='es-CO', service_workers='block',
                                  reduced_motion='reduce')
        init = ("try{localStorage.setItem('bolsillos.conexion',JSON.stringify({u:%s,k:'x'}));"
                "localStorage.setItem('bolsillos.datos',%s);localStorage.setItem('bolsillos.puente','9');"
                "localStorage.setItem('cc.cielo','noche');}catch(e){}") % (json.dumps(URL_PUENTE), json.dumps(json.dumps(D)))
        await ctx.add_init_script(init)

        async def puente(route):
            await route.fulfill(status=200, content_type='application/json',
                                body=json.dumps({'ok': True, 'version': 9, 'datos': D}))
        await ctx.route('https://script.google.com/**', puente)

        async def pagina(route):
            r = await route.fetch()
            t = await r.text()
            ancla = '  iniciar();\n})();'
            if ancla not in t:
                errores.append('PRUEBA: no encontré el ancla para el gancho de pruebas')
            t = t.replace(ancla, '  window.__cc = { S: S, render: render, abrirQA: abrirQA, renderQA: renderQA, guardarQA: guardarQA, pintarMasMenu: pintarMasMenu };\n' + ancla, 1)
            t = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', t)  # el gancho cambia el script: sin CSP aquí
            if os.environ.get('CC_IPHONE'):  # iPhone 14 Pro Max: Dynamic Island arriba (59 px) y rayita de inicio abajo (34 px)
                t = re.sub(r'env\(safe-area-inset-top(, ?0px)?\)', '59px', t)
                t = re.sub(r'env\(safe-area-inset-bottom(, ?0px)?\)', '34px', t)
                t = t.replace('</body>', '<div style="position:fixed;left:0;right:0;top:0;height:54px;z-index:9999;pointer-events:none;font:600 17px -apple-system,Manrope,sans-serif;color:#fff"><span style="position:absolute;left:44px;top:17px">9:41</span><span style="position:absolute;left:50%;top:11px;width:126px;height:37px;margin-left:-63px;border-radius:20px;background:#000"></span><span style="position:absolute;right:30px;top:19px;width:27px;height:13px;border:1.5px solid rgba(255,255,255,.5);border-radius:4px"><i style="position:absolute;inset:1.5px;right:5px;background:#fff;border-radius:2px"></i></span></div><div style="position:fixed;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#fff;z-index:9999;pointer-events:none"></div></body>', 1)
            await route.fulfill(response=r, body=t, headers={**r.headers, 'content-type': 'text/html; charset=utf-8'})
        await ctx.route(lambda u: 'prueba=1' in u, pagina)

        # 1) La página tal cual se publica, con su CSP: debe abrir sin que el navegador bloquee nada.
        p0 = await ctx.new_page()
        csp = []
        p0.on('console', lambda m: csp.append(m.text) if 'Content Security Policy' in m.text or 'Refused' in m.text else None)
        await p0.clock.set_fixed_time(HORA)
        await p0.goto('http://127.0.0.1:%d/index.html' % PUERTO)
        await p0.wait_for_timeout(1500)
        visible = await p0.evaluate("!document.getElementById('pantallaApp').hidden")
        if csp or not visible:
            errores.append('CSP/arranque: ' + ('; '.join(csp[:3]) if csp else 'la app no abrió'))
        await p0.close()
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errores.append('console: ' + m.text) if m.type == 'error' else None)
        await pg.clock.set_fixed_time(HORA)
        await pg.goto('http://127.0.0.1:%d/index.html?prueba=1' % PUERTO)
        await pg.wait_for_function('window.__cc && window.__cc.S.cargado', timeout=15000)
        await pg.wait_for_timeout(800)
        for nombre, js in PANTALLAS + [tuple(x) for x in EXTRA]:
            try:
                await pg.evaluate('(()=>{var S=window.__cc.S,F=window.__cc;' + js + ';window.__cc.render();window.scrollTo(0,0);})()')
                await pg.wait_for_timeout(250)
                txt = await pg.evaluate("(()=>{var a=document.getElementById('pantallaApp');return a?a.innerText:document.body.innerText})()")
                open(os.path.join(OUT, 'texto', nombre + '.txt'), 'w').write(txt)
                if FOTOS:
                    await pg.screenshot(path=os.path.join(OUT, 'img', nombre + '.png'), full_page=not os.environ.get('CC_PANTALLA'))
            except Exception as e:  # una pantalla que falla queda anotada, no detiene las demás
                errores.append('%s: %s' % (nombre, e))
        await b.close()
    srv.shutdown()
    open(os.path.join(OUT, 'errores.txt'), 'w').write('\n'.join(errores))
    print('pantallas:', len(PANTALLAS) + len(EXTRA), '· errores:', len(errores))
    for e in errores[:8]:
        print('  ', e[:200])

asyncio.run(main())
