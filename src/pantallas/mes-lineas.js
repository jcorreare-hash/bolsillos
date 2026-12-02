  /* ===================== v16.1 · Mes =====================
     Gráficos: "En qué se fue" con líneas (barra de colores y una línea por categoría), sin anillo.
     Lo que viene: los meses van en botones; se ve uno a la vez (el de hoy primero) y se cambia con un toque. */
  function dona(rows) {
    var tot = sum(rows, function (r) { return r.v; }); if (!tot) return '';
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1]));
    return '<p class="cc-tot e-margin-top-6px-font-size-2rem" ><small>$</small>' + cifra(tot) + '</p><p class="cc-sub e-margin-top-2px" >Gastado en el mes</p>' +
      '<div class="cc-stack">' + rows.map(function (x) { return '<i style="background:' + x.c + ';flex:' + Math.round(x.v) + '"></i>'; }).join('') + '</div>' +
      '<div class="cc-lineas">' + rows.map(function (x) {
        return '<div class="cc-ln"><span class="pt" style="background:' + x.c + '"></span><span class="t">' + esc(x.k) + '<span class="bar"><i style="width:' + Math.max(2, Math.round(x.v / max * 100)) + '%;background:' + x.c + '"></i></span></span>' +
          '<span class="v">' + fmt(x.v) + '<small>' + Math.round(x.v / tot * 100) + ' %</small></span></div>';
      }).join('') + '</div>';
  }
  function htmlViene() {
    var r = eventosViene(), t = hoy(), pr = porRepartirHoy();
    var entra = sum(r.ev.filter(function (e) { return e.v > 0; }), function (e) { return e.v; }), sale = -sum(r.ev.filter(function (e) { return e.v < 0; }), function (e) { return e.v; });
    var margen = pr + entra - sale, alc = margen >= 0, pct = (pr + entra) > 0 ? Math.max(0, Math.min(100, Math.round(sale / (pr + entra) * 100))) : 100;
    var h = '<section class="resumen"><div class="hero-top"><p class="eyebrow">¿Le alcanza hasta el ' + esc(fCorta(r.fin)) + '?</p>' + infoBtn('viene', true) + '</div>' +
      '<p class="big num e-font-size-clamp-1p5rem-7vw-1p9rem" >' + (alc ? '✓ Sí · le sobran ' + fmt(margen) : 'Le faltan ' + fmt(-margen)) + '</p>' +
      '<div class="hero-bar' + (alc ? '' : ' neg') + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="mini2"><div><span>' + svg('ingreso', 15) + 'Tiene + le llega</span><b>' + fmt(pr + entra) + '</b></div><div><span>' + svg('tarjeta', 15) + 'Pagos y quincenas</span><b>' + fmt(sale) + '</b></div></div>' +
      infoTxt('viene', 'Suma ' + esc(nombrePR()) + ' y lo que espera que le llegue; resta los pagos fijos y la plata del día y bolsillos de las quincenas que vienen. No cuenta la Cajita ni lo que ya apartó. Lo esperado va en gris hasta que llegue.') + '</section>';
    var meses = [];
    r.ev.forEach(function (e) { var mm = mesDe(e.f); if (meses.indexOf(mm) < 0) meses.push(mm); });
    if (!meses.length) return h + '<p class="vacio">No hay nada previsto.</p>';
    var sel = meses.indexOf(S.vieneMes) >= 0 ? S.vieneMes : meses[0];
    h += '<div class="cc-meses" role="group" aria-label="Mes">' + meses.map(function (mm) {
      var n = r.ev.filter(function (e) { return mesDe(e.f) === mm; }).length;
      return '<button type="button" data-viene-mes="' + mm + '" aria-pressed="' + (mm === sel) + '">' + esc(MESES[+mm.slice(5) - 1].charAt(0).toUpperCase() + MESES[+mm.slice(5) - 1].slice(1)) + '<small>' + n + '</small></button>';
    }).join('') + '</div>';
    var evs = r.ev.filter(function (e) { return mesDe(e.f) === sel; });
    var en = sum(evs.filter(function (e) { return e.v > 0; }), function (e) { return e.v; }), sa = -sum(evs.filter(function (e) { return e.v < 0; }), function (e) { return e.v; });
    var out = '<section class="card viene"><div class="cc-mes-tot"><span>Entra <b>' + fmt(en) + '</b></span><span>Sale <b>' + fmt(sa) + '</b></span></div>';
    evs.forEach(function (e) {
      var d = parseF(e.f), cls = e.tipo === 'ing' ? 'esperado' : (e.tipo === 'nota' || e.tipo === 'apartado' ? 'nota' : '');
      var val = e.v > 0 ? '+ ' + fmt(e.v) : (e.v < 0 ? '− ' + fmt(-e.v) : (e.monto ? fmt(e.monto) : ''));
      var sub = e.tipo === 'ing' ? 'Esperado' : e.tipo === 'fijo' ? 'Por apartar' : e.tipo === 'apartado' ? 'Ya apartado' : e.tipo === 'quincena' ? 'Se reparte al empezar' : (e.sub || '');
      out += '<div class="viene-fila ' + cls + '"><span class="viene-dia">' + DIAS3[d.getDay()] + '<b>' + d.getDate() + '</b></span><span class="n">' + esc(e.n) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="v num">' + val + '</span></div>';
    });
    return h + out + '</section>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-viene-mes]'); if (b) { S.vieneMes = b.getAttribute('data-viene-mes'); render(); } });
