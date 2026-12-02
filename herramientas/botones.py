"""Toca cada botón visible de cada pantalla, uno por uno y desde cero, y avisa cuál no hace nada o da error.

Uso:  python3 herramientas/botones.py <carpeta_app> <datos.json> <salida.txt>

Para cada pantalla (y su versión con todo abierto): carga la app con los datos de prueba (sin tocar la hoja),
cuenta los botones visibles y, por cada uno, vuelve a cargar, lo toca y compara la página antes y después.
Un botón "no hizo nada" si la página quedó igual y no abrió nada; esos se revisan a mano (algunos son normales,
como tocar la pestaña en la que ya está). Los datos reales NO van al repositorio.
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

APP, DATOS, SAL = sys.argv[1], sys.argv[2], sys.argv[3]
HORA = os.environ.get('CC_HORA', '2026-12-02T13:30:00-05:00')
PUERTO = int(os.environ.get('CC_PUERTO', '8777'))
D = json.load(open(DATOS))
URL_PUENTE = 'https://script.google.com/macros/s/PRUEBA/exec'
CONTEXTOS = [
    ('Hoy', "S.tab='hoy'"),
    ('Plata', "S.tab='plata';S.ctaVer=null"),
    ('Plata (todo abierto)', "S.tab='plata';S.ctaVer='banco';['susGen','plDeben','plIng','odPagadas'].forEach(function(k){S.abiertos[k]=true});S.deudas.forEach(function(d){S.abiertos['od-'+d.id]=true})"),
    ('Repartir el pago', "S.tab='pago'"),
    ('Metas', "S.tab='metas';S.planAbierto=false;S.cajAbierta=false"),
    ('Metas (todo abierto)', "S.tab='metas';S.planAbierto=true;S.cajAbierta=true;['mResp','mCamino','mFechas','mAgregar','mDeseos','mAnuales','sdFin'].forEach(function(k){S.abiertos[k]=true});((S.plan&&S.plan.planes)||[]).forEach(function(p){S.abiertos['sim-'+p.id]=true})"),
    ('Mes', "S.tab='mes';S.mesVista='resumen'"),
    ('Mes (todo abierto)', "S.tab='mes';S.mesVista='resumen';S.abiertos.mesCats=true"),
    ('Ajustes', "S.tab='ajustes'"),
    # Hojas y formularios: se abren tocando su botón y se prueban los botones de adentro.
    ('Anotar un gasto', "S.tab='hoy'", '[data-qa-abrir]', '#qa'),
    ('Mover plata', "S.tab='plata'", '[data-cc-plata-accion="mover"]', '#ccHoja'),
    ('Repartir (desde Hoy)', "S.tab='hoy'", '[data-cc-mover]', '#ccHoja'),
    ('Me entró', "S.tab='plata'", '[data-cc-plata-accion="ing"]', '#formIngreso'),
    ('Presté', "S.tab='plata'", '[data-cc-plata-accion="pres"]', '#formPrestamo'),
    ('Cómo se arma (tarjeta)', "S.tab='plata'", '[data-tc-ver]', '#ccHoja'),
    ('Historial de la Cajita', "S.tab='metas';S.cajAbierta=true", '[data-caj-hist]', '#ccHoja'),
    ('Agregar a la Cajita', "S.tab='metas';S.cajAbierta=false", '[data-ah-hoja]', '#ccHoja'),
    ('Cuadre', "S.tab='plata'", '[data-abrir-cuadre]', 'body'),
]
SEL = 'button, a[href], summary, [role="button"], [data-ir], [data-ir-hoy], [data-baldosa], [data-cta-ver]'
JS_LISTA = """(raiz => { const sel = %s; const R = document.querySelector(raiz) || document; return [...R.querySelectorAll(sel)].filter(e => {
  if (e.disabled) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
  if (e.parentElement && e.parentElement.closest(sel) && !e.matches('button')) return false;
  const st = getComputedStyle(e); return st.visibility !== 'hidden' && st.pointerEvents !== 'none'; }).map(e => {
  const d = [...e.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + (a.value ? '=' + a.value.slice(0, 24) : ''))[0] || '';
  return (e.innerText || e.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 40) + (d ? '  [' + d + ']' : ''); }); })""" % json.dumps(SEL)
JS_FIRMA = """(() => { const s = document.body.innerHTML + '|' + document.documentElement.getAttribute('data-cielo') + '|' + window.scrollY + '|' + (document.activeElement ? document.activeElement.id : '');
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; })()"""


async def main():
    import functools, http.server, threading
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=APP)
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PUERTO), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out, total, malos = [], 0, 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 430, 'height': 932}, timezone_id='America/Bogota', locale='es-CO',
                                  service_workers='block', reduced_motion='reduce', accept_downloads=True)
        init = ("try{localStorage.clear();localStorage.setItem('bolsillos.conexion',JSON.stringify({u:%s,k:'x'}));"
                "localStorage.setItem('bolsillos.datos',%s);localStorage.setItem('bolsillos.puente','9');"
                "localStorage.setItem('cc.cielo','noche');}catch(e){}") % (json.dumps(URL_PUENTE), json.dumps(json.dumps(D)))
        await ctx.add_init_script(init)

        async def puente(route):
            await route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'version': 9, 'datos': D}))
        await ctx.route('https://script.google.com/**', puente)

        async def pagina(route):
            r = await route.fetch(); t = await r.text()
            t = t.replace('  iniciar();\n})();', '  window.__cc = { S: S, render: render };\n  iniciar();\n})();', 1)
            t = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', t)
            await route.fulfill(response=r, body=t, headers={**r.headers, 'content-type': 'text/html; charset=utf-8'})
        await ctx.route(lambda u: 'prueba=1' in u, pagina)

        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
        await pg.clock.set_fixed_time(HORA)

        async def preparar(js, pre=None):
            await pg.goto('http://127.0.0.1:%d/index.html?prueba=1' % PUERTO)
            await pg.wait_for_function('window.__cc && window.__cc.S.cargado', timeout=15000)
            await pg.evaluate('(()=>{var S=window.__cc.S;' + js + ';window.__cc.render();window.scrollTo(0,0);})()')
            await pg.wait_for_timeout(120)
            if pre:
                ok = await pg.evaluate('(s => { const e = document.querySelector(s); if (e) e.click(); return !!e; })', pre)
                await pg.wait_for_timeout(200)
                return ok
            return True

        for ctxd in CONTEXTOS:
            nombre, js = ctxd[0], ctxd[1]
            pre = ctxd[2] if len(ctxd) > 2 else None
            raiz = ctxd[3] if len(ctxd) > 3 else 'body'
            if not await preparar(js, pre):
                out.append('\n## %s · NO SE PUDO ABRIR (%s)' % (nombre, pre)); malos += 1; continue
            lista = await pg.evaluate(JS_LISTA, raiz)
            out.append('\n## %s · %d botones' % (nombre, len(lista)))
            for i, desc in enumerate(lista):
                total += 1
                await preparar(js, pre)
                errs.clear()
                antes = await pg.evaluate(JS_FIRMA)
                res = ''
                try:
                    hecho = await pg.evaluate("""(([i, raiz]) => { const sel = %s; const R = document.querySelector(raiz) || document; const l = [...R.querySelectorAll(sel)].filter(e => {
                      if (e.disabled) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
                      if (e.parentElement && e.parentElement.closest(sel) && !e.matches('button')) return false;
                      const st = getComputedStyle(e); return st.visibility !== 'hidden' && st.pointerEvents !== 'none'; });
                      const e = l[i]; if (!e) return false; e.click(); return true; })""" % json.dumps(SEL), [i, raiz])
                    await pg.wait_for_timeout(160)
                    despues = await pg.evaluate(JS_FIRMA)
                    res = 'ok' if not hecho else ('responde' if despues != antes else 'NO HIZO NADA')
                    if not hecho: res = 'NO ENCONTRADO'
                except Exception as e:
                    res = 'recargó o navegó (%s)' % str(e)[:60]
                if errs: res += ' · ERROR: ' + errs[0]
                if res != 'responde': malos += 1
                out.append('%-14s %s' % (res if len(res) < 15 else res, desc) if res == 'responde' else '>> %s · %s' % (res, desc))
        await b.close()
    srv.shutdown()
    out.insert(0, 'Botones probados: %d · para revisar: %d' % (total, malos))
    open(SAL, 'w').write('\n'.join(out))
    print(out[0])

asyncio.run(main())
