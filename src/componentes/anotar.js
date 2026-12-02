  /* ---------- Hoja para anotar: teclado, categoría, medio. Dos o tres toques. ---------- */
  function abrirQA(o) {
    o = o || {};
    var g = null;
    if (o.editId) S.gastos.forEach(function (x) { if (x.id === o.editId) g = x; });
    S.qa = g ? { monto: String(Math.round(Number(g.monto) || 0)), cat: g.categoria, medio: g.medio, nota: g.nota || '', fecha: g.fecha, editId: g.id, noPlan: !!g.noPlan } :
      { monto: '', cat: o.cat || S.selCat || null, medio: S.selMedio || 'debito', nota: '', fecha: o.fecha || hoy(), desdeBaldosa: !!o.cat, verInfo: false, mover: null };
    // Desde la baldosa de la bolsa: se anota en una de sus categorías (la última usada o la primera).
    if (!g && o.cat && esPrincipal(catPorId(o.cat))) { var et = etiquetasBolsa(mesDe(S.qa.fecha)); if (et.length) { S.qa.bolsa = o.cat; S.qa.cat = et.some(function (c) { return c.id === S.selCat; }) ? S.selCat : et[0].id; } }
    if (!S.qa.cat || !catPorId(S.qa.cat)) { var d = (S.cats || []).filter(function (c) { return esDia(c) && activo(c) && !esPrincipal(c) && Number(c.presupuesto) > 0; })[0]; S.qa.cat = d ? d.id : null; }
    document.body.classList.add('qa-abierta');
    $('qaFondo').hidden = false; $('qa').hidden = false;
    renderQA();
  }
  function cerrarQA() { S.qa = null; document.body.classList.remove('qa-abierta'); $('qaFondo').hidden = true; $('qa').hidden = true; $('qa').innerHTML = ''; }
  function leerQA() { var Q = S.qa; if (!Q) return; if ($('qaNota')) Q.nota = $('qaNota').value; if ($('qaFecha')) Q.fecha = $('qaFecha').value || hoy(); if ($('qaMovMonto')) Q.movMonto = $('qaMovMonto').value; if ($('qaCuadrar')) Q.cuadrarVal = $('qaCuadrar').value; }
  function etiquetasBolsa(mes) { return (S.cats || []).filter(function (c) { return enBolsa(c) && !esPrincipal(c) && activo(c) && activaEn(c, mes); }); }
  function catsParaAnotar(mes) { var hayEt = etiquetasBolsa(mes).length > 0; return (S.cats || []).filter(function (c) { return activo(c) && activaEn(c, mes) && !esEfectivo(c) && !(hayEt && esPrincipal(c)); }); }
  /* Lo que dice una categoría de la bolsa: siempre la bolsa entera. */
  function subBolsa(p) { var b = bolsaDia(p); return 'Quedan ' + fmt(b.queda) + (b.pres > 0 ? ' de ' + fmt(b.pres) : ''); }
  function infoCategoria(c) {
    var p = periodoDe(S.qa.fecha || hoy()), q = quedaDia(p), g = q.uso.caja[c.id] || 0, gt = q.uso.conTarjeta[c.id] || 0, h = '', id = esc(c.id);
    var destinos = [{ v: 'cajita', n: nombreAhorro() }].concat(cajitasExtra().map(function (x) { return { v: 'caj:' + x.id, n: x.nombre }; })).concat((S.cats || []).filter(function (x) { return x.id !== c.id && activo(x) && !esEfectivo(x) && (enDisponible(x) || esApartado(x)) && (presMes(x, mesDe(hoy())) > 0 || esReserva(x) || esApartado(x)); }).map(function (x) { return { v: 'bol:' + x.id, n: x.nombre }; }));
    var real;
    if (esEtiqueta(c)) {
      var bb = bolsaDia(p);
      h += '<p>Es parte de ' + esc(nombreBolsa()) + ': quedan <b>' + fmt(bb.queda) + '</b> de ' + fmt(bb.pres) + '. En ' + esc(c.nombre.toLowerCase()) + ' lleva <b>' + fmt(g) + '</b> esta quincena.</p>' + (gt ? '<p class="hint">Además ' + fmt(gt) + ' con tarjeta: no salen de aquí, suman a la deuda de la tarjeta.</p>' : '');
      return '<div class="info-txt e-display-grid-gap-10px" >' + h + '</div>';
    }
    if (esPrincipal(c)) {
      var bp = bolsaDia(p); real = bp.queda;
      h += '<p>Esta quincena: <b>' + fmt(bp.pres) + '</b> · gastado <b>' + fmt(bp.usado) + '</b> · quedan <b>' + fmt(real) + '</b>.</p>' + (bp.tarj ? '<p class="hint">Además ' + fmt(bp.tarj) + ' con tarjeta: no salen de aquí, suman a la deuda de la tarjeta.</p>' : '');
    } else if (esDia(c)) {
      var total = presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin);
      real = total - g;
      h += '<p>Esta quincena: <b>' + fmt(total) + '</b> · gastado <b>' + fmt(g) + '</b> · quedan <b>' + fmt(real) + '</b>.</p>' + (gt ? '<p class="hint">Además ' + fmt(gt) + ' con tarjeta: no salen de aquí, suman a la deuda de la tarjeta.</p>' : '');
    } else if (esReserva(c)) { real = saldoReserva(c); h += '<p>Tiene <b>' + fmt(real) + '</b> ' + (esEfectivo(c) ? 'en efectivo.' : 'sin asignar en el saldo disponible.') + '</p>'; }
    else {
      real = saldoApartado(c); var m = c.meta || {}, pr = periodoRitual(), ap = presPer(c, pr), mk = marca(pr.inicio, 'bol:' + c.id);
      h += '<p>En el bolsillo ' + esc(delBanco()) + ': <b>' + fmt(real) + '</b>' + (Number(m.monto) ? ' · meta ' + fmt(m.monto) + (m.fecha ? ' para el ' + fCorta(m.fecha) : '') : '') + '.</p>';
      if (ap > 0) h += '<p class="hint">Aporte de la quincena: ' + fmt(ap) + (mk && mk.hecho ? ' ✓' : ' (en el ritual de Pago)') + '.</p>';
      if (c.reembolsable) h += '<p class="hint">Fondo fijo: se repone con los reembolsos, en Plata.</p>';
    }
    if (!esEfectivo(c)) {
      h += '<div><span class="lbl">Cuadrar: ¿cuánto hay de verdad?</span><div class="cuadrar"><input type="text" inputmode="numeric" id="qaCuadrar" value="' + esc(S.qa.cuadrarVal != null ? S.qa.cuadrarVal : miles(Math.max(0, real))) + '" aria-label="Lo que hay de verdad en ' + esc(c.nombre) + '"><button type="button" class="sec accent" data-qa-cuadrar="' + id + '">Guardar</button></div></div>';
      var mv = S.qa.mover;
      h += '<div><label class="lbl" for="qaMovDest">Mover plata de aquí a…</label><select id="qaMovDest" class="sel-grande"><option value=""' + (mv ? '' : ' selected') + '>Elija a dónde</option>' + destinos.map(function (d) { return '<option value="' + esc(d.v) + '"' + (mv === d.v ? ' selected' : '') + '>' + esc(d.n) + '</option>'; }).join('') + '</select>' +
        (mv ? '<div class="cuadrar e-margin-top-8px" ><input type="text" inputmode="numeric" id="qaMovMonto" placeholder="$ 0" value="' + esc(S.qa.movMonto || '') + '" aria-label="Cuánto mover"><button type="button" class="sec accent" data-qa-mover-si="' + id + '">Mover</button></div>' : '') + '</div>';
    }
    return '<div class="info-txt e-display-grid-gap-10px" >' + h + '</div>';
  }
  function renderQA() {
    var Q = S.qa, box = $('qa'); if (!Q) return;
    var c = Q.cat ? catPorId(Q.cat) : null, e = estiloCat(c), n = Number(Q.monto) || 0, mes = mesDe(Q.fecha || hoy());
    var h = '<div class="grab"></div>';
    var hc = Q.bolsa ? catPorId(Q.bolsa) : c, he = estiloCat(hc);
    if (Q.desdeBaldosa && hc) {
      var p = periodoDe(Q.fecha || hoy()), sub = '';
      if (Q.bolsa || esEtiqueta(hc)) sub = subBolsa(p);
      else if (esDia(c)) { var q = quedaDia(p), tot = presPer(c, p) + extraEntre(c.id, p.desde, p.fin) - salidaEntre(c.id, p.desde, p.fin); sub = 'Quedan ' + fmt(tot - (q.uso.caja[c.id] || 0)) + (tot > 0 ? ' de ' + fmt(tot) : ''); }
      else if (esReserva(c)) sub = 'Tiene ' + fmt(saldoReserva(c));
      else sub = 'En el banco ' + fmt(saldoApartado(c));
      h += '<div class="qa-head"><span class="ico-cat" style="--c:' + he.c + '">' + svg(he.i, 22) + '</span><h2>' + esc(Q.bolsa ? nombreBolsa() : hc.nombre) + '<small>' + sub + '</small></h2>' +
        '<button type="button" class="info-btn" data-qa-info="1" aria-expanded="' + !!Q.verInfo + '" aria-label="Opciones de la categoría">' + svg('info', 22) + '</button><button type="button" class="icob" data-qa-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 18) + '</button></div>';
      if (Q.verInfo) h += infoCategoria(hc);
    } else {
      h += '<div class="qa-head"><h2>' + (Q.editId ? 'Editar gasto' : 'Anotar gasto') + '</h2><button type="button" class="icob" data-qa-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 18) + '</button></div>';
    }
    if (esEfectivo(c)) { box.innerHTML = h + '<p class="hint">La reserva en efectivo no es una categoría de gasto: si usa esos billetes, anote el gasto en su categoría (por ejemplo, Alimentación con Efectivo) y reponga en el cajero.</p>'; return; }
    h += '<div class="qa-cifra">';
    h += '<p class="qa-monto' + (n ? '' : ' cero') + '" aria-live="polite">$ ' + (n ? n.toLocaleString('es-CO') : '0') + '</p>';
    var qq = quedaQA(c, n, Q); if (qq) h += '<p class="qa-queda">' + qq + '</p>';
    h += '</div>';
    if (!Q.desdeBaldosa || Q.editId || Q.bolsa) {
      var vis = Q.bolsa && !Q.editId ? etiquetasBolsa(mes) : catsParaAnotar(mes); if (c && vis.indexOf(c) < 0) vis = vis.concat([c]);
      h += '<div class="qa-cats">' + vis.map(function (x) { var s = estiloCat(x); return '<button type="button" class="qa-cat" style="--c:' + s.c + '" data-qa-cat="' + esc(x.id) + '" aria-pressed="' + (x.id === Q.cat) + '"><span>' + svg(s.i, 22) + '</span><em>' + esc(x.nombre) + '</em></button>'; }).join('') + '</div>';
    }
    h += '<div class="chips">' + MEDIOS.map(function (m) { return '<button type="button" class="chip" data-qa-medio="' + m.id + '" aria-pressed="' + (m.id === Q.medio) + '">' + esc(m.nombre) + '</button>'; }).join('') + interruptorNoPlan(Q) + '</div>';
    h += '<div class="qa-extra"><input id="qaNota" type="text" maxlength="80" list="notasList" placeholder="Nota (opcional)" value="' + esc(Q.nota || '') + '" autocapitalize="sentences" aria-label="Nota"><input id="qaFecha" type="date" value="' + esc(Q.fecha || hoy()) + '" aria-label="Fecha"></div>';
    h += filaLoDeSiempre(Q);
    h += '<div class="teclado">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'x'].map(function (k) { return '<button type="button" data-k="' + k + '"' + (k === 'x' ? ' aria-label="Borrar"' : '') + '>' + (k === 'x' ? svg('borrar', 24) : k) + '</button>'; }).join('') + '</div>';
    if (Q.pausa) h += cajaPausa(Q); else h += '<button type="button" class="primary" data-qa-guardar="1"' + (n && c ? '' : ' disabled') + '>' + (Q.editId ? 'Guardar cambios' : (n && c ? 'Anotar ' + fmt(n) + ' en ' + esc(c.nombre) : 'Anotar gasto')) + '</button>';
    h += '<datalist id="notasList">' + notasLista.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
    box.innerHTML = h;
  }
  /* Debajo de la cifra: cuánto le queda después de este gasto, en la bolsa o categoría donde cae. */
  function quedaQA(c, n, Q) {
    if (!c) return '';
    var tj = medio(Q.medio).tarjeta, yn = tj && (Q.fecha || hoy()) >= tarjDesde();
    if (tj && !yn) return 'Con tarjeta: suma a la deuda, no sale de su plata';
    var r = quedaQA0(c, n, Q);
    return yn && r && n > 0 ? r + '<br><small>' + fmt(n) + ' quedan apartados para pagar la ' + esc(medio(Q.medio).nombre.replace(/^Tarjeta /, '')) + '</small>' : r;
  }
  function quedaQA0(c, n, Q) {
    var p = periodoDe(Q.fecha || hoy()), ed = 0;
    if (Q.editId) S.gastos.forEach(function (g) { if (g.id === Q.editId && periodoDe(g.fecha).inicio === p.inicio && (!medio(g.medio).tarjeta || compraYnab(g))) ed = Number(g.monto) || 0; });
    if (enBolsa(c)) { var b = bolsaDia(p), v = b.queda + ed - n; return 'Le quedan <b class="num' + (v < 0 ? ' neg' : '') + '">' + fmt(v) + '</b> en ' + esc(nombreBolsa()); }
    if (esAparte(c)) { var x = aparteDia(c, p), v2 = x.queda + ed - n; return 'Le quedan <b class="num' + (v2 < 0 ? ' neg' : '') + '">' + fmt(v2) + '</b> en ' + esc(c.nombre); }
    if (esReserva(c) && !esEfectivo(c)) return 'Le quedan <b class="num">' + fmt(saldoReserva(c) + ed - n) + '</b> en ' + esc(c.nombre);
    if (esApartado(c) || tipoDe(c) === 'fondo') return 'Le quedan <b class="num">' + fmt(saldoApartado(c) + ed - n) + '</b> en ' + esc(c.nombre);
    return '';
  }
  /* v15: un gasto que ya entró en un cuadre está "cerrado". Si se edita o se borra, la app deja el total igual (el banco
     ya lo reflejaba) y anota la diferencia en Por repartir. */
  function cuadradoEl(doc) { var u = ultimoCuadreDoc(); return !!(v15() && u && doc && doc.creado && u.creado && doc.creado <= u.creado); }
  function conCandado(prev, accion) {
    if (!cuadradoEl(prev)) { accion(); return false; }
    var antes = saldoHoy().total; accion();
    var dif = Math.round(antes - saldoHoy().total), pa = catPorAsignar();
    if (!pa || Math.abs(dif) < 1) return false;
    var f = hoy(); guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: dif, tipo: 'ajuste', destino: 'bol:' + pa.id, concepto: 'Ajuste: cambió un gasto que ya estaba cuadrado', creado: ahoraISO() });
    return true;
  }
  function guardarQA() {
    leerQA();
    var Q = S.qa, monto = Number(Q.monto) || 0, cat = catPorId(Q.cat);
    if (monto <= 0) { toast('Escriba cuánto gastó.'); return; }
    if (!cat) { toast('Elija una categoría.'); return; }
    var pz = pidePausa(Q, cat, monto); if (pz) { Q.pausa = pz; renderQA(); return; }
    var fecha = Q.fecha || hoy();
    var doc = { fecha: fecha, mes: mesDe(fecha), monto: monto, categoria: cat.id, medio: Q.medio, nota: String(Q.nota || '').trim(), creado: ahoraISO() };
    if (Q.noPlan) doc.noPlan = true;
    S.selCat = cat.id; S.selMedio = Q.medio;
    if (Q.editId) {
      var prev = null; S.gastos.forEach(function (g) { if (g.id === Q.editId) prev = g; });
      if (prev && prev.creado) doc.creado = prev.creado;
      if (cat.reembolsable) doc.cobrado = !!(prev && prev.cobrado);
      if (cat.reembolsable && prev && prev.asumido) doc.asumido = true;
      var eid = Q.editId; cerrarQA();
      var aj = conCandado(prev, function () { guardar('gastos', eid, doc); });
      toast(aj ? 'Gasto actualizado · ya estaba cuadrado: ajusté ' + nombrePR() : 'Gasto actualizado'); return;
    }
    if (cat.reembolsable) doc.cobrado = false;
    var deseoId = Q.deseo;
    cerrarQA();
    guardar('gastos', nuevoId(), doc);
    if (deseoId) planCon(function (pl) { pl.deseos = (pl.deseos || []).filter(function (x) { return x.id !== deseoId; }); });
    var pp = periodoDe(fecha);
    toast(pp.inicio === periodoDe(hoy()).inicio ? 'Anotado: ' + fmt(monto) + ' en ' + cat.nombre : 'Anotado en la quincena del ' + fCorta(pp.inicio));
  }
  function moverPlata(origenId, dest, monto) {
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return false; }
    var c = catPorId(origenId); if (!c || monto <= 0) { toast('Escriba cuánto mover.'); return false; }
    var f = hoy();
    guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: monto, tipo: 'mover', origen: 'bol:' + origenId, destino: dest, concepto: 'De ' + c.nombre + ' a ' + nombreLugar(dest), creado: ahoraISO() });
    toast('Movió ' + fmt(monto) + ' de ' + c.nombre + ' a ' + nombreLugar(dest) + (dest === 'cajita' || String(dest).indexOf('caj:') === 0 || esApartado(catPorId(dest.slice(4)) || {}) || esApartado(c) ? '. Hágalo también en el banco.' : ''));
    return true;
  }

  /* Apartados del banco: saldo acumulado, meta y cuadre de cada uno */

  /* Cuadre semanal: lo que hay de verdad contra lo que la app espera */
  function catSinDetalle() { var c = catPorId('sin-anotar') || catPorId('fuera-del-plan'); if (c) return c.id; var d = (S.cats || []).filter(esDia); return d.length ? d[0].id : 'fuera-del-plan'; }
  function calcCuadre() {
    var v = S.cuadreVals, e = esperadoDia();
    var tiene = ['cq-dispo', 'cq-efectivo'].some(function (k) { return String(v[k] || '').trim() !== ''; });
    var real = num(v['cq-dispo']) + num(v['cq-efectivo']);
    return { e: e, tiene: tiene, real: real, diff: real - e.total };
  }
  function resultadoCuadre() {
    var r = calcCuadre(), h = '';
    if (!r.tiene) return '<div><span>Escriba al menos el saldo disponible para comparar.</span></div>';
    h += '<div><span>La app esperaba</span><span class="num">' + fmt(r.e.total) + '</span></div>';
    if (r.e.reservas) {
      var nr = (S.cats || []).filter(function (c) { return esReserva(c) && Math.round(saldoReserva(c)) !== 0; }).map(function (c) { return c.nombre.toLowerCase(); });
      h += '<div><span>· incluye ' + esc(nr.length ? nr.join(', ').replace(/, ([^,]*)$/, ' y $1') : 'lo acumulado') + '</span><span class="num">' + fmt(r.e.reservas) + '</span></div>';
    }
    if (r.e.pend) h += '<div><span>· incluye pendientes de la quincena</span><span class="num">' + fmt(r.e.pend) + '</span></div>';
    h += '<div><span>Usted tiene</span><span class="num">' + fmt(r.real) + '</span></div>';
    var acc = S.cuadreAccion;
    if (Math.abs(r.diff) < 2000) { var paQ = catPorAsignar(); h += '<div class="fuerte"><span>¡Cuadra!</span><span>✓</span></div>' + (Math.abs(r.diff) >= 1 && paQ ? '<span>La diferencia de ' + fmt(r.diff) + ' (rendimientos o centavos) se ajusta sola en ' + esc(paQ.nombre) + '.</span>' : ''); }
    else if (r.diff > 0) {
      var paD = catPorAsignar(), kPA = paD ? 'bol:' + paD.id : null, nxC = perSig(periodoDe(hoy()));
      if (!acc || acc === 'gasto' || acc === 'menos-pa') acc = S.cuadreAccion = kPA || 'cajita';
      h += '<div class="fuerte"><span>Tiene de más</span><span class="num">' + fmt(r.diff) + '</span></div>';
      if (!ritualEmpezado(nxC) && diasEntre(hoy(), nxC.inicio) <= 4) h += '<span>¿Ya le entró el pago del ' + fCorta(nxC.inicio) + '? Si es eso, no guarde este cuadre: marque primero el ritual en Pago y vuelva.</span>';
      h += '<span>¿Qué hacemos con esa plata?</span><div class="chips">' +
        (kPA ? '<button type="button" class="chip" data-cuadre-accion="' + esc(kPA) + '" aria-pressed="' + (acc === kPA) + '">Dejarla en ' + esc(paD.nombre) + '</button>' : '') +
        '<button type="button" class="chip" data-cuadre-accion="cajita" aria-pressed="' + (acc === 'cajita') + '">Pasarla a la Cajita</button>' +
        (S.cats || []).filter(enDisponible).filter(function (c) { return activo(c) && !esEfectivo(c) && !(paD && c.id === paD.id) && (esReserva(c) || presMes(c, mesDe(hoy())) > 0); }).map(function (c) { var k = 'bol:' + c.id; return '<button type="button" class="chip" data-cuadre-accion="' + esc(k) + '" aria-pressed="' + (acc === k) + '">Sumarla a ' + esc(c.nombre) + '</button>'; }).join('') +
        '<button type="button" class="chip" data-cuadre-accion="nada" aria-pressed="' + (acc === 'nada') + '">Dejarla así</button></div>';
    } else {
      var paF = catPorAsignar(), paS = paF ? saldoReserva(paF) : 0, puedePA = paF && paS >= -r.diff;
      if (!acc || (acc !== 'gasto' && acc !== 'nada' && !(acc === 'menos-pa' && puedePA))) acc = S.cuadreAccion = 'nada';
      h += '<div class="fuerte mal"><span>Le falta</span><span class="num">' + fmt(-r.diff) + '</span></div><span>Puede ser un gasto que no anotó' + (puedePA ? ', o plata de Por repartir que ya se usó' : '') + '.</span><div class="chips">' +
        '<button type="button" class="chip" data-cuadre-accion="nada" aria-pressed="' + (acc === 'nada') + '">Ya lo busco y lo anoto</button>' +
        (puedePA ? '<button type="button" class="chip" data-cuadre-accion="menos-pa" aria-pressed="' + (acc === 'menos-pa') + '">Sacarlo de Por repartir (' + fmt(paS) + ')</button>' : '') +
        '<button type="button" class="chip" data-cuadre-accion="gasto" aria-pressed="' + (acc === 'gasto') + '">Anotarlo como gasto sin detalle</button></div>';
    }
    return h;
  }
  function avisoPagoCerca() {
    var n = perSig(periodoDe(hoy())), d = diasEntre(hoy(), n.inicio);
    if (ritualEmpezado(n) || d > 4 || d < 1) return '';
    return '<p class="aviso">Su próximo pago es el ' + fLarga(n.inicio) + '. Si ya le entró, marque primero el ritual en la pestaña Pago (la quincena nueva empieza al otro día) y vuelva al cuadre.</p>';
  }
  function guardarCuadre() {
    var r = calcCuadre();
    if (!r.tiene) { toast('Escriba al menos el saldo disponible.'); return; }
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var v = S.cuadreVals, t0 = new Date(), iso0 = t0.toISOString(), iso1 = new Date(t0.getTime() + 5).toISOString(), f = hoy();
    var cats = clone(S.cats || []), cambio = false;
    cats.forEach(function (c) { var k = 'cq-ap-' + c.id; if (String(v[k] || '').trim() !== '') { c.saldoBase = num(v[k]); c.fechaBase = f; c.baseCreado = iso0; cambio = true; } });
    if (cambio) guardar('config', 'presupuesto', { categorias: cats });
    var conCaj = String(v['cq-cajita'] || '').trim() !== '', conEfe = String(v['cq-efectivo'] || '').trim() !== '';
    var conExtra = cajitasExtra().some(function (c) { return String(v['cq-caj-' + c.id] || '').trim() !== ''; });
    if (conCaj || conEfe || conExtra) {
      var plan = clone(S.plan || {});
      if (conCaj) plan.cajita = Object.assign({}, plan.cajita || {}, { saldoBase: num(v['cq-cajita']), fechaBase: f, baseCreado: iso0 });
      (plan.cajitas || []).forEach(function (c) { var k = 'cq-caj-' + c.id; if (String(v[k] || '').trim() !== '') { c.saldoBase = num(v[k]); c.fechaBase = f; c.baseCreado = iso0; } });
      // La billetera queda contada: desde aquí la app le suma los retiros de cajero y le resta lo que pague en efectivo.
      if (conEfe) plan.efectivo = { saldoBase: num(v['cq-efectivo']), fechaBase: f, baseCreado: iso1 };
      guardar('config', 'plan', plan);
    }
    var msg = 'Cuadre guardado', paC = catPorAsignar();
    // v13: las diferencias pequeñas (rendimientos de la cuenta, centavos) se ajustan solas en Por asignar.
    if (Math.abs(r.diff) >= 1 && Math.abs(r.diff) < 2000 && paC) {
      guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: r.diff, tipo: 'ajuste', destino: 'bol:' + paC.id, concepto: r.diff > 0 ? 'Rendimientos y centavos' : 'Ajuste menor del cuadre', creado: iso1 });
      msg = 'Cuadre guardado. Ajusté ' + fmt(r.diff) + ' en ' + paC.nombre + '.';
    } else if (Math.abs(r.diff) >= 2000) {
      if (r.diff > 0 && S.cuadreAccion && S.cuadreAccion !== 'nada') {
        guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: r.diff, tipo: 'ajuste', destino: S.cuadreAccion, concepto: 'Diferencia del cuadre', creado: iso1 });
        msg = S.cuadreAccion === 'cajita' ? 'Cuadre guardado. Pase ' + fmt(r.diff) + ' a la ' + nombreAhorro() + '.' : 'Cuadre guardado. Sumé ' + fmt(r.diff) + ' a ' + nombreLugar(S.cuadreAccion) + '.';
      } else if (r.diff < 0 && S.cuadreAccion === 'menos-pa' && catPorAsignar()) {
        guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: r.diff, tipo: 'ajuste', destino: 'bol:' + catPorAsignar().id, concepto: 'Diferencia del cuadre (sale de Por repartir)', creado: iso1 });
        msg = 'Cuadre guardado. Saqué ' + fmt(-r.diff) + ' de Por repartir.';
      } else if (r.diff < 0 && S.cuadreAccion === 'gasto') {
        guardar('gastos', nuevoId(), { fecha: f, mes: mesDe(f), monto: -r.diff, categoria: catSinDetalle(), medio: 'efectivo', nota: 'Diferencia del cuadre (sin detalle)', creado: iso1 });
        msg = 'Cuadre guardado. Anoté ' + fmt(-r.diff) + ' como gasto sin detalle.';
      }
    }
    guardar('cuadres', nuevoId(), { fecha: f, real: r.real, esperado: r.e.total, diferencia: r.diff, creado: iso1 });
    S.cuadreAbierto = false; S.cuadreVals = {}; S.cuadreAccion = null;
    render(); window.scrollTo(0, 0);
    toast(msg);
  }

  function renderCierre(actual) {
    var el = $('cierre');
    var t = hoy(), ay = addDias(t, -1), html = '';
    if (actual) {
      var gHoy = S.gastos.some(function (g) { return g.fecha === t; });
      if (!gHoy && S.dias[t] && S.dias[t].sinGastos) html += '<div class="linea"><p>Hoy: sin gastos ✓</p><button type="button" class="link" data-reabrir="' + t + '">Deshacer</button></div>';
      else if (!gHoy) html += '<button type="button" class="sec" data-singastos="' + t + '" style="width:100%">Hoy no gasté nada</button>';
      if (ay >= inicioApp() && !anotado(ay)) html += '<div class="ayer"><span>Ayer quedó sin anotar.</span><span><button type="button" class="link" data-anotar-ayer="1">Anotar</button><button type="button" class="link" data-singastos="' + ay + '">No gasté nada</button></span></div>';
    }
    el.hidden = !html;
    if (html) setHTML(el, html);
  }


  /* Frecuentes: los gastos que más repite en los últimos 60 días, para anotarlos con un toque. */
  var frecs = [], notasLista = [];
  function calcFrecuentes() {
    var desde = addDias(hoy(), -60), grupos = {}, notas = {};
    S.gastos.slice().sort(function (a, b) { return (a.creado || a.fecha) < (b.creado || b.fecha) ? 1 : -1; }).forEach(function (g) {
      var n = (g.nota || '').trim(); if (!n || /^diferencia del cuadre/i.test(n) || g.auto) return;
      if (!notas[n.toLowerCase()]) notas[n.toLowerCase()] = n;
      if (g.fecha < desde) return;
      var k = g.categoria + '|' + n.toLowerCase() + '|' + g.medio;
      if (!grupos[k]) grupos[k] = { cat: g.categoria, nota: n, medio: g.medio, monto: Number(g.monto) || 0, n: 0 };
      grupos[k].n++;
    });
    frecs = loDeSiempre(S.gastos, new Date());
    notasLista = Object.keys(notas).slice(0, 40).map(function (k) { return notas[k]; });
  }

  /* Movimientos como en la app de un banco: una fila limpia por movimiento (ícono, qué fue, con qué y el valor); al tocarla
     se abre el detalle con las acciones. Arriba, buscar (en toda la historia) y filtrar por categoría. */
  function sinTildes(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function movItems(a, b) {
    var items = gastosEntre(a, b).map(function (g) { return { tipo: 'g', fecha: g.fecha, creado: g.creado || '', d: g }; });
    S.prestamos.forEach(function (x) { if (x.fecha >= a && x.fecha <= b) items.push({ tipo: 'p', fecha: x.fecha, creado: x.creado || '', d: x }); });
    S.ingresos.forEach(function (i) { if (INTERNOS[i.tipo] && i.fecha >= a && i.fecha <= b) items.push({ tipo: 'm', fecha: i.fecha, creado: i.creado || '', d: i }); });
    items.forEach(function (it) {
      var g = it.d, c, m;
      it.key = it.tipo + ':' + g.id; it.monto = Number(g.monto) || 0;
      if (it.tipo === 'g') {
        c = catPorId(g.categoria); m = medio(g.medio); it.cat = c; it.medio = m; it.fk = 'c:' + (c ? c.id : '');
        it.titulo = (g.nota || '').trim() || (c ? c.nombre : 'Sin categoría');
        it.sub = ((g.nota || '').trim() ? (c ? c.nombre : 'Sin categoría') + ' · ' : '') + m.nombre;
        it.busca = sinTildes([g.nota, c ? c.nombre : 'sin categoria', m.nombre, fCorta(g.fecha)].join(' '));
      } else if (it.tipo === 'p') {
        it.fk = 'p'; it.titulo = 'Préstamo a ' + (g.persona || ''); it.sub = 'Salió de ' + nombreLugar(g.origen) + (g.nota ? ' · ' + g.nota : '');
        it.busca = sinTildes(['prestamo', g.persona, g.nota, fCorta(g.fecha)].join(' '));
      } else {
        it.fk = 'm';
        it.titulo = g.tipo === 'cajero' ? 'Retiro de cajero' : (g.tipo === 'barrido' ? 'Sobrante a ' + nombreLugar(destinoDe(g)) : 'Movió a ' + nombreLugar(destinoDe(g)));
        it.sub = g.tipo === 'cajero' ? 'Del banco al efectivo' : (g.concepto || 'Movimiento entre sus cuentas');
        it.busca = sinTildes([it.titulo, it.sub, fCorta(g.fecha)].join(' '));
      }
    });
    return items.sort(function (x, y) { if (x.fecha !== y.fecha) return x.fecha < y.fecha ? 1 : -1; return x.creado < y.creado ? 1 : -1; });
  }
  function movCoincide(it, q) {
    var dig = q.replace(/[.\s$]/g, '');
    if (/^\d+$/.test(dig)) return String(Math.round(it.monto)).indexOf(dig) >= 0 || it.busca.indexOf(q) >= 0;
    return q.split(/\s+/).every(function (w) { return it.busca.indexOf(w) >= 0; });
  }
  function detMov(it) {
    var g = it.d, filas = [], acc = '', dl = function () { return '<dl>' + filas.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl>'; };
    filas.push(['Fecha', fLarga(g.fecha)]);
    if (it.tipo === 'g') {
      filas.push(['Categoría', it.cat ? it.cat.nombre : 'Sin categoría'], ['Con qué', it.medio.nombre]);
      if ((g.nota || '').trim()) filas.push(['Nota', g.nota]);
      if (g.auto) return dl() + '<p class="hint">Cobro automático: sale solo cada mes. Se cambia en Metas, en Deudas › Suscripciones.</p><div class="botones"><button type="button" class="sec" data-ir="deudas">Ver suscripciones</button></div>';
      if (it.medio.tarjeta) filas.push(['Cuenta', 'Suma a la deuda de la tarjeta']);
      if (it.cat && it.cat.reembolsable) filas.push(['Reembolso', g.asumido ? 'Lo asumí yo: es gasto mío' : (g.cobrado ? 'Ya se lo pagaron' : 'Por cobrar')]);
      if (g.noPlan) filas.push(['Marca', 'No estaba planeado']);
      if (S.confirmDel === g.id) acc = '<span class="hint">¿Borrar este gasto?</span><button type="button" class="sec peligro" data-del-si="' + esc(g.id) + '">Sí, borrar</button><button type="button" class="sec" data-del-no="1">No</button>';
      else acc = '<button type="button" class="sec accent" data-edit="' + esc(g.id) + '">Editar</button>' +
        (it.cat && it.cat.reembolsable && !g.asumido ? '<button type="button" class="sec" data-cobrar="' + esc(g.id) + '">' + (g.cobrado ? 'Marcar por cobrar' : 'Ya me lo pagaron') + '</button>' : '') +
        (it.cat && it.cat.reembolsable && !g.cobrado ? '<button type="button" class="sec" data-asumido="' + esc(g.id) + '">' + (g.asumido ? 'Sí me lo van a pagar' : 'Lo asumí yo') + '</button>' : '') +
        '<button type="button" class="sec peligro" data-del="' + esc(g.id) + '">Borrar</button>';
    } else if (it.tipo === 'p') {
      var sp = saldoPrestamo(g);
      filas.push(['A quién', g.persona || ''], ['Salió de', nombreLugar(g.origen)]);
      if (g.nota) filas.push(['Nota', g.nota]);
      filas.push(['Estado', sp > 0 ? 'Le debe ' + fmt(sp) : 'Pagado']);
      acc = '<button type="button" class="sec" data-ir-plata="1">Ver en Plata</button>';
    } else {
      filas.push(['Qué fue', g.tipo === 'cajero' ? 'Sacó plata del cajero: pasó del banco al efectivo. No es un gasto.' : (g.concepto || it.titulo)]);
      acc = S.confirmMov === g.id ? '<span class="hint">¿Deshacerlo?</span><button type="button" class="sec peligro" data-mov-borrar-si="' + esc(g.id) + '">Sí, deshacer</button><button type="button" class="sec" data-mov-no="1">No</button>' : '<button type="button" class="sec" data-mov-borrar="' + esc(g.id) + '">Deshacer</button>';
    }
    return dl() + '<div class="botones">' + acc + '</div>';
  }
  function filaMov(it) {
    var g = it.d, abierto = S.movAbierto === it.key, ico, col, est = '';
    if (it.tipo === 'g') { var e = estiloCat(it.cat); ico = e.i; col = e.c; }
    else if (it.tipo === 'p') { ico = 'presta'; col = '#7A4E9A'; }
    else { ico = g.tipo === 'cajero' ? 'cajero' : 'flechas'; col = '#5F6B60'; }
    if (it.tipo === 'g') {
      if (g.auto) est = '<small>Automático</small>';
      else if (it.cat && it.cat.reembolsable) est = g.asumido ? '<small>Lo asumí yo</small>' : (g.cobrado ? '<small class="ok">Cobrado</small>' : '<small class="debe">Por cobrar</small>');
      else if (it.medio.tarjeta) est = '<small class="tc">Tarjeta</small>';
    } else if (it.tipo === 'p') { est = saldoPrestamo(g) > 0 ? '<small class="debe">Me debe</small>' : '<small class="ok">Pagado</small>'; }
    return '<div class="mv' + (it.tipo === 'm' ? ' interno' : '') + (abierto ? ' abierto' : '') + '">' +
      '<button type="button" class="mv-fila" data-mv="' + esc(it.key) + '" aria-expanded="' + abierto + '">' +
      '<span class="ico-cat" style="--c:' + col + '">' + svg(ico, 20) + '</span>' +
      '<span class="mv-txt"><b>' + esc(it.titulo) + '</b><small>' + esc(it.sub) + '</small></span>' +
      '<span class="mv-val"><b class="num">' + fmt(it.monto) + '</b>' + est + '</span></button>' +
      (abierto ? '<div class="mv-det">' + detMov(it) + '</div>' : '') + '</div>';
  }
  /* v14: tira de 7 días. El día elegido en verde, ✓ en los días sin gastos y un punto en los que tuvieron.
     Con ‹ › se corre una semana. La lupa busca en toda la historia. Al salir de la app se cierran. */
  function movDiaActual(p) {
    var d = S.movDia || hoy();
    if (d !== 'quincena' && d > hoy()) d = hoy();
    return d;
  }
  function renderMovNav(p, d) {
    var t = hoy(), fin = S.movFin && S.movFin <= t ? S.movFin : t;
    if (d !== 'quincena' && (d > fin || d <= addDias(fin, -7))) { fin = d; S.movFin = d; }
    var ini = addDias(fin, -6), h = '<div class="dias7"><button type="button" class="flechita" data-mov-semana="' + addDias(fin, -7) + '" aria-label="Semana anterior">‹</button>';
    for (var f = ini; f <= fin; f = addDias(f, 1)) {
      var hay = S.gastos.some(function (g) { return g.fecha === f; }), sin = !hay && S.dias[f] && S.dias[f].sinGastos;
      h += '<button type="button" class="dia7" data-mov-dia="' + f + '" aria-pressed="' + (d === f) + '" aria-label="' + esc(fLarga(f)) + '">' + ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'][parseF(f).getDay()] + '<b>' + parseF(f).getDate() + '</b><i class="' + (sin ? 'ok' : '') + '">' + (sin ? '✓' : (hay ? '●' : '')) + '</i></button>';
    }
    h += '<button type="button" class="flechita" data-mov-semana="' + (fin >= t ? '' : (addDias(fin, 7) > t ? t : addDias(fin, 7))) + '" aria-label="Semana siguiente"' + (fin >= t ? ' disabled' : '') + '>›</button></div>';
    var q = d === 'quincena', its = q ? movItems(p.desde, p.fin) : movItems(d, d);
    var gasto = sum(its.filter(function (it) { return it.tipo === 'g'; }), function (it) { return it.monto; });
    var ay = addDias(t, -1), lbl = q ? 'Quincena' : (d === t ? 'Hoy · ' : (d === ay ? 'Ayer · ' : '')) + DIAS[parseF(d).getDay()] + ' ' + parseF(d).getDate();
    return h + '<div class="mv-resumen"><span>' + esc(lbl.charAt(0).toUpperCase() + lbl.slice(1)) + ' · Gastó <b class="num">' + fmt(gasto) + '</b></span>' +
      '<button type="button" class="link" data-mov-dia="' + (q ? t : 'quincena') + '">' + (q ? 'Ver por día' : 'Ver quincena') + '</button></div>';
  }
  function cerrarMovs() { S.movVer = false; S.movDia = null; S.movFin = null; S.movQ = ''; S.movCat = null; S.movAbierto = null; S.movBuscar = false; S.movFiltrar = false; S.confirmDel = null; S.confirmMov = null; var mq = $('movQ'); if (mq) mq.value = ''; }
  function renderMovs(p) {
    var abierto = !!S.movVer;
    $('movPanel').hidden = !abierto; $('movAbrir').hidden = abierto; $('movAbrir').setAttribute('aria-expanded', String(abierto));
    if (!abierto) {
      var nh = movItems(hoy(), hoy()).length;
      $('movAbrirSub').textContent = nh ? 'Hoy · ' + nh + (nh === 1 ? ' movimiento' : ' movimientos') : 'Por día, a la vista solo cuando los abre';
      $('movs').innerHTML = ''; return;
    }
    var box = $('movs'), q = sinTildes((S.movQ || '').trim()), buscando = S.movBuscar && q.length >= 2, items, d = movDiaActual(p);
    $('movBuscarWrap').hidden = !S.movBuscar; $('movBtnBuscar').setAttribute('aria-pressed', String(!!S.movBuscar)); $('movBtnFiltro').setAttribute('aria-pressed', String(!!S.movFiltrar));
    $('movBtnBuscar').innerHTML = svg('lupa', 20); $('movBtnFiltro').innerHTML = svg('filtro', 20); var bx = document.querySelector('#movPanel [data-mov-ocultar]'); if (bx) bx.innerHTML = svg('cerrar', 20);
    $('movDiaNav').innerHTML = buscando ? '' : renderMovNav(p, d);
    if (buscando) {
      var f0 = hoy(); S.gastos.forEach(function (g) { if (g.fecha && g.fecha < f0) f0 = g.fecha; }); S.prestamos.forEach(function (x) { if (x.fecha && x.fecha < f0) f0 = x.fecha; });
      items = movItems(f0, p.fin > hoy() ? p.fin : hoy()).filter(function (it) { return movCoincide(it, q); });
    } else items = d === 'quincena' ? movItems(p.desde, p.fin) : movItems(d, d);
    // Filtros: las categorías que aparecen, de la que más pesa a la que menos.
    var tot = {}, nom = {};
    items.forEach(function (it) { if (it.tipo === 'm') return; tot[it.fk] = (tot[it.fk] || 0) + it.monto; nom[it.fk] = it.tipo === 'p' ? 'Préstamos' : (it.cat ? it.cat.nombre : 'Sin categoría'); });
    var fks = Object.keys(tot).sort(function (x, y) { return tot[y] - tot[x]; });
    if (S.movCat && S.movCat !== 'tc' && fks.indexOf(S.movCat) < 0) S.movCat = null;
    var hayTc = items.some(function (it) { return it.tipo === 'g' && it.medio.tarjeta; });
    if (S.movCat === 'tc' && !hayTc) S.movCat = null;
    var fb = $('movFiltros');
    if (fb) {
      fb.hidden = !S.movFiltrar;
      fb.innerHTML = '<button type="button" class="chip" data-mvcat="" aria-pressed="' + !S.movCat + '">Todo</button>' +
        fks.map(function (k) { return '<button type="button" class="chip" data-mvcat="' + esc(k) + '" aria-pressed="' + (S.movCat === k) + '">' + esc(nom[k]) + '</button>'; }).join('') +
        (hayTc ? '<button type="button" class="chip" data-mvcat="tc" aria-pressed="' + (S.movCat === 'tc') + '">Con tarjeta</button>' : '');
    }
    if (S.movCat) items = items.filter(function (it) { return S.movCat === 'tc' ? (it.tipo === 'g' && it.medio.tarjeta) : it.fk === S.movCat; });
    var total = sum(items.filter(function (it) { return it.tipo !== 'm'; }), function (it) { return it.monto; }), filtrado = buscando || S.movCat;
    $('nMov').textContent = items.length ? items.length + (buscando ? (items.length === 1 ? ' resultado' : ' resultados') : (items.length === 1 ? ' movimiento' : ' movimientos')) + (filtrado ? ' · ' + fmt(total) : '') : '';
    var qx = $('movQx'); if (qx) qx.hidden = !(S.movQ || '');
    if (!items.length) { box.innerHTML = '<p class="vacio">' + (buscando ? 'Nada coincide con “' + esc((S.movQ || '').trim()) + '”. Pruebe con otra palabra o con el valor.' : (S.movCat ? 'No hay movimientos con ese filtro.' : (d === 'quincena' ? 'Todavía no hay movimientos en esta quincena. Toque + para anotar el primero.' : (S.dias[d] && S.dias[d].sinGastos ? 'Ese día lo marcó sin gastos ✓' : 'No hay movimientos ' + (d === hoy() ? 'hoy' : 'este día') + '.')))) + '</p>'; return; }
    var grupos = [], cur = null;
    items.slice(0, 300).forEach(function (it) { if (!cur || cur.fecha !== it.fecha) { cur = { fecha: it.fecha, items: [], total: 0 }; grupos.push(cur); } cur.items.push(it); if (it.tipo !== 'm') cur.total += it.monto; });
    var unDia = !buscando && d !== 'quincena';
    box.innerHTML = (buscando ? '<p class="hint e-margin-0-0-10px" >' + esc($('nMov').textContent) + ' en toda su historia</p>' : '') + grupos.map(function (gr) {
      if (unDia) return '<div class="dia">' + gr.items.map(filaMov).join('') + '</div>';
      return '<div class="dia"><div class="dia-head"><span>' + fLarga(gr.fecha) + (buscando && gr.fecha.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + gr.fecha.slice(0, 4) : '') + '</span><span class="num">' + fmt(gr.total) + '</span></div>' + gr.items.map(filaMov).join('') + '</div>';
    }).join('') + (items.length > 300 ? '<p class="hint">Se muestran los 300 más recientes. Afine la búsqueda para ver los demás.</p>' : '');
  }

