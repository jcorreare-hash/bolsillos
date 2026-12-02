  /* ---------- Render ---------- */
  function render() {
    if (!CONN || !D) return;
    MEMO = {};
    if (esHojaNueva()) { mostrarInicio(); return; }
    if (!$('pantallaInicio').hidden) { $('pantallaInicio').hidden = true; $('pantallaApp').hidden = false; $('tabbar').hidden = false; }
    TABS.forEach(function (t) {
      $('tab-' + t).hidden = t !== S.tab;
      var b = document.querySelector('[data-tab="' + t + '"]');
      if (b) { if (t === S.tab || (t === 'plata' && S.tab === 'pago')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
    });
    $('perNav').hidden = S.tab === 'metas' || S.tab === 'ajustes';
    $('btnAjustes').setAttribute('aria-pressed', String(S.tab === 'ajustes'));
    $('perLabel').textContent = S.tab === 'mes' ? mesLabel(S.mes) : perLabel(S.per);
    var tit = { metas: 'Metas', ajustes: '', pago: 'Repartir el pago' }[S.tab], mh = document.querySelector('#pantallaApp .top .marca');
    document.querySelector('#pantallaApp .top').classList.toggle('titulo', tit != null);
    if (mh) { if (S.tab === 'ajustes') mh.innerHTML = '<button type="button" class="aj-salir" data-aj-salir="1" aria-label="Volver">‹</button>Ajustes'; else mh.textContent = tit != null ? tit : saludo(); }
    // v17.1 · Ajustes no es una pestaña: se abre encima, sin la barra de abajo, y se cierra con ‹ o la rueda.
    $('tabbar').hidden = S.tab === 'ajustes';
    indexarFechas(); calcFrecuentes();
    if (S.tab === 'hoy') renderHoy();
    else if (S.tab === 'plata') renderPlata();
    else if (S.tab === 'pago') renderPago();
    else if (S.tab === 'metas') renderMetas();
    else if (S.tab === 'ajustes') renderAjustesPantalla();
    else renderMes();
    pintarEstado(); pintarMasMenu();
  }


  /* Botón "i": las explicaciones largas quedan escondidas hasta que se piden. */
  function infoBtn(k, clara) { return '<button type="button" class="info-btn' + (clara ? ' clara' : '') + '" data-info="' + k + '" aria-expanded="' + !!S.info[k] + '" aria-label="Más información">' + svg('info', 19) + '</button>'; }
  function infoTxt(k, html) { return S.info[k] ? '<div class="info-txt">' + html + '</div>' : ''; }
  function cab(titulo, k, extra) { return '<div class="cab"><h2>' + titulo + '</h2>' + (extra || '') + (k ? infoBtn(k) : '') + '</div>'; }

  function destinoTarjeta(pt) {
    var ks = Object.keys(pt || {}).filter(function (k) { return pt[k] > 0; });
    if (ks.length === 1) { var d = S.deudas.filter(function (x) { return x.tarjeta === ks[0]; })[0]; return 'suma a la deuda de ' + (d ? corto(d) : medio(ks[0]).nombre); }
    return 'suma a la deuda de las tarjetas';
  }
  /* Mi saldo (al tocar la cifra grande): primero el total de su plata tal como lo muestra el banco (saldo disponible,
     bolsillos y saldo total) más el efectivo; debajo, de qué está hecho el disponible y el ritmo de la quincena.
     La app lleva banco y billetera juntos: el efectivo que cuenta es la reserva fija, y el resto se toma como saldo del banco.
     Lo prestado ya salió: no está en ninguna de las cuentas. El ahorro (la Cajita) va aparte, en Metas. */
  /* La billetera: lo que contó en el último cuadre (o al corregirla), más lo que sacó del cajero, menos lo que anotó
     pagado en efectivo desde entonces. Mientras no la haya contado nunca, se toma la reserva fija en efectivo. */
  function baseEfectivo() { var b = S.plan && S.plan.efectivo; return b && b.fechaBase ? b : null; }
  function efectivoHoy() {
    var b = baseEfectivo(); if (!b) return null;
    var cb = { fechaBase: b.fechaBase, baseCreado: b.baseCreado }, v = Number(b.saldoBase) || 0;
    S.ingresos.forEach(function (i) { if (i.tipo === 'cajero' && despuesDeBase(i.fecha, i.creado, cb)) v += Number(i.monto) || 0; });
    S.gastos.forEach(function (g) { if (g.medio === 'efectivo' && despuesDeBase(g.fecha, g.creado, cb)) v -= Number(g.monto) || 0; });
    return v;
  }
  function saldoHoy() {
    var e = esperadoDia(), todos = apartadosVisibles(), aps = todos.filter(function (c) { return !sobreDisp(c); }), dentro = todos.filter(sobreDisp);
    var bols = sum(aps, saldoApartado), dd = sum(dentro, saldoApartado), lleva = efectivoHoy();
    var efe = lleva != null ? lleva : sum((S.cats || []).filter(function (c) { return esReserva(c) && esEfectivo(c); }), saldoReserva);
    var falta = lleva != null && lleva < 0 ? -lleva : 0;
    efe = Math.max(0, efe);
    return { e: e, aps: aps, dentro: dentro, enDisp: dd, bolsillos: bols, efectivo: efe, contado: lleva != null, falta: falta, disponible: e.total - efe + dd, banco: e.total - efe + dd + bols, total: e.total + dd + bols };
  }
  function formCajero() {
    var m = S.cajeroAbierto, ret = m === 'retiro';
    return '<div class="dd-form"><label class="lbl" for="cajMonto">' + (ret ? '¿Cuánto sacó del cajero?' : '¿Cuánto efectivo tiene hoy?') + '</label>' +
      '<input id="cajMonto" type="text" inputmode="numeric" placeholder="$ 0">' +
      '<small>' + (ret ? 'No es un gasto: la plata pasa del banco al efectivo. Lo que pague con ella anótelo con “Efectivo”.' : 'Cuente los billetes y escriba el total. Desde ahí la app sigue la cuenta.') + '</small>' +
      '<div class="botones"><button type="button" class="sec accent" data-cajero-guardar="' + m + '">Guardar</button><button type="button" class="link" data-cajero-no="1">Cancelar</button></div></div>';
  }
  function filaDD(k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + esc(k) + '</span><span class="num">' + fmt(v) + '</span></div>'; }
  function ultimoCuadreDoc() { var u = null; S.cuadres.forEach(function (c) { if (!u || (c.creado || c.fecha) > (u.creado || u.fecha)) u = c; }); return u; }
  /* v15: "Su plata hoy" con nombres parejos (Disponible, Bolsillos y Total del banco, y Efectivo) y "Su plata, por dentro":
     cada bolsa con su color, en una barra y en filas, y todas suman lo mismo que el total. */
  function partesPlata(b, p, sh) {
    var e = sh.e, out = [], pc = catPrincipal();
    out.push({ n: nombreBolsa(), sub: p.fin === hoy() ? 'Se cierra hoy' : 'Hasta el ' + fCorta(p.fin), v: b.queda, c: pc ? estiloCat(pc).c : '#2E7A4E' });
    (S.cats || []).filter(esAparte).forEach(function (c) { var x = aparteDia(c, p); if (x.pres > 0 || x.usado > 0) out.push({ n: c.nombre, v: x.queda, c: estiloCat(c).c }); });
    if (e.nueva) out.push({ n: 'Quincena que empieza', sub: 'Desde mañana', v: e.nueva, c: '#2E9E62' });
    var pf = v15() ? paraPagarFijos() : [], tj = v15() ? tarjetasPP().filter(function (x) { return x.apartado > 0; }) : [];
    if (e.paraPagar) out.push({ n: 'Para pagar', sub: pf.map(function (x) { return x.nombre; }).concat(tj.map(function (x) { return corto(x.d).replace(/^(la|el) /, ''); })).join(' · '), v: e.paraPagar, c: '#D0604F' });
    if (e.pend) out.push({ n: 'Pagos de la quincena sin marcar', v: e.pend, c: '#D0604F' });
    (S.cats || []).filter(esReserva).forEach(function (c) { var v = saldoReserva(c); if (Math.round(v)) out.push({ n: c.nombre + (esEfectivo(c) ? ' (en efectivo)' : ''), v: v, c: estiloCat(c).c }); });
    sh.dentro.concat(sh.aps).forEach(function (c) { out.push({ n: c.nombre, v: saldoApartado(c), c: estiloCat(c).c, bol: !sobreDisp(c) }); });
    return out;
  }
  function detalleDia(b, p) {
    var t = hoy(), N = diasEntre(p.desde, p.fin) + 1, k = Math.max(1, Math.min(N, diasEntre(p.desde, t) + 1)), rest = Math.max(1, N - k + 1);
    var q = Math.max(0, b.queda), porDia = q / rest, sh = saldoHoy(), e = sh.e, nb = banco() || 'el banco', h = '<div class="dd">';
    h += '<div class="dd-total"><span class="k">Su plata hoy</span><span class="v num">' + fmt(sh.total) + '</span>' +
      '<small>' + esc(banco() || 'Banco') + ' + efectivo · sin ' + esc(nombreAhorro()) + '</small></div>';
    var uc = ultimoCuadreDoc();
    if (uc) { var hoyC = uc.fecha === t; h += '<span class="dd-cuadre' + (hoyC ? ' ok' : '') + '">' + (hoyC ? '✓ Cuadra con el banco · hoy' : 'Último cuadre: ' + (diasEntre(uc.fecha, t) === 1 ? 'ayer' : fCorta(uc.fecha))) + '</span>'; }
    h += '<div class="ht-filas dd-cuentas">' + filaDD('Disponible ' + nb, sh.disponible) +
      (sh.aps.length ? filaDD('Bolsillos ' + nb, sh.bolsillos) : '') +
      filaDD('Total ' + nb, sh.banco, 'fuerte') +
      filaDD('Efectivo', sh.efectivo) + '</div>';
    if (sh.falta) h += '<p class="dd-nota">Anotó ' + fmt(sh.falta) + ' en efectivo de más. Si sacó del cajero, regístrelo.</p>';
    else if (!sh.contado) h += '<p class="dd-nota">Aún no ha contado el efectivo.</p>';
    h += S.cajeroAbierto ? formCajero() : '<div class="dd-acc"><button type="button" class="link" data-cajero="retiro">Saqué del cajero</button><button type="button" class="link" data-cajero="corregir">Corregir el efectivo</button></div>';
    var partes = partesPlata(b, p, sh), pos = partes.filter(function (x) { return x.v > 0; });
    h += '<details class="dd-det" data-abre="ddDisp"' + (S.abiertos.ddDisp ? ' open' : '') + '><summary>Su plata, por dentro</summary>' +
      (pos.length ? '<div class="dd-stack">' + pos.map(function (x) { return '<i style="background:' + x.c + ';flex:' + Math.round(x.v) + '"></i>'; }).join('') + '</div>' : '') +
      '<div class="dd-partes2">' + partes.map(function (x) { return '<div><span class="pt" style="background:' + x.c + '"></span><span class="n">' + esc(x.n) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span><span class="num' + (x.v < 0 ? ' neg' : '') + '">' + (x.v < 0 ? '− ' : '') + fmt(Math.abs(x.v)) + '</span></div>'; }).join('') + '</div></details>';
    if (sh.aps.length) h += '<details class="dd-det" data-abre="ddBol"' + (S.abiertos.ddBol ? ' open' : '') + '><summary>Bolsillos ' + esc(nb) + '</summary><div class="ht-filas">' + sh.aps.map(function (c) { var v = saldoApartado(c); return filaDD(c.nombre + (v < 0 && tipoDe(c) === 'fondo' ? ' · le deben' : ''), v); }).join('') + '</div></details>';
    var tq = quedaDia(p).tarj;
    h += '<details class="dd-det" data-abre="ddRitmo"' + (S.abiertos.ddRitmo ? ' open' : '') + '><summary>El ritmo de la quincena</summary><div class="dd-ritmo e-margin-top-10px" >' +
      '<div><span class="k">Por día</span><span class="v num">' + fmt(porDia) + '</span><small>' + rest + (rest === 1 ? ' día' : ' días') + ' con hoy</small></div>' +
      '<div><span class="k">' + (rest >= 7 ? 'Por semana' : 'Hasta el pago') + '</span><span class="v num">' + fmt(rest >= 7 ? porDia * 7 : q) + '</span><small>' + (rest >= 7 ? 'si sigue parejo' : 'lo que queda') + '</small></div>' +
      '<div><span class="k">Lleva por día</span><span class="v num">' + fmt(b.gastado / k) + '</span><small>día ' + k + ' de ' + N + '</small></div></div>' +
      (b.partes.length ? '<div class="dd-partes e-margin-top-8px" >' + b.partes.map(function (x) { return '<span>' + esc(x.c.nombre) + ' <b class="num">' + fmt(x.g) + '</b></span>'; }).join('') + '</div>' : '') +
      (tq > 0 ? '<p class="dd-nota e-margin-top-8px" >Con tarjeta: ' + fmt(tq) + (v15() ? ' · ya apartado para pagarla' : ' · ' + esc(destinoTarjeta(quedaDia(p).uso.porTarjeta))) + '</p>' : '') + '</details>';
    var deben = totalMeDeben(), reemb = v15() ? 0 : sum(reembolsosPendientes(), function (g) { return g.monto; });
    if (deben || reemb) h += '<p class="dd-nota">Le deben ' + fmt(deben + reemb) + ': ya salió, vuelve cuando le paguen.</p>';
    return h + '</div>';
  }
  function ritmoDia(b, p) {
    var t = hoy(), N = diasEntre(p.desde, p.fin) + 1, k = Math.min(N, diasEntre(p.desde, t) + 1);
    if (b.queda < 0) return '<b class="rapido">Usó ' + fmt(-b.queda) + ' de más</b>';
    if (b.pres <= 0) return '';
    var r = b.usado / Math.max(1, b.pres * k / N);
    return r <= 0.85 ? '<b>Va bien</b>' : (r <= 1.1 ? '<b>Va al ritmo</b>' : '<b class="rapido">Va rápido</b>');
  }
  function renderHoy() {
    setHTML($('escudo'), htmlEscudo());
    var p = S.per, t = hoy(), actual = t >= p.desde && t <= p.fin, futuro = p.desde > t;
    var q = quedaDia(p), b = bolsaDia(p), cats = S.cats || [], pres = b.pres, queda = b.queda;
    var abierto = !!S.abiertos.dd, sig = perSig(p).inicio, eyebrow, pie, big;
    var rest = Math.max(1, diasEntre(t, p.fin) + 1);
    if (!cats.length) { eyebrow = 'Sin categorías'; big = fmt(0); pie = '<span>Créelas en Ajustes › Mi plan</span>'; }
    else if (actual) { eyebrow = nombreBolsa() + ' · hasta el ' + parseF(sig).getDate(); big = fmt(queda); pie = '<span><b class="num' + (queda < 0 ? ' rapido' : '') + '">' + fmt(Math.max(0, queda) / rest) + '</b> por día</span><span>' + ritmoDia(b, p) + '</span>'; }
    else if (futuro) { eyebrow = nombreBolsa() + ' de la quincena'; big = fmt(pres); pie = '<span>Empieza el ' + fCorta(p.inicio) + '</span>'; }
    else { eyebrow = queda >= 0 ? 'Le sobró en esa quincena' : 'Usó de más en esa quincena'; big = fmt(Math.abs(queda)); pie = '<span>Gastó ' + fmt(b.usado) + ' de ' + fmt(pres) + '</span>'; }
    var pct = pres > 0 ? Math.max(0, Math.min(100, Math.round(queda / pres * 100))) : 0;
    var toque = actual && cats.length;
    if (document.documentElement.hasAttribute('data-cielo')) { setHTML($('hero'), heroHoy(b, p, actual, futuro)); }
    else setHTML($('hero'),
      '<div class="hero-top"><p class="eyebrow">' + esc(eyebrow) + '</p>' + (toque ? '<button type="button" class="hero-link" data-dd="1" aria-expanded="' + abierto + '">' + (abierto ? 'Ocultar ⌃' : 'Mi saldo ›') + '</button>' : '') + '</div>' +
      (toque ? '<button type="button" class="hero-toque" data-dd="1" aria-label="Ver mi saldo">' : '<div>') +
      '<p class="big' + (queda < 0 ? ' neg' : '') + '">' + big + '</p>' +
      (pres > 0 ? '<div class="hero-bar' + (queda < 0 ? ' neg' : '') + '" role="img" aria-label="Le queda el ' + pct + '%"><i style="width:' + (queda < 0 ? 100 : pct) + '%"></i></div>' : '') +
      (toque ? '</button>' : '</div>') +
      '<div class="hero-pie">' + pie + '</div>' +
      (toque && abierto ? detalleDia(b, p) : ''));
    renderBarrido();
    renderCuadre();
    renderCierre(actual);
    renderProximos();
    renderMosaico(p, q);
    renderMovs(p);
    renderHoja();
  }

  /* Próximos 7 días: pagos de tarjetas, día de pago, suscripciones, gastos del año, fechas del plan y el cuadre. */
  function corto(d) { var n = d.nombre || ''; if (/amex/i.test(n)) return 'la Amex'; if (/^tarjeta nu/i.test(n)) return 'la Nu'; return n; }
  function diaCorto(f) { var t = hoy(); if (f === t) return 'Hoy'; if (f === addDias(t, 1)) return 'Mañana'; var d = parseF(f); return DIAS[d.getDay()].slice(0, 3) + ' ' + d.getDate(); }
  function proximos() {
    var t = hoy(), lim = addDias(t, 7), out = [];
    var n = perSig(periodoDe(t));
    if (n.inicio <= lim) out.push({ f: n.inicio, txt: n.inicio === t ? 'Hoy es día de pago' : 'Día de pago', sub: 'Haga el ritual en Pago', ir: 'pago' });
    S.deudas.forEach(function (d) {
      if (!(Number(d.diaPago) || (d.tarjeta && diaCorte(d))) || saldoDeuda(d) <= 0) return;
      var f = venceDeuda(d); if (!f || f > lim) return;
      var pagada = d.tarjeta && diaCorte(d) ? false : pagosDeuda(d).some(function (x) { return x.fecha > addDias(f, -25) && x.fecha <= f; });
      out.push({ f: f, txt: 'Vence ' + (d.tarjeta ? nombreTC(d) : corto(d)), monto: d.tarjeta && diaCorte(d) ? (proximoPago(d) || { falta: Number(d.cuota) || 0 }).falta : (Number(d.cuota) || 0), ok: pagada, ir: 'deudas' });
    });
    planL('suscripciones').forEach(function (x) {
      if (x.activa === false || !Number(x.dia)) return;
      var f = proximaFechaDia(Number(x.dia)); if (f < (x.desde || '0000')) return;
      if (f <= lim) out.push({ f: f, txt: x.nombre, sub: 'Suscripción · ' + medio(x.medio).nombre + (x.sube && f < x.sube.fecha ? ' · desde el ' + fCorta(x.sube.fecha) + ' sube a ' + fmt(x.sube.monto) : ''), monto: precioSus(x, f), ir: 'deudas' });
    });
    S.deudas.forEach(function (d) { if (extractoPendiente(d)) out.push({ f: t, txt: 'Revisar el extracto de ' + corto(d), sub: 'Un minuto: deje el saldo igual al del banco', ir: 'extracto:' + d.id }); });
    planL('anuales').forEach(function (a) { var f = proximaAnual(a); if (f && f <= lim) out.push({ f: f, txt: a.nombre, sub: 'Gasto del año', monto: Number(a.monto) || 0, ir: 'metas' }); });
    ((S.plan && S.plan.fechas) || []).forEach(function (x) { if (x.fecha >= t && x.fecha <= lim && !/d[ií]a de pago|primer pago/i.test(x.texto)) out.push({ f: x.fecha, txt: x.texto, ir: 'metas' }); });
    if (!(ultimoCuadre() >= addDias(t, -4))) { var dom = t; while (parseF(dom).getDay() !== 0) dom = addDias(dom, 1); out.push({ f: dom, txt: 'Cuadre de la semana', sub: 'Un minuto', cuadre: true }); }
    return out.sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : 0); }).slice(0, 6);
  }
  /* v14: una sola línea; con un toque se despliega la lista. */
  function renderProximos() {
    var l = proximos(), ab = !!S.abiertos.prox, pri = l[0], el = $('proximos');
    if (!l.length) { setHTML(el, '<div class="fila-card e-cursor-default" >' + svg('calendario', 22) + '<span><b>Próximos</b><small>Nada pendiente esta semana</small></span><span class="f">✓</span></div>'); return; }
    setHTML(el, '<button type="button" class="fila-card" data-prox-toggle="1" aria-expanded="' + ab + '">' + svg('calendario', 22) +
      '<span><b>Próximos · ' + l.length + '</b><small>' + esc(pri.txt) + ' · ' + esc(diaCorto(pri.f).toLowerCase()) + (pri.monto ? ' · ' + fmt(pri.monto) : '') + '</small></span><span class="f">' + (ab ? '⌃' : '›') + '</span></button>' +
      (ab ? '<div class="prox-lista">' + l.map(function (x) {
        return '<button type="button" class="prox" ' + (x.cuadre ? 'data-abrir-cuadre="1"' : 'data-ir="' + (x.ir || 'metas') + '"') + '><span class="d">' + diaCorto(x.f) + '</span><span class="t">' + esc(x.txt) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span><span class="m' + (x.ok ? ' ok' : '') + '">' + (x.monto ? (x.ok ? '✓ ' : '') + fmt(x.monto) : '') + '</span></button>';
      }).join('') + '</div>' : ''));
  }

  /* Baldosas: lo que hay fuera de la plata del día (aparte, por asignar, bolsillos, efectivo y Cajitas). Tocarla abre el teclado o sus opciones. */
  function baldosas(p, q) {
    var u = q.uso, cats = S.cats || [], out = [];
    cats.filter(esAparte).forEach(function (c) {
      var g = u.caja[c.id] || 0, gt = u.conTarjeta[c.id] || 0, total = presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin);
      if (!(g > 0 || gt > 0 || total > 0)) return;
      out.push({ c: c, val: total - g, total: total, pct: total > 0 ? (total - g) / total : null });
    });
    cats.filter(function (c) { return esReserva(c) && !esEfectivo(c); }).forEach(function (c) { out.push({ c: c, val: saldoReserva(c) }); });
    if (v15()) { var tpp = totalParaPagar(); if (tpp > 0) out.push({ c: { id: '', nombre: 'Para pagar', icono: 'tarjeta', color: '#B23A2E' }, nombre: 'Para pagar', val: tpp, attr: 'data-ir="pago"' }); }
    apartadosVisibles().forEach(function (c) { var s = saldoApartado(c), m = Number((c.meta || {}).monto) || 0, pr = presMes(c, mesDe(p.desde)); out.push({ c: c, val: s, nombre: s < 0 && tipoDe(c) === 'fondo' ? c.nombre + ' · le deben' : null, pct: s < 0 ? null : (m ? s / m : (pr > 0 ? s / pr : null)) }); });
    var shE = saldoHoy();
    if (baseEfectivo() || shE.efectivo > 0) out.push({ c: { id: '', nombre: 'Efectivo', icono: 'billete', color: '#4F7A3A' }, nombre: 'Efectivo', val: shE.efectivo, billetera: true });
    return out;
  }
  function baldosaHTML(x, attr) {
    var e = estiloCat(x.c), pct = x.pct == null ? null : Math.max(0, Math.min(100, Math.round(x.pct * 100)));
    return '<button type="button" class="baldosa' + (x.val < 0 ? ' neg' : '') + (x.oscura ? ' oscura' : '') + '" style="--c:' + e.c + '" ' + attr + ' aria-label="' + esc(x.nombre || x.c.nombre) + ', ' + fmt(x.val) + '">' +
      '<span class="b-nom">' + svg(x.ico || e.i, 16) + '<span>' + esc(x.nombre || x.c.nombre) + '</span></span><span class="b-val num">' + fmt(x.val) + '</span>' +
      (pct != null ? '<span class="barra"><i style="width:' + pct + '%"></i></span>' : '') + '</button>';
  }
  function renderMosaico(p, q) {
    if (document.documentElement.hasAttribute('data-cielo')) { renderSuPlata(p, q); return; }
    var html = baldosas(p, q).map(function (x) { return baldosaHTML(x, x.attr || (x.billetera ? 'data-billetera="1"' : 'data-baldosa="' + esc(x.c.id) + '"')); }).join('');
    var sc = saldoCajita();
    html += baldosaHTML({ c: { nombre: nombreAhorro() }, ico: 'cajita', oscura: true, val: sc, pct: sc / metaColchon() }, 'data-ir="metas"');
    cajitasExtra().forEach(function (cj) { var v = saldoCaj('caj:' + cj.id), mt = Number(cj.meta) || 0; html += baldosaHTML({ c: { nombre: cj.nombre }, ico: 'cajita', oscura: true, val: v, pct: mt ? v / mt : null }, 'data-ir="metas"'); });
    setHTML($('plataCab'), '<div class="cab e-margin-4px-2px-8px" ><h2>Su plata</h2>' + infoBtn('mosaico') + '</div>' +
      infoTxt('mosaico', 'Toque una para anotar ahí o ver sus opciones. La barra es lo que le queda.'));
    setHTML($('mosaico'), html);
  }

  /* Barrido: al empezar la quincena, lo que sobró de la plata del día de la anterior. */
  function barridoPendiente() {
    var cur = periodoDe(hoy()), prev = perAnt(cur);
    if (diasEntre(cur.desde, hoy()) > 5 || prev.fin < inicioApp()) return null;
    var mk = marca(prev.inicio, 'barrido'); if (mk && mk.hecho) return null;
    var q = quedaDia(prev); if (q.queda < 1000) return null;
    return { prev: prev, monto: q.queda };
  }
  function deficitPendiente() {
    var cur = periodoDe(hoy()), prev = perAnt(cur);
    if (diasEntre(cur.desde, hoy()) > 5 || prev.inicio < inicioDeficit()) return null;
    var mk = marca(prev.inicio, 'deficit'); if (mk && mk.visto) return null;
    var d = deficitPeriodo(prev); return d < -999 ? { prev: prev, monto: -d } : null;
  }
  /* v15: al empezar el mes, lo que sobró del fondo de caja menor el mes pasado es suyo: se pasa a Por repartir. */
  function cierreFondoPendiente() {
    if (!v15()) return null;
    var t = hoy(), mes = mesDe(t), prev = addMes(mes, -1), fin = prev + '-' + pad(diasMes(prev));
    if (+t.slice(8) > 15 || prev < mesDe(tarjDesde())) return null;
    var hechos = (S.plan && S.plan.cierresFondo) || {}, out = null;
    (S.cats || []).filter(function (c) { return tipoDe(c) === 'fondo' && activo(c); }).forEach(function (c) {
      if (out || hechos[c.id + ':' + prev]) return;
      var v = Math.round(Math.min(saldoApartado(c, fin), saldoApartado(c)));
      if (v > 0) out = { c: c, mes: prev, monto: v };
    });
    return out;
  }
  function renderBarrido() {
    var el = $('barrido'), actual = S.per.inicio === periodoDe(hoy()).inicio, b = actual ? barridoPendiente() : null;
    var cf = actual && !b ? cierreFondoPendiente() : null;
    if (cf && !deficitPendiente()) {
      el.hidden = false;
      setHTML(el, cab(cf.c.nombre + ' de ' + MESES[+cf.mes.slice(5) - 1] + ': sobraron ' + fmt(cf.monto), 'cierreFondo') +
        infoTxt('cierreFondo', 'Es lo que quedó del reembolso después de los gastos del mes. Es suyo: páselo a ' + nombrePR() + '. El fondo arranca el mes de nuevo.') +
        '<div class="chips"><button type="button" class="chip" data-cierre-fondo="pasar">Pasar a ' + esc(nombrePR()) + '</button><button type="button" class="chip" data-cierre-fondo="dejar">Dejarlo en el bolsillo</button></div>');
      return;
    }
    var df = actual && !b ? deficitPendiente() : null;
    if (df) {
      var pa1 = catPorAsignar();
      el.hidden = false;
      setHTML(el, cab('La quincena pasada usó ' + fmt(df.monto) + ' de más', 'deficit') +
        infoTxt('deficit', 'En la quincena del ' + perLabel(df.prev) + ' gastó más plata del día de la que tenía. Esa plata salió de la que estaba sin destino, así que se descontó de ' + (pa1 ? pa1.nombre : 'Por repartir') + '.') +
        '<p class="hint">Se cubrió con ' + esc(pa1 ? pa1.nombre : 'Por repartir') + (pa1 ? ', que queda en ' + fmt(saldoReserva(pa1)) : '') + '.</p>' +
        '<div class="chips"><button type="button" class="chip" data-deficit-ok="' + esc(df.prev.inicio) + '">Entendido</button></div>');
      return;
    }
    if (!b) { el.hidden = true; return; }
    el.hidden = false;
    var pa = catPorAsignar();
    if (v15() && b.prev.inicio >= v15().sobrante) {
      setHTML(el, cab('Le sobraron ' + fmt(b.monto), 'barrido') +
        infoTxt('barrido', 'Es lo que no gastó de la quincena del ' + perLabel(b.prev) + '. Ya pasó solo a ' + nombrePR() + '. Si quiere, mándelo a la Cajita.') +
        '<p class="hint">Ya está en ' + esc(nombrePR()) + '.</p>' +
        '<div class="chips"><button type="button" class="chip" data-barrido="cajita">A la Cajita</button><button type="button" class="chip" data-barrido="nada">Dejarlo en ' + esc(nombrePR()) + '</button></div>');
      return;
    }
    setHTML(el, cab('Le sobraron ' + fmt(b.monto), 'barrido') +
      infoTxt('barrido', 'Es lo que no gastó de la plata del día de la quincena del ' + perLabel(b.prev) + '. Sigue en su saldo disponible: decida a dónde va. Si la deja así, el cuadre se la vuelve a preguntar.') +
      '<div class="chips"><button type="button" class="chip" data-barrido="cajita">A la Cajita</button>' + (pa ? '<button type="button" class="chip" data-barrido="bol:' + esc(pa.id) + '">A Por repartir</button>' : '') + '<button type="button" class="chip" data-barrido="nada">Dejarla así</button></div>');
  }
  function hacerBarrido(dest) {
    var b = barridoPendiente(); if (!b) return;
    if (dest === 'nada') { marcar(b.prev.inicio, 'barrido', { hecho: true, monto: 0 }); toast(v15() ? 'Listo: se queda en ' + nombrePR() : 'Listo. El cuadre se la vuelve a preguntar.'); return; }
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var f = hoy();
    guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: b.monto, tipo: 'barrido', destino: dest, concepto: 'Sobrante de la quincena del ' + perLabel(b.prev), creado: ahoraISO() });
    marcar(b.prev.inicio, 'barrido', { hecho: true, monto: b.monto, destino: dest });
    toast(dest === 'cajita' ? 'Pase ' + fmt(b.monto) + ' a la ' + nombreAhorro() : fmt(b.monto) + ' quedaron en Por repartir');
  }

