"""Evalúa una expresión dentro de la app (para revisar cálculos con datos reales).

Uso: python3 herramientas/evaluar.py <carpeta_app> <datos.json> "<expresión JS>"
Dentro de la expresión, las funciones internas se usan como F.nombre(...) y el estado como S.
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

APP, DATOS, EXPR = sys.argv[1], sys.argv[2], sys.argv[3]
HORA = os.environ.get('CC_HORA', '2026-12-01T10:00:00-05:00')
D = json.load(open(DATOS))


async def main():
    import functools, http.server, threading

    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), functools.partial(H, directory=APP))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    nombres = sorted(set(re.findall(r'\bF\.([A-Za-z_]\w*)', EXPR)))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(timezone_id='America/Bogota', locale='es-CO', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('bolsillos.conexion',JSON.stringify({u:'https://script.google.com/macros/s/PRUEBA/exec',k:'x'}));localStorage.setItem('bolsillos.datos',%s);localStorage.setItem('bolsillos.puente','9');" % json.dumps(json.dumps(D)))
        await ctx.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'version': 9, 'datos': D})))

        async def pagina(route):
            r = await route.fetch(); t = await r.text()
            gancho = 'window.__F = {' + ','.join('%s: %s' % (n, n) for n in nombres) + '}; window.__S = S;\n'
            t = t.replace('  iniciar();\n})();', '  ' + gancho + '  iniciar();\n})();', 1)
            t = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', t)
            await route.fulfill(response=r, body=t, headers={**r.headers, 'content-type': 'text/html; charset=utf-8'})
        await ctx.route('**/index.html', pagina)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.set_fixed_time(HORA)
        await pg.goto('http://127.0.0.1:8767/index.html')
        await pg.wait_for_function('window.__S && window.__S.cargado', timeout=15000)
        r = await pg.evaluate('(()=>{var F=window.__F,S=window.__S;MEMO_RESET=1;return JSON.stringify(' + EXPR + ',null,1)})()')
        print(r)
        if errs:
            print('errores:', errs[:3])
        await b.close()
    srv.shutdown()

asyncio.run(main())
