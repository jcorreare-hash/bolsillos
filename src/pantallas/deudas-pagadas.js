  /* ===================== 16.3 · Deudas pagadas: salen de la lista y quedan en un historial plegado =====================
     Una deuda (que no sea tarjeta) con saldo en $ 0 deja de ocupar una ficha: pasa a "Pagadas · N" al final de Deudas.
     Abierto, cada una muestra su último pago y un "Quitar" con la misma confirmación de siempre. Las tarjetas son
     rotativas: en $ 0 siguen en su lista. (Redefine renderMetas de zz_metas.js: si se cambia allá, pasarlo aquí.) */
  function deudaPagada(d) { return !d.tarjeta && saldoDeuda(d) <= 0; }
  function ultimoPagoDeuda(d) {
    var l = estadoDeuda(d).pagos;
    if (l.length) { var u = l[l.length - 1]; return 'Último pago el ' + fCortaA(u.fecha) + ' · ' + fmt(u.monto); }
    return d.fechaBase ? 'En $ 0 desde el ' + fCortaA(d.fechaBase) : 'Sin pagos registrados';
  }
  function fCortaA(f) { return fCorta(f) + (f.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + f.slice(0, 4) : ''); }
  function bloquePagadas(l) {
    if (!l.length) return '';
    var conf = l.some(function (d) { return S.confirmDeuda === d.id; }), ab = !!S.abiertos.pagadas || conf;
    var nombres = l.map(function (d) { return d.nombre; }), sub = nombres.length > 2 ? nombres.slice(0, 2).join(', ') + ' y ' + (nombres.length - 2) + ' más' : nombres.join(' y ');
    var h = '<button type="button" class="fila-card pg-cab" data-abre-toggle="pagadas" aria-expanded="' + ab + '">' + svg('check', 22) +
      '<span><b>Pagadas · ' + l.length + '</b><small>' + esc(sub) + '</small></span><span class="f">' + (ab ? '⌃' : '›') + '</span></button>';
    if (!ab) return h;
    h += '<section class="pg-lista">' + l.map(function (d) {
      var id = esc(d.id);
      return '<div class="pg-fila"><span class="pg-ic">' + svg('check', 16) + '</span><span class="pg-t"><b>' + esc(d.nombre) + '</b><small>' + esc(ultimoPagoDeuda(d)) + '</small></span>' +
        (S.confirmDeuda === d.id ? '' : '<button type="button" class="pg-q" data-deuda-quitar="' + id + '">Quitar</button>') + '</div>' +
        (S.confirmDeuda === d.id ? panelQuitar(d) : '');
    }).join('') + '</section>';
    return h;
  }
  function renderMetas() {
    var box = $('metasBody'), vista = S.metasVista === 'deudas' || S.metasVista === 'planes' ? S.metasVista : 'ahorro', html = '';
    document.querySelectorAll('[data-metasvista]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-metasvista') === vista)); });
    if (vista === 'ahorro') html = vistaAhorro();
    else if (vista === 'planes') html = vistaPlanes() + seccionDeseos();
    else {
      var activas = S.deudas.filter(function (d) { return saldoDeuda(d) > 0; });
      var totalD = sum(S.deudas, function (d) { return Math.max(0, saldoDeuda(d)); }), cuotas = sum(activas, function (d) { return d.tarjeta && diaCorte(d) ? cuotaDe(d) : (Number(d.cuota) || 0); });
      var intMes = sum(activas, function (d) { return interesDeuda(d, saldoDeuda(d)).v; });
      html += '<section class="resumen"><div class="hero-top"><p class="eyebrow">Debe en total</p>' + infoBtn('deudas', true) + '</div><p class="big num">' + fmt(totalD) + '</p>' +
        '<div class="mini2"><div><span>' + svg('calendario', 15) + 'Cuotas del mes</span><b>' + fmt(cuotas) + '</b></div><div><span>' + svg('grafico', 15) + 'Intereses al mes</span><b>≈ ' + fmt(intMes) + '</b></div></div>' +
        infoTxt('deudas', 'Cada tarjeta suma sus compras y suscripciones, y en cada corte los intereses y el manejo; resta los pagos. Después de cada corte, Extracto deja el saldo igual al del banco.') + '</section>';
      var dTc = S.deudas.filter(function (d) { return !!d.tarjeta; }), dOt = S.deudas.filter(function (d) { return !d.tarjeta && !deudaPagada(d); }), dPg = S.deudas.filter(deudaPagada);
      if (!S.deudas.length) html += '<p class="vacio">No tiene deudas registradas.</p>';
      if (dTc.length) html += '<p class="grupo-tit">Tarjetas de crédito</p>' + dTc.map(tarjetaDeuda).join('');
      if (dOt.length) html += '<p class="grupo-tit">Otras deudas</p>' + dOt.map(fichaOtraDeuda).join('');
      html += bloquePagadas(dPg);
      html += S.nuevaDeuda ? formNuevaDeuda() : '<button type="button" class="agregar" data-deuda-nueva="1">' + svg('mas', 18) + 'Nueva deuda</button>';
      var sus = planL('suscripciones').filter(function (x) { return x.activa !== false; }), ab = !!S.abiertos.susGen || (S.editSus && S.susDonde === 'general') || String(S.confirmSus || '').indexOf('general|') === 0;
      html += '<button type="button" class="fila-card" data-abre-toggle="susGen" aria-expanded="' + ab + '">' + svg('play', 22) + '<span><b>Suscripciones</b><small>' + sus.length + ' · ' + fmt(sum(sus, function (x) { return precioSus(x, hoy()); })) + ' al mes</small></span><span class="f">' + (ab ? '⌃' : '›') + '</span></button>';
      if (ab) html += tarjetaSuscripciones();
      var deben = totalMeDeben();
      if (deben) html += '<button type="button" class="fila-card" data-ir-plata="1">' + svg('personas', 22) + '<span><b>Le deben</b><small>Ver en Plata</small></span><span class="f num">' + fmt(deben) + ' ›</span></button>';
    }
    setHTML(box, html);
  }
