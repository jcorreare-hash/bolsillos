  /* ---------- Utilidades del modelo ---------- */
  /* Nombres de cada persona (su banco, dónde ahorra): se escogen en la configuración inicial y viven en plan.app. */
  function appCfg() { return (S.plan && S.plan.app) || {}; }
  function banco() { return String(appCfg().banco || '').trim(); }
  function enBanco() { return banco() ? 'en ' + banco() : 'en el banco'; }
  function delBanco() { return banco() ? 'de ' + banco() : 'del banco'; }
  function nombreAhorro() { return String(appCfg().ahorro || '').trim() || 'Cajita de ahorro'; }
  function entidadAhorro() { return String(appCfg().entidad || '').trim() || 'su banco'; }
  function catPorId(id) { var c = S.cats || []; for (var i = 0; i < c.length; i++) if (c[i].id === id) return c[i]; return null; }
  function presMes(c, mes, ign) { if (c.anual) return provisionesMes(c.id, mes); if (!activaEn(c, mes)) return 0; if (!ign && fueraDeBolsa(c, mes)) return 0; var o = c.porMes && c.porMes[mes]; return Number(o != null ? o : c.presupuesto) || 0; }
  /* Gastos del año: cada gasto se reparte en los meses que faltan hasta su fecha (o en 12 si se repite cada año). */
  function proximaAnual(a, desdeFecha) {
    var f = a.fecha, t = desdeFecha || hoy();
    if (!f) return null;
    if (a.anual) { var n = 0; while (f < t && n < 50) { f = (Number(f.slice(0, 4)) + 1) + f.slice(4); n++; } return f; }
    return f >= t ? f : null;
  }
  function provisionAnual(a, mes) {
    var f = proximaAnual(a, mes + '-01'); if (!f) return 0;
    var due = mesDe(f); if (due <= mes) return 0;
    var ini = a.anual ? addMes(due, -12) : (a.desde || mes);
    if (a.desde && a.desde > ini) ini = a.desde;
    if (mes < ini) return 0;
    var n = 0, m = ini; while (m < due && n < 24) { n++; m = addMes(m, 1); }
    return n ? Math.round((Number(a.monto) || 0) / n) : 0;
  }
  function provisionesMes(cid, mes) { return sum(planL('anuales').filter(function (a) { return (a.bolsillo || 'gastos-anio') === cid; }), function (a) { return provisionAnual(a, mes); }); }
  function parteMes(c, mes, parte, ign) {
    var tot = presMes(c, mes, ign), base = Number(c.presupuesto) || 0;
    var pri = (c.primera != null && base > 0) ? Math.round(tot * Number(c.primera) / base) : Math.round(tot / 2);
    return parte === 'primera' ? pri : tot - pri;
  }
  function marca(inicio, key) { var d = S.pagos[inicio]; return d && d.marcas ? d.marcas[key] : null; }
  /* v15 · "Por repartir": solo se reparte la plata que ya llegó. Desde el ritual plan.v15.ritual, el ritual cuenta solo
     lo marcado (los ingresos esperados no son plata), los pagos fijos quedan "Para pagar" hasta que se pagan, lo que sobra
     de cada quincena pasa solo a Por repartir y las compras con tarjeta salen de su bolsa y quedan apartadas para pagarla. */
  function v15() { var v = S.plan && S.plan.v15; return v && v.ritual ? v : null; }
  function enR15(k) { var v = v15(); return !!(v && k >= v.ritual); }
  function tarjDesde() { var v = v15(); return v && v.tarjetas ? v.tarjetas : '9999-12-31'; }
  function compraYnab(g) { return !!(g && medio(g.medio).tarjeta && g.fecha >= tarjDesde()); }
  function arrancoPer(q) { return q.pago < hoy() || ritualEmpezado(q); }
  function fijoPorId(id) { var l = planL('fijos'); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function deudaTarjeta(id) { var d = id ? deudaPorId(id) : null; return d && d.tarjeta ? d : null; }
  function presPer(c, p) {
    // Plata del día (v10): desde el cambio, las etiquetas no tienen presupuesto propio y la bolsa sí; antes, al revés.
    if (c.bolsa === 'etiqueta' && (!c.bolsaDesde || p.inicio >= c.bolsaDesde)) return 0;
    var m = marca(p.inicio, 'bol:' + c.id);
    if (m && m.monto != null) return Number(m.monto);
    if (c.bolsa === 'principal' && c.bolsaDesde && p.inicio < c.bolsaDesde) return 0;
    var v = parteMes(c, p.mesFondo, p.parte, !!c.bolsa), t = topeProteccion(c, p);
    if (t != null) { var mes = presMes(c, p.mesFondo, !!c.bolsa); if (mes > t) v = Math.round(v * t / mes); }
    return v;
  }
  /* Modo protección: desde la quincena siguiente a activarlo, algunos bolsillos bajan a un tope mensual. */
  function proteccion() { return (S.plan && S.plan.proteccion) || {}; }
  function proteccionActiva() { return !!proteccion().activo; }
  function topeProteccion(c, p) {
    var pr = proteccion();
    if (!pr.activo || !pr.desde || p.inicio < pr.desde || !pr.topes || pr.topes[c.id] == null) return null;
    return Number(pr.topes[c.id]) || 0;
  }
  function planL(k) { return (S.plan && Array.isArray(S.plan[k])) ? S.plan[k] : []; }
  function activoItem(it, mes) { return (!it.desde || mes >= it.desde) && (!it.hasta || mes <= it.hasta); }
  function deudaPorId(id) { for (var i = 0; i < S.deudas.length; i++) if (S.deudas[i].id === id) return S.deudas[i]; return null; }
  function montoFijo(f, p) { if (f.deuda) { var d = deudaPorId(f.deuda); if (d && d.tarjeta && diaCorte(d)) return montoTarjetaEn(d, p || periodoRitual()); if (d && Number(d.cuota)) return Number(d.cuota); } return Number(f.monto) || 0; }
  function gastosEntre(a, b) { return S.gastos.filter(function (g) { return g.fecha >= a && g.fecha <= b; }).concat(cargosAuto(a, b)); }
  /* Cobros automáticos de la cuenta (una "suscripción" con débito, como la cuota de manejo): salen solos el día del cobro,
     como un gasto de la bolsa del día. Solo cuentan los que ya pasaron. */
  function cargosAuto(a, b) {
    var t = hoy(), hasta = b < t ? b : t, out = [], vistos = {};
    if (hasta < a) return out;
    planL('suscripciones').forEach(function (x) {
      if (x.activa === false || !x.medio || medio(x.medio).tarjeta || vistos[x.medio]) return;
      vistos[x.medio] = 1;
      cobrosSus(x.medio, addDias(a, -1), hasta).forEach(function (cb) {
        var y = cb.sus, cat = y.cat && catPorId(y.cat) ? y.cat : (catPorId('comprometido') ? 'comprometido' : catSinDetalle());
        out.push({ id: 'auto-' + y.id + '-' + cb.fecha, fecha: cb.fecha, mes: mesDe(cb.fecha), monto: cb.monto, categoria: cat, medio: y.medio, nota: y.nombre + ' · cobro automático', auto: true, creado: cb.fecha + 'T12:00:00.000Z' });
      });
    });
    return out;
  }

  /* Ingresos extra, préstamos y cuentas por cobrar */
  function destinoDe(i) { return i.destino || 'cajita'; }
  function ingADestino(i) { var m = Number(i.monto) || 0; if (i.tipo === 'ajuste' && m < 0) return m; return Math.max(0, m - (Number(i.repone) || 0)); }
  function nombreLugar(d) {
    if (d === 'efectivo') return 'el efectivo';
    if (!d || d === 'cajita') return 'la Cajita';
    if (String(d).indexOf('caj:') === 0) return 'la Cajita ' + nombreCaj(d).replace(/^cajita\s+/i, '');
    if (String(d).indexOf('deuda:') === 0) { var x = deudaPorId(String(d).slice(6)); return x ? x.nombre : 'una deuda'; }
    var c = catPorId(String(d).slice(4)); return c ? c.nombre : 'un bolsillo';
  }
  function esEfectivo(c) { return !!(c && c.efectivo); }
  function catPorAsignar() { return catPorId('por-asignar') || catPorId('saldo-normal'); }
  function prestamoPorId(id) { for (var i = 0; i < S.prestamos.length; i++) if (S.prestamos[i].id === id) return S.prestamos[i]; return null; }
  function abonos(pid) { return S.ingresos.filter(function (i) { return i.tipo === 'prestamo' && i.prestamo === pid; }); }
  function saldoPrestamo(x) { return Math.max(0, (Number(x.monto) || 0) - sum(abonos(x.id), function (i) { return i.monto; })); }
  function prestamosPendientes() { return S.prestamos.filter(function (x) { return saldoPrestamo(x) > 0; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }); }
  function totalMeDeben() { return sum(prestamosPendientes(), saldoPrestamo); }
  function reembolsosPendientes() { return S.gastos.filter(function (g) { var c = catPorId(g.categoria); return c && c.reembolsable && !g.cobrado && !g.asumido; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }); }
  function salidaEntre(cid, a, b) { return sum(S.ingresos.filter(function (i) { return i.tipo === 'mover' && i.origen === 'bol:' + cid && i.fecha >= a && i.fecha <= b; }), function (i) { return i.monto; }); }
  function extraEntre(cid, a, b) { return sum(S.ingresos.filter(function (i) { return destinoDe(i) === 'bol:' + cid && i.fecha >= a && i.fecha <= b; }), ingADestino); }
  function prestadoEntre(cid, a, b) { return sum(S.prestamos.filter(function (x) { return x.origen === 'bol:' + cid && x.fecha >= a && x.fecha <= b; }), function (x) { return x.monto; }); }
  function usoEntre(a, b) {
    var porCat = {}, caja = {}, conTarjeta = {}, porTarjeta = {}, gastado = 0, prestado = 0, tarj = 0;
    gastosEntre(a, b).forEach(function (g) {
      var m = Number(g.monto) || 0, c = catPorId(g.categoria);
      porCat[g.categoria] = (porCat[g.categoria] || 0) + m;
      if (!(c && c.reembolsable)) gastado += m;
      if (medio(g.medio).tarjeta) { tarj += m; conTarjeta[g.categoria] = (conTarjeta[g.categoria] || 0) + m; porTarjeta[g.medio] = (porTarjeta[g.medio] || 0) + m; }
      if (!medio(g.medio).tarjeta || compraYnab(g)) caja[g.categoria] = (caja[g.categoria] || 0) + m;
    });
    S.prestamos.forEach(function (x) {
      if (x.fecha < a || x.fecha > b || String(x.origen || '').indexOf('bol:') !== 0) return;
      var id = x.origen.slice(4), m = Number(x.monto) || 0, c = catPorId(id);
      porCat[id] = (porCat[id] || 0) + m; caja[id] = (caja[id] || 0) + m;
      if (!(c && c.reembolsable)) prestado += m;
    });
    return { porCat: porCat, caja: caja, conTarjeta: conTarjeta, porTarjeta: porTarjeta, gastado: gastado, prestado: prestado, tarj: tarj };
  }

  function itemsPago(p) {
    var ing = planL('ingresos').filter(function (i) { return String(i.dia) === p.tipo && activoItem(i, p.mesPago); });
    var fij = planL('fijos').filter(function (i) { return String(i.dia) === p.tipo && activoItem(i, p.mesPago); });
    var bol = (S.cats || []).filter(function (c) { return presPer(c, p) > 0; });
    function val(key, def) { var m = marca(p.inicio, key); return (m && m.monto != null) ? Number(m.monto) : def; }
    var tIng = sum(ing, function (i) { return val('ing:' + i.id, Number(i.monto) || 0); });
    var tFij = sum(fij, function (i) { return val('fijo:' + i.id, montoFijo(i, p)); });
    var tBol = sum(bol, function (c) { return presPer(c, p); });
    return { ing: ing, fij: fij, bol: bol, tIng: tIng, tFij: tFij, tBol: tBol, cajDef: tIng - tFij - tBol, val: val };
  }
  function despuesDeBase(fecha, creado, cj) {
    if (cj.baseCreado && creado) return creado > cj.baseCreado;
    return fecha > (cj.fechaBase || '0000');
  }
  /* La Cajita rinde cada día a su tasa efectiva anual (plan.cajita.tasa; se cambia en "Corregir el saldo"). Sin tasa, no rinde. */
  var TASA_CAJITA = 0;
  function tasaCajita() { var cj = (S.plan && S.plan.cajita) || {}; var t = cj.tasa != null ? Number(cj.tasa) : TASA_CAJITA; return isFinite(t) && t > 0 ? t : 0; }
  function crecer(s, dias) { return crecerT(s, dias, tasaCajita()); }
  function tasaCajTxt(t) { return String(Math.round(t * 100) / 100).replace('.', ','); }
  function leerTasa(x) {
    var s = String(x == null ? '' : x).replace(/[%\s]/g, '');
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    var v = parseFloat(s); return isFinite(v) && v >= 0 && v <= 40 ? v : null;
  }
  /* v13: varias Cajitas. La principal (plan.cajita, el fondo) se llama 'cajita'; las que cree el usuario viven en
     plan.cajitas y se llaman 'caj:<id>'. Cada una tiene su saldo real (saldoBase en fechaBase), su tasa y su meta.
     Se les suma lo que entra con ese destino y se les resta lo que sale de ellas (mover, abonos, préstamos, retiros). */
  function esCajKey(k) { return k === 'cajita' || (String(k || '').indexOf('caj:') === 0 && !!cajExtra(String(k).slice(4))); }
  function cfgCaj(key) { if (!key || key === 'cajita') return (S.plan && S.plan.cajita) || {}; return cajExtra(String(key).slice(4)) || {}; }
  function nombreCaj(key) { if (!key || key === 'cajita') return nombreAhorro(); var c = cajExtra(String(key).slice(4)); return c ? c.nombre : 'una Cajita'; }
  function tasaDeCaj(key) { if (!key || key === 'cajita') return tasaCajita(); var t = Number(cfgCaj(key).tasa); return isFinite(t) && t > 0 ? t : 0; }
  function crecerT(s, dias, t) { return (s > 0 && dias > 0 && t > 0) ? s * Math.pow(1 + t / 100, dias / 365) : s; }
  /* Saldo de una Cajita: lo que puso y sacó desde el último saldo real, más los rendimientos de cada día a su tasa. */
  function estadoCaj(key) {
    var cj = cfgCaj(key), tz = tasaDeCaj(key), s = Number(cj.saldoBase) || 0, fb = cj.fechaBase || '0000', t = hoy();
    var d = fb === '0000' ? t : (fb > t ? t : fb), rend = 0;
    movsCaj(key).map(function (e) { var f = e.f < d ? d : e.f; return { f: f > t ? t : f, v: e.v }; })
      .sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : 0); })
      .forEach(function (e) { var n = crecerT(s, diasEntre(d, e.f), tz); rend += n - s; s = n + e.v; d = e.f; });
    var fin = crecerT(s, diasEntre(d, t), tz); rend += fin - s;
    return { saldo: Math.round(fin), rend: Math.round(rend), desde: fb === '0000' ? '' : fb, tasa: tz };
  }
  function estadoCajita() { return estadoCaj('cajita'); }
  function saldoCaj(key) { return estadoCaj(key).saldo; }
  function saldoCajitasExtra() { return sum(cajitasExtra(), function (c) { return saldoCaj('caj:' + c.id); }); }
  function saldoCajita() { return estadoCajita().saldo; }

  /* El fondo (colchón) tiene su meta; lo que pase de ahí va primero a las deudas y luego a sus planes (Mis planes). */
  function metaColchon() { var cj = (S.plan && S.plan.cajita) || {}; return Number(cj.meta) || Math.max(1000000, Math.round(costoMes(false) * 3 / 100000) * 100000); }
  /* Mis planes (v13): metas con nombre (la moto, un viaje…) que se pueden crear, editar y quitar. Cada una puede ir unida
     a una Cajita propia: lo que tenga esa Cajita es lo que lleva ahorrado. Antes, la meta grande vivía en plan.cajita.moto. */
  function planesL() {
    if (S.plan && Array.isArray(S.plan.planes)) return S.plan.planes;
    var m = ((S.plan && S.plan.cajita) || {}).moto;
    return m && Number(m.monto) ? [{ id: 'moto', nombre: m.texto || 'Meta grande', monto: Number(m.monto) || 0, abono: Number(m.abono) || 0, abonoTexto: m.abonoTexto || '' }] : [];
  }
  function avancePlan(pl) {
    var total = Number(pl.monto) || 0, abono = Math.min(total, Number(pl.abono) || 0), nec = Math.max(0, total - abono);
    var conCaj = !!(pl.cajita && cajExtra(pl.cajita)), ah = conCaj ? Math.max(0, saldoCaj('caj:' + pl.cajita)) : 0;
    return { total: total, abono: abono, necesita: nec, ahorrado: ah, falta: Math.max(0, nec - ah), pct: nec ? Math.min(100, Math.round(ah / nec * 100)) : 100, conCaj: conCaj, dest: conCaj ? 'caj:' + pl.cajita : 'cajita' };
  }
  /* Lo que el plan le deja en la Cajita en cada pago que falta (lo ya marcado en el ritual ya está en el saldo). */
  function proyeccionCajita(n) {
    var s = saldoCajita(), out = [], q = periodoDe(hoy()), ini = inicioApp(), d = hoy();
    for (var k = 0; k < 40 && out.length < n; k++, q = perSig(q)) {
      if (q.inicio < ini) continue;
      var mc = marca(q.inicio, 'cajita');
      if (mc && mc.hecho) continue;
      var v = (mc && mc.monto != null) ? Number(mc.monto) : itemsPago(q).cajDef;
      if (q.inicio > d) { s = crecer(s, diasEntre(d, q.inicio)); d = q.inicio; }
      s = Math.round(s + v); out.push({ fecha: q.inicio, aporte: v, saldo: s });
    }
    return out;
  }
  /* Ritmo real: lo que entró neto a la Cajita en los últimos 90 días, llevado a un mes. Necesita 2 meses de datos. */
  /* Costo de un mes típico: bolsillos y pagos fijos que se repiten. En modo protección, con los topes y sin la PILA. */
  function costoMes(enProteccion) {
    var mes = mesDe(hoy()), tot = 0, topes = proteccion().topes || {};
    (S.cats || []).forEach(function (c) {
      if (!activo(c) || c.reembolsable || tipoDe(c) === 'fondo' || (c.soloMeses && c.soloMeses.length) || fueraDeBolsa(c, mes)) return;
      var v = Number(c.presupuesto) || 0;
      if (enProteccion && topes[c.id] != null) v = Math.min(v, Number(topes[c.id]) || 0);
      tot += v;
    });
    planL('fijos').forEach(function (f) {
      if (!activoItem(f, mes) || (f.desde && f.desde === f.hasta)) return;
      if (enProteccion && /^pila/i.test(f.id)) return;
      tot += montoFijo(f);
    });
    return tot;
  }
  /* Orden de la plata extra: el 80% va al primer paso que falte. Con "fase2", hasta esa fecha todo va al colchón.
     Si el plan no dice el orden de las deudas, van primero las de interés más alto. */
  function reparto() {
    var r = Object.assign({ pct: 20, gusto: '', fase2: '', escalera: [] }, (S.plan && S.plan.reparto) || {});
    if (!r.escalera || !r.escalera.length) r.escalera = S.deudas.slice().sort(function (a, b) { return (Number(b.tasa) || 0) - (Number(a.tasa) || 0) || (a.orden || 0) - (b.orden || 0); }).map(function (d) { return d.id; });
    return r;
  }
  function escalera() {
    var s = saldoCajita(), mc = metaColchon(), pasos = [];
    pasos.push({ id: 'colchon', nombre: 'Colchón de ' + fmt(mc), listo: s >= mc, dest: 'cajita', destNombre: 'la ' + nombreAhorro() + ' (colchón)', detalle: s >= mc ? 'Completo' : 'Lleva ' + fmt(Math.max(0, s)) + ' · faltan ' + fmt(mc - Math.max(0, s)) });
    reparto().escalera.forEach(function (id) {
      var d = deudaPorId(id); if (!d) return;
      var sd = saldoDeuda(d);
      pasos.push({ id: id, nombre: d.nombre, listo: sd <= 0, dest: 'deuda:' + id, destNombre: d.nombre, detalle: sd > 0 ? 'Debe ' + fmt(sd) : 'Pagada' });
    });
    planesL().forEach(function (pl) {
      var a = avancePlan(pl); if (!a.total) return;
      pasos.push({ id: 'plan:' + pl.id, nombre: pl.nombre, listo: a.falta <= 0, dest: a.dest, destNombre: a.conCaj ? nombreCaj(a.dest) : 'la ' + nombreAhorro(), detalle: a.conCaj ? fmt(a.ahorrado) + ' de ' + fmt(a.necesita) : 'Sin Cajita todavía · meta ' + fmt(a.necesita) });
    });
    return pasos;
  }
  function prioridadExtra(fecha) {
    if (proteccionActiva()) return { dest: 'cajita', nombre: 'la Cajita (colchón)', razon: 'Modo protección: todo lo extra va al colchón.', pct: 0 };
    var r = reparto();
    if ((fecha || hoy()) < r.fase2) return { dest: 'cajita', nombre: 'la Cajita (colchón)', razon: 'Hasta el ' + fCorta(addDias(r.fase2, -1)) + ' todo lo extra suma al colchón.', pct: Number(r.pct) || 0 };
    var p = escalera().filter(function (x) { return !x.listo; })[0] || { dest: 'cajita', destNombre: 'la Cajita' };
    return { dest: p.dest, nombre: p.destNombre, razon: 'Ahora toca: ' + (p.nombre || 'la Cajita') + '.', pct: Number(r.pct) || 0 };
  }
  /* Natillera: la próxima entrega del plan y lo aportado en el año (si la app tiene el año completo). */
  function mesesTxt(n) { var r = Math.round(n * 10) / 10; return String(r).replace('.', ',') + (r === 1 ? ' mes' : ' meses'); }

  /* Tipos de bolsillo: "dia" se gasta en la quincena; "reserva" acumula en el disponible (Vida social);
     "apartado" y "fondo" son bolsillos del banco con saldo propio. */
  function tipoDe(c) { return c.tipo || (c.reembolsable ? 'fondo' : 'dia'); }
  function activo(c) { return c.activo !== false; }
  function esDia(c) { return tipoDe(c) === 'dia' && !c.reembolsable; }
  /* Plata del día (v10): una sola bolsa por quincena para lo del día a día. Alimentación, hormiga y fuera del plan
     quedan como etiquetas (sirven para ver en qué se fue); lo que tiene su propio tope (vida social, temporada) va aparte. */
  function esPrincipal(c) { return !!(c && c.bolsa === 'principal'); }
  function esEtiqueta(c) { return !!(c && c.bolsa === 'etiqueta'); }
  function enBolsa(c) { return esDia(c) && !c.aparte; }
  function esAparte(c) { return esDia(c) && !!c.aparte; }
  function catPrincipal() { return (S.cats || []).filter(esPrincipal)[0] || null; }
  function nombreBolsa() { var c = catPrincipal(); return c ? c.nombre : 'Plata del día'; }
  /* Para los informes del mes: desde el mes del cambio la etiqueta no tiene presupuesto; antes, la bolsa no existía. */
  function fueraDeBolsa(c, mes) {
    if (c.bolsa === 'etiqueta' && (!c.bolsaMes || mes >= c.bolsaMes)) return true;
    if (c.bolsa === 'principal' && c.bolsaMes && mes < c.bolsaMes) return true;
    return false;
  }
  function bolsaDia(p) {
    var q = quedaDia(p), u = q.uso, mem = (S.cats || []).filter(enBolsa), huerf = 0, tarj = 0;
    Object.keys(u.caja).forEach(function (k) { if (!catPorId(k)) huerf += u.caja[k]; });
    Object.keys(u.conTarjeta).forEach(function (k) { var c = catPorId(k); if (!c || enBolsa(c)) tarj += u.conTarjeta[k]; });
    var pres = sum(mem, function (c) { return presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin); });
    var usado = sum(mem, function (c) { return u.caja[c.id] || 0; }) + huerf;
    var prestado = sum(mem, function (c) { return prestadoEntre(c.id, p.desde, p.fin); });
    var partes = mem.map(function (c) { return { c: c, g: u.caja[c.id] || 0, gt: u.conTarjeta[c.id] || 0 }; }).filter(function (x) { return x.g > 0 || x.gt > 0; })
      .sort(function (a, b) { return b.g - a.g; });
    if (huerf > 0) partes.push({ c: { id: '', nombre: 'Sin categoría' }, g: huerf, gt: 0 });
    return { pres: pres, usado: usado, prestado: prestado, gastado: usado - prestado, queda: pres - usado, uso: u, partes: partes, tarj: tarj, total: q };
  }
  function aparteDia(c, p) {
    var u = usoEntre(p.desde, p.fin), pres = presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin), g = u.caja[c.id] || 0;
    return { c: c, pres: pres, usado: g, queda: pres - g };
  }
  function esReserva(c) { return tipoDe(c) === 'reserva'; }
  function enDisponible(c) { return esDia(c) || esReserva(c); }
  function esApartado(c) { var t = tipoDe(c); return t === 'apartado' || t === 'fondo'; }
  /* v17 · Las bolsas en 5 tipos. Un solo registro da el nombre y la explicación de cada tipo, y tipoBolsa() lo lee de los
     campos de siempre (tipo, reembolsable, aparte…). Los saldos se calculan igual que en la 16.3: no se tocó el motor. */
  var TIPOS_BOLSA = {
    dia: { nombre: 'Día', que: 'Se usa en la quincena y vuelve a empezar con cada pago.' },
    acumula: { nombre: 'Acumula', que: 'No se reinicia: lo que no se gasta queda para después.' },
    pagar: { nombre: 'Para pagar', que: 'Apartada para pagos fijos y tarjetas; sale el día que se paga.' },
    trabajo: { nombre: 'Del trabajo', que: 'No es suya: se gasta en el trabajo y se cobra o se rinde.' },
    repartir: { nombre: 'Por repartir', que: 'Donde cae lo que entra, antes de darle un trabajo.' }
  };
  /* v17.1 · Bolsas que viven dentro del disponible (sobres solo en la app, como en YNAB): la plata no se mueve en el
     banco; la app lleva cuánto del disponible es de cada bolsa. Las demás que acumulan son bolsillos reales del banco. */
  function sobreDisp(c) { return !!(c && c.enDisponible); }
  /* v17.1 · Los cinco grupos de "para qué es" la plata, en el orden en que se llenan al llegar el pago. */
  var GRUPOS = [['pagar', 'Para pagar', 'Fijos y tarjetas: ya está apartado'], ['ahorro', 'Ahorro', 'No se toca'], ['guardado', 'Guardado', 'Para lo que llega cada tanto'],
    ['gustos', 'Para mis gustos', 'Sin culpa, hasta el tope'], ['dia', 'Para el día', 'Comida, transporte y casa']];
  function grupoDe(x) {
    if (x.nombre === 'Para pagar') return 'pagar';
    var c = x.c || {}, t = tipoBolsa(c); if (c.grupo) return c.grupo;
    if (t === 'trabajo') return 'trabajo';
    if (t === 'acumula') return c.pausa ? 'gustos' : 'guardado';
    if (t === 'pagar') return 'pagar';
    return 'dia';
  }
  function tipoBolsa(c) {
    if (!c) return null;
    if (c.id === 'por-asignar' || (esReserva(c) && !c.efectivo)) return 'repartir';
    if (c.reembolsable || tipoDe(c) === 'fondo') return 'trabajo';
    if (c.paraPagar || c.id === 'comprometido') return 'pagar';
    if (tipoDe(c) === 'apartado') return 'acumula';
    return 'dia';
  }
  /* Lo que sobró de un pago después de la Cajita, los pagos fijos y los bolsillos: si pasó menos a la Cajita de lo que
     daba, o entró un ingreso que no tenía destino, esa plata sigue en el disponible y queda en Por asignar. */
  function sobranteRitual(p) {
    if (enR15(p.inicio)) return sobranteR15(p);
    var mc = marca(p.inicio, 'cajita'); if (!(mc && mc.hecho)) return 0;
    var it = itemsPago(p);
    var ingH = sum(it.ing, function (i) { var m = marca(p.inicio, 'ing:' + i.id); return m && m.hecho ? it.val('ing:' + i.id, Number(i.monto) || 0) : 0; });
    // v12: si pasó a la Cajita más de lo que daba, la diferencia salió de Por asignar. Solo resta cuando ya marcó
    // todos los ingresos del pago; si falta alguno, espera (el cuadre lo revisa).
    var v = Math.round(ingH - it.tFij - it.tBol - (Number(mc.monto) || 0));
    if (v >= 0) return v;
    var todos = it.ing.length > 0 && it.ing.every(function (i) { var m = marca(p.inicio, 'ing:' + i.id); return m && m.hecho; });
    return todos ? v : 0;
  }
  function sobrantesDesde(fb) {
    var s = 0, t = hoy(), ini = inicioApp();
    Object.keys(S.pagos).forEach(function (k) { var e = entroPago(k); if (e <= fb || k < ini || e > t || enR15(k)) return; s += sobranteRitual(periodoDeClave(k)); });
    var v = v15();
    if (v) for (var q = periodoDeClave(v.ritual), n = 0; q.pago <= t && n < 400; q = perSig(q), n++) {
      if (q.pago <= fb || !arrancoPer(q)) continue;
      s += sobranteR15(q);
    }
    return s;
  }
  /* v15: lo que deja un pago en Por repartir = lo que de verdad entró (marcado) − lo apartado para pagar (marcado) − lo que
     pasó a bolsillos y a la Cajita (marcado) − la plata del día de esa quincena (desde que arrancó). Las tarjetas no van
     aquí: su pago sale de lo apartado con las compras y, si no alcanza, de Por repartir (ver ajusteTarjetas). */
  function sobranteR15(p) {
    var d = S.pagos[p.inicio], mk = (d && d.marcas) || {}, it = itemsPago(p), v = 0, pa = catPorAsignar();
    Object.keys(mk).forEach(function (k) {
      var m = mk[k]; if (!m || !m.hecho) return;
      var val = m.monto != null ? Number(m.monto) || 0 : null;
      if (k.indexOf('ing:') === 0) { var ii = null; it.ing.forEach(function (x) { if ('ing:' + x.id === k) ii = x; }); v += val != null ? val : (ii ? Number(ii.monto) || 0 : 0); }
      else if (k.indexOf('fijo:') === 0) { var f = fijoPorId(k.slice(5)); if (f && deudaTarjeta(f.deuda)) return; v -= val != null ? val : (f ? montoFijo(f) : 0); }
      else if (k.indexOf('bol:') === 0) { var c = catPorId(k.slice(4)); if (c && esApartado(c)) v -= val != null ? val : presPer(c, p); }
      else if (k === 'cajita') v -= val || 0;
    });
    if (arrancoPer(p)) (S.cats || []).forEach(function (c) { if (enDisponible(c) && !(pa && pa.id === c.id)) v -= presPer(c, p); });
    return Math.round(v);
  }
  /* v15: lo que sobró de cada quincena ya cerrada pasa solo a Por repartir (antes se perdía si no se hacía el barrido). */
  function sobrantesQuincenas(fb) {
    var v = v15(), s = 0, t = hoy(); if (!v || !v.sobrante) return 0;
    for (var q = periodoDeClave(v.sobrante), n = 0; q.fin < t && n < 400; q = perSig(q), n++) {
      if (q.fin <= fb) continue;
      var mb = marca(q.inicio, 'barrido'); if (mb && mb.hecho && Number(mb.monto)) continue;
      var r = quedaSolo(q); if (r > 0) s += r;
    }
    return s;
  }
  /* v15: Para pagar. Los pagos fijos marcados en el ritual quedan apartados hasta que se marcan pagados. Las tarjetas
     llevan su propia bolsa: lo que se compra con ellas (desde el cambio) menos lo que se les paga. Si se paga más de lo
     apartado, la diferencia sale de Por repartir. */
  function paraPagarFijos() {
    var v = v15(), out = []; if (!v) return out;
    Object.keys(S.pagos).forEach(function (k) {
      if (k < v.ritual) return;
      var mk = (S.pagos[k] && S.pagos[k].marcas) || {};
      Object.keys(mk).forEach(function (key) {
        if (key.indexOf('fijo:') !== 0) return;
        var m = mk[key], f = fijoPorId(key.slice(5)); if (!m || !m.hecho || m.pagado) return;
        if (f && deudaTarjeta(f.deuda)) return;
        var d = f && f.deuda ? deudaPorId(f.deuda) : null;
        out.push({ ini: k, key: key, nombre: f ? f.nombre : key.slice(5), monto: Number(m.monto != null ? m.monto : (f ? montoFijo(f) : 0)) || 0, vence: d && d.diaPago ? venceDeuda(d) || k : k });
      });
    });
    return out.sort(function (a, b) { return a.vence < b.vence ? -1 : 1; });
  }
  function estadoTarjetaPP(d) {
    var v = v15(), ev = []; if (!v || !d || !d.tarjeta) return { raw: 0, apartado: 0, falta: 0, compras: 0, pagos: 0 };
    S.gastos.forEach(function (g) { if (g.medio === d.tarjeta && compraYnab(g)) ev.push({ t: g.creado || (g.fecha + 'T12:00:00.000Z'), v: Number(g.monto) || 0 }); });
    var fijos = fijosDeDeuda(d.id);
    Object.keys(S.pagos).forEach(function (k) {
      if (k < v.ritual) return;
      fijos.forEach(function (f) { var m = marca(k, 'fijo:' + f.id); if (m && m.hecho) ev.push({ t: m.t || (entroPago(k) + 'T23:00:00.000Z'), v: -(Number(m.monto != null ? m.monto : montoFijo(f)) || 0) }); });
    });
    // En orden: lo comprado se aparta; un pago sale primero de lo apartado y lo que falte, de Por repartir.
    ev.sort(function (a, b) { return a.t < b.t ? -1 : (a.t > b.t ? 1 : 0); });
    var ap = 0, falta = 0, compras = 0, pagos = 0;
    ev.forEach(function (e) { if (e.v >= 0) { ap += e.v; compras += e.v; } else { var m = -e.v, c = Math.min(ap, m); ap -= c; falta -= (m - c); pagos += m; } });
    return { raw: Math.round(ap + falta), apartado: Math.round(ap), falta: Math.round(falta), compras: compras, pagos: pagos };
  }
  function tarjetasPP() { return S.deudas.filter(function (d) { return d.tarjeta; }).map(function (d) { var e = estadoTarjetaPP(d); e.d = d; return e; }); }
  function ajusteTarjetas() { return sum(tarjetasPP(), function (e) { return e.falta; }); }
  function totalParaPagar() { return sum(paraPagarFijos(), function (x) { return x.monto; }) + sum(tarjetasPP(), function (e) { return e.apartado; }); }
  /* v10.1: si una quincena ya cerrada terminó en rojo (gastó más plata del día de la que tenía), ese faltante salió de
     la plata que estaba sin destino: se descuenta de Por repartir. Así el total no "revive" plata gastada al cambiar de quincena.
     Cuenta desde que existe la bolsa (o desde el inicio de la app en hojas nuevas). */
  function inicioDeficit() { var pc = catPrincipal(); return pc && pc.bolsaDesde ? pc.bolsaDesde : (pc ? inicioApp() : '9999'); }
  function quedaSolo(p) {
    var u = usoEntre(p.desde, p.fin), dia = (S.cats || []).filter(esDia), huerf = 0;
    Object.keys(u.caja).forEach(function (k) { if (!catPorId(k)) huerf += u.caja[k]; });
    return sum(dia, function (c) { return presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin) - (u.caja[c.id] || 0); }) - huerf;
  }
  function deficitPeriodo(p) { var q = quedaSolo(p); return q < 0 ? q : 0; }
  function deficitsDesde(fb) {
    var t = hoy(), d0 = inicioDeficit(), s = 0, p = d0 > fb ? periodoDe(addDias(d0, 1)) : periodoDe(fb), n = 0;
    if (p.inicio < d0) p = perSig(p);
    for (; p.fin < t && n < 400; p = perSig(p), n++) s += deficitPeriodo(p);
    return s;
  }
  function saldoReserva(c) {
    var cb = { fechaBase: c.fechaBase || '0000', baseCreado: c.baseCreado }, s = Number(c.saldoBase) || 0, key = 'bol:' + c.id, t = hoy();
    var pa0 = catPorAsignar();
    if (pa0 && pa0.id === c.id) {
      s += sobrantesDesde(cb.fechaBase) + deficitsDesde(cb.fechaBase) + sobrantesQuincenas(cb.fechaBase) + ajusteTarjetas();
      S.abonos.forEach(function (a) { if (a.origen === 'disponible' && despuesDeBase(a.fecha, a.creado, cb)) s -= Number(a.monto) || 0; });
    }
    if (cb.fechaBase !== '0000') {
      // Suma el aporte de cada quincena que empezó después de la base y ya arrancó.
      var q = periodoDe(addDias(cb.fechaBase, 1)), n = 0;
      if (q.pago <= cb.fechaBase) q = perSig(q);
      for (; q.pago <= t && n < 400; q = perSig(q), n++) { if (q.pago === t && !ritualEmpezado(q)) break; s += presPer(c, q); }
    }
    S.ingresos.forEach(function (i) { if (destinoDe(i) === key && despuesDeBase(i.fecha, i.creado, cb)) s += ingADestino(i); });
    S.gastos.forEach(function (g) { if (g.categoria === c.id && (!medio(g.medio).tarjeta || compraYnab(g)) && despuesDeBase(g.fecha, g.creado, cb)) s -= Number(g.monto) || 0; });
    S.prestamos.forEach(function (x) { if (x.origen === key && despuesDeBase(x.fecha, x.creado, cb)) s -= (Number(x.monto) || 0) + (Number(x.costo) || 0); });
    S.ingresos.forEach(function (i) { if (i.tipo === 'mover' && i.origen === key && despuesDeBase(i.fecha, i.creado, cb)) s -= Number(i.monto) || 0; });
    return s;
  }
  function saldoApartado(c, hasta) {
    var cb = { fechaBase: c.fechaBase || '0000', baseCreado: c.baseCreado }, fb = cb.fechaBase, s = Number(c.saldoBase) || 0, key = 'bol:' + c.id, h = hasta || '9999-12-31';
    Object.keys(S.pagos).forEach(function (k) { var m = marca(k, key); if (m && m.hecho && marcaDespues(k, m, cb) && entroPago(k) <= h) s += Number(m.monto) || 0; });
    S.ingresos.forEach(function (i) {
      if (!despuesDeBase(i.fecha, i.creado, cb) || i.fecha > h) return;
      if (destinoDe(i) === key) s += ingADestino(i);
      if (c.reembolsable && Number(i.repone)) s += Number(i.repone);
    });
    S.gastos.forEach(function (g) { if (g.categoria === c.id && (!medio(g.medio).tarjeta || compraYnab(g)) && g.fecha <= h && despuesDeBase(g.fecha, g.creado, cb)) s -= Number(g.monto) || 0; });
    S.prestamos.forEach(function (x) { if (x.origen === key && x.fecha <= h && despuesDeBase(x.fecha, x.creado, cb)) s -= (Number(x.monto) || 0) + (Number(x.costo) || 0); });
    S.ingresos.forEach(function (i) { if (i.tipo === 'mover' && i.origen === key && i.fecha <= h && despuesDeBase(i.fecha, i.creado, cb)) s -= Number(i.monto) || 0; });
    return s;
  }
  function pendientesPeriodo(p) {
    if (p.inicio < inicioApp() || enR15(p.inicio)) return [];
    var it = itemsPago(p), out = [];
    var mc = marca(p.inicio, 'cajita'), caj = (mc && mc.monto != null) ? Number(mc.monto) : it.cajDef;
    if (!(mc && mc.hecho) && caj > 0) out.push({ key: 'cajita', nombre: 'Pasar a la Cajita', monto: caj });
    it.fij.forEach(function (f) { var k = 'fijo:' + f.id, m = marca(p.inicio, k); if (!(m && m.hecho)) out.push({ key: k, nombre: f.nombre, monto: it.val(k, montoFijo(f, p)) }); });
    it.bol.filter(esApartado).forEach(function (c) { var k = 'bol:' + c.id, m = marca(p.inicio, k); if (!(m && m.hecho)) out.push({ key: k, nombre: 'Apartar en ' + c.nombre, monto: presPer(c, p) }); });
    return out.filter(function (x) { return x.monto > 0; }).map(function (x) { x.ini = p.inicio; return x; });
  }
  /* Ya entró el pago: hay algo marcado en el ritual de esa quincena. */
  function ritualEmpezado(p) { var d = S.pagos[p.inicio], mk = (d && d.marcas) || {}; return Object.keys(mk).some(function (k) { return mk[k] && mk[k].hecho; }); }
  function quedaDia(p) {
    var u = usoEntre(p.desde, p.fin), dia = (S.cats || []).filter(esDia), huerf = 0, tarjDia = 0;
    var reservas = sum((S.cats || []).filter(esReserva), saldoReserva);
    // Las compras con tarjeta de crédito no salen de la plata del día: suman a la deuda de la tarjeta.
    Object.keys(u.caja).forEach(function (k) { if (!catPorId(k)) huerf += u.caja[k]; });
    Object.keys(u.conTarjeta).forEach(function (k) { var c = catPorId(k); if (!c || esDia(c)) tarjDia += u.conTarjeta[k]; });
    var pres = sum(dia, function (c) { return presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin); });
    var usado = sum(dia, function (c) { return u.caja[c.id] || 0; }) + huerf;
    var prestado = sum(dia, function (c) { return prestadoEntre(c.id, p.desde, p.fin); });
    return { pres: pres, usado: usado, prestado: prestado, gastado: usado - prestado, queda: pres - usado, uso: u, reservas: reservas, tarj: u.tarj, tarjDia: tarjDia };
  }
  function esperadoDia() {
    var p = periodoDe(hoy()), q = quedaDia(p), pend = pendientesPeriodo(p), n = perSig(p), nueva = 0, diaPago = n.pago === hoy();
    // Día de pago con el ritual ya empezado: la plata del día de la quincena que arranca mañana ya está en el disponible.
    if (diaPago && ritualEmpezado(n)) {
      nueva = sum((S.cats || []).filter(esDia), function (c) { return presPer(c, n); });
      pend = pend.concat(pendientesPeriodo(n));
    }
    var tp = sum(pend, function (x) { return x.monto; });
    // v15: lo apartado para pagar sigue en el banco hasta que se paga.
    var pp = v15() ? totalParaPagar() : 0;
    return { periodo: p, queda: q.queda, reservas: q.reservas, pendientes: pend, pend: tp, paraPagar: pp, nueva: nueva, diaPago: diaPago && !ritualEmpezado(n), total: q.queda + q.reservas + tp + pp + nueva };
  }
  function ultimoCuadre() { var f = ''; S.cuadres.forEach(function (c) { if (c.fecha > f) f = c.fecha; }); return f; }
  function cuadreToca() {
    var u = ultimoCuadre(), t = hoy();
    if (!u) return true;
    var d = diasEntre(u, t);
    return d >= 8 || (new Date().getDay() === 0 && d >= 4);
  }

  /* Deudas: saldo con intereses y manejo estimados en cada corte, pagos de cualquier origen y proyección */
  function tasaDe(d) { return Math.max(0, Number(d.tasa) || 0) / 100; }
  function diaCorte(d) { return Number(d.corte) || Number(d.diaPago) || 0; }
  function fechaDia(mes, dia) { return mes + '-' + pad(Math.min(dia, diasMes(mes))); }
  function mesCorto(s) { var d = parseF(s); return MESES[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); }
  function fijosDeDeuda(id) { return planL('fijos').filter(function (f) { return f.deuda === id; }); }
  function pagosDeuda(d) {
    var fb = d.fechaBase || '0000', out = [];
    S.abonos.forEach(function (a) { if (a.deuda === d.id && a.fecha > fb) out.push({ fecha: a.fecha, monto: Number(a.monto) || 0, tipo: 'abono', origen: a.origen, id: a.id }); });
    var fijos = fijosDeDeuda(d.id);
    Object.keys(S.pagos).forEach(function (k) {
      var e = entroPago(k); if (e <= fb) return;
      fijos.forEach(function (f) {
        var m = marca(k, 'fijo:' + f.id); if (!(m && m.hecho)) return;
        if (enR15(k) && !d.tarjeta) { if (!m.pagado) return; out.push({ fecha: m.pagado, monto: Number(m.monto) || 0, tipo: 'ritual' }); return; }
        out.push({ fecha: e, monto: Number(m.monto) || 0, tipo: 'ritual' });
      });
    });
    return out.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
  }
  /* Suscripciones: precio según la fecha (promos que suben) y cobros automáticos a la tarjeta. */
  /* 17.2 · En modo protección se pausan las suscripciones que no son esenciales (plan.proteccion.pausarSus): desde el día
     en que se activa, la app deja de contarlas en la tarjeta y en lo que viene (y avisa que hay que cancelarlas en cada app). */
  function susPausada(x, f) { var pr = proteccion(); return !!(pr.activo && pr.desde && f >= pr.desde && (pr.pausarSus || []).indexOf(x.id) >= 0); }
  function susAPausar() { var ids = proteccion().pausarSus || []; return planL('suscripciones').filter(function (x) { return x.activa !== false && ids.indexOf(x.id) >= 0; }); }
  function precioSus(x, f) { return x.sube && Number(x.sube.monto) && x.sube.fecha && f >= x.sube.fecha ? Number(x.sube.monto) : (Number(x.monto) || 0); }
  function cobrosSus(medioId, desde, hasta) {
    var out = [];
    planL('suscripciones').forEach(function (x) {
      if (x.activa === false || x.medio !== medioId || !Number(x.dia)) return;
      var ini = x.desde && x.desde > desde ? x.desde : desde;
      for (var mes = mesDe(ini), n = 0; n < 72; n++, mes = addMes(mes, 1)) {
        var f = fechaDia(mes, Number(x.dia)); if (f > hasta) break;
        if (f > desde && f >= (x.desde || '0000') && !susPausada(x, f)) out.push({ fecha: f, monto: precioSus(x, f), sus: x });
      }
    });
    return out;
  }
  function estadoDeuda(d, hasta) {
    var fb = d.fechaBase || '0000', t = hasta || hoy(), s = Number(d.saldoBase) || 0, ev = [], cargos = 0;
    if (d.tarjeta) S.gastos.forEach(function (g) { if (g.medio === d.tarjeta && g.fecha > fb && g.fecha <= t) ev.push({ f: g.fecha, o: 0, v: Number(g.monto) || 0 }); });
    if (d.tarjeta && fb !== '0000') cobrosSus(d.tarjeta, fb, t).forEach(function (c) { ev.push({ f: c.fecha, o: 0, v: c.monto }); });
    var pagos = pagosDeuda(d);
    pagos.forEach(function (p) { ev.push({ f: p.fecha, o: 1, v: -p.monto }); });
    var tasa = tasaInteres(d), manejo = Number(d.manejo) || 0, cd = diaCorte(d);
    if ((tasa || manejo) && cd && fb !== '0000') cortesDe(d, fb, t).forEach(function (c) { ev.push({ f: c, o: 2, corte: true }); });
    ev.sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : a.o - b.o); });
    ev.forEach(function (e) {
      if (e.corte) { if (s > 0) { var x = s * tasa + manejo; s += x; cargos += x; } }
      else s += e.v;
    });
    return { saldo: Math.max(0, Math.round(s)), cargos: Math.round(cargos), pagos: pagos };
  }
  function saldoDeuda(d) { return estadoDeuda(d).saldo; }
  function proyectar(d, saldo, extra) {
    var cuota = Number(d.cuota) || 0, tasa = tasaInteres(d), manejo = Number(d.manejo) || 0, cd = diaCorte(d);
    if (!cuota || saldo <= 0 || (!tasa && !manejo) || !cd) return null;
    var dp = Number(d.diaPago) || cd, s = Math.max(0, saldo - (extra || 0)), total = 0, filas = [], pagos = 0;
    var corte = proximaFechaDia(cd), uc = ultimoCorte(cd);
    var pagadoCiclo = estadoDeuda(d).pagos.some(function (p) { return p.fecha > uc; });
    if (proximaFechaDia(dp) < corte && !pagadoCiclo && s > 0) { s -= Math.min(cuota, s); pagos++; }
    for (var n = 0; n < 240 && s > 0.5; n++) {
      var cargo = s * tasa + manejo;
      if (cargo >= cuota) return { nunca: true, filas: filas, total: total };
      s += cargo; total += cargo;
      var pago = Math.min(cuota, s); s -= pago; pagos++;
      filas.push({ fecha: corte, cargo: cargo, saldo: s });
      corte = fechaDia(addMes(mesDe(corte), 1), cd);
    }
    var ultimo = filas.length ? filas[filas.length - 1].fecha : hoy();
    var fin = dp > cd ? fechaDia(mesDe(ultimo), dp) : fechaDia(addMes(mesDe(ultimo), 1), dp);
    return { nunca: s > 0.5, meses: pagos, filas: filas, total: total, fin: filas.length ? fin : proximaFechaDia(dp) };
  }
  function fijoPendiente(d, fecha) {
    var fb = d.fechaBase || '0000', p = periodoDe(fecha), cand = [p, perAnt(p)];
    for (var i = 0; i < cand.length; i++) {
      var q = cand[i]; if (q.inicio <= fb) continue;
      var fij = fijosDeDeuda(d.id).filter(function (f) { return String(f.dia) === q.tipo && activoItem(f, q.mesPago); });
      for (var j = 0; j < fij.length; j++) { var m = marca(q.inicio, 'fijo:' + fij[j].id); if (!(m && m.hecho)) return { periodo: q, fijo: fij[j] }; }
    }
    return null;
  }
  var ORIGEN_ABONO = { cajita: 'desde la Cajita', disponible: 'desde el disponible', otro: 'con otra plata', ritual: 'en el ritual de pago', ingreso: 'con plata extra (80/20)' };
  function ultimoCorte(dia) {
    var t = hoy(), mes = mesDe(t), c = mes + '-' + pad(Math.min(dia, diasMes(mes)));
    if (t < c) { var pm = addMes(mes, -1); c = pm + '-' + pad(Math.min(dia, diasMes(pm))); }
    return c;
  }
  function proximaFechaDia(dia) {
    var t = hoy(), mes = mesDe(t), c = mes + '-' + pad(Math.min(dia, diasMes(mes)));
    if (c < t) { var nm = addMes(mes, 1); c = nm + '-' + pad(Math.min(dia, diasMes(nm))); }
    return c;
  }
  function inicioApp() { return (S.plan && S.plan.inicioApp) || hoy(); }
  var fechasConGasto = {};
  function indexarFechas() { fechasConGasto = {}; S.gastos.forEach(function (g) { fechasConGasto[g.fecha] = (fechasConGasto[g.fecha] || 0) + 1; }); }
  function anotado(f) { return !!fechasConGasto[f] || !!(S.dias[f] && S.dias[f].sinGastos); }
  function marcar(inicio, key, cambio) {
    var doc = S.pagos[inicio] ? clone(S.pagos[inicio]) : { marcas: {} };
    doc.marcas = doc.marcas || {};
    var eraHecho = !!(doc.marcas[key] && doc.marcas[key].hecho), paso = /^(ing:|fijo:|bol:|cajita$)/.test(key), adelanto = false;
    doc.marcas[key] = Object.assign({}, doc.marcas[key] || {}, cambio);
    if (cambio.hecho === true && !eraHecho) doc.marcas[key].t = ahoraISO();
    if (cambio.hecho === false) delete doc.marcas[key].t;
    // Pago adelantado: al marcar el primer paso de un pago que todavía no llega, queda anotado que entró hoy.
    if (paso && cambio.hecho === true && !doc.entro && inicio > hoy()) { doc.entro = hoy(); adelanto = true; }
    if (doc.entro && !Object.keys(doc.marcas).some(function (k) { return /^(ing:|fijo:|bol:|cajita$)/.test(k) && doc.marcas[k] && doc.marcas[k].hecho; })) delete doc.entro;
    doc.actualizado = ahoraISO();
    guardar('pagos', inicio, doc);
    if (adelanto) toast('Pago recibido hoy: la quincena nueva empieza mañana.');
  }

  var toastTimer = null;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2800); }

  function campoActivo(el) { var a = document.activeElement; return !!(a && el.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); }
  function setHTML(el, html) { if (campoActivo(el)) { S.pendiente[el.id] = true; return; } el.innerHTML = html; }
  document.addEventListener('focusout', function () {
    if (!Object.keys(S.pendiente).length) return;
    setTimeout(function () {
      var a = document.activeElement;
      if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
      S.pendiente = {}; render();
    }, 0);
  });
  /* En iPhone, tocar un botón no le quita el foco al campo: se suelta aquí para que la pantalla se actualice. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'), a = document.activeElement;
    if (b && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox') a.blur();
  }, true);

