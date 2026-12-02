  /* ---------- Mes ---------- */
  function semanas(mes) {
    var out = [], d1 = mes + '-01', fin = mes + '-' + pad(diasMes(mes)), a = d1;
    while (a <= fin) {
      var dow = parseF(a).getDay(), b = addDias(a, dow === 0 ? 0 : 7 - dow);
      if (b > fin) b = fin;
      out.push({ a: a, b: b }); a = addDias(b, 1);
    }
    return out;
  }
  function barras(rows, max) {
    return '<div class="barras">' + rows.map(function (r) {
      var w = max > 0 ? Math.max(2, Math.round(r.v / max * 100)) : 0;
      return '<div class="b"><span title="' + esc(r.k) + '">' + esc(r.k) + '</span><div class="barra acc"><i style="width:' + w + '%"></i></div><span class="num">' + fmt(r.v) + '</span></div>';
    }).join('') + '</div>';
  }
  function columnas(rows) {
    var max = Math.max.apply(null, rows.map(function (x) { return Math.abs(x.v); }).concat([1]));
    return '<div class="columnas">' + rows.map(function (x) { var hgt = Math.max(3, Math.round(Math.abs(x.v) / max * 96)); return '<div><b>' + esc(x.t || '') + '</b><i class="' + (x.v < 0 ? 'neg' : '') + '" style="height:' + hgt + 'px"></i><span>' + esc(x.k) + '</span></div>'; }).join('') + '</div>';
  }
  function cortoNum(n) { if (S.discreto) return '•••'; var a = Math.abs(n), s = n < 0 ? '−' : ''; return s + (a >= 1e6 ? (Math.round(a / 1e5) / 10).toString().replace('.', ',') + ' M' : Math.round(a / 1000) + ' mil'); }
  function renderMes() {
    var box = $('mesBody'), graf = false, seg = $('mesSeg'); if (seg) seg.hidden = true;
    if (S.mesVista !== 'renta') S.mesVista = 'resumen';
    document.querySelectorAll('[data-mesvista]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mesvista') === S.mesVista)); });
    var m = S.mes, a = m + '-01', b = m + '-' + pad(diasMes(m)), gs = gastosEntre(a, b), cats = S.cats || [];
    var u = usoEntre(a, b);
    if (graf) { setHTML(box, graficosMes(m, a, b, gs, u)); return; }
    if (S.mesVista === 'viene') { setHTML(box, htmlViene()); return; }
    if (S.mesVista === 'renta') { setHTML(box, '<button type="button" class="aj-volver mes-volver" data-mesvista="resumen">' + svg('volver', 18) + 'Mes</button>' + htmlRenta()); return; }
    var pres = sum(cats.filter(function (c) { return !c.reembolsable; }), function (c) { return presMes(c, m) + extraEntre(c.id, a, b) - salidaEntre(c.id, a, b); });
    var ingresos = 0, aCajita = 0;
    Object.keys(S.pagos).forEach(function (k) {
      if (mesDe(k) !== m || k < inicioApp()) return;
      var mk = (S.pagos[k] && S.pagos[k].marcas) || {};
      Object.keys(mk).forEach(function (key) { if (!mk[key].hecho) return; if (key.indexOf('ing:') === 0) ingresos += Number(mk[key].monto) || 0; if (key === 'cajita') aCajita += Number(mk[key].monto) || 0; });
    });
    var ingMes = S.ingresos.filter(function (i) { return mesDe(i.fecha) === m; });
    ingresos += sum(ingMes.filter(ingresoReal), function (i) { return i.monto; });
    aCajita += sum(ingMes.filter(function (i) { return destinoDe(i) === 'cajita'; }), ingADestino);
    var prestado = sum(S.prestamos.filter(function (x) { return mesDe(x.fecha) === m; }), function (x) { return x.monto; });
    var lePagaron = sum(ingMes.filter(function (i) { return i.tipo === 'prestamo'; }), function (i) { return i.monto; });
    var aDeudas = 0;
    S.deudas.forEach(function (d) { pagosDeuda(d).forEach(function (p) { if (mesDe(p.fecha) === m) aDeudas += p.monto; }); });
    var retMes = S.retiros.filter(function (r) { return mesDe(r.fecha) === m; }), sacado = sum(retMes, function (r) { return r.monto; });
    var sinEmerg = sum(retMes.filter(function (r) { return r.valido !== 'si'; }), function (r) { return r.monto; });
    var actualM = m === mesDe(hoy()), pctM = pres > 0 ? Math.max(0, Math.min(100, Math.round(u.gastado / pres * 100))) : 0;
    var html = '<section class="resumen"><div class="hero-top"><p class="eyebrow">Gastó ' + (actualM ? 'este mes' : 'en ' + esc(mesLabel(m))) + '</p><span class="eyebrow">de ' + fmt(pres) + '</span></div>' +
      '<p class="big num">' + fmt(u.gastado) + '</p>' +
      (pres > 0 ? '<div class="hero-bar' + (u.gastado > pres ? ' neg' : '') + '" role="img" aria-label="Gastó el ' + pctM + '% del plan"><i style="width:' + pctM + '%"></i></div>' : '') +
      '<div class="mini2"><div><span>' + svg('ingreso', 15) + 'Entró</span><b>' + fmt(ingresos) + '</b></div><div><span>' + svg('cajita', 15) + 'A la Cajita</span><b>' + fmt(aCajita) + '</b></div></div>' + marcasMes(m) + '</section>' + conductaMes(m);
    var otros = [];
    if (aDeudas) otros.push(['tarjeta', 'Pagó a deudas', aDeudas]);
    if (sacado) otros.push(['saque', 'Sacó de la Cajita' + (sinEmerg ? ' (' + fmt(sinEmerg) + ' sin emergencia)' : ''), sacado]);
    if (prestado) otros.push(['presta', 'Prestó', prestado]);
    if (lePagaron) otros.push(['personas', 'Le pagaron', lePagaron]);
    if (otros.length) html += '<section class="card e-gap-0-padding-top-8px-padding-bottom-8px" >' + otros.map(function (o) { return '<div class="cat-fila">' + '<span class="ico-cat e-c-5f6b60" >' + svg(o[0], 17) + '</span><span>' + esc(o[1]) + '</span><b>' + fmt(o[2]) + '</b></div>'; }).join('') + '</section>';
    if (!gs.length) html += '<p class="vacio">No hay gastos anotados en ' + mesLabel(m) + '.</p>';
    else {
      var vis = cats.filter(function (c) { if (u.porCat[c.id] > 0) return true; if (!activo(c)) return false; return presMes(c, m) > 0 || (Number(c.presupuesto) === 0 && !(c.soloMeses && c.soloMeses.length)); });
      var pcM = catPrincipal(), conBolsa = pcM && !fueraDeBolsa(pcM, m);
      var prM = function (c) { return presMes(c, m) + extraEntre(c.id, a, b) - salidaEntre(c.id, a, b); };
      var deBolsa = function (c) { return conBolsa && enBolsa(c) && c !== pcM && prM(c) <= 0; };
      if (conBolsa && vis.indexOf(pcM) < 0) vis.unshift(pcM);
      var fila = function (c, g, pr, sub) {
        var e = estiloCat(c), pc = pr > 0 ? Math.min(100, Math.round(g / pr * 100)) : (g > 0 ? 100 : 0), cls = pr > 0 ? (g > pr ? 'estado-over' : (g / pr >= 0.8 ? 'estado-warn' : 'estado-ok')) : (g > 0 ? 'estado-over' : 'estado-zero');
        return '<div class="cat-fila ' + cls + (sub ? ' sub' : '') + '"><span class="ico-cat" style="--c:' + e.c + '">' + svg(e.i, 17) + '</span><span class="e-min-width-0"><span class="e-display-block-overflow-hidden-text-overflow-elli">' + esc(c.nombre) + '</span>' +
          (sub ? '<small class="hint e-margin-0" >dentro de ' + esc(nombreBolsa()) + '</small>' : '<span class="barra"><i style="width:' + pc + '%;background:' + e.c + '"></i></span>') + '</span><b>' + fmt(g) + (pr > 0 && !sub ? '<small class="hint e-display-block-text-align-right-margin-0-font-wei" >de ' + cortoNum(pr) + '</small>' : '') + '</b></div>';
      };
      /* v17.2 (propuesta) · Arriba solo las categorías con gastos; las demás quedan plegadas. */
      var filasC = vis.map(function (c) {
        var sub = deBolsa(c), g = sub ? (u.porCat[c.id] || 0) : (conBolsa && c === pcM ? sum(cats.filter(function (x) { return x === pcM || deBolsa(x); }), function (x) { return u.porCat[x.id] || 0; }) : (u.porCat[c.id] || 0));
        return { g: g, fija: c === pcM, h: sub ? fila(c, g, 0, true) : fila(c, g, prM(c)) };
      });
      var conG = filasC.filter(function (x) { return x.g > 0 || x.fija; }), sinG = filasC.filter(function (x) { return !(x.g > 0 || x.fija); }), abC = !!S.abiertos.mesCats;
      html += '<section class="card e-gap-0" ><div class="cab e-margin-bottom-6px" ><h2>Categorías</h2></div>' + conG.map(function (x) { return x.h; }).join('') +
        (sinG.length ? (abC ? sinG.map(function (x) { return x.h; }).join('') : '') + '<button type="button" class="cat-mas" data-abre-toggle="mesCats" aria-expanded="' + abC + '"><span>' + (abC ? 'Ocultar las que no tienen gastos' : 'Ver las ' + sinG.length + ' sin gastos') + '</span><span>' + (abC ? '⌃' : '›') + '</span></button>' : '') + '</section>';
      html += '<button type="button" class="link e-justify-self-center" data-exportar="1" >' + svg('tabla', 18) + ' Descargar ' + mesLabel(m) + ' para Excel</button>';
    }
    html += carrusel('mesGraf', secciones(graficosMes(m, a, b, gs, u))) + '<button type="button" class="fila-card" data-mesvista="renta">' + svg('factura', 22) + '<span><b>Renta ' + m.slice(0, 4) + '</b><small>Ingresos, PILA y patrimonio para la DIAN</small></span><span class="f">›</span></button>';
    setHTML(box, html);
    restaurarCarr();
  }
  /* v15 · Lo que viene: la plata esperada (en gris hasta que llegue), lo que toca pagar y apartar, hasta el fin del mes
     subsiguiente, y la cuenta de si alcanza (sin contar la Cajita). */
  var DIAS3 = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
  function eventosViene() {
    var t = hoy(), lim = addMes(mesDe(t), 2), fin = lim + '-' + pad(diasMes(lim)), ev = [], gastoQ = 0;
    var cur = periodoDe(t), q = cur;
    for (var n = 0; n < 12 && q.inicio <= fin; n++, q = perSig(q)) {
      var it = itemsPago(q), fq = entroPago(q.inicio) > t ? q.inicio : t;
      it.ing.forEach(function (i) { var m = marca(q.inicio, 'ing:' + i.id); if (m && m.hecho) return; ev.push({ f: q.inicio < t ? t : q.inicio, n: i.nombre, v: it.val('ing:' + i.id, Number(i.monto) || 0), tipo: 'ing' }); });
      it.fij.forEach(function (f) { var m = marca(q.inicio, 'fijo:' + f.id); if (m && m.hecho) return; ev.push({ f: fq, n: f.nombre, v: -it.val('fijo:' + f.id, montoFijo(f, q)), tipo: 'fijo' }); });
      if (q.inicio !== cur.inicio && !arrancoPer(q)) {
        var dq = sum((S.cats || []).filter(function (c) { return enDisponible(c) && c !== catPorAsignar(); }), function (c) { return presPer(c, q); });
        var aq = sum((S.cats || []).filter(esApartado), function (c) { var m = marca(q.inicio, 'bol:' + c.id); return m && m.hecho ? 0 : presPer(c, q); });
        if (dq + aq > 0) { ev.push({ f: q.desde, n: nombreBolsa() + ' y bolsillos de la quincena', v: -(dq + aq), tipo: 'quincena' }); gastoQ += dq + aq; }
      }
    }
    paraPagarFijos().forEach(function (x) { ev.push({ f: x.vence < t ? t : x.vence, n: x.nombre, v: 0, tipo: 'apartado', monto: x.monto }); });
    planL('anuales').forEach(function (a) { var f = proximaAnual(a, t); if (f && f <= fin) ev.push({ f: f, n: a.nombre, v: 0, tipo: 'nota', monto: Number(a.monto) || 0, sub: a.bolsillo ? 'Sale del bolsillo' : '' }); });
    planL('fechas').forEach(function (x) { if (x.fecha >= t && x.fecha <= fin) ev.push({ f: x.fecha, n: x.texto, v: 0, tipo: 'nota' }); });
    ev = ev.filter(function (e) { return e.f <= fin; }).sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : 0); });
    return { ev: ev, fin: fin };
  }
  /* v15 · Renta: lo que pide el contador, con lo que usted ya registra. */
  function datosRenta(anio) {
    var ing = {}, pila = 0, mesesPila = {};
    Object.keys(S.pagos).forEach(function (k) {
      var e = entroPago(k); if (e.slice(0, 4) !== anio) return;
      var mk = (S.pagos[k] && S.pagos[k].marcas) || {};
      Object.keys(mk).forEach(function (key) {
        var m = mk[key]; if (!m || !m.hecho) return;
        if (key.indexOf('ing:') === 0) { var id = key.slice(4), it = null; planL('ingresos').forEach(function (x) { if (x.id === id) it = x; }); var nom = it ? it.nombre.replace(/\s*\(.*\)\s*$/, '') : id; ing[nom] = (ing[nom] || 0) + (Number(m.monto) || 0); }
        if (/^fijo:pila/i.test(key)) { pila += Number(m.monto) || 0; mesesPila[mesDe(e)] = 1; }
      });
    });
    S.ingresos.forEach(function (i) { if (!ingresoReal(i) || i.tipo === 'prestamo' || i.tipo === 'reembolso' || i.fecha.slice(0, 4) !== anio) return; var nom = TIPOS_ING[i.tipo] || 'Otro ingreso'; ing[nom] = (ing[nom] || 0) + (Number(i.monto) || 0); });
    var h = historial()[anio + '-12'], actual = anio === hoy().slice(0, 4), pt = patrimonio();
    var pat = h && !actual ? { tiene: Number(h.tiene) || 0, debe: Number(h.debe) || 0, foto: true } : { tiene: pt.tiene + totalMeDeben(), debe: pt.debe, foto: false };
    return { ing: ing, pila: pila, meses: Object.keys(mesesPila).length, pat: pat };
  }
  function htmlRenta() {
    var anio = S.rentaAnio || hoy().slice(0, 4), r = datosRenta(anio), tot = 0;
    var filas = Object.keys(r.ing).map(function (k) { tot += r.ing[k]; return '<div class="cat-fila"><span class="ico-cat e-c-2e7a4e" >' + svg('ingreso', 17) + '</span><span>' + esc(k) + '</span><b>' + fmt(r.ing[k]) + '</b></div>'; }).join('');
    var h = '<section class="resumen"><div class="hero-top"><p class="eyebrow">Renta ' + esc(anio) + ' · ingresos que registró' + (inicioApp().slice(0, 4) === anio ? ' desde el ' + esc(fCorta(inicioApp())) : '') + '</p>' + infoBtn('renta', true) + '</div><p class="big num">' + fmt(tot) + '</p>' +
      '<div class="mini2"><div><span>' + svg('tarjeta', 15) + 'PILA pagada</span><b>' + fmt(r.pila) + '</b></div><div><span>' + svg('cajita', 15) + 'Patrimonio ' + (r.pat.foto ? 'al 31 dic' : 'hoy') + '</span><b>' + fmt(r.pat.tiene - r.pat.debe) + '</b></div></div>' +
      infoTxt('renta', 'Se arma con lo que marca en el ritual y lo que anota en Plata. Los reembolsos y los préstamos que le devuelven no son ingreso. El patrimonio es lo que tiene (cuentas, Cajitas, bolsillos) menos lo que debe; el del 31 de diciembre queda guardado solo.') + '</section>';
    h += '<section class="card e-gap-0" ><h2 class="e-margin-0-0-6px">Ingresos</h2>' + (filas || '<p class="vacio">Sin ingresos registrados en ' + esc(anio) + '.</p>') + '</section>';
    h += '<section class="card e-gap-0" ><h2 class="e-margin-0-0-6px">Seguridad social</h2><div class="cat-fila"><span class="ico-cat e-c-5f6b60" >' + svg('tarjeta', 17) + '</span><span>PILA (salud, pensión, ARL) · ' + r.meses + (r.meses === 1 ? ' mes' : ' meses') + '</span><b>' + fmt(r.pila) + '</b></div></section>';
    h += '<section class="card e-gap-0" ><h2 class="e-margin-0-0-6px">Patrimonio ' + (r.pat.foto ? 'al 31 dic' : 'hoy') + '</h2><div class="cat-fila"><span class="ico-cat e-c-9a6b00" >' + svg('cajita', 17) + '</span><span>Lo que tiene' + (r.pat.foto ? '' : ' (con lo que le deben)') + '</span><b>' + fmt(r.pat.tiene) + '</b></div><div class="cat-fila"><span class="ico-cat e-c-b23a2e" >' + svg('tarjeta', 17) + '</span><span>Lo que debe</span><b>' + fmt(r.pat.debe) + '</b></div></section>';
    h += '<button type="button" class="link" data-renta-excel="' + esc(anio) + '" style="justify-self:center">' + svg('tabla', 18) + ' Descargar para el contador (Excel)</button>';
    return h;
  }
  function excelRenta(anio) {
    var r = datosRenta(anio);
    var ing = Object.keys(r.ing).map(function (k) { return { Concepto: k, Valor: Math.round(r.ing[k]) }; });
    var pila = [{ Concepto: 'PILA pagada (salud, pensión, ARL)', Meses: r.meses, Valor: Math.round(r.pila) }];
    var pat = [{ Concepto: 'Lo que tiene', Valor: Math.round(r.pat.tiene) }, { Concepto: 'Lo que debe', Valor: Math.round(r.pat.debe) }, { Concepto: 'Patrimonio', Valor: Math.round(r.pat.tiene - r.pat.debe) }];
    S.deudas.forEach(function (d) { var v = Math.round(saldoDeuda(d)); if (v > 0) pat.push({ Concepto: 'Deuda · ' + d.nombre, Valor: v }); });
    try { compartirArchivo('renta-' + anio + '.xlsx', libroXLSX([['Ingresos', ing], ['PILA', pila], ['Patrimonio', pat]]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
    catch (e) { toast('No se pudo preparar el archivo'); }
  }
  /* Para los gráficos nuevos: lo que entró y salió en un mes (por caja: las compras con tarjeta cuentan cuando se paga la tarjeta). */
  function entroSalio(k) {
    var a = k + '-01', b = k + '-' + pad(diasMes(k)), ini = inicioApp(), entro = 0, salio = 0;
    Object.keys(S.pagos).forEach(function (pk) {
      if (mesDe(pk) !== k || pk < ini) return;
      var mk = (S.pagos[pk] && S.pagos[pk].marcas) || {};
      Object.keys(mk).forEach(function (key) { if (!mk[key] || !mk[key].hecho) return; if (key.indexOf('ing:') === 0) entro += Number(mk[key].monto) || 0; if (key.indexOf('fijo:') === 0) salio += Number(mk[key].monto) || 0; });
    });
    entro += sum(S.ingresos.filter(function (i) { return i.fecha >= a && i.fecha <= b && ingresoReal(i) && i.tipo !== 'reembolso' && i.tipo !== 'prestamo'; }), function (i) { return i.monto; });
    salio += sum(gastosEntre(a, b).filter(function (g) { var c = catPorId(g.categoria); return !medio(g.medio).tarjeta && !(c && c.reembolsable); }), function (g) { return g.monto; });
    salio += sum(S.abonos.filter(function (x) { return x.fecha >= a && x.fecha <= b; }), function (x) { return x.monto; });
    return { entro: Math.round(entro), salio: Math.round(salio) };
  }
  function finDeuda(d) {
    var s = saldoDeuda(d), cuota = Number(d.cuota) || 0;
    if (s <= 0) return null;
    var pr = proyectar(d, s, 0);
    if (pr && pr.nunca) return { d: d, s: s, nunca: true };
    if (pr && pr.filas && pr.filas.length) return { d: d, s: s, meses: pr.meses, fin: pr.fin };
    if (!cuota) return { d: d, s: s, sinCuota: true };
    var n = Math.ceil(s / cuota), primero = Number(d.diaPago) ? proximaFechaDia(Number(d.diaPago)) : fechaDia(addMes(mesDe(hoy()), 1), 1);
    return { d: d, s: s, meses: n, fin: fechaDia(addMes(mesDe(primero), n - 1), Number(d.diaPago) || 1) };
  }
  function nombreDeuda(d) { var c = corto(d).replace(/^(la|el) /, ''); return c.charAt(0).toUpperCase() + c.slice(1); }
  function graficoFinDeudas() {
    var l = S.deudas.map(finDeuda).filter(Boolean), conFin = l.filter(function (x) { return x.meses; });
    if (!l.length) return '';
    var max = Math.max.apply(null, conFin.map(function (x) { return x.meses; }).concat([1]));
    l.sort(function (a, b) { return (a.meses || 999) - (b.meses || 999); });
    return '<section class="card">' + cab('Cuándo termina cada deuda', 'grafFin') + infoTxt('grafFin', 'Con la cuota de hoy, los intereses estimados y sin compras nuevas. Si paga más, o si cambia la cuota, la fecha se mueve.') +
      '<div class="fin-deuda">' + l.map(function (x) {
        var der = x.nunca ? 'Con esta cuota no baja' : (x.sinCuota ? 'Sin cuota fija' : mesCorto(x.fin) + ' · ' + x.meses + (x.meses === 1 ? ' cuota' : ' cuotas'));
        var pct = x.meses ? Math.max(4, Math.round(x.meses / max * 100)) : 0;
        return '<div class="fd"><div class="fila"><span>' + esc(nombreDeuda(x.d)) + '</span><span>' + der + '</span></div><div class="barra acc"><i style="width:' + pct + '%"></i></div></div>';
      }).join('') + '</div></section>';
  }
  function graficosMes(m, a, b, gs, u) {
    var html = '';
    if (gs.length) {
      /* v17.1 · Sin la dona "En qué se fue": las Categorías de arriba ya muestran cada bolsa con su barra. */

      var sem = semanas(m).map(function (w) { var v = sum(gs.filter(function (g) { return g.fecha >= w.a && g.fecha <= w.b; }), function (g) { return g.monto; }); return { k: fCorta(w.a).split(' ')[0] + '–' + fCorta(w.b).split(' ')[0], v: v, t: v ? cortoNum(v) : '' }; });
      html += '<section class="card"><h2>Semana a semana</h2>' + columnas(sem) + '</section>';
      var notas = {};
      gs.forEach(function (g) { var c = catPorId(g.categoria), k = (g.nota || '').trim() || (c ? c.nombre : 'Sin nota'), kk = k.toLowerCase(); if (!notas[kk]) notas[kk] = { k: k, v: 0, n: 0 }; notas[kk].v += Number(g.monto) || 0; notas[kk].n++; });
      var top = Object.keys(notas).map(function (k) { return notas[k]; }).sort(function (x, y) { return y.v - x.v; }).slice(0, 6);
      html += '<section class="card"><h2>En qué se le va</h2>' + barras(top.map(function (x) { return { k: x.k + (x.n > 1 ? ' (' + x.n + ')' : ''), v: x.v }; }), top.length ? top[0].v : 0) + '</section>';
      var pm = MEDIOS.map(function (md) { return { k: md.nombre, v: sum(gs.filter(function (g) { return g.medio === md.id; }), function (g) { return g.monto; }) }; }).filter(function (x) { return x.v > 0; });
      html += '<section class="card"><h2>Con qué pagó</h2>' + barras(pm, Math.max.apply(null, pm.map(function (x) { return x.v; }).concat([0]))) + '</section>';
    } else html += '<p class="vacio">No hay gastos anotados en ' + mesLabel(m) + '.</p>';
    var pm0 = addMes(m, -1), pa0 = pm0 + '-01', pb0 = pm0 + '-' + pad(diasMes(pm0)), nomAnt = MESES[+pm0.slice(5) - 1];
    if (gs.length || gastosEntre(pa0, pb0).length) {
      if (pb0 < inicioApp()) html += '<section class="card"><h2>Comparado con ' + nomAnt + '</h2><p class="hint">Empezó a usar la app en ' + MESES[+mesDe(inicioApp()).slice(5) - 1] + ': desde el próximo mes podrá comparar.</p></section>';
      else {
        var u0 = usoEntre(pa0, pb0), ids = {};
        Object.keys(u.porCat).concat(Object.keys(u0.porCat)).forEach(function (k) { ids[k] = 1; });
        var fil = Object.keys(ids).map(function (k) { var c = catPorId(k); return { k: c ? c.nombre : 'Sin categoría', v: u.porCat[k] || 0, d: (u.porCat[k] || 0) - (u0.porCat[k] || 0) }; }).filter(function (x) { return x.v || x.d; }).sort(function (x, y) { return y.v - x.v; });
        var dt = u.gastado - u0.gastado, lab = function (d) { return d > 0 ? '<span class="mas">▲ ' + fmt(d) + '</span>' : (d < 0 ? '<span class="menos">▼ ' + fmt(-d) + '</span>' : '<span class="hint">igual</span>'); };
        html += '<section class="card">' + cab('Comparado con ' + nomAnt, 'grafComp') + infoTxt('grafComp', 'Lo que gastó este mes en cada categoría y cuánto más (▲, en rojo) o menos (▼, en verde) que en ' + nomAnt + '.') +
          '<div class="comp"><div class="c"><b>Total</b><b class="num">' + fmt(u.gastado) + '</b>' + lab(dt) + '</div>' + fil.slice(0, 6).map(function (x) { return '<div class="c"><span>' + esc(x.k) + '</span><span class="num">' + fmt(x.v) + '</span>' + lab(x.d) + '</div>'; }).join('') + '</div>' + (fil.length > 6 ? '<p class="hint">Y ' + (fil.length - 6) + ' categorías más con menos cambio.</p>' : '') + '</section>';
      }
    }
    var desde = mesDe(inicioApp()), lista = [];
    for (var mk = m, n = 0; n < 6 && mk >= desde; n++, mk = addMes(mk, -1)) lista.unshift(mk);
    if (lista.length) {
      var es = lista.map(function (k) { var x = entroSalio(k); x.k = MESES[+k.slice(5) - 1].slice(0, 3); return x; }), mx = Math.max.apply(null, es.map(function (x) { return Math.max(x.entro, x.salio); }).concat([1]));
      html += '<section class="card">' + cab('Lo que entró y lo que salió', 'grafES') + infoTxt('grafES', 'Entró: sueldo e ingresos extra. Salió: gastos, pagos fijos y abonos (la tarjeta cuenta cuando la paga). La diferencia quedó para la Cajita y los bolsillos.') +
        '<div class="par">' + es.map(function (x) { var he = Math.max(2, Math.round(x.entro / mx * 96)), hs = Math.max(2, Math.round(x.salio / mx * 96)); return '<div><div class="dos"><i style="height:' + he + 'px"></i><i class="g" style="height:' + hs + 'px"></i></div><span>' + x.k + '</span></div>'; }).join('') + '</div>' +
        '<div class="ley-es"><span><i></i>Entró</span><span><i class="g"></i>Salió</span></div>' +
        '<p class="hint e-margin-6px-0-0" >' + esc(mesLabel(m)) + ': entró ' + fmt(es[es.length - 1].entro) + ' y salió ' + fmt(es[es.length - 1].salio) + '.</p></section>';
    }
    var h = historial(), meses = Object.keys(h).sort().slice(-6), pt = patrimonio();
    var hist = meses.map(function (k) { var e = h[k]; var v = (Number(e.tiene) || 0) - (Number(e.debe) || 0); return { k: MESES[+k.slice(5) - 1].slice(0, 3), v: v, t: cortoNum(v) }; });
    html += '<section class="card">' + cab('Patrimonio mes a mes', 'grafPat') + infoTxt('grafPat', 'Una foto por mes: la Cajita, sus bolsillos y la plata del día, menos las deudas registradas en la app. Hoy: tiene ' + fmt(pt.tiene) + ' y debe ' + fmt(pt.debe) + '.') +
      (hist.length ? columnas(hist) + (hist.length < 2 ? '<p class="hint">Cada mes se suma una barra.</p>' : '') : '<p class="vacio">La primera foto se guarda al sincronizar.</p>') + '</section>';
    var pj = proyeccionCajita(8);
    return html;
  }
  /* Seguridad: modo discreto y Face ID */
  /* v14: Ajustes es una lista con íconos; cada fila abre su parte (Mi plan, Apariencia, Conexión) o hace la acción. */
  function filaAj(ico, txt, sub, attr, der) { return '<button type="button" class="fila-aj" ' + attr + '><span class="cp-ico">' + svg(ico, 20) + '</span><span>' + esc(txt) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + (der || '<span class="f">›</span>') + '</button>'; }

  function temaActual() { try { var t = localStorage.getItem('cc.cielo'); return t === 'noche' || t === 'dia' ? t : 'auto'; } catch (e) { return 'auto'; } }
  function ponerTema(t) {
    try { if (t === 'auto') localStorage.removeItem('cc.cielo'); else localStorage.setItem('cc.cielo', t); } catch (e) {}
    window.ccPonerCielo(); render();
  }
  function renderAjustesPantalla() {
    var v = S.ajVista || '';
    $('ajTitulo').textContent = { plan: 'Mi plan', tema: 'Cielo', conexion: 'Conexión y actualización' }[v] || 'Ajustes';
    $('seguridad').hidden = !!v; $('ajustesCard').hidden = v !== 'plan'; $('aparienciaCard').hidden = v !== 'tema';
    $('conexionCard').hidden = v !== 'conexion'; $('acercaCard').hidden = v !== 'conexion';
    if (!v) renderSeguridad();
    var t = temaActual();
    var sol = window.ccSol(new Date()), hm = function (m) { var h = Math.floor(m / 60), mi = Math.round(m % 60); if (mi === 60) { h++; mi = 0; } return (h > 12 ? h - 12 : h) + ':' + pad(mi) + (h >= 12 ? ' p. m.' : ' a. m.'); };
    setHTML($('aparienciaCard'), '<div class="seg" role="group" aria-label="Cielo">' + [['auto', 'Según la hora'], ['noche', 'Siempre noche'], ['dia', 'Siempre día']].map(function (x) { return '<button type="button" data-elegir-tema="' + x[0] + '" aria-pressed="' + (t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<p class="hint e-margin-0" >' + (t === 'auto' ? 'El fondo es el cielo de Medellín y sigue al sol de cada día. Hoy el sol sale a las ' + hm(sol.sale) + ' y se oculta a las ' + hm(sol.oculta) : 'Siempre ' + (t === 'noche' ? 'de noche' : 'de día') + '.') + '</p>' +
      (t === 'auto' ? '<div class="cc-cta e-margin-0" >' + [['Madrugada', sol.sale - 60, sol.sale + 30], ['Día', sol.sale + 30, (sol.sale + sol.oculta) / 2 + 25], ['Sol', (sol.sale + sol.oculta) / 2 + 25, sol.oculta - 75], ['Atardecer', sol.oculta - 75, sol.oculta + 90], ['Noche', sol.oculta + 90, sol.sale - 60 + 1440]].map(function (x) { return '<div class="c1"><span class="t">' + x[0] + '</span><span class="v e-font-size-0p9rem" >' + hm(x[1] % 1440) + ' a ' + hm(x[2] % 1440) + '</span></div>'; }).join('') + '</div>' : '') +
      '<div><label class="lbl" for="ajNombre">Cómo lo saludo</label><input id="ajNombre" type="text" maxlength="30" autocapitalize="words" placeholder="Su nombre" value="' + esc((S.plan && S.plan.app && S.plan.app.nombre) || '') + '"></div>' +
      '<div class="botones"><button type="button" class="sec accent" data-guardar-nombre="1">Guardar el nombre</button></div>');
    setHTML($('acercaCard'), '<div class="aj-fila"><span>Cuentas Claras · versión ' + VERSION_APP + '</span><button type="button" class="sec" data-actualizar="1">Buscar actualización</button></div>' +
      '<p class="hint e-margin-0" >Instala la versión nueva sin cerrar la app.</p>');
  }
  function buscarActualizacion(btn) {
    if (btn) btn.disabled = true;
    toast('Buscando…');
    fetch('./index.html?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); }).then(function (txt) {
      var m = txt.match(/VERSION_APP = '([^']+)'/), nueva = m && m[1];
      if (!nueva || nueva === VERSION_APP) { toast('Ya tiene la última versión (' + VERSION_APP + ')'); if (btn) btn.disabled = false; return; }
      toast('Instalando la versión ' + nueva + '…');
      var sw = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration() : Promise.resolve(null);
      sw.then(function (reg) { return reg ? reg.update() : null; }).catch(function () {}).then(function () { setTimeout(function () { location.reload(); }, 700); });
    }).catch(function () { toast('Sin internet: intente más tarde'); if (btn) btn.disabled = false; });
  }
  function compartirArchivo(nombre, datos, tipo) {
    var archivo = new File([datos], nombre, { type: tipo });
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) { navigator.share({ files: [archivo], title: nombre }).catch(function () {}); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  /* Excel sin librerías: un .xlsx es un zip con XML adentro. Se arma aquí mismo (sin comprimir), así la app no baja
     código de terceros para preparar el archivo y funciona sin internet. */
  var CRC_T = null;
  function crc32(u8) {
    if (!CRC_T) { CRC_T = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } }
    var crc = -1; for (var i = 0; i < u8.length; i++) crc = CRC_T[(crc ^ u8[i]) & 255] ^ (crc >>> 8);
    return (crc ^ -1) >>> 0;
  }
  function zipSinComprimir(archivos) {
    var enc = new TextEncoder(), partes = [], central = [], off = 0, total = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    archivos.forEach(function (f) {
      var nombre = enc.encode(f[0]), d = enc.encode(f[1]), crc = crc32(d), sz = d.length;
      var lh = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(sz), u32(sz), u16(nombre.length), u16(0));
      partes.push(new Uint8Array(lh), nombre, d);
      central.push([new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(sz), u32(sz), u16(nombre.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nombre]);
      off += lh.length + nombre.length + sz;
    });
    var cdIni = off, cdTam = 0;
    central.forEach(function (c) { partes.push(c[0], c[1]); cdTam += c[0].length + c[1].length; });
    partes.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(archivos.length), u16(archivos.length), u32(cdTam), u32(cdIni), u16(0))));
    partes.forEach(function (x) { total += x.length; });
    var out = new Uint8Array(total), pos = 0; partes.forEach(function (x) { out.set(x, pos); pos += x.length; });
    return out;
  }
  function xmlEsc(v) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colLetra(i) { var t = ''; for (i = i + 1; i > 0; i = Math.floor((i - 1) / 26)) t = String.fromCharCode(65 + (i - 1) % 26) + t; return t; }
  function hojaXML(filas) {
    var cols = []; filas.forEach(function (f) { Object.keys(f).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); });
    if (!cols.length) cols = [' '];
    var anchos = cols.map(function (k) { return Math.max(8, String(k).length + 2); });
    var celda = function (v, c, r, est) {
      var ref = colLetra(c) + r;
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (Math.round(v) === v ? ' s="2"' : '') + '><v>' + v + '</v></c>';
      if (v == null || v === '') return '';
      anchos[c] = Math.min(60, Math.max(anchos[c], String(v).length + 2));
      return '<c r="' + ref + '" t="inlineStr"' + (est ? ' s="' + est + '"' : '') + '><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
    };
    var cuerpo = '<row r="1">' + cols.map(function (k, c) { return celda(k, c, 1, 1); }).join('') + '</row>' +
      filas.map(function (f, i) { return '<row r="' + (i + 2) + '">' + cols.map(function (k, c) { return celda(f[k], c, i + 2); }).join('') + '</row>'; }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<cols>' + anchos.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' +
      '<sheetData>' + cuerpo + '</sheetData></worksheet>';
  }
  function libroXLSX(hojas) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006';
    var nombres = hojas.map(function (h) { return xmlEsc(String(h[0]).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)); });
    var archivos = [
      ['[Content_Types].xml', X + '<Types xmlns="' + P + '/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="' + P + '/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + R + '"><sheets>' +
        nombres.map(function (n, i) { return '<sheet name="' + n + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + P + '/relationships">' +
        hojas.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (hojas.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']
    ];
    hojas.forEach(function (h, i) { archivos.push(['xl/worksheets/sheet' + (i + 1) + '.xml', hojaXML(h[1].length ? h[1] : [{ ' ': 'Sin datos' }])]); });
    return zipSinComprimir(archivos);
  }
  function hojasDeDatos() {
    var t0 = hoy(), porFecha = function (a, b) { return a.fecha < b.fecha ? -1 : (a.fecha > b.fecha ? 1 : 0); };
    var gastos = S.gastos.slice().sort(porFecha).map(function (g) { var c = catPorId(g.categoria); return { Fecha: g.fecha, Categoría: c ? c.nombre : 'Sin categoría', Valor: Math.round(Number(g.monto) || 0), 'Con qué': medio(g.medio).nombre, Nota: g.nota || '' }; });
    var ingresos = S.ingresos.slice().sort(porFecha).map(function (i) { return { Fecha: i.fecha, Tipo: TIPOS_ING[i.tipo] || i.tipo || '', Valor: Math.round(Number(i.monto) || 0), Concepto: i.concepto || '', 'A dónde fue': i.destino ? nombreLugar(destinoDe(i)) : '' }; });
    var deudas = S.deudas.map(function (d) { var x = { Deuda: d.nombre, 'Saldo hoy': saldoDeuda(d), Cuota: Number(d.cuota) || 0, 'Día de pago': Number(d.diaPago) || '' }; if (tasaDe(d)) x['Interés mensual %'] = Math.round(tasaDe(d) * 10000) / 100; return x; });
    var pagos = []; S.deudas.forEach(function (d) { pagosDeuda(d).forEach(function (p) { pagos.push({ Fecha: p.fecha, Deuda: d.nombre, Valor: Math.round(Number(p.monto) || 0) }); }); }); pagos.sort(porFecha);
    var sus = planL('suscripciones').map(function (x) { return { Suscripción: x.nombre, 'Valor hoy': precioSus(x, t0), 'Día del cobro': Number(x.dia) || '', 'Con qué': medio(x.medio).nombre, 'Sube a': x.sube ? Number(x.sube.monto) : '', Desde: x.sube ? x.sube.fecha : '' }; });
    var deben = S.prestamos.slice().sort(porFecha).map(function (x) { return { Fecha: x.fecha, Persona: x.persona, Prestó: Math.round(Number(x.monto) || 0), 'Le falta pagar': saldoPrestamo(x), Nota: x.nota || '' }; });
    var retiros = S.retiros.slice().sort(porFecha).map(function (r) { return { Fecha: r.fecha, Valor: Math.round(Number(r.monto) || 0), Motivo: r.motivo || '' }; });
    return [['Gastos', gastos], ['Ingresos', ingresos], ['Deudas', deudas], ['Pagos a deudas', pagos], ['Suscripciones', sus], ['Me deben', deben], ['Retiros de la Cajita', retiros]];
  }
  function descargarDatos(btn) {
    try { compartirArchivo('cuentas-claras-' + hoy() + '.xlsx', libroXLSX(hojasDeDatos()), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
    catch (e) { toast('No se pudo preparar el archivo'); }
  }

