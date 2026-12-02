  /* ---------- Eventos ---------- */
  function irA(tab) {
    var hoyP = periodoDe(hoy()), rit = periodoRitual();
    if (tab === 'pago' && S.per.inicio === hoyP.inicio) S.per = rit;
    else if (tab !== 'pago' && S.tab === 'pago' && S.per.inicio === rit.inicio) S.per = hoyP;
    if (tab === 'ajustes' && S.tab !== 'ajustes') { S.tabPrevio = S.tab; S.ajVista = null; }
    S.tab = tab; try { history.replaceState(null, '', '#' + tab); } catch (err) {} render(); window.scrollTo(0, 0);
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.matches || !t.matches('input[inputmode="numeric"]')) return;
    var dig = t.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11); t.value = dig ? Number(dig).toLocaleString('es-CO') : '';
    if (t.id === 'ingMonto') actualizarReparto();
  });
  $('tabbar').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) irA(b.getAttribute('data-tab')); });
  /* Acciones que funcionan desde cualquier pantalla */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var t = e.target, b;
    if ((b = t.closest('[data-info]'))) { var k = b.getAttribute('data-info'); if (S.info[k]) delete S.info[k]; else S.info[k] = true; render(); return; }
    if (t.closest('[data-qa-abrir]')) { abrirQA({}); return; }
    if ((b = t.closest('[data-baldosa]'))) { abrirQA({ cat: b.getAttribute('data-baldosa') }); return; }
    if (t.closest('[data-ir-plata]')) { irA('plata'); return; }
    if (t.closest('[data-ir-ingreso]')) { S.plataForm = 'ing'; S.plataVista = 'ing'; irA('plata'); setTimeout(function () { $('formIngreso').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); return; }
    if (t.closest('[data-ir-movs]')) { S.movVer = true; S.movDia = 'quincena'; renderMovs(S.per); var mv = $('movSec'); if (mv) mv.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.closest('[data-ver-graficos]')) { S.mesVista = 'graficos'; S.mes = mesDe(hoy()); irA('mes'); return; }
    if ((b = t.closest('[data-ir]'))) {
      var dest = b.getAttribute('data-ir');
      if (dest.indexOf('extracto:') === 0) {
        var did = dest.slice(9); S.metasVista = 'deudas'; S.revisarDeuda = did; irA('metas');
        setTimeout(function () { var el = $('deuda-' + did); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); return;
      }
      if (dest === 'deudas') { S.metasVista = 'deudas'; irA('metas'); return; }
      if (dest === 'metas') S.metasVista = 'ahorro';
      irA(dest); return;
    }
    if ((b = t.closest('[data-barrido]'))) { hacerBarrido(b.getAttribute('data-barrido')); return; }
    var cfb = e.target.closest('[data-cierre-fondo]');
    if (cfb) {
      var cf = cierreFondoPendiente(); if (!cf) return;
      if (cfb.getAttribute('data-cierre-fondo') === 'pasar') { var paC = catPorAsignar(), fz = hoy(); if (paC) guardar('ingresos', nuevoId(), { fecha: fz, mes: mesDe(fz), monto: cf.monto, tipo: 'mover', origen: 'bol:' + cf.c.id, destino: 'bol:' + paC.id, concepto: 'Sobró de ' + cf.c.nombre + ' en ' + MESES[+cf.mes.slice(5) - 1], creado: ahoraISO() }); }
      planCon(function (pl) { pl.cierresFondo = pl.cierresFondo || {}; pl.cierresFondo[cf.c.id + ':' + cf.mes] = true; });
      toast(cfb.getAttribute('data-cierre-fondo') === 'pasar' ? fmt(cf.monto) + ' pasaron a ' + nombrePR() : 'Se queda en el bolsillo'); render(); return;
    }
    if ((b = t.closest('[data-deficit-ok]'))) { marcar(b.getAttribute('data-deficit-ok'), 'deficit', { visto: true }); return; }
    if (t.closest('[data-cc-cerrar]')) { cerrarHoja(); return; }
    if (t.closest('[data-abrir-cuadre]')) {
      S.abiertos.dd = false; S.hoja = null; renderHoja();
      S.cuadreAbierto = true; S.per = periodoDe(hoy());
      if (S.tab !== 'hoy') irA('hoy'); else render();
      setTimeout(function () { var c = $('cuadre'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }
  });
  $('btnDiscreto').addEventListener('click', function () { S.discreto = !S.discreto; lsSet(LS.discreto, S.discreto); pintarDiscreto(); render(); if (S.qa) renderQA(); });
  function pintarDiscreto() {
    document.body.classList.toggle('discreto', !!S.discreto);
    var b = $('btnDiscreto'); b.setAttribute('aria-pressed', String(!!S.discreto)); b.setAttribute('aria-label', S.discreto ? 'Mostrar las cifras' : 'Ocultar las cifras');
    b.innerHTML = svg(S.discreto ? 'ojoNo' : 'ojo', 20);
  }
  $('cuadre').addEventListener('input', function (e) {
    var t = e.target; if (!t.id || t.id.indexOf('cq-') !== 0) return;
    setTimeout(function () { S.cuadreVals[t.id] = t.value; actualizarCuadre(); }, 0);
  });
  $('prev').addEventListener('click', function () { if (S.tab === 'mes') S.mes = addMes(S.mes, -1); else S.per = perAnt(S.per); S.confirmDel = null; render(); });
  $('next').addEventListener('click', function () { if (S.tab === 'mes') S.mes = addMes(S.mes, 1); else S.per = perSig(S.per); S.confirmDel = null; render(); });
  $('perLabel').addEventListener('click', function () { S.per = S.tab === 'pago' ? periodoRitual() : periodoDe(hoy()); S.mes = mesDe(hoy()); render(); });
  $('estado').addEventListener('click', function () { sincronizar(); });
  $('btnSync').addEventListener('click', function () { sincronizar().then(function () { toast(estadoSync === 'ok' ? 'Todo al día' : 'Sin conexión por ahora'); }); });
  $('btnDesconectar').addEventListener('click', function () { $('confirmDesc').hidden = false; });
  $('atajoDatos').addEventListener('click', function (e) {
    var b = e.target.closest('[data-copiar]'); if (!b || !CONN) return;
    var cual = b.getAttribute('data-copiar'), v = cual === 'u' ? CONN.u : CONN.k, nom = cual === 'u' ? 'Enlace' : 'Clave', inp = $('atajoCopia');
    function aMano() { inp.hidden = false; inp.value = v; inp.focus(); inp.select(); toast('Selecciónelo y cópielo'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { inp.hidden = true; inp.value = ''; toast(cual === 'u' ? 'Enlace copiado' : 'Clave copiada'); }, aMano);
    else aMano();
  });
  $('btnDescNo').addEventListener('click', function () { $('confirmDesc').hidden = true; });
  $('btnDescSi').addEventListener('click', function () {
    if (COLA.length) { toast('Hay cambios sin enviar. Sincronice primero.'); return; }
    [LS.conn, LS.datos, LS.cola, LS.sync, LS.puente, LS.bloqueo].forEach(lsDel); CONN = null; D = null; $('confirmDesc').hidden = true; $('codigo').value = ''; mostrarConectar();
  });

  /* Hoja para anotar */
  $('qaFondo').addEventListener('click', cerrarQA);
  $('qa').addEventListener('click', function (e) {
    var t = e.target, b, Q = S.qa; if (!Q) return;
    if (t.closest('[data-qa-cerrar]')) { cerrarQA(); return; }
    if ((b = t.closest('[data-k]'))) {
      leerQA(); var k = b.getAttribute('data-k');
      Q.monto = k === 'x' ? Q.monto.slice(0, -1) : (Q.monto + k).replace(/^0+/, '').slice(0, 10);
      renderQA(); return;
    }
    if ((b = t.closest('[data-qa-cat]'))) { leerQA(); Q.cat = b.getAttribute('data-qa-cat'); renderQA(); return; }
    if ((b = t.closest('[data-qa-medio]'))) { leerQA(); Q.medio = b.getAttribute('data-qa-medio'); renderQA(); return; }
    if ((b = t.closest('[data-frec]'))) { var f = frecs[+b.getAttribute('data-frec')]; if (!f) return; leerQA(); Q.monto = String(f.monto); Q.nota = f.nota; Q.cat = f.cat; Q.medio = f.medio; renderQA(); return; }
    if (t.closest('[data-qa-info]')) { leerQA(); Q.verInfo = !Q.verInfo; renderQA(); return; }
    if ((b = t.closest('[data-qa-mover]'))) { leerQA(); var v = b.getAttribute('data-qa-mover'); Q.mover = Q.mover === v ? null : v; renderQA(); setTimeout(function () { var i = $('qaMovMonto'); if (i) i.focus(); }, 40); return; }
    if ((b = t.closest('[data-qa-mover-si]'))) {
      leerQA(); var oid = b.getAttribute('data-qa-mover-si');
      if (moverPlata(oid, Q.mover, num(Q.movMonto))) { Q.mover = null; Q.movMonto = ''; Q.verInfo = false; cerrarQA(); }
      return;
    }
    if ((b = t.closest('[data-qa-cuadrar]'))) {
      leerQA(); var cid = b.getAttribute('data-qa-cuadrar'), cat = catPorId(cid); if (!cat) return;
      var real = num(Q.cuadrarVal);
      if (esPrincipal(cat)) {
        var pb = periodoDe(Q.fecha || hoy()), bb = bolsaDia(pb);
        cerrarQA(); marcar(pb.inicio, 'bol:' + cid, { monto: Math.max(0, real + bb.usado - (bb.pres - presPer(cat, pb))) });
      } else if (esDia(cat)) {
        var p = periodoDe(Q.fecha || hoy()), u = usoEntre(p.desde, p.fin);
        var nuevo = Math.max(0, real + (u.caja[cid] || 0) - extraEntre(cid, p.desde, p.fin) + salidaEntre(cid, p.desde, p.fin));
        cerrarQA(); marcar(p.inicio, 'bol:' + cid, { monto: nuevo });
      } else {
        var cats = clone(S.cats || []);
        cats.forEach(function (c) { if (c.id === cid) { c.saldoBase = real; c.fechaBase = hoy(); c.baseCreado = ahoraISO(); } });
        cerrarQA(); guardar('config', 'presupuesto', { categorias: cats });
      }
      toast(cat.nombre + ': ' + fmt(real)); return;
    }
    if (t.closest('[data-qa-guardar]')) { guardarQA(); return; }
  });

  $('movQ').addEventListener('input', function () { S.movQ = $('movQ').value; S.movAbierto = null; renderMovs(S.per); });
  $('movQ').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('movQ').blur(); } });
  $('tab-hoy').addEventListener('click', function (e) {
    var t = e.target, b;
    if (t.closest('[data-dd]')) { S.abiertos.dd = !S.abiertos.dd; if (!S.abiertos.dd) S.cajeroAbierto = null; renderHoy(); return; }
    if ((b = t.closest('[data-dd-vista]'))) { S.ddVista = b.getAttribute('data-dd-vista'); S.cajeroAbierto = null; renderHoja(); return; }
    if (t.closest('[data-dd-donde]')) { S.abiertos.dd = true; S.ddVista = 'donde'; renderHoy(); return; }
    if ((b = t.closest('[data-cajero]'))) { S.cajeroAbierto = b.getAttribute('data-cajero'); renderHoy(); setTimeout(function () { var ci = $('cajMonto'); if (ci) ci.focus(); }, 30); return; }
    if (t.closest('[data-cajero-no]')) { var cn = $('cajMonto'); if (cn) cn.blur(); S.cajeroAbierto = null; renderHoy(); return; }
    if ((b = t.closest('[data-cajero-guardar]'))) {
      var ce = $('cajMonto'), cv = num(ce ? ce.value : ''), modo = b.getAttribute('data-cajero-guardar');
      if (modo === 'retiro' && !cv) { toast('Escriba cuánto sacó.'); return; }
      if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
      if (ce) ce.blur();
      var t0 = new Date(), f0 = hoy(), plan0 = null;
      if (modo !== 'retiro' || !baseEfectivo()) {
        // Punto de partida de la billetera: lo que contó hoy o, si nunca la ha contado, lo que la app venía tomando.
        plan0 = clone(S.plan || {}); plan0.efectivo = { saldoBase: modo === 'retiro' ? saldoHoy().efectivo : cv, fechaBase: f0, baseCreado: t0.toISOString() };
      }
      S.cajeroAbierto = null;
      if (plan0) guardar('config', 'plan', plan0);
      if (modo === 'retiro') guardar('ingresos', nuevoId(), { fecha: f0, mes: mesDe(f0), monto: cv, tipo: 'cajero', destino: 'efectivo', concepto: 'Retiro de cajero', creado: new Date(t0.getTime() + 5).toISOString() });
      toast(modo === 'retiro' ? 'Retiro anotado: ' + fmt(cv) + ' al efectivo' : 'Efectivo: ' + fmt(cv)); return;
    }
    if (t.closest('[data-billetera]')) { S.abiertos.dd = true; S.cajeroAbierto = null; renderHoy(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (t.closest('[data-prox-toggle]')) { if (S.abiertos.prox) delete S.abiertos.prox; else S.abiertos.prox = true; renderProximos(); return; }
    if (t.closest('[data-mov-ver]')) { S.movVer = true; S.movDia = hoy(); S.movCat = null; S.movAbierto = null; renderMovs(S.per); return; }
    if (t.closest('[data-mov-ocultar]')) { cerrarMovs(); renderMovs(S.per); var ms = $('movSec'); if (ms && ms.getBoundingClientRect().top < 0) ms.scrollIntoView({ block: 'start' }); return; }
    if ((b = t.closest('[data-mov-dia]'))) { var md = b.getAttribute('data-mov-dia'); if (!md) return; S.movDia = md; S.movAbierto = null; S.movCat = null; renderMovs(S.per); return; }
    if ((b = t.closest('[data-mov-semana]'))) { var ms7 = b.getAttribute('data-mov-semana'); if (!ms7) return; S.movFin = ms7; S.movDia = ms7; S.movAbierto = null; renderMovs(S.per); return; }
    if (t.closest('[data-mov-buscar]')) { S.movBuscar = !S.movBuscar; if (!S.movBuscar) { S.movQ = ''; $('movQ').value = ''; } S.movAbierto = null; renderMovs(S.per); if (S.movBuscar) $('movQ').focus(); return; }
    if (t.closest('[data-mov-filtrar]')) { S.movFiltrar = !S.movFiltrar; if (!S.movFiltrar) S.movCat = null; renderMovs(S.per); return; }
    if ((b = t.closest('[data-mv]'))) { var mk = b.getAttribute('data-mv'); S.movAbierto = S.movAbierto === mk ? null : mk; S.confirmDel = null; S.confirmMov = null; renderMovs(S.per); return; }
    if ((b = t.closest('[data-mvcat]'))) { S.movCat = b.getAttribute('data-mvcat') || null; S.movAbierto = null; renderMovs(S.per); return; }
    if (t.closest('#movQx')) { S.movQ = ''; $('movQ').value = ''; S.movAbierto = null; renderMovs(S.per); return; }
    if ((b = t.closest('[data-cuadre-hecho]'))) {
      var key = b.getAttribute('data-cuadre-hecho'), ini = b.getAttribute('data-ini') || periodoDe(hoy()).inicio;
      marcar(ini, key, { hecho: true, monto: Number(b.getAttribute('data-monto-hecho')) || 0 });
      return;
    }
    if ((b = t.closest('[data-cuadre-accion]'))) { S.cuadreAccion = b.getAttribute('data-cuadre-accion'); actualizarCuadre(); return; }
    if (t.closest('[data-cuadre-guardar]')) { guardarCuadre(); return; }
    if (t.closest('[data-cuadre-cancelar]')) { S.cuadreAbierto = false; S.cuadreVals = {}; S.cuadreAccion = null; render(); return; }
    if ((b = t.closest('[data-singastos]'))) { var f = b.getAttribute('data-singastos'); guardar('dias', f, { fecha: f, sinGastos: true, creado: ahoraISO() }); toast('Listo: día cerrado sin gastos'); return; }
    if ((b = t.closest('[data-reabrir]'))) { borrar('dias', b.getAttribute('data-reabrir')); return; }
    if (t.closest('[data-anotar-ayer]')) { abrirQA({ fecha: addDias(hoy(), -1) }); return; }
    if ((b = t.closest('[data-edit]'))) { abrirQA({ editId: b.getAttribute('data-edit') }); return; }
    if ((b = t.closest('[data-del]'))) { S.confirmDel = b.getAttribute('data-del'); render(); return; }
    if (t.closest('[data-del-no]')) { S.confirmDel = null; render(); return; }
    if ((b = t.closest('[data-del-si]'))) { var did = b.getAttribute('data-del-si'), gd = null; S.confirmDel = null; S.gastos.forEach(function (g) { if (g.id === did) gd = g; }); var ajd = conCandado(gd, function () { borrar('gastos', did); }); toast(ajd ? 'Gasto borrado · ya estaba cuadrado: ajusté ' + nombrePR() : 'Gasto borrado'); return; }
    if ((b = t.closest('[data-mov-borrar]'))) { S.confirmMov = b.getAttribute('data-mov-borrar'); render(); return; }
    if (t.closest('[data-mov-no]')) { S.confirmMov = null; render(); return; }
    if ((b = t.closest('[data-mov-borrar-si]'))) {
      var mid = b.getAttribute('data-mov-borrar-si'), mv = null; S.ingresos.forEach(function (i) { if (i.id === mid) mv = i; });
      S.confirmMov = null;
      if (mv && mv.tipo === 'barrido') { var pv = perAnt(periodoDe(mv.fecha)); marcar(pv.inicio, 'barrido', { hecho: false, monto: 0 }); }
      borrar('ingresos', mid); toast('Deshecho'); return;
    }
    if ((b = t.closest('[data-cobrar]'))) {
      var gid = b.getAttribute('data-cobrar'), gg = null; S.gastos.forEach(function (x) { if (x.id === gid) gg = x; });
      if (gg) guardar('gastos', gid, Object.assign({}, gg, { cobrado: !gg.cobrado }));
    }
  });

  /* Plata */
  $('tab-plata').addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-ingtipo]'))) {
      S.ingTipo = b.getAttribute('data-ingtipo');
      if (S.ingTipo !== 'prestamo') S.ingPrestamo = null;
      renderFormIngreso(); return;
    }
    if ((b = t.closest('[data-ingpres]'))) {
      S.ingPrestamo = b.getAttribute('data-ingpres');
      var x = prestamoPorId(S.ingPrestamo);
      if (x) { $('ingMonto').value = miles(saldoPrestamo(x)); S.ingDestinoManual = false; }
      renderFormIngreso(); return;
    }
    if ((b = t.closest('[data-destino]'))) { S.ingDestino = b.getAttribute('data-destino'); renderFormIngreso(); return; }
    if ((b = t.closest('[data-platavista]'))) { S.plataVista = b.getAttribute('data-platavista'); render(); return; }
    if ((b = t.closest('[data-pres-ver]'))) { var pv = b.getAttribute('data-pres-ver'); S.presAbierto = S.presAbierto === pv ? null : pv; S.confirmPres = null; render(); return; }
    if ((b = t.closest('[data-pres-cobrar]'))) {
      S.plataVista = 'ing'; S.ingTipo = 'prestamo'; S.ingPrestamo = b.getAttribute('data-pres-cobrar');
      var px = prestamoPorId(S.ingPrestamo);
      if (px) { $('ingMonto').value = miles(saldoPrestamo(px)); S.ingDestinoManual = false; }
      $('ingFecha').value = hoy();
      render(); $('plataSeg').scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    if ((b = t.closest('[data-pres-borrar]'))) { S.confirmPres = b.getAttribute('data-pres-borrar'); render(); return; }
    if (t.closest('[data-pres-no]')) { S.confirmPres = null; render(); return; }
    if ((b = t.closest('[data-pres-borrar-si]'))) { var pid = b.getAttribute('data-pres-borrar-si'); S.confirmPres = null; borrar('prestamos', pid); toast('Préstamo borrado'); return; }
    if ((b = t.closest('[data-ing-borrar]'))) { S.confirmIng = b.getAttribute('data-ing-borrar'); render(); return; }
    if (t.closest('[data-ing-no]')) { S.confirmIng = null; render(); return; }
    if ((b = t.closest('[data-ing-borrar-si]'))) {
      var iid = b.getAttribute('data-ing-borrar-si'), ing = null; S.ingresos.forEach(function (i) { if (i.id === iid) ing = i; });
      S.confirmIng = null;
      var gk = ing ? (ing.grupo || ing.id) : iid;
      var todos = S.ingresos.filter(function (i) { return i.id === gk || i.grupo === gk; });
      if (!todos.length && ing) todos = [ing];
      todos.forEach(function (it) {
        if (it.cubre) String(it.cubre).split(',').forEach(function (gid) {
          var g = null; S.gastos.forEach(function (x) { if (x.id === gid) g = x; });
          if (g && g.cobrado) guardar('gastos', gid, Object.assign({}, g, { cobrado: false }));
        });
        if (it.abono) borrar('abonos', it.abono);
      });
      todos.forEach(function (it) { borrar('ingresos', it.id); });
      if (!todos.length) borrar('ingresos', iid);
      toast(todos.length > 1 ? 'Ingreso borrado (las dos partes)' : 'Ingreso borrado');
    }
  });
  $('ingFecha').addEventListener('change', function () { if (S.tab === 'plata') renderFormIngreso(); });
  $('ingTipo').addEventListener('change', function () { S.ingTipo = $('ingTipo').value; if (S.ingTipo !== 'prestamo') S.ingPrestamo = null; S.ingDestinoManual = false; renderFormIngreso(); });
  document.addEventListener('change', function (e) {
    var sel = e.target; if (!sel || !sel.getAttribute || !sel.getAttribute('data-pago-origen-sel')) return;
    var pd = sel.getAttribute('data-pago-origen-sel');
    S.pagoDraft = { monto: ($('dp-' + pd) || {}).value, fecha: ($('df-' + pd) || {}).value };
    S.pagoOrigen = sel.value; sel.blur(); render();
  });
  $('qa').addEventListener('change', function (e) {
    if (e.target.id !== 'qaMovDest' || !S.qa) return;
    leerQA(); S.qa.mover = e.target.value || null; renderQA(); setTimeout(function () { var i = $('qaMovMonto'); if (i) i.focus(); }, 40);
  });
  $('ingPrestamos').addEventListener('change', function () {
    S.ingPrestamo = $('ingPrestamos').value || null; var x = prestamoPorId(S.ingPrestamo);
    if (x) { $('ingMonto').value = miles(saldoPrestamo(x)); S.ingDestinoManual = false; }
    $('ingPrestamos').blur(); renderFormIngreso();
  });
  $('presOrigenes').addEventListener('change', function () { S.presOrigen = $('presOrigenes').value || null; $('presOrigenes').blur(); });
  $('ingDestino').addEventListener('change', function () { S.ingDestino = $('ingDestino').value; S.ingDestinoManual = true; $('ingDestino').blur(); renderFormIngreso(); });
  $('ingCubre').addEventListener('change', function (e) {
    var c = e.target.closest('[data-cubre]'); if (!c) return;
    if (c.checked) S.ingCubre[c.getAttribute('data-cubre')] = true; else delete S.ingCubre[c.getAttribute('data-cubre')];
    actualizarReparto();
  });
  $('formIngreso').addEventListener('submit', function (e) {
    e.preventDefault();
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var monto = num($('ingMonto').value), fecha = $('ingFecha').value || hoy(), concepto = $('ingConcepto').value.trim();
    if (monto <= 0) { toast('Escriba el valor del ingreso.'); return; }
    var doc = { fecha: fecha, mes: mesDe(fecha), monto: monto, tipo: S.ingTipo, destino: S.ingDestino || 'cajita', creado: ahoraISO() };
    var marcados = [], x = null;
    if (S.ingTipo === 'prestamo') {
      x = prestamoPorId(S.ingPrestamo);
      if (!x) { toast('Elija quién le pagó.'); return; }
      if (monto > saldoPrestamo(x)) { toast(x.persona + ' le debe ' + fmt(saldoPrestamo(x)) + '. Revise el valor.'); return; }
      doc.prestamo = x.id; doc.concepto = concepto || 'Pago de ' + x.persona;
    } else if (S.ingTipo === 'reembolso') {
      marcados = cubreSeleccion();
      var repone = sum(marcados, function (g) { return g.monto; });
      if (repone > monto) { toast('El valor es menor que los adelantos que marcó.'); return; }
      if (repone) { doc.repone = repone; doc.cubre = marcados.map(function (g) { return g.id; }).join(','); }
      doc.concepto = concepto || 'Reembolso';
    } else doc.concepto = concepto || 'Ingreso';
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    var rep0 = Number(doc.repone) || 0, aDest = ingADestino(doc), msg, idI = nuevoId();
    if (doc.destino.indexOf('deuda:') === 0 && aDest > 0) {
      var idAb = idI + 'a';
      guardar('abonos', idAb, { deuda: doc.destino.slice(6), monto: aDest, fecha: fecha, mes: mesDe(fecha), origen: 'ingreso', nota: doc.concepto, creado: ahoraISO() });
      doc.abono = idAb;
    }
    guardar('ingresos', idI, doc);
    var hacia = (doc.destino.indexOf('deuda:') === 0 ? 'abono a ' : '') + nombreLugar(doc.destino);
    msg = rep0 && !aDest ? 'Repuso ' + fmt(rep0) + ' a la caja menor' : (rep0 ? 'Repuso ' + fmt(rep0) + ' a la caja menor y ' + fmt(aDest) + ': ' + hacia : 'Registrado: ' + fmt(aDest) + ', ' + hacia);
    marcados.forEach(function (g) { guardar('gastos', g.id, Object.assign({}, g, { cobrado: true })); });
    if (x && saldoPrestamo(x) === 0) msg = x.persona + ' quedó a paz y salvo';
    S.ingCubre = {}; S.ingPrestamo = null; S.ingDestino = null; S.ingDestinoManual = false;
    $('ingMonto').value = ''; $('ingConcepto').value = ''; $('ingFecha').value = hoy();
    renderFormIngreso();
    toast(msg);
  });
  $('formPrestamo').addEventListener('click', function (e) { var b = e.target.closest('[data-prestipo]'); if (!b) return; S.presTipo = b.getAttribute('data-prestipo'); render(); });
  $('formPrestamo').addEventListener('input', function () { actualizarCostoPres(); });
  /* 17.2 · Escucha en toda la página: Le deben ahora también vive en una fila de Plata. */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-debenvista]'); if (!b) return; S.debenVista = b.getAttribute('data-debenvista'); render(); });
  $('formPrestamo').addEventListener('submit', function (e) {
    e.preventDefault();
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var persona = $('presPersona').value.trim(), monto = num($('presMonto').value), fecha = $('presFecha').value || hoy();
    if (!persona) { toast(S.presTipo === 'trabajo' ? 'Escriba la entidad.' : 'Escriba a quién le prestó.'); return; }
    if (monto <= 0) { toast('Escriba cuánto prestó.'); return; }
    if (!S.presOrigen) { toast('Elija de dónde salió la plata.'); return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    var docP = { persona: persona, monto: monto, fecha: fecha, mes: mesDe(fecha), origen: S.presOrigen, nota: $('presNota').value.trim(), creado: ahoraISO() };
    if (S.presTipo === 'trabajo') { docP.tipo = 'trabajo'; var cst = costoPrestamo(monto, S.presOrigen); if (cst) docP.costo = cst; }
    guardar('prestamos', nuevoId(), docP);
    $('presPersona').value = ''; $('presMonto').value = ''; $('presNota').value = ''; $('presFecha').value = hoy(); S.presOrigen = null;
    render();
    toast('Guardado: ' + persona + ' le debe ' + fmt(monto));
    actualizarCostoPres();
  });

  /* Pago */
  function valorPaso(key) { var inp = document.querySelector('[data-monto="' + key + '"]'); if (!inp) return 0; var v = num(inp.value); return inp.getAttribute('data-signo') === '-1' ? -v : v; }
  $('pagoBody').addEventListener('click', function (e) {
    var pg = e.target.closest('[data-pagar]');
    if (pg) { var kp = pg.getAttribute('data-pagar'), mp = marca(S.per.inicio, kp); marcar(S.per.inicio, kp, { pagado: mp && mp.pagado ? '' : hoy() }); toast(mp && mp.pagado ? 'Listo: vuelve a quedar apartado' : 'Pagado: salió del banco'); return; }
    var b = e.target.closest('[data-check]');
    if (b) {
      var key = b.getAttribute('data-check'), m = marca(S.per.inicio, key), va = valorPaso(key), nuevo = !(m && m.hecho);
      if (nuevo && enR15(S.per.inicio) && key.indexOf('ing:') !== 0) {
        var resta = va;
        if (key.indexOf('fijo:') === 0) { var ff = fijoPorId(key.slice(5)), dt = ff ? deudaTarjeta(ff.deuda) : null; if (dt) resta = Math.max(0, va - estadoTarjetaPP(dt).apartado); }
        if (key.indexOf('bol:') === 0) { var cb2 = catPorId(key.slice(4)); if (!(cb2 && esApartado(cb2))) resta = 0; }
        var queda = porRepartirHoy() - resta;
        if (resta > 0 && queda < 0 && S.confirmPaso !== key) { S.confirmPaso = key; toast('Esto deja ' + nombrePR() + ' en − ' + fmt(-queda) + '. Toque otra vez para confirmar.'); return; }
      }
      S.confirmPaso = null;
      var cambio = { hecho: nuevo, monto: va };
      if (!nuevo && m && m.pagado) cambio.pagado = '';
      marcar(S.per.inicio, key, cambio);
    }
  });
  $('pagoBody').addEventListener('change', function (e) {
    var en = e.target.closest('[data-entro]');
    if (en) {
      var ke = en.getAttribute('data-entro'), ve = en.value, de = S.pagos[ke] ? clone(S.pagos[ke]) : null; if (!de) return;
      if (!ve || ve >= ke) delete de.entro; else if (diasEntre(ve, ke) <= 10) de.entro = ve; else { toast('Esa fecha queda muy lejos del día de pago.'); render(); return; }
      de.actualizado = ahoraISO(); guardar('pagos', ke, de);
      toast(de.entro ? 'Listo: la quincena empieza el ' + fCorta(addDias(de.entro, 1)) : 'Listo: la quincena empieza el día después del pago'); return;
    }
    var inp = e.target.closest('[data-monto]'); if (!inp) return;
    marcar(S.per.inicio, inp.getAttribute('data-monto'), { monto: valorPaso(inp.getAttribute('data-monto')) });
  });

  /* Metas */
  function leerRetiro() { if ($('rtMonto')) S.retiroDraft = { monto: $('rtMonto').value, fecha: $('rtFecha').value, motivo: $('rtMotivo').value }; }
  function planCon(cambio) { var pl = clone(S.plan || {}); cambio(pl); guardar('config', 'plan', pl); }
  /* 17.1.2 · Los botones de ahorro, deudas, suscripciones y fechas responden donde estén: en Metas y también en Plata,
     adonde pasaron las deudas en la 17.1 (antes solo escuchaba Metas y en Plata no respondían). */
  function clicMetas(e) {
    var t = e.target, b;
    /* Gastos del año */
    if (t.closest('[data-anual-nuevo]')) { S.editAnual = 'nuevo'; render(); setTimeout(function () { var i = $('anNombre'); if (i) i.focus(); }, 50); return; }
    if ((b = t.closest('[data-anual-editar]'))) { S.editAnual = b.getAttribute('data-anual-editar'); render(); return; }
    if (t.closest('[data-anual-cancelar]')) { S.editAnual = null; render(); return; }
    if ((b = t.closest('[data-anual-quitar]'))) { S.confirmAnual = b.getAttribute('data-anual-quitar'); render(); return; }
    if (t.closest('[data-anual-no]')) { S.confirmAnual = null; render(); return; }
    if ((b = t.closest('[data-anual-quitar-si]'))) { var qa = b.getAttribute('data-anual-quitar-si'); S.confirmAnual = null; planCon(function (pl) { pl.anuales = (pl.anuales || []).filter(function (x) { return x.id !== qa; }); }); toast('Gasto del año quitado'); return; }
    if (t.closest('[data-anual-guardar]')) {
      var an = { nombre: ($('anNombre').value || '').trim(), monto: num($('anMonto').value), fecha: $('anFecha').value, anual: $('anAnual').checked, bolsillo: $('anDonde').value };
      if (!an.nombre) { toast('Escriba qué gasto es.'); return; }
      if (an.monto <= 0) { toast('Escriba cuánto cuesta.'); return; }
      if (!an.fecha) { toast('Elija para cuándo es.'); return; }
      var ed = S.editAnual; S.editAnual = null;
      if (!an.bolsillo && !catPorId('gastos-anio')) {
        var cs = clone(S.cats || []); cs.push({ id: 'gastos-anio', nombre: 'Gastos del año', presupuesto: 0, reembolsable: false, tipo: 'apartado', anual: true, saldoBase: 0, fechaBase: hoy(), baseCreado: ahoraISO() });
        guardar('config', 'presupuesto', { categorias: cs });
      }
      planCon(function (pl) {
        pl.anuales = pl.anuales || [];
        var x = { id: ed === 'nuevo' ? slug(an.nombre) : ed, nombre: an.nombre, monto: an.monto, fecha: an.fecha, anual: an.anual, desde: mesDe(hoy()) };
        if (an.bolsillo) x.bolsillo = an.bolsillo;
        var k = -1; pl.anuales.forEach(function (y, i) { if (y.id === x.id) k = i; });
        if (k >= 0) { x.desde = pl.anuales[k].desde || x.desde; pl.anuales[k] = x; } else pl.anuales.push(x);
      });
      toast(an.bolsillo ? 'Guardado' : 'Guardado: aparece en el ritual de Pago como "Gastos del año"'); return;
    }
    /* Suscripciones */
    if ((b = t.closest('[data-sus-nueva]'))) { S.editSus = 'nueva'; S.susDonde = b.getAttribute('data-sus-nueva'); S.confirmSus = null; render(); setTimeout(function () { var i = $('suNombre'); if (i) i.focus(); }, 50); return; }
    if ((b = t.closest('[data-sus-editar]'))) { S.editSus = b.getAttribute('data-sus-editar'); S.susDonde = b.getAttribute('data-donde') || 'general'; S.confirmSus = null; render(); return; }
    if (t.closest('[data-sus-cancelar]')) { if (S.susDonde) S.susAbiertos[S.susDonde] = true; S.editSus = null; S.susDonde = null; render(); return; }
    if ((b = t.closest('[data-sus-quitar]'))) { S.confirmSus = (b.getAttribute('data-donde') || 'general') + '|' + b.getAttribute('data-sus-quitar'); render(); return; }
    if (t.closest('[data-sus-no]')) { var dn = String(S.confirmSus || '').split('|')[0]; if (dn) S.susAbiertos[dn] = true; S.confirmSus = null; render(); return; }
    if ((b = t.closest('[data-sus-quitar-si]'))) { var qs = b.getAttribute('data-sus-quitar-si'), dq = String(S.confirmSus || '').split('|')[0]; if (dq) S.susAbiertos[dq] = true; S.confirmSus = null; planCon(function (pl) { pl.suscripciones = (pl.suscripciones || []).filter(function (x) { return x.id !== qs; }); }); toast('Suscripción quitada'); return; }
    if (t.closest('[data-sus-guardar]')) {
      var su = { nombre: ($('suNombre').value || '').trim(), monto: num($('suMonto').value), dia: Math.min(31, num($('suDia').value)), medio: $('suMedio').value };
      var sm = num($('suSube').value), sf = $('suSubeF').value;
      su.sube = sm > 0 && sf ? { fecha: sf, monto: sm } : null;
      var sd0 = ($('suDesde') || {}).value; if (sd0) su.desde = sd0;
      if (!su.nombre) { toast('Escriba cuál es.'); return; }
      if (su.monto <= 0) { toast('Escriba cuánto cuesta al mes.'); return; }
      var es = S.editSus; if (S.susDonde) S.susAbiertos[S.susDonde] = true; if (su.medio !== 'debito') S.susAbiertos['tc:' + su.medio] = true; S.editSus = null; S.susDonde = null;
      planCon(function (pl) {
        pl.suscripciones = pl.suscripciones || [];
        var id = es === 'nueva' ? slug(su.nombre) : es, k = -1; pl.suscripciones.forEach(function (y, i) { if (y.id === id) k = i; });
        var x = Object.assign({ id: id, desde: hoy() }, k >= 0 ? pl.suscripciones[k] : {}, su); if (!x.sube) delete x.sube;
        if (k >= 0) pl.suscripciones[k] = x; else pl.suscripciones.push(x);
      });
      toast('Suscripción guardada'); return;
    }
    if ((b = t.closest('[data-cajp]'))) {
      var cp = b.getAttribute('data-cajp').split('|'), ck = cp[0], cq = cp[1], ya = panelCaj(ck) === cq, cid = ck === 'cajita' ? '' : ck.slice(4);
      S.cajMover = null; S.retiroAbierto = false; S.editMetaCaj = false; S.abiertos.cajreal = false; S.cajEditar = null; S.confirmCaj = null;
      if (!ya) {
        if (cq === 'mover') S.cajMover = ck;
        else if (cq === 'saque') { S.retiroAbierto = cid || true; S.retiroResp = {}; S.retiroDraft = { fecha: hoy() }; }
        else if (cq === 'meta') S.editMetaCaj = true;
        else if (cq === 'corregir') S.abiertos.cajreal = true;
        else if (cq === 'editar') S.cajEditar = cid || 'cajita';
      }
      render();
      if (!ya) setTimeout(function () { var i = $({ mover: 'mcMonto', saque: 'rtMonto', meta: 'metaCaj', corregir: 'cajReal', editar: 'ceNombre' }[cq]); if (i) i.focus(); }, 60);
      return;
    }
    if ((b = t.closest('[data-abre-toggle]'))) { var ak = b.getAttribute('data-abre-toggle'); S.abiertos[ak] = !S.abiertos[ak]; if (!S.abiertos[ak]) { S.editSus = null; S.confirmSus = null; } render(); return; }
    if ((b = t.closest('[data-retiro-abrir]'))) { var ra = b.getAttribute('data-retiro-abrir'); S.retiroAbierto = ra === '1' ? true : ra; S.cajMover = null; S.cajEditar = null; S.retiroResp = {}; S.retiroDraft = { fecha: hoy() }; render(); setTimeout(function () { var i = $('rtMonto'); if (i) i.focus(); }, 60); return; }
    if (t.closest('[data-retiro-cancelar]')) { S.retiroAbierto = false; S.retiroResp = {}; S.retiroDraft = {}; render(); return; }
    if ((b = t.closest('[data-rt]'))) { leerRetiro(); var pr = b.getAttribute('data-rt').split(':'); S.retiroResp[pr[0]] = pr[1]; render(); return; }
    if (t.closest('[data-retiro-guardar]')) {
      leerRetiro();
      if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
      var rd = S.retiroDraft, rm = num(rd.monto), rf = rd.fecha || hoy(), R = S.retiroResp;
      if (rm <= 0) { toast('Escriba cuánto sacó.'); return; }
      if (!String(rd.motivo || '').trim()) { toast('Escriba para qué la sacó.'); return; }
      if (PREGUNTAS.some(function (p) { return !R[p[0]]; })) { toast('Responda las tres preguntas.'); return; }
      var valido = PREGUNTAS.every(function (p) { return R[p[0]] === 'si'; }) ? 'si' : 'no';
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      var rcj = typeof S.retiroAbierto === 'string' && cajExtra(S.retiroAbierto) ? S.retiroAbierto : '';
      S.retiroAbierto = false; S.retiroResp = {}; S.retiroDraft = {};
      var docR = { fecha: rf, mes: mesDe(rf), monto: rm, motivo: String(rd.motivo).trim(), emergencia: R.emergencia, inevitable: R.inevitable, urgente: R.urgente, valido: valido, creado: ahoraISO() };
      if (rcj) docR.cajita = rcj;
      guardar('retiros', nuevoId(), docR);
      toast((valido === 'si' ? 'Retiro registrado' : 'Registrado como gusto') + '. ' + (rcj ? nombreCaj('caj:' + rcj) : 'La Cajita') + ' queda en ' + fmt(saldoCaj(rcj ? 'caj:' + rcj : 'cajita')));
      return;
    }
    if ((b = t.closest('[data-retiro-borrar]'))) { S.confirmRetiro = b.getAttribute('data-retiro-borrar'); render(); return; }
    if (t.closest('[data-retiro-no]')) { S.confirmRetiro = null; render(); return; }
    if ((b = t.closest('[data-retiro-borrar-si]'))) { var rid = b.getAttribute('data-retiro-borrar-si'); S.confirmRetiro = null; borrar('retiros', rid); toast('Retiro borrado'); return; }
    /* Meta del colchón y Cajitas (v13) */
    if (t.closest('[data-meta-caj]')) { S.editMetaCaj = true; render(); setTimeout(function () { var i = $('metaCaj'); if (i) i.focus(); }, 50); return; }
    if (t.closest('[data-meta-caj-no]')) { S.editMetaCaj = false; render(); return; }
    if (t.closest('[data-meta-caj-guardar]')) {
      var mcv = num(($('metaCaj') || {}).value); if (mcv < 100000) { toast('Escriba la meta del colchón.'); return; }
      S.editMetaCaj = false; planCon(function (pl) { pl.cajita = Object.assign({}, pl.cajita || {}, { meta: mcv }); }); toast('Meta del colchón: ' + fmt(mcv)); return;
    }
    if ((b = t.closest('[data-mc-abrir]'))) { S.cajMover = b.getAttribute('data-mc-abrir'); S.retiroAbierto = false; S.cajEditar = null; render(); return; }
    if (t.closest('[data-mc-cancelar]')) { S.cajMover = null; render(); return; }
    if (t.closest('[data-mc-guardar]')) {
      if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
      var mdes = ($('mcDesde') || {}).value, mhac = ($('mcHacia') || {}).value, mmon = num(($('mcMonto') || {}).value);
      if (!mdes || !mhac || mdes === mhac) { toast('Elija de dónde y hacia dónde.'); return; }
      if (mmon <= 0) { toast('Escriba cuánto mueve.'); return; }
      var nomL = function (k) { return esCajKey(k) ? nombreCaj(k) : nombreLugar(k); };
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      S.cajMover = null;
      var fm = hoy(); guardar('ingresos', nuevoId(), { fecha: fm, mes: mesDe(fm), monto: mmon, tipo: 'mover', origen: mdes, destino: mhac, concepto: 'De ' + nomL(mdes) + ' a ' + nomL(mhac), creado: ahoraISO() });
      toast('Movió ' + fmt(mmon) + ' de ' + nomL(mdes) + ' a ' + nomL(mhac) + '. Hágalo también en el banco.'); return;
    }
    if (t.closest('[data-caj-nueva]')) { S.cajNueva = true; render(); setTimeout(function () { var i = $('cnNombre'); if (i) i.focus(); }, 50); return; }
    if (t.closest('[data-caj-nueva-no]')) { S.cajNueva = false; render(); return; }
    if (t.closest('[data-caj-crear]')) {
      var cnN = String(($('cnNombre') || {}).value || '').trim(), cnS = num(($('cnSaldo') || {}).value), cnTr = String(($('cnTasa') || {}).value || '').trim(), cnT = leerTasa(cnTr), cnM = num(($('cnMeta') || {}).value);
      if (!cnN) { toast('Escriba el nombre de la Cajita.'); return; }
      if (cnTr && cnT == null) { toast('Escriba la tasa como la ve en su banco, por ejemplo 9,35.'); return; }
      if (cajitasExtra().some(function (c) { return c.nombre.toLowerCase() === cnN.toLowerCase(); }) || cnN.toLowerCase() === nombreAhorro().toLowerCase()) { toast('Ya tiene una Cajita con ese nombre.'); return; }
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      var nc = { id: slug(cnN), nombre: cnN, saldoBase: cnS, fechaBase: hoy(), baseCreado: ahoraISO(), tasa: cnT == null ? 0 : cnT };
      if (cnM) nc.meta = cnM;
      S.cajNueva = false; planCon(function (pl) { pl.cajitas = (pl.cajitas || []).concat([nc]); }); toast('Cajita ' + cnN + ' creada'); return;
    }
    if ((b = t.closest('[data-ce-editar]'))) { S.cajEditar = b.getAttribute('data-ce-editar'); S.cajMover = null; S.retiroAbierto = false; S.confirmCaj = null; render(); return; }
    if (t.closest('[data-ce-cancelar]')) { S.cajEditar = null; S.confirmCaj = null; render(); return; }
    if ((b = t.closest('[data-ce-quitar]'))) { S.confirmCaj = b.getAttribute('data-ce-quitar'); S.cajEditar = null; render(); return; }
    if ((b = t.closest('[data-ce-quitar-si]'))) {
      var qc = b.getAttribute('data-ce-quitar-si'), qn = (cajExtra(qc) || {}).nombre || 'La Cajita'; S.confirmCaj = null;
      planCon(function (pl) { pl.cajitas = (pl.cajitas || []).filter(function (c) { return c.id !== qc; }); (pl.planes || []).forEach(function (x) { if (x.cajita === qc) delete x.cajita; }); });
      toast(qn + ' quitada'); return;
    }
    if ((b = t.closest('[data-ce-guardar]'))) {
      var ce = b.getAttribute('data-ce-guardar'), cx = cajExtra(ce); if (!cx) return;
      var ceN = String(($('ceNombre') || {}).value || '').trim(), ceM = num(($('ceMeta') || {}).value), ceSr = String(($('ceSaldo') || {}).value || '').trim(), ceS = num(ceSr), ceTr = String(($('ceTasa') || {}).value || '').trim(), ceT = leerTasa(ceTr);
      if (!ceN) { toast('Escriba el nombre.'); return; }
      if (ceTr && ceT == null) { toast('Escriba la tasa como la ve en su banco, por ejemplo 9,35.'); return; }
      var ceTasaCambia = ceT != null && Math.abs(ceT - (Number(cx.tasa) || 0)) > 0.001, saldoAhora = saldoCaj('caj:' + ce);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      S.cajEditar = null;
      planCon(function (pl) {
        (pl.cajitas || []).forEach(function (c) {
          if (c.id !== ce) return;
          c.nombre = ceN; if (ceM) c.meta = ceM; else delete c.meta;
          // Saldo nuevo o tasa nueva: el saldo de hoy (con lo que ya rindió) queda como base y la tasa rige desde hoy.
          if (ceSr !== '' || ceTasaCambia) { c.saldoBase = ceSr !== '' ? ceS : saldoAhora; c.fechaBase = hoy(); c.baseCreado = ahoraISO(); }
          if (ceT != null) c.tasa = ceT;
        });
      });
      toast(ceN + ' actualizada'); return;
    }
    /* Mis planes (v13) */
    if (t.closest('[data-plan-nuevo]')) { S.editPlan = 'nuevo'; S.confirmPlan = null; render(); setTimeout(function () { var i = $('plNombre'); if (i) i.focus(); }, 50); return; }
    if ((b = t.closest('[data-plan-editar]'))) { S.editPlan = b.getAttribute('data-plan-editar'); S.confirmPlan = null; render(); return; }
    if (t.closest('[data-plan-cancelar]')) { S.editPlan = null; S.confirmPlan = null; render(); return; }
    if ((b = t.closest('[data-plan-quitar]'))) { S.confirmPlan = b.getAttribute('data-plan-quitar'); S.editPlan = null; render(); return; }
    if ((b = t.closest('[data-plan-quitar-si]'))) {
      var qp = b.getAttribute('data-plan-quitar-si'), lp = planesL().filter(function (x) { return x.id !== qp; }); S.confirmPlan = null;
      planCon(function (pl) { pl.planes = clone(lp); if (pl.cajita) delete pl.cajita.moto; }); toast('Plan quitado'); return;
    }
    if (t.closest('[data-plan-guardar]')) {
      var pn = String(($('plNombre') || {}).value || '').trim(), pmo = num(($('plMonto') || {}).value), pab = num(($('plAbono') || {}).value), pat = String(($('plAbonoTxt') || {}).value || '').trim(), pfe = ($('plFecha') || {}).value || '', pcj = ($('plCaj') || {}).value || '';
      if (!pn) { toast('Escriba qué plan es.'); return; }
      if (pmo <= 0) { toast('Escriba cuánto cuesta.'); return; }
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      var ep = S.editPlan, lista = clone(planesL()), xp = ep === 'nuevo' ? { id: slug(pn) } : (lista.filter(function (x) { return x.id === ep; })[0] || { id: ep });
      xp.nombre = pn; xp.monto = pmo; xp.abono = Math.min(pab, pmo);
      if (pat) xp.abonoTexto = pat; else delete xp.abonoTexto;
      if (pfe) xp.fecha = pfe; else delete xp.fecha;
      if (pcj) xp.cajita = pcj; else delete xp.cajita;
      if (ep === 'nuevo') lista.push(xp); else lista = lista.map(function (x) { return x.id === xp.id ? xp : x; });
      S.editPlan = null; planCon(function (pl) { pl.planes = lista; if (pl.cajita) delete pl.cajita.moto; }); toast('Plan guardado'); return;
    }
    if (t.closest('[data-fecha-nueva]')) { S.nuevaFecha = true; render(); setTimeout(function () { var i = $('nfTexto'); if (i) i.focus(); }, 50); return; }
    if (t.closest('[data-fecha-cancelar]')) { S.nuevaFecha = false; render(); return; }
    if ((b = t.closest('[data-fecha-quitar]'))) { S.confirmFecha = b.getAttribute('data-fecha-quitar'); render(); return; }
    if (t.closest('[data-fecha-no]')) { S.confirmFecha = null; render(); return; }
    if ((b = t.closest('[data-fecha-quitar-si]'))) {
      var fk = b.getAttribute('data-fecha-quitar-si'), quitada = false; S.confirmFecha = null;
      planCon(function (pl) { pl.fechas = (pl.fechas || []).filter(function (f) { if (!quitada && f.fecha + '|' + f.texto === fk) { quitada = true; return false; } return true; }); });
      toast('Fecha quitada'); return;
    }
    if (t.closest('[data-fecha-guardar]')) {
      var nf = ($('nfFecha') || {}).value, nt = String(($('nfTexto') || {}).value || '').trim();
      if (!nf) { toast('Elija la fecha.'); return; }
      if (!nt) { toast('Escriba qué pasa ese día.'); return; }
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      S.nuevaFecha = false; planCon(function (pl) { pl.fechas = (pl.fechas || []).concat([{ fecha: nf, texto: nt }]); }); toast('Fecha agregada'); return;
    }
    if ((b = t.closest('[data-proteccion]'))) {
      var acc = b.getAttribute('data-proteccion');
      if (acc === 'pedir') { S.confirmProteccion = true; render(); return; }
      if (acc === 'no') { S.confirmProteccion = false; render(); return; }
      var pp = clone(S.plan || {}); pp.proteccion = Object.assign({ topes: topesSugeridos() }, pp.proteccion || {});
      if (acc === 'on') { pp.proteccion.activo = true; pp.proteccion.desde = hoy(); }
      else { pp.proteccion.activo = false; delete pp.proteccion.desde; }
      S.confirmProteccion = false; guardar('config', 'plan', pp);
      toast(acc === 'on' ? 'Modo protección activo desde el próximo pago' : 'Modo protección desactivado');
      return;
    }
    if (t.closest('[data-cajreal]')) {
      var v = num(($('cajReal') || {}).value), tsRaw = String(($('cajTasa') || {}).value || '').trim(), ts = leerTasa(tsRaw);
      if (tsRaw && ts == null) { toast('Escriba la tasa como la ve en su banco, por ejemplo 9,35.'); return; }
      var cambiaTasa = ts != null && Math.abs(ts - tasaCajita()) > 0.001;
      if (!v && !cambiaTasa) { toast('Escriba el saldo que ve en ' + entidadAhorro() + '.'); return; }
      // Sin saldo nuevo, la tasa cambia desde hoy: el saldo de hoy (con lo que ya rindió) queda como base.
      var plan = clone(S.plan || {}); plan.cajita = Object.assign({}, plan.cajita || {}, { saldoBase: v || saldoCajita(), fechaBase: hoy(), baseCreado: ahoraISO() });
      if (ts != null) plan.cajita.tasa = ts;
      guardar('config', 'plan', plan); toast(v ? 'Saldo de la Cajita actualizado' : 'Tasa de la Cajita actualizada: ' + tasaCajTxt(ts) + '% E.A.'); return;
    }
    if (t.closest('[data-deuda-nueva]')) { S.nuevaDeuda = true; S.nuevaTipo = 'tarjeta'; render(); var nd0 = document.querySelector('#nuevaDeuda .i-nombre'); if (nd0) nd0.focus(); return; }
    if (t.closest('[data-deuda-crear-no]')) { S.nuevaDeuda = false; render(); return; }
    if (t.closest('[data-deuda-crear]')) {
      var xd0 = leerDeuda($('nuevaDeuda')); if (!xd0) { toast('Escriba el nombre de la deuda.'); return; }
      var a0 = armarDeuda(xd0, S.deudas.length + 1), ops0 = [['deudas', a0.deuda.id, a0.deuda]];
      if (a0.fijo) ops0.push(['config', 'plan', Object.assign({}, S.plan || {}, { fijos: planL('fijos').concat([a0.fijo]) })]);
      S.nuevaDeuda = false; guardarVarios(ops0);
      toast(xd0.tipo === 'tarjeta' ? 'Tarjeta agregada: ya aparece como forma de pago' : 'Deuda agregada'); return;
    }
    if ((b = t.closest('[data-deuda-editar]'))) { var de0 = b.getAttribute('data-deuda-editar'), mv0 = S.masDeuda; cerrarPanelesDeuda(); S.editDeuda = de0; S.masDeuda = mv0; render(); return; }
    if ((b = t.closest('[data-deuda-quitar]'))) { var dq0 = b.getAttribute('data-deuda-quitar'), mv1 = S.masDeuda; cerrarPanelesDeuda(); S.confirmDeuda = dq0; S.masDeuda = mv1; render(); return; }
    if ((b = t.closest('[data-deuda-pagar]'))) { abrirPanelDeuda('pagar', b.getAttribute('data-deuda-pagar')); return; }
    if ((b = t.closest('[data-deuda-pagos]'))) { abrirPanelDeuda('pagos', b.getAttribute('data-deuda-pagos')); return; }
    if ((b = t.closest('[data-deuda-mas]'))) { abrirPanelDeuda('mas', b.getAttribute('data-deuda-mas')); return; }
    if ((b = t.closest('[data-mas-vista]'))) { S.masVista = b.getAttribute('data-mas-vista') || null; S.editSus = null; S.susDonde = null; S.confirmSus = null; render(); return; }
    if ((b = t.closest('[data-deuda-ver]'))) { var dv = b.getAttribute('data-deuda-ver'), ab0 = S.verDeuda === dv || panelDeuda(deudaPorId(dv) || {}); cerrarPanelesDeuda(); S.verDeuda = ab0 ? null : dv; render(); return; }
    if ((b = t.closest('[data-nueva-tipo]'))) {
      var nd1 = $('nuevaDeuda'), guarda = {}; if (nd1) nd1.querySelectorAll('input').forEach(function (i) { if (i.className) guarda[i.className] = i.value; });
      S.nuevaTipo = b.getAttribute('data-nueva-tipo'); render();
      var nd2 = $('nuevaDeuda'); if (nd2) nd2.querySelectorAll('input').forEach(function (i) { if (i.className && i.className !== 'i-tipo' && guarda[i.className] != null) i.value = guarda[i.className]; });
      return;
    }
    if (t.closest('[data-deuda-cancelar]')) { var mv2 = S.masDeuda, vv = S.masVista, volver = S.editDeuda || S.confirmDeuda; cerrarPanelesDeuda(); if (volver && mv2) { S.masDeuda = mv2; S.masVista = vv; } render(); return; }
    if ((b = t.closest('[data-pagodeuda-guardar]'))) {
      var did = b.getAttribute('data-pagodeuda-guardar'), dd = deudaPorId(did); if (!dd) return;
      var pm = num(($('dp-' + did) || {}).value), pf = ($('df-' + did) || {}).value || hoy();
      if (pm <= 0) { toast('Escriba cuánto pagó.'); return; }
      var fp = fijoPendiente(dd, pf), org = S.pagoOrigen || (fp ? 'ritual' : 'cajita');
      if (org === 'ritual' && fp) {
        marcar(fp.periodo.inicio, 'fijo:' + fp.fijo.id, { hecho: true, monto: pm });
      } else {
        if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
        if (org === 'ritual') org = 'otro';
        guardar('abonos', nuevoId(), { deuda: did, monto: pm, fecha: pf, mes: mesDe(pf), origen: org, creado: ahoraISO() });
      }
      cerrarPanelesDeuda();
      render();
      var ns = saldoDeuda(deudaPorId(did) || dd);
      toast(ns > 0 ? 'Pago registrado. Ahora debe ' + fmt(ns) : '¡' + dd.nombre + ' quedó pagada!');
      return;
    }
    if ((b = t.closest('[data-simular]'))) {
      var sid = b.getAttribute('data-simular'); S.sim[sid] = num(($('sim-' + sid) || {}).value); S.abiertos['proy-' + sid] = true; render(); return;
    }
    if ((b = t.closest('[data-abono-borrar]'))) { S.confirmAbono = b.getAttribute('data-abono-borrar'); render(); return; }
    if (t.closest('[data-abono-no]')) { S.confirmAbono = null; render(); return; }
    if ((b = t.closest('[data-abono-borrar-si]'))) { var aid = b.getAttribute('data-abono-borrar-si'); S.confirmAbono = null; borrar('abonos', aid); toast('Pago borrado'); return; }
    if ((b = t.closest('[data-extracto]'))) { abrirPanelDeuda('extracto', b.getAttribute('data-extracto')); return; }
    if (t.closest('[data-extracto-cancelar]')) { S.revisarDeuda = null; render(); return; }
    if ((b = t.closest('[data-extracto-guardar]'))) {
      var xid = b.getAttribute('data-extracto-guardar'), xd = deudaPorId(xid); if (!xd) return;
      var xs = num(($('rx-s-' + xid) || {}).value), xcuota = num(($('rx-p-' + xid) || {}).value), xf = (($('rx-f-' + xid) || {}).value || '');
      var dif = xs - saldoDeuda(xd), nx = Object.assign({}, xd, { saldoBase: xs, fechaBase: hoy(), revisado: corteDe(xd) || hoy() });
      if (xcuota > 0) nx.cuota = xcuota;
      var xiEl = $('rx-i-' + xid), xmEl = $('rx-m-' + xid);
      if (xiEl && String(xiEl.value).trim() !== '') nx.interesMes = num(xiEl.value); else delete nx.interesMes;
      if (xmEl && String(xmEl.value).trim() !== '') { var xm = num(xmEl.value); if (xm) nx.manejo = xm; else delete nx.manejo; }
      if (/^\d{4}-\d{2}-\d{2}$/.test(xf)) { var xc = corteDe(xd); if (xc && (calendarioDe(xd).length || xf !== pagoDeCorte(xd, xc))) { nx.calendario = calendarioDe(xd).filter(function (y) { return y[0] !== xc; }).concat([[xc, xf]]).sort(function (a, b2) { return a[0] < b2[0] ? -1 : 1; }); } else nx.diaPago = Number(xf.slice(8, 10)); }
      S.revisarDeuda = null;
      guardar('deudas', xid, nx);
      toast(corto(xd).replace(/^la /, 'La ') + ' quedó igual al banco' + (Math.abs(dif) >= 1 ? ' (ajuste de ' + fmt(dif) + ')' : '')); return;
    }
    if ((b = t.closest('[data-deuda-guardar]'))) {
      var id = b.getAttribute('data-deuda-guardar'), d = deudaPorId(id); if (!d) return;
      var saldo = num(($('ds-' + id) || {}).value), cuota = num(($('dc-' + id) || {}).value);
      var tasaTxt = String(($('dt-' + id) || {}).value || '').replace(',', '.').trim(), tasa = parseFloat(tasaTxt), manejo = num(($('dm-' + id) || {}).value);
      var nd = Object.assign({}, d, { saldoBase: saldo, fechaBase: hoy(), cuota: cuota });
      var nomEl = $('dn-' + id); if (nomEl && nomEl.value.trim()) nd.nombre = nomEl.value.trim();
      if (tasaTxt && isFinite(tasa) && tasa >= 0 && tasa < 15) nd.tasa = Math.round(tasa * 10000) / 10000; else delete nd.tasa;
      [['dex', 'entidad'], ['dof', 'oficial'], ['dal', 'alias']].forEach(function (x) { var el = $(x[0] + '-' + id); if (el) { var v = el.value.trim(); if (v) nd[x[1]] = v; else delete nd[x[1]]; } });
      [['dk', 'corte'], ['dp', 'diaPago']].forEach(function (x) { var el = $(x[0] + '-' + id); if (el) { var v = num(el.value); if (v >= 1 && v <= 31) nd[x[1]] = v; } });
      var colB = document.querySelector('#deuda-' + id + ' [data-tc-color][aria-pressed="true"]'); if (colB) nd.color = colB.getAttribute('data-tc-color');
      var ptEl = $('dpt-' + id); if (ptEl) { if (ptEl.checked) nd.pagaTotal = true; else delete nd.pagaTotal; }
      if (manejo) nd.manejo = manejo; else delete nd.manejo;
      var cupoEl = $('dq-' + id); if (cupoEl) { var cupo = num(cupoEl.value); if (cupo) nd.cupo = cupo; else delete nd.cupo; }
      cerrarPanelesDeuda();
      guardar('deudas', id, nd);
      toast('Deuda actualizada'); return;
    }
    if ((b = t.closest('[data-deuda-quitar-si]'))) { cerrarPanelesDeuda(); borrar('deudas', b.getAttribute('data-deuda-quitar-si')); toast('Deuda quitada de la lista'); }
  }
  $('metasBody').addEventListener('click', clicMetas);

  /* Los desplegables recuerdan si están abiertos aunque la pantalla se vuelva a dibujar. */
  document.addEventListener('toggle', function (e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-abre');
    if (k) { if (e.target.open) S.abiertos[k] = true; else delete S.abiertos[k]; }
  }, true);

  /* Mes */
  $('mesBody').addEventListener('click', function (e) {
    if (!e.target.closest('[data-exportar]')) return;
    var m = S.mes, gs = gastosEntre(m + '-01', m + '-' + pad(diasMes(m))).slice().sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    var csv = '﻿Fecha;Bolsillo;Medio;Nota;Valor\n' + gs.map(function (g) { var c = catPorId(g.categoria); return [g.fecha, c ? c.nombre : 'Sin bolsillo', medio(g.medio).nombre, (g.nota || '').replace(/[;\n]/g, ' '), Math.round(Number(g.monto) || 0)].join(';'); }).join('\n');
    var nombre = 'cuentas-claras-' + m + '.csv';
    var archivo = new File([csv], nombre, { type: 'text/csv' });
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      navigator.share({ files: [archivo], title: nombre }).catch(function () {});
    } else {
      var a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
  });

  /* 17.2 · Escucha en toda la página: "Renta ›" y "‹ Mes" están dentro de Mes, no en las pestañas de arriba. */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-mesvista]'); if (!b) return; S.mesVista = b.getAttribute('data-mesvista'); render(); });
  $('mesBody').addEventListener('click', function (e) { var b = e.target.closest('[data-renta-excel]'); if (b) excelRenta(b.getAttribute('data-renta-excel')); });
  $('metasBody').addEventListener('click', function (e) { var b = e.target.closest('[data-metas-ir]'); if (!b) return; S.metasVista = b.getAttribute('data-metas-ir'); render(); window.scrollTo(0, 0); });
  $('metasSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-metasvista]'); if (!b) return; S.metasVista = b.getAttribute('data-metasvista'); render(); window.scrollTo(0, 0); });
  $('btnAjustes').addEventListener('click', function () { if (S.tab === 'ajustes') irA(S.tabPrevio || 'hoy'); else irA('ajustes'); });
  $('ajVolver').addEventListener('click', function () { if (S.ajVista) { S.ajVista = null; render(); window.scrollTo(0, 0); return; } irA(S.tabPrevio || 'hoy'); });
  $('tab-ajustes').addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-aj-vista]'))) { S.ajVista = b.getAttribute('data-aj-vista'); if (S.ajVista === 'plan') renderAjustes(); render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-elegir-tema]'))) { ponerTema(b.getAttribute('data-elegir-tema')); renderAjustesPantalla(); return; }
    if (e.target.closest('[data-guardar-nombre]')) { var nmA = String(($('ajNombre') || {}).value || '').trim(); planCon(function (pl) { pl.app = pl.app || {}; pl.app.nombre = nmA; }); toast(nmA ? 'Listo, ' + nmA : 'Sin nombre'); render(); return; }
    if ((b = e.target.closest('[data-actualizar]'))) { buscarActualizacion(b); return; }
    if ((b = e.target.closest('[data-descargar-datos]'))) { descargarDatos(b); return; }
  });
  $('seguridad').addEventListener('click', function (e) { var cb = e.target.closest('[data-cubrir]'); if (cb) { lsSet(LS.cubrir, cb.getAttribute('data-cubrir') === 'on'); renderSeguridad(); return; } var b = e.target.closest('[data-faceid]'); if (!b) return; if (b.getAttribute('data-faceid') === 'on') activarFaceId(); else { lsDel(LS.bloqueo); toast('Face ID desactivado'); render(); } });

