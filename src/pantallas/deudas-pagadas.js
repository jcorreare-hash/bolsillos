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
  /* v17.1 · Metas responde "¿hacia dónde voy?": una sola pantalla, sin pestañas. Las tarjetas y deudas se manejan en Plata;
     aquí queda solo "Salir de deudas" (cuánto falta, en qué orden y cuánto cuestan al mes). */
  function renderMetas() {
    var box = $('metasBody'), seg = $('metasSeg'); if (seg) seg.hidden = true;
    /* v17.2 (propuesta) · Las tarjetas grandes arriba (Fondo, natillera, Libre de deudas, planes) y lo demás en filas que se abren. */
    setHTML(box, resumenAhorro() + fichaCajita() + ahActivas().map(fichaExtra).join('') + fichaSalirDeudas() + planesL().map(fichaPlan).join('') + filasMetas());
  }
  function vistaDeudas() {
    var html = '';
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
      if (deben && S.tab !== 'plata') html += '<button type="button" class="fila-card" data-ir-plata="1">' + svg('personas', 22) + '<span><b>Le deben</b><small>Ver en Plata</small></span><span class="f num">' + fmt(deben) + ' ›</span></button>';
    return html;
  }
  /* v17.2 (propuesta) · Deudas en Plata, cortas: las tarjetas de crédito completas y las demás
     deudas en filas que se abren; al abrir una, aparece su ficha completa con sus acciones.
     Las tarjetas van completas, una debajo de la otra (decidido el 29 nov: sin carrusel ni pila, para que ninguna se pierda). */
  function vistaDeudasPlata() {
    var dTc = S.deudas.filter(function (d) { return !!d.tarjeta; }), dOt = S.deudas.filter(function (d) { return !d.tarjeta && !deudaPagada(d); }), dPg = S.deudas.filter(deudaPagada);
    var h = '';
    if (dTc.length) h += '<div class="pl-cab"><h2>Tarjetas</h2><span>Deben ' + fmt(sum(dTc, function (d) { return Math.max(0, saldoDeuda(d)); })) + '</span></div>' + dTc.map(tarjetaDeuda).join('');
    var tonos = { azul: '#4DA3FF', vino: '#E0567A', verde: '#3DDC97', gris: '#A9B3C6' };
    var filas = dOt.map(function (d) {
      var s = saldoDeuda(d), tp = tipoDeuda(d), nota = String(d.nota || ''), nat = natDeDeuda(d) || (/natillera/i.test(d.nombre + ' ' + nota) ? {} : null), cu = nota.match(/(\d+)\s*de\s*(\d+)\s*cuotas/i);
      var tono = /icetex|estudi|universi/i.test(d.nombre || '') ? 'azul' : (nat ? 'vino' : 'gris');
      var sub = (cu ? cu[1] + ' de ' + cu[2] + ' cuotas · ' : '') + (/mora/i.test(nota) ? 'En mora' : (nat ? 'Se cruza en la entrega' : (Number(d.cuota) ? 'Cuota ' + fmt(d.cuota) : tp.txt)));
      return filaPl('od-' + d.id, tp.ico, tonos[tono], d.nombre, sub, fmt(Math.max(0, s)), function () { var v = S.verDeuda; S.verDeuda = d.id; var x = fichaOtraDeuda(d); S.verDeuda = v; var i = x.indexOf('<div class="ah-deu-cuerpo">'); return i >= 0 ? x.slice(i, x.lastIndexOf('</section>')) : x; });
    });
    if (dPg.length) filas.push(filaPl('odPagadas', 'check', '#3DDC97', 'Pagadas', dPg.map(function (d) { return d.nombre; }).join(', '), String(dPg.length), function () { var v = S.abiertos.pagadas; S.abiertos.pagadas = true; var x = bloquePagadas(dPg).replace(/^<button[\s\S]*?<\/button>/, ''); S.abiertos.pagadas = v; return x; }));
    filas.push(S.nuevaDeuda ? '<div class="pl-item"><div class="pl-cuerpo e-padding-top-8px">' + formNuevaDeuda() + '</div></div>' : filaPl(null, 'mas', '#FFC84A', 'Nueva deuda', null, null, null, 'data-deuda-nueva="1"'));
    h += listaPl(filas, dOt.length ? 'Otras deudas' : 'Deudas', dOt.length ? '<span>' + fmt(sum(dOt, function (d) { return Math.max(0, saldoDeuda(d)); })) + '</span>' : '');
    return h;
  }
  /* v17.1 · "Libre de deudas": una meta de acercamiento (ir hacia algo), con la fecha en que llega. */
  function fichaSalirDeudas() {
    var activas = S.deudas.filter(function (d) { return saldoDeuda(d) > 0; }); if (!activas.length) return '';
    var totalD = sum(activas, function (d) { return saldoDeuda(d); }), cuotas = sum(activas, function (d) { return d.tarjeta && diaCorte(d) ? cuotaDe(d) : (Number(d.cuota) || 0); });
    var intMes = sum(activas, function (d) { return interesDeuda(d, saldoDeuda(d)).v; });
    var ult = activas.map(finDeuda).filter(function (x) { return x && x.meses; }).reduce(function (a, x) { return !a || x.fin > a ? x.fin : a; }, '');
    var sinTasa = activas.filter(function (d) { return !d.tarjeta && !(d.interesMes != null && d.interesMes !== '') && !tasaInteres(d) && Number(d.cuota) > 0; }).map(nombreDeuda);
    return '<section class="ah-v sd-ficha"><p class="ah-nm">Libre de deudas</p><p class="ah-big">' + (ult ? 'en ' + mesCorto(ult) : 'Sin fecha todavía') + '</p>' +
      '<p class="sd-sub">Le faltan <b class="num">' + fmt(totalD) + '</b></p>' +
      '<div class="sd-mini"><span><small>Cuotas del mes</small><b>' + fmt(cuotas) + '</b></span><span><small>Intereses al mes</small><b>≈ ' + fmt(intMes) + '</b></span></div>' +
      (sinTasa.length ? '<p class="sd-nota">Falta la tasa de ' + esc(sinTasa.join(' y ')) + ' para calcular sus intereses.</p>' : '') +
      '<button type="button" class="sd-fin-btn" data-abre-toggle="sdFin" aria-expanded="' + !!S.abiertos.sdFin + '"><span>Cuándo termina cada deuda</span><span>' + (S.abiertos.sdFin ? '⌃' : '›') + '</span></button>' +
      (S.abiertos.sdFin ? graficoFinDeudas().replace('<section class="card">', '<div class="sd-fin">').replace(/<\/section>$/, '</div>') : '') +
      '<div class="ah-acs"><button type="button" class="ah-ac pri" data-ir-plata="1"><i>' + svg('tarjeta', 17) + '</i>Ver y pagar en Plata</button></div></section>';
  }


