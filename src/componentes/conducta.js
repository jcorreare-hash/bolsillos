  /* ===================== v17 · Diseño conductual =====================
     Lo de siempre, "No estaba planeado", la pausa después del pago, la lista de deseos, Mi regla y el patrón del mes.
     Se apoya en la contabilidad mental y el efecto del día de pago (Thaler), el modelo de Fogg (B = MAP), las
     intenciones de implementación (Gollwitzer) y la autocompasión (Neff): nada bloquea y nada regaña. */

  /* Lo de siempre: máximo 3 sugerencias, solo lo repetido 3 o más veces en los últimos 30 días, ordenado por lo más
     probable a esta hora y este tipo de día. Lo que no se usa en 30 días se va solo; si nada cumple, no hay fila. */
  function loDeSiempre(gastos, ahora) {
    var desde = addDias(hoy(), -30), grupos = {};
    gastos.forEach(function (g) {
      var n = String(g.nota || '').trim();
      if (!n || g.auto || g.categoria === 'sin-anotar' || /^diferencia del cuadre/i.test(n) || g.fecha < desde) return;
      var k = g.categoria + '|' + n.toLowerCase();
      var x = grupos[k] || (grupos[k] = { cat: g.categoria, nota: n, medio: g.medio, monto: Number(g.monto) || 0, n: 0, horas: [], dias: [], ult: '' });
      x.n++;
      var d = new Date(String(g.creado || ''));
      if (!isNaN(d)) x.horas.push(d.getHours() + d.getMinutes() / 60);
      x.dias.push(parseF(g.fecha).getDay());
      var cu = String(g.creado || g.fecha);
      if (cu > x.ult) { x.ult = cu; x.monto = Number(g.monto) || 0; x.medio = g.medio; x.nota = n; }
    });
    var h = ahora.getHours() + ahora.getMinutes() / 60, finde = function (d) { return d === 0 || d === 6; }, hoyFinde = finde(ahora.getDay());
    return Object.keys(grupos).map(function (k) { return grupos[k]; })
      .filter(function (x) { var c = catPorId(x.cat); return x.n >= 3 && c && activo(c); })
      .map(function (x) {
        var cerca = x.horas.filter(function (v) { return Math.abs(v - h) <= 2; }).length / Math.max(1, x.horas.length);
        var tipo = x.dias.filter(function (d) { return finde(d) === hoyFinde; }).length / Math.max(1, x.dias.length);
        x.puntos = x.n + 4 * cerca + 2 * tipo + (x.ult.slice(0, 10) >= addDias(hoy(), -3) ? 1 : 0);
        return x;
      }).sort(function (a, b) { return b.puntos - a.puntos; }).slice(0, 3);
  }
  function filaLoDeSiempre(Q) {
    if (Q.editId || !frecs.length) return '';
    var mes = mesDe(Q.fecha || hoy()), deBolsa = Q.bolsa ? etiquetasBolsa(mes).map(function (c) { return c.id; }) : null;
    var l = frecs.map(function (f, i) { return [f, i]; }).filter(function (x) {
      if (!Q.desdeBaldosa) return true;
      return deBolsa ? deBolsa.indexOf(x[0].cat) >= 0 : x[0].cat === Q.cat;
    });
    if (!l.length) return '';
    return '<div class="qa-siempre"><p>Lo de siempre</p><div>' + l.map(function (x) {
      return '<button type="button" class="qa-sie" data-frec="' + x[1] + '"><b>' + esc(x[0].nota) + '</b><span class="num">' + fmt(x[0].monto) + '</span></button>';
    }).join('') + '</div></div>';
  }
  function interruptorNoPlan(Q) {
    return '<button type="button" class="chip qa-np" data-qa-noplan="1" role="switch" aria-checked="' + !!Q.noPlan + '" aria-pressed="' + !!Q.noPlan + '">' + (Q.noPlan ? '✓ ' : '') + 'No estaba planeado</button>';
  }

  /* La pausa después del pago: un gusto grande en las horas siguientes a que entra la plata hace que la app pregunte,
     con amabilidad, si lo pasa a la lista de deseos. Nunca bloquea: "Anotar igual" lo deja como siempre. */
  function pausaPlan() { var p = (S.plan || {}).pausa || {}; return { monto: Number(p.monto) || 100000, horas: Number(p.horas) || 72 }; }
  function llegoPago() {
    var f = periodoDe(hoy()).pago;
    S.ingresos.forEach(function (i) { if (ingresoReal(i) && i.fecha >= f && i.fecha <= hoy()) f = i.fecha; });
    return f;
  }
  function pidePausa(Q, cat, monto) {
    if (Q.editId || Q.pausaVista || !cat || !cat.pausa) return null;
    var pp = pausaPlan(); if (monto < pp.monto) return null;
    var dias = diasEntre(llegoPago(), Q.fecha || hoy());
    if (dias < 0 || dias * 24 >= pp.horas) return null;
    return { dias: dias };
  }
  function diaDecidir() { return addDias(hoy(), 3); }
  function cajaPausa(Q) {
    var rg = reglas()[0], dd = diaDecidir();
    return '<div class="qa-pausa"><p><b>' + (Q.pausa.dias ? 'Llegó la plata hace ' + Q.pausa.dias + (Q.pausa.dias === 1 ? ' día.' : ' días.') : 'La plata llegó hoy.') + '</b> ¿Lo pasamos a la lista de deseos y lo decide el ' + DIAS[parseF(dd).getDay()] + '?</p>' +
      (rg ? '<small>Su regla: si ' + esc(rg.si) + ', ' + esc(rg.entonces) + '.</small>' : '') +
      '<div class="qa-pausa-b"><button type="button" class="primary" data-deseo-agregar="1">A la lista</button><button type="button" class="sec" data-pausa-igual="1">Anotar igual</button></div></div>';
  }

  /* La lista de deseos (plan.deseos): lo que se dejó para pensar. Se ve en Metas › Mis planes y en su bolsa. */
  function deseos() { return planL('deseos'); }
  function deseoDeCat(id) { return deseos().filter(function (d) { return d.cat === id; }).sort(function (a, b) { return (Number(a.monto) || 0) - (Number(b.monto) || 0); })[0] || null; }
  function lineaDeseo(c, saldo) {
    var d = deseoDeCat(c.id); if (!d) return '';
    var m = Number(d.monto) || 0;
    return saldo >= m ? d.nombre + ' (' + fmt(m) + ') ✓' : d.nombre + ': ' + fmt(Math.max(0, saldo)) + ' de ' + fmt(m);
  }
  function seccionDeseos() {
    var l = deseos(); if (!l.length) return '';
    return '<section class="mp-deseos"><h3>Lista de deseos</h3>' + l.map(function (d) {
      var ya = !d.decidir || d.decidir <= hoy();
      return '<div class="mp-deseo"><div><b>' + esc(d.nombre) + '</b><small>' + (ya ? 'Ya lo puede decidir' : 'Lo decide el ' + DIAS[parseF(d.decidir).getDay()] + ' ' + fCorta(d.decidir)) + '</small></div><span class="num">' + fmt(d.monto) + '</span>' +
        '<div class="mp-deseo-b"><button type="button" class="sec" data-deseo-comprar="' + esc(d.id) + '">Comprar</button><button type="button" class="link" data-deseo-quitar="' + esc(d.id) + '">Ya no lo quiero</button></div></div>';
    }).join('') + '</section>';
  }

  /* Mi regla: intenciones "si…, entonces…" que el usuario escribe y que la app le recuerda en la pausa. */
  function reglas() { return planL('reglas'); }
  function seccionReglas() {
    var l = reglas(), h = '<div class="mes-regla"><b>Mi regla</b>';
    if (l.length) h += l.map(function (r) { return '<p>Si ' + esc(r.si) + ', ' + esc(r.entonces) + '. <button type="button" class="link" data-regla-quitar="' + esc(r.id) + '">Quitar</button></p>'; }).join('');
    if (S.reglaNueva) h += '<label>Si…<input id="rgSi" type="text" maxlength="80" placeholder="sale un juego que quiero"></label><label>entonces…<input id="rgEnt" type="text" maxlength="80" placeholder="lo pongo en la lista y espero al viernes"></label>' +
      '<div class="qa-pausa-b"><button type="button" class="primary" data-regla-guardar="1">Guardar</button><button type="button" class="link" data-regla-nueva="1">Cancelar</button></div>';
    else h += '<button type="button" class="link" data-regla-nueva="1">' + (l.length ? 'Agregar otra' : 'Escribir una regla') + '</button>';
    return h + '</div>';
  }

  /* Su patrón: sin juicio, lo que muestran sus datos del mes (los gustos grandes y lo no planeado cerca del pago). */
  function pagosDelMes(m) {
    var l = [], q = periodoDe(addDias(m + '-01', -3));
    for (var k = 0; k < 5; k++) { if (q.pago.slice(0, 7) <= m) l.push(q.pago); q = perSig(q); }
    return l;
  }
  function patronMes(m) {
    var pp = pausaPlan(), gs = S.gastos.filter(function (g) {
      if (mesDe(g.fecha) !== m) return false;
      var c = catPorId(g.categoria); return g.noPlan || (c && c.pausa && Number(g.monto) >= pp.monto);
    });
    if (gs.length < 2) return '';
    var pagos = pagosDelMes(m), cerca = gs.filter(function (g) { return pagos.some(function (p) { var d = diasEntre(p, g.fecha); return d >= 0 && d <= 2; }); });
    if (cerca.length * 2 <= gs.length) return '';
    var mn = mesLabel(m).split(' ')[0].toLowerCase();
    return cerca.length === gs.length ? 'Sus ' + gs.length + ' compras grandes o no planeadas de ' + mn + ' fueron en los 2 días después del pago.' :
      cerca.length + ' de sus ' + gs.length + ' compras grandes o no planeadas de ' + mn + ' fueron en los 2 días después del pago.';
  }
  function conductaMes(m) {
    var pt = patronMes(m);
    return '<section class="mes-conducta">' + (pt ? '<small>Su patrón</small><p>' + esc(pt) + '</p>' : '') + seccionReglas() + '</section>';
  }
  /* Las fichas del mes: lo no planeado, lo que se fue sin anotar y lo del trabajo que asumió. */
  function marcasMes(m) {
    var gs = S.gastos.filter(function (g) { return mesDe(g.fecha) === m; });
    var noPl = gs.filter(function (g) { return g.noPlan; });
    var sinAn = sum(gs.filter(function (g) { return g.categoria === 'sin-anotar' || /^diferencia del cuadre/i.test(String(g.nota || '')); }), function (g) { return g.monto; });
    var asum = gs.filter(function (g) { return g.asumido; });
    var f = [];
    if (noPl.length) f.push('<div><small>No estaba planeado</small><b>' + fmt(sum(noPl, function (g) { return g.monto; })) + '</b><em>' + noPl.length + (noPl.length === 1 ? ' compra' : ' compras') + '</em></div>');
    if (sinAn) f.push('<div class="r"><small>Se fue sin anotar</small><b>' + fmt(sinAn) + '</b><em>Diferencias del cuadre</em></div>');
    if (asum.length) f.push('<div><small>Lo asumí yo (trabajo)</small><b>' + fmt(sum(asum, function (g) { return g.monto; })) + '</b><em>De su bolsillo</em></div>');
    return f.length ? '<div class="mes-marcas">' + f.join('') + '</div>' : '';
  }

  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    var Q = S.qa;
    if (t.closest('[data-plan-abrir]')) { S.planAbierto = !S.planAbierto; var yPl = window.scrollY; render(); window.scrollTo(0, yPl); return; }
    if (Q && t.closest('[data-qa-noplan]')) { leerQA(); Q.noPlan = !Q.noPlan; renderQA(); return; }
    if (Q && t.closest('[data-pausa-igual]')) { leerQA(); Q.pausaVista = true; Q.pausa = null; guardarQA(); return; }
    if (Q && t.closest('[data-deseo-agregar]')) {
      leerQA(); var c = catPorId(Q.cat), d = { id: nuevoId(), nombre: String(Q.nota || '').trim() || (c ? c.nombre : 'Un gusto'), monto: Number(Q.monto) || 0, cat: Q.cat, decidir: diaDecidir(), creado: hoy() };
      cerrarQA(); planCon(function (pl) { pl.deseos = (pl.deseos || []).concat([d]); });
      toast('En su lista de deseos: lo decide el ' + DIAS[parseF(d.decidir).getDay()]); return;
    }
    if ((b = t.closest('[data-deseo-comprar]'))) {
      var dc = deseos().filter(function (x) { return x.id === b.getAttribute('data-deseo-comprar'); })[0]; if (!dc) return;
      abrirQA({ cat: dc.cat }); S.qa.monto = String(dc.monto); S.qa.nota = dc.nombre; S.qa.pausaVista = true; S.qa.deseo = dc.id; renderQA(); return;
    }
    if ((b = t.closest('[data-deseo-quitar]'))) { var di = b.getAttribute('data-deseo-quitar'); planCon(function (pl) { pl.deseos = (pl.deseos || []).filter(function (x) { return x.id !== di; }); }); toast('Quitado de la lista'); return; }
    if (t.closest('[data-regla-nueva]')) { S.reglaNueva = !S.reglaNueva; render(); return; }
    if (t.closest('[data-regla-guardar]')) {
      var si = String(($('rgSi') || {}).value || '').trim().replace(/^si\s+/i, ''), en = String(($('rgEnt') || {}).value || '').trim().replace(/^entonces\s+/i, '').replace(/\.$/, '');
      if (!si || !en) { toast('Escriba las dos partes de la regla.'); return; }
      S.reglaNueva = false; planCon(function (pl) { pl.reglas = (pl.reglas || []).concat([{ id: nuevoId(), si: si, entonces: en }]); }); return;
    }
    if ((b = t.closest('[data-regla-quitar]'))) { var ri = b.getAttribute('data-regla-quitar'); planCon(function (pl) { pl.reglas = (pl.reglas || []).filter(function (x) { return x.id !== ri; }); }); return; }
    if ((b = t.closest('[data-asumido]'))) {
      var ga = null, gid = b.getAttribute('data-asumido'); S.gastos.forEach(function (x) { if (x.id === gid) ga = x; }); if (!ga) return;
      guardar('gastos', gid, Object.assign({}, ga, { asumido: !ga.asumido, cobrado: false })); toast(ga.asumido ? 'Vuelve a quedar por cobrar' : 'Listo: lo asumió usted'); return;
    }
  });
