  /* ===================== v16 · Tarjetas de crédito =====================
     Cada tarjeta tiene entidad, nombre oficial (el del banco) y nombre en la app (corto, editable: d.alias).
     Las fechas salen del calendario del banco cuando lo hay (Bancolombia: ciclo 15) y si no, de los días de corte y de
     pago, corridos al siguiente día hábil si caen domingo o festivo. El pago de cada extracto se calcula: compras a una
     cuota y suscripciones del ciclo, más las cuotas de las compras diferidas con sus intereses, más la cuota de manejo. */
  function pascua(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return y + '-' + pad(mes) + '-' + pad(dia);
  }
  var FESTIVOS = {};
  /* Festivos de Colombia (Ley 51 de 1983): los que se corren al lunes, los fijos y los de Semana Santa. */
  function festivosCO(y) {
    if (FESTIVOS[y]) return FESTIVOS[y];
    var out = {}, lunes = function (f) { while (parseF(f).getDay() !== 1) f = addDias(f, 1); return f; }, p = pascua(y);
    ['01-01', '05-01', '07-20', '08-07', '12-08', '12-25'].forEach(function (x) { out[y + '-' + x] = 1; });
    ['01-06', '03-19', '06-29', '08-15', '10-12', '11-01', '11-11'].forEach(function (x) { out[lunes(y + '-' + x)] = 1; });
    out[addDias(p, -3)] = 1; out[addDias(p, -2)] = 1;
    out[lunes(addDias(p, 39))] = 1; out[lunes(addDias(p, 60))] = 1; out[lunes(addDias(p, 68))] = 1;
    FESTIVOS[y] = out; return out;
  }
  function esHabil(f) { return parseF(f).getDay() !== 0 && !festivosCO(+f.slice(0, 4))[f]; }
  function fechaHabil(f) { var n = 0; while (!esHabil(f) && n < 10) { f = addDias(f, 1); n++; } return f; }
  function calendarioDe(d) { return Array.isArray(d && d.calendario) ? d.calendario.filter(function (x) { return x && x[0]; }) : []; }
  /* Cortes de una tarjeta en (desde, hasta]: del calendario del banco si lo cubre; si no, el día de corte de cada mes. */
  function cortesDe(d, desde, hasta) {
    var cal = calendarioDe(d), cd = diaCorte(d), out = [];
    if (!cd && !cal.length) return out;
    for (var mes = mesDe(desde), n = 0; n < 120; n++, mes = addMes(mes, 1)) {
      var x = null; for (var i = 0; i < cal.length; i++) if (mesDe(cal[i][0]) === mes) { x = cal[i][0]; break; }
      var c = x || (cd ? fechaDia(mes, cd) : null);
      if (!c) continue; if (c > hasta) break;
      if (c > desde) out.push(c);
    }
    return out;
  }
  /* Fecha límite de pago del extracto que corta en "corte". */
  function pagoDeCorte(d, corte) {
    var cal = calendarioDe(d);
    for (var i = 0; i < cal.length; i++) if (cal[i][0] === corte && cal[i][1]) return cal[i][1];
    var dp = Number(d.diaPago) || 0, cd = diaCorte(d); if (!dp) return addDias(corte, 20);
    var mes = dp > (Number(cd) || 0) ? mesDe(corte) : addMes(mesDe(corte), 1);
    return fechaHabil(fechaDia(mes, dp));
  }
  function ultimoCorteDe(d) { var l = cortesDe(d, addDias(hoy(), -70), hoy()); return l.length ? l[l.length - 1] : null; }
  /* Los extractos: k=0 el último que cortó; 1, 2… los que vienen. */
  function extractosDe(d, n) {
    var uc = ultimoCorteDe(d), out = []; if (!uc) return out;
    var l = [uc].concat(cortesDe(d, uc, fechaDia(addMes(mesDe(uc), (n || 12) + 1), 28)));
    l.slice(0, (n || 12) + 1).forEach(function (c, k) { out.push({ k: k, corte: c, pago: pagoDeCorte(d, c), ant: k ? l[k - 1] : null }); });
    return out;
  }
  /* Lo que pagó a un extracto: los pagos después de su corte y hasta el corte siguiente. */
  function pagadoExtracto(d, e, sig) {
    var hasta = sig ? sig.corte : '9999-12-31';
    return sum(historialPagos(d).filter(function (p) { return p.fecha > e.corte && p.fecha <= hasta; }), function (p) { return p.monto; });
  }
  /* Compras a cuotas (d.cuotas): cada una con su foto en un corte (ref, o d.cuotasCorte): cuántas cuotas van, de cuántas,
     lo que falta y la tasa. Cada extracto cobra la cuota de capital y los intereses sobre lo que falta (con el ajuste que
     dio el extracto real, d.ajusteInteres). Una compra nueva arranca en el último corte: su primera cuota sale en el que viene. */
  function tieneCuotas(d) { return Array.isArray(d && d.cuotas) && d.cuotas.length > 0; }
  function refCuota(d, c) { return c.ref || d.cuotasCorte || ultimoCorteDe(d) || hoy(); }
  function simCuota(d, c, j) {
    var de = Number(c.de) || 0, van = Number(c.van) || 0, pend = Number(c.pend) || 0, cap = Number(c.cap) || (de > van ? pend / (de - van) : pend);
    var t = (Number(c.tasa) || 0) / 100, aj = Number(d.ajusteInteres) || 1, r = { capital: 0, interes: 0, pend: pend, van: van };
    for (var i = 1; i <= j; i++) {
      if (van >= de || pend <= 0.5) { r = { capital: 0, interes: 0, pend: 0, van: van }; break; }
      var inte = pend * t * aj, cc = Math.min(cap, pend); pend -= cc; van++;
      r = { capital: i === j ? cc : 0, interes: i === j ? inte : 0, pend: pend, van: van };
    }
    return r;
  }
  function cuotasEn(d, corte) {
    var out = { capital: 0, interes: 0, vivas: 0 };
    (d.cuotas || []).forEach(function (c) { var j = cortesDe(d, refCuota(d, c), corte).length; if (j < 1) return; var r = simCuota(d, c, j); out.capital += r.capital; out.interes += r.interes; if (r.capital > 0) out.vivas++; });
    return out;
  }
  function cuotasHoy(d) {
    return (d.cuotas || []).map(function (c) { var j = cortesDe(d, refCuota(d, c), hoy()).length, r = simCuota(d, c, j); return { c: c, pend: r.pend, van: r.van, de: Number(c.de) || 0 }; }).filter(function (x) { return x.pend > 0.5; });
  }
  function comprasCiclo(d, a, b) {
    var g = sum(S.gastos.filter(function (x) { return x.medio === d.tarjeta && x.fecha > a && x.fecha <= b; }), function (x) { return x.monto; });
    return g + sum(cobrosSus(d.tarjeta, a, b), function (x) { return x.monto; });
  }
  /* El pago de un extracto: el real si ya lo revisó; si no, el calculado. */
  var MEMO = {};
  function montoExtracto(d, e) {
    var pr = proteccion(), key = 'me|' + d.id + '|' + e.corte + '|' + e.k + (pr.activo ? '|p' + pr.desde + (pr.pausarSus || []).join(',') : ''); if (MEMO[key]) return MEMO[key]; // 17.2: el modo protección cambia las suscripciones
    var r, manejo = Number(d.manejo) || 0;
    if (e.k === 0 && ((d.revisado || '') >= e.corte || (d.fechaBase || '') >= e.corte || d.cuotasCorte === e.corte) && Number(d.cuota)) r = { v: Number(d.cuota), real: true };
    else if (tieneCuotas(d)) {
      var x = cuotasEn(d, e.corte), compras = e.ant ? comprasCiclo(d, e.ant, e.corte) : 0;
      r = { v: Math.round(x.capital + x.interes + manejo + compras), capital: x.capital, interes: x.interes, manejo: manejo, compras: compras };
    } else if (e.k <= 1) r = { v: estadoDeuda(d, e.corte).saldo, saldo: true };
    else { var c = comprasCiclo(d, e.ant, e.corte); r = { v: Math.round(c + (c > 0 ? manejo : 0)), compras: c, manejo: c > 0 ? manejo : 0 }; }
    MEMO[key] = r; return r;
  }
  function valorExtracto(d, e) { return montoExtracto(d, e).v; }
  /* El próximo pago: el extracto más viejo que todavía no está pagado (o el que viene, si ya pagó todo). */
  function proximoPago(d) {
    var key = 'pp|' + d.id; if (MEMO[key] !== undefined) return MEMO[key];
    var l = extractosDe(d, 4), t = hoy(), r = null;
    for (var i = 0; i < l.length && !r; i++) {
      var e = l[i], v = valorExtracto(d, e), pg = e.corte > t ? 0 : pagadoExtracto(d, e, l[i + 1]);
      if (e.corte > t || pg < v * 0.9) r = { e: e, v: v, falta: Math.max(0, Math.round(v - pg)), pagado: pg, vencido: e.pago < t };
    }
    MEMO[key] = r; return r;
  }
  function cuotaDe(d) { if (!d || !d.tarjeta || !diaCorte(d)) return Number(d && d.cuota) || 0; var p = proximoPago(d); return p ? p.v : (Number(d.cuota) || 0); }
  /* Cuándo vence una deuda: las tarjetas, por su extracto; las demás, el día de pago (al siguiente hábil). */
  function venceDeuda(d) {
    if (d && d.tarjeta && diaCorte(d)) { var p = proximoPago(d); if (p) return p.e.pago; }
    return Number(d && d.diaPago) ? proximaFechaDia(Number(d.diaPago)) : '';
  }
  /* El pago fijo de una tarjeta en el ritual de una quincena: el extracto que vence en esa quincena, menos lo que ya le pagó. */
  function montoTarjetaEn(d, p) {
    var l = extractosDe(d, 14), a = addDias(p.inicio, -4), b = addDias(perSig(p).inicio, -4), t = hoy(), i;
    for (i = 0; i < l.length; i++) if (l[i].pago >= a && l[i].pago < b) break;
    if (i >= l.length) for (i = 0; i < l.length; i++) if (l[i].pago >= a) break;
    if (i >= l.length) return Number(d.cuota) || 0;
    var v = valorExtracto(d, l[i]), ya = l[i].corte <= t ? pagadoExtracto(d, l[i], l[i + 1]) : 0;
    return Math.max(0, Math.round(v - ya));
  }
  /* Nombres: "Amex Gold", "Nu Morada" (la entidad va delante cuando el nombre corto no la dice). */
  function nombreTC(d) {
    var a = String(d.alias || d.nombre || ''), e = String(d.entidad || '');
    if (e && a.toLowerCase().indexOf(e.toLowerCase()) < 0 && !/amex|visa|master|american/i.test(a) && a.split(/\s+/).length === 1) return e + ' ' + a;
    return a;
  }
  /* La tasa que sí cobra intereses: si la tarjeta se paga completa cada mes (d.pagaTotal), la tasa es solo de referencia. */
  function tasaInteres(d) { return d && d.pagaTotal ? 0 : tasaDe(d); }
  function claseTC(d) {
    var t = ((d.alias || '') + ' ' + (d.nombre || '') + ' ' + (d.oficial || '') + ' ' + (d.entidad || '')).toLowerCase();
    if (/morada|\bnu\b/.test(t)) return 'morada';
    if (/gold|oro/.test(t)) return 'oro';
    if (/platin|black|negra/.test(t)) return 'negra';
    return 'azul';
  }

