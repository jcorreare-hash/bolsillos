  /* ===================== v16 · Pago y Cajita sin anillos =====================
     El ritual: arriba lo que queda por repartir en grande y, si falta algo, cuál es el paso que falta. La Cajita: el saldo
     en grande y una barra hacia la meta. */
  function pagoHeroCielo(p, it, entro, esperado, pr) {
    var neg = pr < 0, falt = [];
    it.ing.forEach(function (i) { var m = marca(p.inicio, 'ing:' + i.id); if (!(m && m.hecho)) falt.push({ t: 'marcar ' + i.nombre + ' cuando llegue', esp: true }); });
    it.fij.forEach(function (f) {
      var m = marca(p.inicio, 'fijo:' + f.id), d = f.deuda ? deudaPorId(f.deuda) : null, v = venceDeuda(d || {});
      if (!(m && m.hecho)) falt.push({ t: 'apartar ' + f.nombre });
      else if (!m.pagado && !(d && d.tarjeta)) falt.push({ t: 'pagar ' + f.nombre + (v ? ' antes del ' + fCorta(v) : '') });
    });
    var reales = falt.filter(function (x) { return !x.esp; }), av = '';
    if (reales.length) av = '<div class="cc-aviso mal">' + svg('info', 16) + '<span>' + (reales.length === 1 ? 'Le falta 1 paso: ' : 'Le faltan ' + reales.length + ' pasos: ') + esc(reales.slice(0, 2).map(function (x) { return x.t; }).join(' y ')) + (reales.length > 2 ? '…' : '') + '</span></div>';
    else if (!falt.length) av = '<div class="cc-aviso ok">' + svg('check', 16) + '<span>Todo el ritual está hecho.</span></div>';
    return '<section class="resumen cc-hub e-display-block" >' +
      '<div class="hero-top"><p class="cc-k">Pago del ' + esc(fLarga(p.inicio)) + ' · hasta el ' + parseF(p.fin).getDate() + '</p>' + infoBtn('pago', true) + '</div>' +
      '<p class="cc-k e-margin-top-14px" >Queda por repartir</p><p class="cc-big' + (neg ? ' neg' : '') + '" style="cursor:default">' + (neg ? '−' : '') + '<small>$</small>' + cifra(pr) + '</p>' +
      '<div class="cc-pie"><span>Entró <b>' + fmt(entro) + '</b>' + (esperado ? ' · esperado <b>' + fmt(esperado) + '</b>' : '') + '</span></div>' + av +
      (neg ? '<p class="cc-nota">Ojo: está repartiendo plata que todavía no ha llegado.</p>' : '') +
      infoTxt('pago', 'Solo se reparte la plata que ya llegó. Marque cada ingreso cuando le entre; los esperados no cuentan. Los pagos fijos se apartan al marcarlos y salen del banco cuando toca "Ya lo pagué". ' + nombreBolsa() + ' y vida social se reparten solas al empezar la quincena. Lo que no reparta se queda en ' + nombrePR() + '.') + '</section>';
  }
