  /* ===================== v16 · Plata: todas sus cuentas =====================
     Arriba, todo lo que tiene (sin restar deudas) y tres acciones: Me entró, Moví plata, Presté. Debajo, cada cuenta como
     la ve en su banco: Bancolombia (disponible y bolsillos), Nu (la Cajita; la cuenta Nu es de paso) y el efectivo; luego
     las tarjetas y lo que le deben. */
  function exentaBanco() { var a = (S.plan && S.plan.app) || {}; return a.exenta !== false; }
  function entidadNu() { return entidadAhorro() || 'Nu'; }
  function totalTiene() { var sh = saldoHoy(); return sh.total + saldoCajita() + saldoCajitasExtra(); }
  /* 16.3 · La Cajita es morada en toda la app. En Nu van solo las Cajitas y los CDT; la natillera y el efectivo guardado
     son ahorro por fuera del banco: tienen su propia cuenta en Plata y no se suman a la Cajita en Hoy. */
  var MORADO = '#9B4DFF';
  function esNuTipo(c) { var tp = c.tipo || 'cajita'; return tp === 'cajita' || tp === 'cdt'; }
  function saldoNuExtra() { return sum(cajitasExtra().filter(esNuTipo), function (c) { return saldoCaj('caj:' + c.id); }); }
  function icoTipo(tp, s) { return tp === 'cajita' || !tp ? icoC('cajita', MORADO, s) : '<span class="cc-ic" style="--c:' + esc(vivo(colorTipo(tp))) + '">' + icoAh(tp, s || 19) + '</span>'; }
  function subTipo(cj) {
    var tp = cj.tipo || 'cajita';
    if (tp === 'natillera') return 'Natillera · ' + (cj.entrega ? (cj.entrega < hoy() ? 'falta la entrega' : 'se entrega el ' + fCorta(cj.entrega)) : 'sin fecha de entrega');
    if (tp === 'efectivo') return 'Efectivo guardado';
    if (tp === 'cdt') return 'CDT' + (cj.vence ? ' · vence el ' + fCorta(cj.vence) : '');
    return Number(cj.meta) ? 'Meta ' + fmt(cj.meta) : 'Cajita';
  }
  function filaCta(punto, nombre, sub, v, attr) {
    return '<button type="button" class="cc-fc" ' + (attr || '') + '><span class="pt" style="background:' + punto + '"></span><span class="t">' + esc(nombre) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="v">' + (v == null ? '' : fmt(v)) + '</span></button>';
  }
  function renderCuentasPlata(p) {
    var cont = $('ccCuentas');
    if (!cont) { cont = document.createElement('div'); cont.id = 'ccCuentas'; cont.className = 'tab'; $('meDeben').parentNode.insertBefore(cont, $('meDeben')); cont.addEventListener('click', clicMetas); }
    var sh = saldoHoy(), nb = banco() || 'Banco', uc = ultimoCuadreDoc(), cuad = uc ? 'Cuadrado el ' + fCorta(uc.fecha) : 'Sin cuadrar todavía';
    var ok = function (c) { return uc ? '#3DDC97' : '#FFC84A'; };
    /* v17.2 (propuesta) · Cada cuenta se arma aparte; arriba solo se ven sus baldosas y el detalle se abre al tocarla. */
    var det = {};
    det.banco = '<section class="cc-cuenta"><div class="cc-cab">' + icoC('banco', '#FDDA24') + '<span class="t"><b>' + esc(nb) + '</b><small>' + (exentaBanco() ? 'Exenta del 4x1000' : 'Ahorros') + '</small></span><span class="v">' + fmt(sh.banco) + '</span></div>' +
      filaCta(ok(), 'Disponible', cuad, sh.disponible, 'data-dd-donde="1" data-ir-hoy="1"') +
      sh.aps.map(function (c) { var v = saldoApartado(c), mes = mesDe(hoy()), sub = v < 0 && tipoDe(c) === 'fondo' ? 'Le deben' : (c.hasta && mes > c.hasta ? 'Cerrado: mueva lo que queda' : (c.meta && Number(c.meta.monto) ? 'Meta ' + fmt(c.meta.monto) + (c.meta.fecha ? ' · ' + fCorta(c.meta.fecha) : '') : (c.hasta ? 'Hasta ' + mesLabel(c.hasta).toLowerCase() : ''))); return '<div class="cc-fc-ed">' + filaCta(vivo(estiloCat(c).c), 'Bolsillo ' + c.nombre, sub, v, 'data-cc-mover="bol:' + esc(c.id) + '"') + '<button type="button" class="cc-ed" data-editar-bolsa="' + esc(c.id) + '" aria-label="Editar ' + esc(c.nombre) + '">' + svg('lapiz', 16) + '</button></div>'; }).join('') + '</section>';
    var ec = estadoCajita(), tz = tasaCajita();
    det.nu = '<section class="cc-cuenta"><div class="cc-cab">' + icoC('cajita', '#9B4DFF') + '<span class="t"><b>' + esc(entidadNu()) + '</b><small>Cobra 4x1000 al sacar</small></span><span class="v">' + fmt(saldoCajita() + saldoNuExtra()) + '</span></div>' +
      filaCta(MORADO, nombreAhorro(), (tz ? tasaCajTxt(tz) + ' % E.A.' : 'Sin rendimiento') + (ec.desde ? ' · corregida el ' + fCorta(ec.desde) : ''), saldoCajita(), 'data-ir="metas"') +
      cajitasExtra().filter(esNuTipo).map(function (cj) { return filaCta(MORADO, cj.nombre, subTipo(cj), saldoCaj('caj:' + cj.id), 'data-ir="metas"'); }).join('') +
      filaCta('rgba(238,243,255,.35)', 'Cuenta ' + entidadNu(), 'De paso: la plata solo pasa por ahí', null, 'disabled') + '</section>';
    cajitasExtra().filter(function (c) { return !esNuTipo(c); }).forEach(function (cj) {
      det['x' + cj.id] = '<section class="cc-cuenta"><div class="cc-cab e-cursor-pointer" data-ir="metas" >' + icoTipo(cj.tipo) + '<span class="t"><b>' + esc(cj.nombre) + '</b><small>' + esc(subTipo(cj)) + '</small></span><span class="v">' + fmt(saldoCaj('caj:' + cj.id)) + '</span></div></section>';
    });
    var be = baseEfectivo();
    det.efe = '<section class="cc-cuenta"><div class="cc-cab e-cursor-pointer" data-dd-donde="1" data-ir-hoy="1" >' + icoC('billete', '#A6E36B') + '<span class="t"><b>Efectivo</b><small>' + (be ? 'Contado el ' + fCorta(be.fechaBase) : 'Sin contar todavía') + '</small></span><span class="v">' + fmt(sh.efectivo) + '</span></div></section>';
    var h = S.ctaVer && det[S.ctaVer] ? '<div class="cc-cta-det">' + det[S.ctaVer] + '</div>' : '';
    var sus = planL('suscripciones').filter(function (x) { return x.activa !== false; });
    if ((S.editSus && S.susDonde === 'general') || String(S.confirmSus || '').indexOf('general|') === 0) S.abiertos.susGen = true;
    h += vistaDeudasPlata();
    h += listaPl([
      filaPl('susGen', 'play', '#FF8FC7', 'Suscripciones', sus.length + (sus.length === 1 ? ' activa' : ' activas'), fmt(sum(sus, function (x) { return precioSus(x, hoy()); })), tarjetaSuscripciones),
      totalMeDeben() ? filaPl('plDeben', 'personas', '#45D6E8', 'Le deben', null, fmt(totalMeDeben()), S._debenHtml || '') : '',
      filaPl('plIng', 'ingreso', '#3DDC97', 'Entró esta quincena', null, S._ingTotal ? '+ ' + fmt(S._ingTotal) : '', S._ingHtml || ''),
      filaPl(null, 'cuadre', '#FFC84A', 'Cuadrar cada cuenta con el banco', null, null, null, 'data-abrir-cuadre="1"')
    ], 'Más');
    setHTML(cont, h);
    restaurarCarr();
  }

  /* Mover plata entre sus cuentas: del disponible a un bolsillo o a la Cajita, entre bolsillos, de la Cajita al banco,
     o del banco al efectivo (cajero). El 4x1000 solo se avisa cuando la plata sale de la cuenta que lo cobra. */
  function lugaresPlata() {
    var pa = catPorAsignar(), l = [];
    if (pa) l.push({ v: 'bol:' + pa.id, n: 'Disponible ' + (banco() || 'del banco'), sub: pa.nombre, s: porRepartirHoy(), banco: true });
    apartadosVisibles().forEach(function (c) { l.push({ v: 'bol:' + c.id, n: (sobreDisp(c) ? 'Bolsa ' : 'Bolsillo ') + c.nombre, s: saldoApartado(c), banco: true }); });
    l.push({ v: 'cajita', n: nombreAhorro(), s: saldoCajita(), nu: true });
    cajitasExtra().forEach(function (c) { var tp = c.tipo || 'cajita'; l.push({ v: 'caj:' + c.id, n: c.nombre, s: saldoCaj('caj:' + c.id), nu: tp === 'cajita' || tp === 'cdt', ah: tp }); });
    l.push({ v: 'efectivo', n: 'Efectivo', s: saldoHoy().efectivo, efe: true });
    return l;
  }
  function lugarPlata(v) { var l = lugaresPlata(); for (var i = 0; i < l.length; i++) if (l[i].v === v) return l[i]; return null; }
  function hojaMover() {
    var m = S.mov || {}, l = lugaresPlata(), de = lugarPlata(m.de) || l[0], destinos = l.filter(function (x) { return x.v !== de.v && !(x.efe && de.v !== l[0].v) && !de.efe; });
    /* 17.1.1 · El destino se busca por su valor: lugarPlata() arma objetos nuevos, así que compararlos por identidad
       siempre fallaba y la lista volvía sola al fondo, sin dejar elegir otra bolsa. */
    var a = destinos.filter(function (x) { return x.v === m.a; })[0]; if (!a) a = destinos.filter(function (x) { return x.nu; })[0] || destinos[0];
    var monto = num(m.monto), cobra = de.nu && a && !a.nu, gmf = cobra ? Math.round(monto * 0.004) : 0;
    var opt = function (x, sel) { return '<option value="' + esc(x.v) + '"' + (x.v === sel ? ' selected' : '') + '>' + esc(x.n) + ' · ' + fmt(x.s) + '</option>'; };
    var nota = '';
    if (cobra) nota = '<div class="cc-aviso mal">' + svg('info', 16) + '<span><b>4x1000 de ' + esc(entidadNu()) + ':</b> al sacar ' + (monto ? fmt(monto) : 'la plata') + ' le cobran ' + (monto ? fmt(gmf) : 'el 0,4 %') + '. La app lo descuenta también de ' + esc(de.n) + '.</span></div>';
    else if (de.banco && a && a.nu) nota = '<div class="cc-aviso ok">' + svg('check', 16) + '<span><b>Sin 4x1000:</b> ' + esc(banco() || 'su banco') + (exentaBanco() ? ' es su cuenta exenta.' : '.') + '</span></div>';
    else if (a && a.efe) nota = '<div class="cc-aviso ok">' + svg('check', 16) + '<span>No es un gasto: la plata pasa del banco al efectivo.</span></div>';
    return '<div class="asa"></div><div class="h1">Mover plata<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<label class="cc-monto"><small>$</small><input id="mvMonto" type="text" inputmode="numeric" placeholder="0" value="' + esc(m.monto || '') + '" aria-label="Cuánto mueve"></label>' +
      '<div class="cc-dea"><label class="lbl" for="mvDe">De</label><select id="mvDe" class="sel-grande" data-mv-campo="de">' + l.filter(function (x) { return !x.efe; }).map(function (x) { return opt(x, de.v); }).join('') + '</select>' +
      '<button type="button" class="cc-swap" data-mv-swap="1" aria-label="Cambiar de lado">' + svg('flechas', 18) + '</button>' +
      '<label class="lbl" for="mvA">A</label><select id="mvA" class="sel-grande" data-mv-campo="a">' + destinos.map(function (x) { return opt(x, a && a.v); }).join('') + '</select></div>' +
      nota +
      '<div class="e-margin-top-12px"><label class="lbl" for="mvNota">Nota</label><input id="mvNota" type="text" maxlength="60" placeholder="Opcional" value="' + esc(m.nota || '') + '"></div>' +
      '<button type="button" class="primary e-width-100pct-margin-top-16px" data-mv-guardar="1" >' + (monto ? 'Mover ' + fmt(monto) : 'Mover') + '</button>' +
      '<p class="cc-nota e-text-align-center" >Hágalo también en la app del banco: aquí queda anotado.</p>';
  }
  function abrirMover(de) { S.mov = { de: de || null }; S.hoja = 'mover'; renderHoja(); }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-cc-mover]'))) { abrirMover(b.getAttribute('data-cc-mover')); return; }
    if (t.closest('[data-cc-plata-accion]')) {
      var ac = t.closest('[data-cc-plata-accion]').getAttribute('data-cc-plata-accion');
      if (ac === 'mover') { abrirMover(null); return; }
      S.plataForm = S.plataForm === ac ? null : ac; if (ac === 'pres') S.plataVista = 'pres'; else S.plataVista = 'ing';
      render(); setTimeout(function () { var f = $(ac === 'pres' ? 'formPrestamo' : 'formIngreso'); if (f && !f.hidden) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); return;
    }
    if (t.closest('[data-ir-hoy]') && S.tab !== 'hoy') { irA('hoy'); if (t.closest('[data-dd-donde]')) { S.abiertos.dd = true; S.ddVista = 'donde'; renderHoy(); } return; }
    if (t.closest('[data-mv-swap]')) { var m = S.mov || {}; leerMover(); var x = m.de; m.de = m.a; m.a = x; S.mov = m; renderHoja(); return; }
    if (t.closest('[data-mv-guardar]')) { guardarMover(); return; }
  });
  function leerMover() { var m = S.mov || (S.mov = {}); var mo = $('mvMonto'), de = $('mvDe'), a = $('mvA'), no = $('mvNota'); if (mo) m.monto = mo.value; if (de) m.de = de.value; if (a) m.a = a.value; if (no) m.nota = no.value; return m; }
  document.addEventListener('change', function (e) { if (e.target && e.target.getAttribute && e.target.getAttribute('data-mv-campo')) { leerMover(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); renderHoja(); } });
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'mvMonto') return;
    var m = leerMover(), v = num(m.monto), btn = document.querySelector('[data-mv-guardar]'); if (btn) btn.textContent = v ? 'Mover ' + fmt(v) : 'Mover';
    var de = lugarPlata(m.de), a = lugarPlata(m.a), av = document.querySelector('.cc-aviso.mal span');
    if (av && de && de.nu && a && !a.nu) av.innerHTML = '<b>4x1000 de ' + esc(entidadNu()) + ':</b> al sacar ' + (v ? fmt(v) : 'la plata') + ' le cobran ' + (v ? fmt(Math.round(v * 0.004)) : 'el 0,4 %') + '. La app lo descuenta también de ' + esc(de.n) + '.';
  });
  function guardarMover() {
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var m = leerMover(), v = num(m.monto), l = lugaresPlata(), de = lugarPlata(m.de) || l[0], a = lugarPlata(m.a);
    if (!a || a.v === de.v) { toast('Elija de dónde y hacia dónde.'); return; }
    if (v <= 0) { toast('Escriba cuánto mueve.'); return; }
    var f = hoy(), nota = String(m.nota || '').trim();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (a.efe) guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: v, tipo: 'cajero', destino: 'efectivo', concepto: nota || 'Retiro de cajero', creado: ahoraISO() });
    else {
      var doc = { fecha: f, mes: mesDe(f), monto: v, tipo: 'mover', origen: de.v, destino: a.v, concepto: nota || ('De ' + de.n + ' a ' + a.n), creado: ahoraISO() };
      if (de.nu && !a.nu) doc.costo = Math.round(v * 0.004);
      guardar('ingresos', nuevoId(), doc);
    }
    S.hoja = null; S.mov = null; renderHoja();
    toast('Movió ' + fmt(v) + ' a ' + a.n + (de.nu && !a.nu ? ' (4x1000: ' + fmt(Math.round(v * 0.004)) + ')' : '') + '. Hágalo también en el banco.');
  }

  /* El cuadre, cuenta por cuenta: lo que dice la app al lado de lo que dice el banco, y la diferencia explicada. */
  function cajaCuadre(id, ico, color, nombre, app, ayuda) {
    return '<div class="cq-caja"><div class="cq-cab">' + icoC(ico, color, 17) + '<b>' + esc(nombre) + '</b></div><div class="cq-par"><div><small>Dice la app</small><span class="v">' + fmt(app) + '</span></div>' +
      '<label><small>Dice ' + (id === 'cq-efectivo' ? 'la billetera' : 'el banco') + '</small><input id="' + id + '" type="text" inputmode="numeric" placeholder="$ …" value="' + esc(S.cuadreVals[id] || '') + '" data-app="' + Math.round(app) + '"></label></div>' +
      '<p class="cq-dif" id="dif-' + id + '">' + difCuadre(id, app) + '</p>' + (ayuda ? '' : '') + '</div>';
  }
  function difCuadre(id, app) {
    var v = String(S.cuadreVals[id] || '').trim(); if (v === '') return id === 'cq-efectivo' ? '<span class="aviso">Cuéntelo y escríbalo</span>' : '';
    var d = num(v) - Math.round(app);
    if (Math.abs(d) < 1) return '<span class="ok">✓ Cuadra</span>';
    if (id === 'cq-cajita' || id.indexOf('cq-caj-') === 0) return d > 0 && d < 20000 ? '<span class="ok">+ ' + fmt(d) + ' · rendimientos: quedan anotados al guardar</span>' : '<span class="' + (d > 0 ? 'ok' : 'mal') + '">' + (d > 0 ? '+ ' : '− ') + fmt(Math.abs(d)) + ' · al guardar queda igual a ' + esc(entidadNu()) + '</span>';
    if (id.indexOf('cq-ap-') === 0) return '<span class="' + (d > 0 ? 'ok' : 'mal') + '">' + (d > 0 ? 'El banco tiene ' + fmt(d) + ' más' : 'El banco tiene ' + fmt(-d) + ' menos') + ' · al guardar el bolsillo queda igual al banco</span>';
    if (id === 'cq-efectivo') return '<span class="' + (d > 0 ? 'ok' : 'mal') + '">' + (d > 0 ? 'Tiene ' + fmt(d) + ' más' : 'Faltan ' + fmt(-d)) + ' · al guardar queda contado</span>';
    return Math.abs(d) < 2000 ? '<span class="ok">' + (d > 0 ? '+ ' : '− ') + fmt(Math.abs(d)) + ' · centavos o rendimientos: se ajusta solo</span>' : '<span class="' + (d > 0 ? 'ok' : 'mal') + '">' + (d > 0 ? '+ ' + fmt(d) + ' de más en el banco' : 'Faltan ' + fmt(-d)) + ' · abajo le digo qué hacer</span>';
  }
  function renderCuadre() {
    var el = $('cuadre'), toca = cuadreToca();
    if (!S.cuadreAbierto && !toca) { el.hidden = true; return; }
    el.hidden = false;
    var u = ultimoCuadre();
    if (!S.cuadreAbierto) {
      setHTML(el, '<div class="cc-rep e-padding-0-background-none-backdrop-filter-none" >' + icoC('cuadre', '#FFC84A') + '<span class="t"><small>Cuadre de la semana</small><b class="e-font-family-var-font-body-font-size-0p95rem-font">' + (u ? 'El último fue el ' + fCorta(u) : 'Es el primero') + '</b></span>' +
        '<button type="button" class="cc-btn sol" data-abrir-cuadre="1">Cuadrar</button></div>');
      return;
    }
    var shC = saldoHoy(), e = shC.e, vis = apartadosVisibles().filter(function (c) { return !sobreDisp(c); }), nb = banco() || 'el banco';
    var h = '<div class="h1 e-display-flex-justify-content-space-between-align" ><h2 class="e-margin-0">Cuadre por cuenta</h2><button type="button" class="cc-cerrar" data-cuadre-cancelar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<p class="hint e-margin-0" >Abra cada app y escriba lo que dice hoy. Lo que deje en blanco no se cambia.</p>' +
      (e.diaPago ? '<p class="aviso">Hoy es día de pago. Si ya le entró la plata, haga primero el ritual en Pago y vuelva al cuadre; si todavía no entra, siga normal.</p>' : avisoPagoCerca()) +
      cajaCuadre('cq-dispo', 'banco', '#FDDA24', 'Disponible ' + nb, shC.disponible) +
      vis.map(function (c) { return cajaCuadre('cq-ap-' + c.id, estiloCat(c).i, vivo(estiloCat(c).c), 'Bolsillo ' + c.nombre, saldoApartado(c)); }).join('') +
      cajaCuadre('cq-cajita', 'cajita', MORADO, nombreAhorro(), saldoCajita()) +
      cajitasExtra().filter(function (c) { var tp = c.tipo || 'cajita'; return tp === 'cajita' || tp === 'cdt'; }).map(function (c) { return cajaCuadre('cq-caj-' + c.id, 'cajita', MORADO, c.nombre, saldoCaj('caj:' + c.id)); }).join('') +
      cajaCuadre('cq-efectivo', 'billete', '#A6E36B', 'Efectivo', shC.efectivo);
    if (e.pendientes.length) {
      h += '<h3 class="e-margin-6px-2px-0">¿Ya hizo esto de la quincena?</h3><p class="hint e-margin-0" >Mientras no lo marque, la app cuenta esa plata como si siguiera en el disponible.</p>' +
        e.pendientes.map(function (x) { return '<div class="fila e-align-items-center" ><span>' + esc(x.nombre) + ' · <b class="num">' + fmt(x.monto) + '</b></span><button type="button" class="link fuerte" data-cuadre-hecho="' + esc(x.key) + '" data-ini="' + esc(x.ini) + '" data-monto-hecho="' + x.monto + '">Ya lo hice</button></div>'; }).join('');
    }
    h += '<p class="cc-h3 e-margin-6px-2px-0" >' + esc(nb) + ' + Efectivo</p><div id="cuadreRes" class="reparto">' + resultadoCuadre() + '</div>' +
      '<button type="button" class="primary" data-cuadre-guardar="1">Guardar cuadre</button>';
    setHTML(el, h);
  }
  function actualizarCuadre() {
    var b = $('cuadreRes'); if (b) b.innerHTML = resultadoCuadre();
    document.querySelectorAll('#cuadre input[data-app]').forEach(function (i) { var d = $('dif-' + i.id); if (d) d.innerHTML = difCuadre(i.id, Number(i.getAttribute('data-app')) || 0); });
  }
