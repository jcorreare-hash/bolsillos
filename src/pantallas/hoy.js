  /* ===================== v16 · Cielo: Hoy ===================== */
  var VIVOS = { '#2E7A4E': '#3DDC97', '#A8620B': '#FFB547', '#7A4E9A': '#FF8FC7', '#2F6690': '#45D6E8', '#6B5E4B': '#7FA8FF', '#9A6B00': '#D8E1F7',
    '#B23A2E': '#FF6B5B', '#4F7A3A': '#A6E36B', '#B4483A': '#FF7A66', '#5B5F97': '#9FA8FF', '#8A5A2B': '#E0A96D', '#5F6B60': '#B7C2D9', '#D0604F': '#FF6B5B', '#2E9E62': '#3DDC97' };
  function vivo(c) { var k = String(c || '').toUpperCase(); return VIVOS[k] || c || '#B7C2D9'; }
  function cifra(n) { return S.discreto ? '•••••' : Math.round(Math.abs(Number(n) || 0)).toLocaleString('es-CO'); }
  function cielo() { return document.documentElement.getAttribute('data-cielo') || 'noche'; }
  function saludo() {
    var h = new Date().getHours(), c = cielo(), n = (S.plan && S.plan.app && S.plan.app.nombre) || '';
    var s = h < 4 ? 'Buenas noches' : (h < 12 ? 'Buenos días' : (c === 'noche' || h >= 19 ? 'Buenas noches' : 'Buenas tardes'));
    return s + (n ? ', ' + n : '');
  }
  function icoC(ico, color, s) { return '<span class="cc-ic" style="--c:' + esc(vivo(color)) + '">' + svg(ico, s || 19) + '</span>'; }
  function estadoRitmo(b, p) {
    var t = hoy(), N = diasEntre(p.desde, p.fin) + 1, k = Math.min(N, diasEntre(p.desde, t) + 1);
    var dl = 'hasta el ' + parseF(p.fin).getDate(), rest = Math.max(1, diasEntre(t, p.fin));
    if (b.queda < 0) return { cls: 'warn', txt: 'Usó ' + fmt(-b.queda) + ' de más · se cubre con ' + nombrePR() };
    if (b.pres <= 0) return null;
    var r = b.usado / Math.max(1, b.pres * k / N);
    return r <= 0.85 ? { cls: '', txt: 'Va bien' } : (r <= 1.1 ? { cls: '', txt: 'Va al ritmo' } : { cls: 'warn', txt: 'Va rápido · ' + fmt(Math.floor(b.queda / rest)) + ' por día ' + dl });
  }
  /* Lo que quedaba de la plata del día al final de cada día de la quincena (para la marea). */
  function quedaPorDia(p, b) {
    var t = hoy(), out = [], mem = (S.cats || []).filter(enBolsa);
    for (var d = p.desde, i = 0; d <= p.fin && d <= t && i < 40; d = addDias(d, 1), i++) {
      var u = usoEntre(p.desde, d), h = 0;
      Object.keys(u.caja).forEach(function (k) { if (!catPorId(k)) h += u.caja[k]; });
      out.push(b.pres - sum(mem, function (c) { return u.caja[c.id] || 0; }) - h);
    }
    return out;
  }
  /* La marea: la línea punteada es cómo debería bajar la plata del día; la sólida, cómo ha bajado; el sol, hoy. */
  function mareaSVG(p, b) {
    var N = diasEntre(p.desde, p.fin) + 1, W = 360, H = 150, x0 = 10, x1 = W - 10, yt = 14, yb = 112, t = hoy();
    var real = quedaPorDia(p, b), k = real.length, pres = Math.max(1, b.pres);
    var max = Math.max(pres, Math.max.apply(null, real.concat([0]))), min = Math.min(0, Math.min.apply(null, real.concat([0])));
    var X = function (i) { return x0 + i / N * (x1 - x0); }, Y = function (v) { return yt + (max - v) / ((max - min) || 1) * (yb - yt); };
    var ideal = 'M' + X(0) + ' ' + Y(pres) + ' L' + X(N) + ' ' + Y(0);
    var pts = [[X(0), Y(b.pres)]].concat(real.map(function (v, i) { return [X(i + 1), Y(v)]; }));
    var linea = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    var hx = pts[pts.length - 1][0], hy = pts[pts.length - 1][1];
    var ev = '';
    proximos().filter(function (x) { return x.ir === 'deudas' && /^Vence /.test(x.txt || '') && !x.ok; }).concat(eventosQuincena(p)).filter(function (x, i, a) { return x.monto && x.f >= p.desde && x.f <= p.fin && a.findIndex(function (y) { return y.f === x.f; }) === i; }).slice(0, 3).forEach(function (x, i) {
      var ix = X(diasEntre(p.desde, x.f) + 0.5), nm = String(x.txt || '').replace(/^Vence /, '');
      nm = nm.replace(/^(la|el) /, ''); nm = nm.charAt(0).toUpperCase() + nm.slice(1); if (nm.length > 14) nm = nm.slice(0, 13) + '…';
      ev += '<circle cx="' + ix.toFixed(1) + '" cy="' + yb + '" r="4.5" style="fill:' + (x.ok ? 'var(--ok)' : 'var(--coral)') + '"/>' +
        '<text x="' + ix.toFixed(1) + '" y="' + (yb - 9 - (i % 2) * 12) + '" text-anchor="middle" style="font:800 10.5px var(--font-body);fill:' + (x.ok ? 'var(--ok)' : 'var(--coral)') + '">' + esc(nm) + '</text>';
    });
    var ax = function (i, txt, a) { return '<text x="' + X(i).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="' + a + '" style="font:700 11px var(--font-body);fill:var(--muted)">' + esc(txt) + '</text>'; };
    var hoyI = Math.min(N, diasEntre(p.desde, t) + 1);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cómo va bajando su plata del día en la quincena">' +
      '<defs><linearGradient id="ccMa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="e-stop-color-var-graf-var-sol-stop-opacity-p3"/><stop offset="1" class="e-stop-color-var-graf-var-sol-stop-opacity-0"/></linearGradient></defs>' +
      '<path d="' + ideal + ' L' + X(N) + ' ' + (yb + 4) + ' L' + X(0) + ' ' + (yb + 4) + ' Z" fill="url(#ccMa)"/>' +
      '<path d="' + ideal + '" fill="none" style="stroke:var(--graf, var(--sol))" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round" opacity=".85"/>' +
      '<line x1="' + X(0) + '" y1="' + (yb + 4) + '" x2="' + X(N) + '" y2="' + (yb + 4) + '" style="stroke:var(--line)" stroke-width="1.5"/>' +
      (k ? '<path d="' + linea + '" fill="none" style="stroke:var(--ink)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>' : '') +
      ev +
      '<line class="cc-guia" x1="0" y1="' + yt + '" x2="0" y2="' + (yb + 4) + '" style="stroke:var(--ink);opacity:0" stroke-width="1"/>' +
      '<circle class="cc-guia-p e-fill-var-ink-opacity-0" cx="0" cy="0" r="5" />' +
      (k ? '<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="11" style="fill:var(--graf, var(--sol));opacity:.25"/><circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="6" style="fill:var(--graf, var(--sol))"/>' : '') +
      ax(0, fCorta(p.desde), 'start') + (hoyI > 2 && hoyI < N - 2 ? ax(hoyI, 'Hoy', 'middle') : '') + ax(N, fCorta(p.fin), 'end') + '</svg>';
  }
  /* Pagos de la quincena con fecha (fijos de deudas): se marcan en la marea. */
  function eventosQuincena(p) {
    var out = [];
    paraPagarFijos().forEach(function (x) { if (x.vence >= p.desde && x.vence <= p.fin) out.push({ f: x.vence, txt: x.nombre, monto: x.monto }); });
    return out;
  }
  function mareaTexto(p, b, i) {
    var N = diasEntre(p.desde, p.fin) + 1, real = quedaPorDia(p, b), f = addDias(p.desde, i), ideal = b.pres * (N - i - 1) / N;
    var dia = DIAS[parseF(f).getDay()].slice(0, 3) + ' ' + fCorta(f);
    if (i < real.length) return dia + ' · le quedaban <b>' + fmt(real[i]) + '</b> · lo parejo era ' + fmt(ideal);
    return dia + ' · si va parejo le quedan <b>' + fmt(ideal) + '</b>';
  }
  function heroHoy(b, p, actual, futuro) {
    var t = hoy(), N = diasEntre(p.desde, p.fin) + 1, rest = Math.max(1, diasEntre(t, p.fin) + 1), sig = perSig(p).inicio;
    var cats = S.cats || [], queda = b.queda, h = '';
    if (!cats.length) return '<p class="cc-k">Sin categorías</p><p class="cc-big num"><small>$</small>0</p><div class="cc-pie"><span>Créelas en Ajustes › Mi plan</span></div>';
    if (actual) {
      var er = estadoRitmo(b, p);
      h += '<p class="cc-k">' + esc(nombreBolsa()) + '<span>· hasta el ' + parseF(sig).getDate() + '</span></p>' +
        '<button type="button" class="cc-big' + (queda < 0 ? ' neg' : '') + '" data-dd="1" aria-label="Ver su plata hoy">' + (queda < 0 ? '−' : '') + '<small>$</small>' + cifra(queda) + '</button>' +
        '<div class="cc-pie"><span>Hoy puede gastar <b>' + fmt(Math.max(0, queda) / rest) + '</b></span>' + (er ? '<span class="cc-estado ' + er.cls + '"><i></i>' + er.txt + '</span>' : '') + '</div>';
      var gus = (S.cats || []).filter(function (c) { return grupoDe({ c: c }) === 'gustos' && activo(c); })[0];
      if (gus) { var gv = saldoApartado(gus); h += '<button type="button" class="cc-gus" data-baldosa="' + esc(gus.id) + '">' + icoC(estiloCat(gus).i, estiloCat(gus).c) + '<span class="t"><small>Para mis gustos</small><b>' + fmt(gv) + '</b></span><span class="s">' + (deseoDeCat(gus.id) ? esc('Próximo: ' + lineaDeseo(gus, gv)) : (gus.tope ? 'Se acumula hasta ' + fmt(gus.tope) : '')) + '</span></button>'; }
      var sh = saldoHoy(), nb = banco() || 'Banco', sc = saldoCajita();
      var cel = [['banco', nb, sh.disponible, '#FDDA24', 'data-dd-donde="1"'], sh.aps.length ? ['plata', 'Bolsillos', sh.bolsillos, '#45D6E8', 'data-dd-donde="1"'] : null,
        ['billete', 'Efectivo', sh.efectivo, '#A6E36B', 'data-dd-donde="1"'], ['cajita', nombreAhorro(), sc + saldoNuExtra(), MORADO, 'data-ir="metas"']].filter(Boolean);
      if (false) h += '<div class="cc-saldos">' + cel.map(function (c) { return '<button type="button" class="cc-sd" ' + c[4] + '>' + icoC(c[0], c[3], 16) + '<span class="t"><small>' + esc(c[1]) + '</small><b>' + fmt(c[2]) + '</b></span></button>'; }).join('') + '</div>';
      if (b.pres > 0) h += '<div class="cc-marea" data-marea="' + esc(p.inicio) + '">' + mareaSVG(p, b) + '<p class="ayuda">La línea es cómo debería bajar su plata del día. Deslice el dedo para ver cada día.</p></div>';
      return h;
    }
    if (futuro) return '<p class="cc-k">' + esc(nombreBolsa()) + ' de la quincena</p><p class="cc-big num"><small>$</small>' + cifra(b.pres) + '</p><div class="cc-pie"><span>Empieza el ' + fCorta(p.inicio) + '</span></div>';
    return '<p class="cc-k">' + (queda >= 0 ? 'Le sobró en esa quincena' : 'Usó de más en esa quincena') + '</p><p class="cc-big num' + (queda < 0 ? ' neg' : '') + '"><small>$</small>' + cifra(queda) + '</p><div class="cc-pie"><span>Gastó ' + fmt(b.usado) + ' de ' + fmt(b.pres) + '</span></div>';
  }
  /* La marea responde al dedo: muestra cada día sin volver a pintar la pantalla. */
  function mareaToque(e) {
    var m = e.target.closest && e.target.closest('.cc-marea'); if (!m) return;
    var p = periodoDeClave(m.getAttribute('data-marea')), b = bolsaDia(p), svgEl = m.querySelector('svg'), r = svgEl.getBoundingClientRect();
    var N = diasEntre(p.desde, p.fin) + 1, cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left, fx = cx / r.width * 360;
    var i = Math.max(0, Math.min(N - 1, Math.floor((fx - 10) / 340 * N)));
    var gx = 10 + (i + 1) / N * 340, g = m.querySelector('.cc-guia');
    if (g) { g.setAttribute('x1', gx); g.setAttribute('x2', gx); g.style.opacity = '.35'; }
    var ay = m.querySelector('.ayuda'); if (ay) ay.innerHTML = mareaTexto(p, b, i);
  }
  document.addEventListener('pointerdown', mareaToque);
  document.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') mareaToque(e); });

  /* "Su plata, por dentro" ahora vive en una hoja: Para qué es (con su barra de colores) y Dónde está (como el banco). */
  function hojaDia(b, p) {
    var t = hoy(), N = diasEntre(p.desde, p.fin) + 1, k = Math.max(1, Math.min(N, diasEntre(p.desde, t) + 1)), rest = Math.max(1, N - k + 1);
    var q = Math.max(0, b.queda), porDia = q / rest, sh = saldoHoy(), nb = banco() || 'el banco', vista = S.ddVista === 'donde' ? 'donde' : 'para';
    var h = '<div class="asa"></div><div class="h1">Su plata hoy<button type="button" class="cc-cerrar" data-dd="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<button type="button" class="cc-tot" data-dd="1" aria-label="Cerrar su plata hoy"><small>$</small>' + cifra(sh.total) + '</button><p class="cc-sub">' + esc(banco() || 'Banco') + ' + Efectivo · ' + esc(nombreAhorro()) + ' va aparte</p>';
    var uc = ultimoCuadreDoc();
    if (uc && uc.fecha === t) h += '<div class="cc-cuad ok">' + icoC('check', '#3DDC97') + '<span class="t">Cuadra con el banco · hoy<small>Diferencia de ' + fmt(Math.abs(Number(uc.diferencia) || 0)) + '</small></span></div>';
    else h += '<div class="cc-cuad">' + icoC('cuadre', '#FFC84A') + '<span class="t">' + (uc ? 'Último cuadre: ' + (diasEntre(uc.fecha, t) === 1 ? 'ayer' : fCorta(uc.fecha)) : 'Todavía no ha cuadrado') +
      '<small>' + (uc ? 'Hace ' + diasEntre(uc.fecha, t) + (diasEntre(uc.fecha, t) === 1 ? ' día' : ' días') + ' · le dio ' + fmt(Math.abs(Number(uc.diferencia) || 0)) + ' de diferencia' : 'Compare con lo que dice el banco') + '</small></span><button type="button" class="cc-btn" data-abrir-cuadre="1">Cuadrar</button></div>';
    h += '<div class="cc-seg2" role="group" aria-label="Cómo verla"><button type="button" data-dd-vista="para" aria-pressed="' + (vista === 'para') + '">Para qué es</button><button type="button" data-dd-vista="donde" aria-pressed="' + (vista === 'donde') + '">Dónde está</button></div>';
    if (vista === 'para') {
      var partes = partesPlata(b, p, sh).map(function (x, i) { x.c = i === 0 ? '#FFC84A' : vivo(x.c); return x; }), pos = partes.filter(function (x) { return x.v > 0; });
      if (pos.length) h += '<div class="cc-stack">' + pos.map(function (x) { return '<i style="background:' + x.c + ';flex:' + Math.round(x.v) + '"></i>'; }).join('') + '</div>';
      h += '<div class="cc-filas">' + partes.map(function (x) { return '<div class="cc-fl"><span class="pt" style="background:' + x.c + '"></span><span class="t">' + esc(x.n) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span><span class="v' + (x.v < 0 ? ' neg' : '') + '">' + (x.v < 0 ? '− ' : '') + fmt(Math.abs(x.v)) + '</span></div>'; }).join('') + '</div>';
      var tq = quedaDia(p).tarj;
      h += '<p class="cc-h3">El ritmo de la quincena</p><div class="cc-trio">' +
        '<div><span class="k">Por día</span><span class="v">' + fmt(porDia) + '</span><small>' + rest + (rest === 1 ? ' día' : ' días') + ' con hoy</small></div>' +
        '<div><span class="k">' + (rest >= 7 ? 'Por semana' : 'Hasta el pago') + '</span><span class="v">' + fmt(rest >= 7 ? porDia * 7 : q) + '</span><small>' + (rest >= 7 ? 'si sigue parejo' : 'lo que queda') + '</small></div>' +
        '<div><span class="k">Lleva por día</span><span class="v">' + fmt(b.gastado / k) + '</span><small>día ' + k + ' de ' + N + '</small></div></div>' +
        (b.partes.length ? '<div class="cc-partes">' + b.partes.map(function (x) { return '<span>' + esc(x.c.nombre) + ' <b>' + fmt(x.g) + '</b></span>'; }).join('') + '</div>' : '') +
        (tq > 0 ? '<p class="cc-nota">Con tarjeta: ' + fmt(tq) + (v15() ? ' · ya apartado para pagarla' : ' · ' + esc(destinoTarjeta(quedaDia(p).uso.porTarjeta))) + '</p>' : '');
      var deben = totalMeDeben(), reemb = v15() ? 0 : sum(reembolsosPendientes(), function (g) { return g.monto; });
      if (deben || reemb) h += '<p class="cc-nota">Le deben ' + fmt(deben + reemb) + ': ya salió, vuelve cuando le paguen.</p>';
    } else {
      h += '<div class="cc-cta"><div class="c1">' + icoC('banco', '#FDDA24') + '<span class="t">Disponible ' + esc(nb) + '<small>Lo que ve en la app del banco</small></span><span class="v">' + fmt(sh.disponible) + '</span></div>';
      if (sh.dentro.length) h += '<div class="s3 tit"><span>De eso es de</span><b>' + fmt(sh.enDisp) + '</b></div>' + sh.dentro.map(function (c) { return '<div class="s3"><span>' + esc(c.nombre) + '</span><b>' + fmt(saldoApartado(c)) + '</b></div>'; }).join('');
      if (sh.aps.length) {
        h += '<div class="s3 tit"><span>Bolsillos</span><b>' + fmt(sh.bolsillos) + '</b></div>' +
          sh.aps.map(function (c) { var v = saldoApartado(c); return '<div class="s3"><span>' + esc(c.nombre) + (v < 0 && tipoDe(c) === 'fondo' ? ' · le deben' : '') + '</span><b>' + fmt(v) + '</b></div>'; }).join('');
      }
      h += '<div class="tot3"><span>Todo en ' + esc(nb) + '</span><b>' + fmt(sh.banco) + '</b></div></div>';
      h += '<div class="cc-cta"><div class="c1 e-border-bottom-0" >' + icoC('billete', '#A6E36B') + '<span class="t">Efectivo<small>' + (sh.contado ? 'En la billetera' : 'Aún no lo ha contado') + '</small></span><span class="v">' + fmt(sh.efectivo) + '</span></div>' +
        (S.cajeroAbierto ? formCajero() : '<div class="ln"><button type="button" data-cajero="retiro">Saqué del cajero</button><button type="button" data-cajero="corregir">Corregir el efectivo</button></div>') + '</div>';
      if (sh.falta) h += '<p class="cc-nota">Anotó ' + fmt(sh.falta) + ' en efectivo de más. Si sacó del cajero, regístrelo.</p>';
      h += '<div class="cc-suma"><span>' + esc(banco() || 'Banco') + ' + Efectivo</span><span><b>' + fmt(sh.total) + '</b><em>✓</em></span></div>';
    }
    return h;
  }
  /* Hojas: la de "Su plata hoy" (S.abiertos.dd) y las de v16 (S.hoja: mover, cuadre). Se pintan sobre la pantalla. */
  function hojaActual() { if (S.abiertos.dd && S.tab === 'hoy' && S.per.inicio === periodoDe(hoy()).inicio) return 'dd'; return S.hoja || ''; }
  function renderHoja() {
    var h = hojaActual(), el = $('ccHoja'), f = $('ccHojaFondo');
    if (!el) return;
    if (!h) { el.hidden = true; f.hidden = true; document.body.classList.remove('cc-hoja-abierta'); return; }
    var html = '';
    if (h === 'dd') { var p = S.per; html = hojaDia(bolsaDia(p), p); }
    else if (h === 'mover') html = hojaMover();
    else if (h === 'cuadre') html = hojaCuadre();
    else if (h.indexOf('tc:') === 0) html = hojaTarjeta(h.slice(3));
    else html = hojaExtra(h);
    // Los clics de cada pestaña se atienden dentro de su sección: la hoja vive en la pestaña abierta.
    var host = $('tab-' + S.tab) || document.body;
    if (el.parentNode !== host) { host.appendChild(f); host.appendChild(el); }
    var nuevo = el.hidden;
    el.hidden = false; f.hidden = false; document.body.classList.add('cc-hoja-abierta');
    setHTML(el, html);
    if (nuevo) el.scrollTop = 0;
  }
  function cerrarHoja() { S.abiertos.dd = false; S.hoja = null; S.cajeroAbierto = null; renderHoja(); }
  /* "Su plata": la lista con íconos (lo que antes eran baldosas) y Por repartir con su botón. */
  function filaPlata(x, attr) {
    var e = estiloCat(x.c), c = vivo(e.c), pct = x.pct == null ? null : Math.max(0, Math.min(100, Math.round(x.pct * 100)));
    return '<button type="button" class="cc-it" style="--c:' + esc(c) + '" ' + attr + ' aria-label="' + esc(x.nombre || x.c.nombre) + ', ' + fmt(x.val) + '">' + icoC(x.ico || e.i, c) +
      '<span class="t"><b>' + esc(x.nombre || x.c.nombre) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + (pct != null ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : '') + '</span>' +
      '<span class="v' + (x.val < 0 ? ' neg' : '') + '">' + fmt(x.val) + '</span></button>';
  }
  /* El logo de Las dos C con los colores del cielo de ese momento (pantalla de Face ID y cubierta de privacidad). */
  function logoCielo(c) {
    var P = { noche: ['#1E428C', '#060C1C', '#FFC84A', '#EEF3FF'], madrugada: ['#3A5BA8', '#0A1636', '#FFC84A', '#F6E9F2'], dia: ['#8EC3F7', '#2F6BEA', '#FFC84A', '#FFFFFF'],
      sol: ['#8BBCF2', '#FFC98A', '#FFB547', '#13203D'], atardecer: ['#A84E72', '#1C1A4E', '#FFB25C', '#FBE9F2'] }[c || cielo()] || ['#1E428C', '#060C1C', '#FFC84A', '#EEF3FF'];
    return '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="lgC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + P[0] + '"/><stop offset="1" stop-color="' + P[1] + '"/></linearGradient></defs>' +
      '<rect width="100" height="100" fill="url(#lgC)"/><path d="M50 31 A 21 21 0 1 0 50 69" fill="none" stroke="' + P[2] + '" stroke-width="10" stroke-linecap="round"/><path d="M76 31 A 21 21 0 1 0 76 69" fill="none" stroke="' + P[3] + '" stroke-width="10" stroke-linecap="round"/></svg>';
  }

  /* v16: "Su plata" en lista: Por repartir arriba con su botón, cada bolsa con su ícono, lo que le queda y su barra;
     al final, la Cajita. Tocar una fila hace lo mismo que la baldosa de antes (anotar ahí o ver sus opciones). */
  function subPlata(x, p) {
    var c = x.c || {}, m = Number((c.meta || {}).monto) || 0;
    if (x.billetera) return 'En la billetera';
    var dw = c.id ? lineaDeseo(c, x.val) : ''; if (dw) return 'Próximo: ' + dw;
    if (x.nombre === 'Para pagar') { var pf = v15() ? paraPagarFijos() : [], tj = v15() ? tarjetasPP().filter(function (y) { return y.apartado > 0; }) : []; return pf.map(function (y) { return y.nombre; }).concat(tj.map(function (y) { return corto(y.d).replace(/^(la|el) /, ''); })).join(' · ') || 'Apartado para pagar'; }
    if (x.total != null) return 'De ' + fmt(x.total) + ' esta quincena';
    if (m) return 'Meta ' + fmt(m) + (c.meta && c.meta.nota ? ' · ' + c.meta.nota : '');
    if (esApartado(c)) return sobreDisp(c) ? '' : 'Bolsillo ' + (banco() || 'del banco');
    return '';
  }
  function renderSuPlata(p, q) {
    var l = baldosas(p, q), pa = catPorAsignar(), rep = '', html = '';
    var grupos = {};
    l.forEach(function (x) {
      if (pa && x.c && x.c.id === pa.id) {
        rep = '<div class="cc-rep">' + icoC('asignar', '#D8E1F7') + '<span class="t"><small>' + esc(pa.nombre) + '</small><b class="' + (x.val < 0 ? 'neg' : '') + '">' + fmt(x.val) + '</b></span>' +
          '<button type="button" class="cc-btn" data-cc-mover="bol:' + esc(pa.id) + '">Repartir</button></div>';
        return;
      }
      if (x.billetera) return; // el efectivo es una cuenta (dónde está), no un para qué
      x.sub = subPlata(x, p);
      if (x.nombre === 'Para pagar') x.sub = (x.sub ? x.sub + ' · ' : '') + 'cubierto';
      var g = grupoDe(x); (grupos[g] = grupos[g] || []).push(x);
    });
    var bd = bolsaDia(p), cp = catPrincipal();
    if (cp) (grupos.dia = grupos.dia || []).unshift({ c: cp, val: bd.queda, total: bd.pres, pct: bd.pres > 0 ? Math.max(0, bd.queda) / bd.pres : null, sub: 'Hasta el ' + parseF(p.fin).getDate(), attr: 'data-baldosa="' + esc(cp.id) + '"' });
    var sc = saldoCajita(), mc = metaColchon();
    var caj = '<button type="button" class="cc-caj" data-ir="metas">' + icoC('cajita', MORADO) + '<span class="t"><b>' + esc(nombreAhorro()) + '</b><small>' + (function () { var cu = huecoCubierto(); return cu && sc >= cu.monto ? txtCubierto(cu, sc) + ' · respaldo ' + fmt(sc - cu.monto) : 'Fondo de ahorro · meta ' + fmt(mc); })() + '</small></span><span class="v">' + fmt(sc) + '</span></button>';
    cajitasExtra().forEach(function (cj) { var v = saldoCaj('caj:' + cj.id), mt = Number(cj.meta) || 0; caj += '<button type="button" class="cc-caj' + (esNuTipo(cj) ? '' : ' fuera') + '" data-ir="metas" style="--tono:' + esc(colorTipo(cj.tipo || 'cajita')) + '">' + icoTipo(cj.tipo) + '<span class="t"><b>' + esc(cj.nombre) + '</b><small>' + esc(subTipo(cj)) + '</small></span><span class="v">' + fmt(v) + '</span></button>'; });
    /* v17.1 · Los grupos como una lista agrupada de iPhone: una fila por grupo con su total y lo que tiene adentro en una
       línea; arriba, una barra con cuánto pesa cada grupo. Un toque abre el grupo (o anota, si es de una sola bolsa). */
    var COL = { pagar: '#FF7A66', ahorro: '#9B4DFF', guardado: '#45D6E8', gustos: '#FF8FC7', dia: '#3DDC97' };
    var ICO = { pagar: 'tarjeta', ahorro: 'cajita', guardado: 'archivo', gustos: 'control', dia: 'billete' };
    var tot = {}, filas = [];
    GRUPOS.forEach(function (gr) {
      var g = gr[0], it = grupos[g] || [];
      var items = g === 'ahorro' ? [{ n: nombreAhorro(), v: sc }].concat(cajitasExtra().map(function (cj) { return { n: cj.nombre, v: saldoCaj('caj:' + cj.id) }; })) : it.map(function (x) { return { n: x.c && x.c.nombre || x.nombre, v: x.val }; });
      if (!items.length) return;
      var t = sum(items, function (x) { return x.v; }); tot[g] = Math.max(0, t);
      var uno = g !== 'ahorro' && it.length === 1, abierto = !uno && !!(S.grpAbierto || {})[g];
      var resumen = uno ? (g === 'dia' ? 'Hasta el ' + parseF(p.fin).getDate() : (it[0].sub || gr[2])) : items.map(function (x) { return x.n; }).join(' · ');
      var attr = uno ? (it[0].attr || 'data-baldosa="' + esc(it[0].c.id) + '"') : 'data-grp="' + g + '"';
      var f = '<button type="button" class="gr-fila' + (abierto ? ' abierta' : '') + '" ' + attr + '>' + icoC(ICO[g], COL[g], 18) + '<span class="t"><b>' + gr[1] + '</b><small>' + esc(resumen) + '</small></span><span class="v">' + fmt(t) + '</span><span class="ch">' + (uno ? '›' : (abierto ? '⌃' : '⌄')) + '</span></button>';
      if (abierto) f += '<div class="gr-dentro">' + (g === 'ahorro' ? caj : it.map(function (x) { return filaPlata(x, x.attr || 'data-baldosa="' + esc(x.c.id) + '"'); }).join('')) + '</div>';
      filas.push(f);
    });
    html += '<div class="gr-lista">' + filas.join('') + '</div>';
    if (grupos.trabajo) html += '<div class="gr-lista fuera">' + grupos.trabajo.map(function (x) { return filaPlata(x, x.attr || 'data-baldosa="' + esc(x.c.id) + '"'); }).join('') + '</div>';
    caj = '';
    setHTML($('plataCab'), rep + '<div class="cc-sec" style="margin-top:' + (rep ? '18px' : '4px') + '"><h2>Su plata, para qué es</h2><span>Toque una para anotar ahí</span></div>');
    setHTML($('mosaico'), html);
    var mz = $('mosaico'), cx = $('ccCajitas');
    if (!cx) { cx = document.createElement('div'); cx.id = 'ccCajitas'; mz.parentNode.insertBefore(cx, mz.nextSibling); }
    setHTML(cx, caj);
  }
  function hojaCuadre() { return '<div class="asa"></div>'; }
