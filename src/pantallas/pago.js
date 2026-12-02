  /* ---------- Pago ---------- */
  function paso(key, nombre, nota, monto, hecho, extraCls, signo) {
    return '<div class="paso' + (hecho ? ' hecho' : '') + (extraCls ? ' ' + extraCls : '') + '">' +
      '<button type="button" class="check" data-check="' + esc(key) + '" aria-pressed="' + !!hecho + '" aria-label="Marcar ' + esc(nombre) + ' como hecho">✓</button>' +
      '<div class="paso-txt"><span class="paso-nombre">' + esc(nombre) + '</span>' + (nota ? '<span class="paso-nota">' + esc(nota) + '</span>' : '') + '</div>' +
      '<input type="text" inputmode="numeric" id="m-' + esc(key.replace(/[^a-z0-9-]/gi, '_')) + '" data-monto="' + esc(key) + '"' + (signo ? ' data-signo="' + signo + '"' : '') + ' value="' + miles(Math.abs(monto)) + '" aria-label="Valor de ' + esc(nombre) + '">' +
      '</div>';
  }
  /* v14: el ritual en tres grupos (lo que entró, lo que paga, lo que aparta), con un anillo de pasos y lo que queda por repartir. */
  function renderPago() {
    if (enR15(S.per.inicio)) { renderPago15(); return; }
    var box = $('pagoBody');
    var p = S.per, it = itemsPago(p), total = 0, hechos = 0, repartido = 0;
    function h(key, monto) { var m = marca(p.inicio, key); total++; if (m && m.hecho) { hechos++; if (monto != null) repartido += Math.abs(Number(m.monto != null ? m.monto : monto) || 0); return true; } return false; }
    var secIng = it.ing.map(function (i) { var k = 'ing:' + i.id; return paso(k, i.nombre, 'Recibido', it.val(k, Number(i.monto) || 0), h(k)); }).join('');
    var mc = marca(p.inicio, 'cajita');
    var cajMonto = (mc && mc.monto != null) ? Number(mc.monto) : it.cajDef;
    var saca = cajMonto < 0;
    var cajHecho = h('cajita', saca ? null : cajMonto);
    var secCaj = paso('cajita', saca ? 'Sacar del fondo' : 'A la ' + nombreAhorro(), saca ? 'Este pago no alcanza: cubra la diferencia con el ahorro' : 'Primero, antes de gastar', cajMonto, cajHecho, 'paso-cajita' + (saca ? ' saca' : ''), saca ? '-1' : '1');
    var secFij = it.fij.map(function (f) {
      var k = 'fijo:' + f.id, d = f.deuda ? deudaPorId(f.deuda) : null, v = it.val(k, montoFijo(f, p));
      var nota = d && (d.diaPago || d.tarjeta) && venceDeuda(d) ? 'Vence el ' + fCorta(venceDeuda(d)) : (d ? 'Abono a la deuda' : '');
      return paso(k, f.nombre, nota, v, h(k, v));
    }).join('');
    var delDia = it.bol.filter(enDisponible), aps = it.bol.filter(esApartado);
    var tDia = sum(delDia, function (c) { return presPer(c, p); }), tAps = sum(aps, function (c) { return presPer(c, p); });
    var tEf = sum(delDia.filter(esEfectivo), function (c) { return presPer(c, p); });
    var secAps = aps.map(function (c) { var k = 'bol:' + c.id, v = presPer(c, p); return paso(k, c.nombre, sobreDisp(c) ? 'Se aparta en el disponible' : 'Al bolsillo ' + enBanco(), v, h(k, v)); }).join('');
    var secDia = delDia.length ? '<div class="paso sin-check"><div class="paso-txt"><span class="paso-nombre">' + esc(nombreBolsa()) + '</span><span class="paso-nota">Se queda en el disponible, hasta el ' + fCorta(p.fin) + (tEf ? ' · ' + fmt(tEf) + ' en efectivo' : '') + '</span></div><b class="num e-text-align-right" >' + fmt(tDia) + '</b></div>' +
      '<details data-abre="dia-' + p.inicio + '"' + (S.abiertos['dia-' + p.inicio] ? ' open' : '') + '><summary class="e-font-size-0p92rem">Ajustar por categoría</summary>' +
      delDia.map(function (c) { var k = 'bol:' + c.id; return '<div class="paso sin-check"><div class="paso-txt"><span class="paso-nombre">' + esc(c.nombre) + '</span><span class="paso-nota">' + (esEfectivo(c) ? 'Billetes para la billetera' : esReserva(c) ? 'Acumula' : 'Esta quincena') + '</span></div>' +
        '<input type="text" inputmode="numeric" id="m-' + esc(k.replace(/[^a-z0-9-]/gi, '_')) + '" data-monto="' + esc(k) + '" value="' + miles(presPer(c, p)) + '" aria-label="Valor de ' + esc(c.nombre) + '"></div>'; }).join('') + '</details>' : '';
    var entro = it.tIng, porRep = Math.max(0, entro - tDia - repartido);
    var extras = sum(S.ingresos.filter(function (i) { return ingresoReal(i) && i.fecha >= p.desde && i.fecha <= p.fin; }), function (i) { return i.monto; });
    var html = '<section class="resumen"><div class="hero-top"><p class="eyebrow">Pago del ' + esc(fLarga(p.inicio)) + ' · hasta el ' + parseF(p.fin).getDate() + '</p>' + infoBtn('pago', true) + '</div>' +
      '<div class="anillo-fila">' + anillo(total ? hechos / total : 0, hechos + '/' + total, 'pasos') +
      '<div class="e-display-grid-gap-4px-min-width-0"><span class="meta e-font-size-0p86rem" >Entró</span><p class="big num e-font-size-clamp-1p7rem-8vw-2p1rem" >' + fmt(entro) + '</p>' +
      '<span class="chip-oro">' + (hechos === total && total ? 'Todo repartido ✓' : 'Quedan por repartir ' + fmt(porRep)) + '</span></div></div>' +
      infoTxt('pago', 'Marque en orden. Si un valor cambia, escríbalo antes de marcarlo. Si pasa a la Cajita menos de lo sugerido, la diferencia queda en Por repartir. ' + nombreBolsa() + ' no se mueve: se queda en el disponible.') + '</section>';
    var docP = S.pagos[p.inicio], t0p = hoy(), av = '';
    if (docP && docP.entro && entroPago(p.inicio) < p.inicio) {
      av += '<div class="aviso entro"><label for="entroF" class="e-font-weight-600">Le entró antes del ' + fCorta(p.inicio) + '. ¿Qué día?</label>' +
        '<input type="date" id="entroF" data-entro="' + esc(p.inicio) + '" value="' + esc(docP.entro) + '" min="' + addDias(p.inicio, -10) + '" max="' + esc(p.inicio) + '">' +
        '<span>Su quincena nueva empezó el ' + fLarga(p.desde) + '.</span></div>';
    } else if (p.inicio > t0p && diasEntre(t0p, p.inicio) <= 10 && !ritualEmpezado(p)) {
      av += '<p class="aviso">Es el ' + fLarga(p.inicio) + '. Si ya le entró, marque los pasos: la quincena nueva empieza mañana.</p>';
    }
    var prt = proteccion();
    if (prt.activo && p.inicio >= (prt.desde || '')) av += '<p class="aviso">Modo protección: ' + esc(topesTxt()) + ' de tope; lo que sobre va al fondo.</p>';
    if (p.inicio < inicioApp()) av += '<p class="aviso">Esta quincena es de antes de la app: los valores son el plan, no lo que pasó.</p>';
    var g = function (n, tit, tot, body) { return '<p class="grupo-paso"><span>' + n + ' · ' + tit + '</span><span class="num">' + fmt(tot) + '</span></p>' + body; };
    html += '<section class="card e-gap-4px" >' + av +
      g(1, 'Lo que entró', entro, secIng || '<p class="vacio">No hay ingresos previstos para este pago.</p>') +
      (extras ? '<p class="hint e-margin-2px-0-6px" >Más ' + fmt(extras) + ' extra en esta quincena (en Plata).</p>' : '') +
      g(2, 'Lo que paga', it.tFij, secFij || '<p class="vacio">Sin pagos fijos este día.</p>') +
      g(3, 'Lo que aparta', Math.max(0, cajMonto) + tAps + tDia, secCaj + secAps + secDia) + '</section>';
    setHTML(box, html);
  }
  /* v15: el ritual reparte desde "Por repartir". Arriba, en vivo, lo que queda; los ingresos que no han llegado van en gris
     y no cuentan; los pagos fijos se apartan y luego se marcan pagados; la tarjeta usa primero lo apartado con las compras. */
  function porRepartirHoy() { var pa = catPorAsignar(); return pa ? Math.round(saldoReserva(pa)) : 0; }
  function nombrePR() { var pa = catPorAsignar(); return pa ? pa.nombre : 'Por repartir'; }
  function renderPago15() {
    var box = $('pagoBody'), p = S.per, it = itemsPago(p), total = 0, hechos = 0;
    function h(key) { var m = marca(p.inicio, key); total++; if (m && m.hecho) { hechos++; return true; } return false; }
    var entro = 0, esperado = 0;
    var secIng = it.ing.map(function (i) {
      var k = 'ing:' + i.id, v = it.val(k, Number(i.monto) || 0), ok = h(k);
      if (ok) entro += v; else esperado += v;
      return paso(k, i.nombre, ok ? 'Llegó' : 'Esperado · cuando llegue, márquelo', v, ok, ok ? '' : 'esperado');
    }).join('');
    var secFij = it.fij.map(function (f) {
      var k = 'fijo:' + f.id, d = f.deuda ? deudaPorId(f.deuda) : null, v = it.val(k, montoFijo(f, p)), m = marca(p.inicio, k), ok = h(k);
      if (d && d.tarjeta) {
        var e = estadoTarjetaPP(d);
        var nt = ok ? 'Pagada' : (e.apartado ? 'Apartado de compras: ' + fmt(e.apartado) + ' · lo demás sale de ' + nombrePR() : 'Sale de ' + nombrePR()) + (venceDeuda(d) ? ' · vence el ' + fCorta(venceDeuda(d)) : '');
        return paso(k, nombreTC(d), nt, v, ok);
      }
      var vence = d && d.diaPago ? 'vence el ' + fCorta(venceDeuda(d)) : '';
      var nota = !ok ? 'Márquelo para apartarlo' + (vence ? ' · ' + vence : '') : (m.pagado ? 'Pagado el ' + fCorta(m.pagado) : 'Apartado' + (vence ? ' · ' + vence : ''));
      return paso(k, f.nombre, nota, v, ok, ok && !m.pagado ? 'apartado' : '') +
        (ok ? '<div class="pagar-fila"><button type="button" class="link" data-pagar="' + esc(k) + '">' + (m.pagado ? 'Deshacer el pago' : 'Ya lo pagué') + '</button></div>' : '');
    }).join('');
    var mc = marca(p.inicio, 'cajita'), cajMonto = (mc && mc.monto != null) ? Number(mc.monto) : Math.max(0, porRepartirHoy()), saca = cajMonto < 0;
    var secCaj = paso('cajita', saca ? 'Sacar del fondo' : 'A la ' + nombreAhorro(), saca ? 'Cubre con el ahorro lo que falta' : 'Lo que quiera ahorrar de ' + nombrePR(), cajMonto, h('cajita'), 'paso-cajita' + (saca ? ' saca' : ''), saca ? '-1' : '1');
    var delDia = it.bol.filter(enDisponible), aps = it.bol.filter(esApartado);
    var tDia = sum(delDia, function (c) { return presPer(c, p); }), tAps = sum(aps, function (c) { return presPer(c, p); });
    var tEf = sum(delDia.filter(esEfectivo), function (c) { return presPer(c, p); });
    var secAps = aps.map(function (c) { var k = 'bol:' + c.id, v0 = presPer(c, p), v = aporteConTope(c, p); return paso(k, c.nombre, v < v0 ? (v ? 'Llega al techo de ' + fmt(c.tope) + '; lo demás queda en ' + nombrePR() : 'Ya está en su techo de ' + fmt(c.tope) + '; queda en ' + nombrePR()) : (sobreDisp(c) ? 'Se aparta en el disponible' : 'Pasar al bolsillo ' + enBanco()), v, h(k)); }).join('');
    var arr = arrancoPer(p);
    var secDia = delDia.length ? '<div class="paso con-check' + (arr ? ' hecho' : '') + '"><span class="check" aria-hidden="true" style="' + (arr ? 'background:var(--ok);border-color:var(--ok);color:var(--surface);cursor:default' : 'opacity:.4;cursor:default') + '">✓</span><div class="paso-txt"><span class="paso-nombre">' + esc(nombreBolsa()) + ' y vida social</span><span class="paso-nota">' + (arr ? 'Repartida · ' : 'Se reparte sola al empezar la quincena · ') + fCorta(p.desde) + ' – ' + fCorta(p.fin) + (tEf ? ' · ' + fmt(tEf) + ' en efectivo' : '') + '</span></div><b class="num e-text-align-right" >' + fmt(tDia) + '</b></div>' +
      '<details data-abre="dia-' + p.inicio + '"' + (S.abiertos['dia-' + p.inicio] ? ' open' : '') + '><summary class="e-font-size-0p92rem">Ajustar por categoría</summary>' +
      delDia.map(function (c) { var k = 'bol:' + c.id; return '<div class="paso sin-check"><div class="paso-txt"><span class="paso-nombre">' + esc(c.nombre) + '</span><span class="paso-nota">' + (esEfectivo(c) ? 'Billetes para el efectivo' : esReserva(c) ? 'Acumula' : 'Esta quincena') + '</span></div>' +
        '<input type="text" inputmode="numeric" id="m-' + esc(k.replace(/[^a-z0-9-]/gi, '_')) + '" data-monto="' + esc(k) + '" value="' + miles(presPer(c, p)) + '" aria-label="Valor de ' + esc(c.nombre) + '"></div>'; }).join('') + '</details>' : '';
    var pr = porRepartirHoy(), neg = pr < 0;
    var html = '<section class="resumen"><div class="hero-top"><p class="eyebrow">Pago del ' + esc(fLarga(p.inicio)) + ' · hasta el ' + parseF(p.fin).getDate() + '</p>' + infoBtn('pago', true) + '</div>' +
      '<div class="anillo-fila">' + anillo(total ? hechos / total : 0, hechos + '/' + total, 'pasos') +
      '<div class="e-display-grid-gap-4px-min-width-0"><span class="meta e-font-size-0p86rem" >Queda por repartir</span><p class="big num' + (neg ? ' neg' : '') + '" style="font-size:clamp(1.7rem,8vw,2.1rem)">' + (neg ? '− ' : '') + fmt(Math.abs(pr)) + '</p>' +
      '<span class="chip-oro">Entró ' + fmt(entro) + (esperado ? ' · esperado ' + fmt(esperado) : '') + '</span></div></div>' +
      (neg ? '<p class="aviso e-margin-6px-0-0" >Ojo: está repartiendo plata que todavía no ha llegado.</p>' : '') +
      infoTxt('pago', 'Solo se reparte la plata que ya llegó. Marque cada ingreso cuando le entre; los esperados no cuentan. Los pagos fijos se apartan al marcarlos y salen del banco cuando toca "Ya lo pagué". ' + nombreBolsa() + ' y vida social se reparten solas al empezar la quincena. Lo que no reparta se queda en ' + nombrePR() + '.') + '</section>';
    if (document.documentElement.hasAttribute('data-cielo')) html = pagoHeroCielo(p, it, entro, esperado, pr);
    var docP = S.pagos[p.inicio], t0p = hoy(), av = '';
    if (docP && docP.entro && entroPago(p.inicio) < p.inicio) {
      av += '<div class="aviso entro"><label for="entroF" class="e-font-weight-600">Le entró antes del ' + fCorta(p.inicio) + '. ¿Qué día?</label>' +
        '<input type="date" id="entroF" data-entro="' + esc(p.inicio) + '" value="' + esc(docP.entro) + '" min="' + addDias(p.inicio, -10) + '" max="' + esc(p.inicio) + '">' +
        '<span>Su quincena nueva empezó el ' + fLarga(p.desde) + '.</span></div>';
    } else if (p.inicio > t0p && diasEntre(t0p, p.inicio) <= 10 && !ritualEmpezado(p)) {
      av += '<p class="aviso">Es el ' + fLarga(p.inicio) + '. Si ya le entró, márquelo: la quincena nueva empieza mañana.</p>';
    }
    var prt = proteccion();
    if (prt.activo && p.inicio >= (prt.desde || '')) av += '<p class="aviso">Modo protección: ' + esc(topesTxt()) + ' de tope; lo que sobre va al fondo.</p>';
    var g = function (n, tit, tot, body) { return '<p class="grupo-paso"><span>' + n + ' · ' + tit + '</span><span class="num">' + fmt(tot) + '</span></p>' + body; };
    var tFijT = sum(it.fij, function (f) { return it.val('fijo:' + f.id, montoFijo(f, p)); });
    html += '<section class="card e-gap-4px" >' + av +
      g(1, 'Lo que entró', entro, secIng || '<p class="vacio">No hay ingresos previstos para este pago.</p>') +
      g(2, 'Para pagar', tFijT, secFij || '<p class="vacio">Sin pagos fijos este día.</p>') +
      g(3, 'Quincena y ahorro', Math.max(0, cajMonto) + tAps + tDia, secDia + secAps + secCaj) + '</section>';
    setHTML(box, html);
  }
  /* v17 · Una bolsa que acumula puede tener techo (Gustos, ~$800.000): el aporte del pago solo llena hasta el techo y lo
     demás se queda en Por repartir. Sin techo, el aporte es el de siempre. */
  function aporteConTope(c, p) {
    var v = presPer(c, p), t = Number(c.tope) || 0, m = marca(p.inicio, 'bol:' + c.id);
    if (!t || (m && m.hecho)) return v;
    return Math.max(0, Math.min(v, t - saldoApartado(c)));
  }
