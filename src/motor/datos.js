  /* ---------- Datos: copia local, cola de cambios y sincronización con la hoja ---------- */
  var CONN = null, D = null, COLA = [], estadoSync = 'ok', enviando = false, sincronizando = false, timerEnvio = null, ultimaSync = 0;
  function vacio() { var o = {}; COLECCIONES.forEach(function (c) { o[c] = []; }); return o; }
  function normalizar(d) { var o = vacio(); COLECCIONES.forEach(function (c) { if (d && Array.isArray(d[c])) o[c] = d[c].filter(function (x) { return x && x.id; }); }); return o; }
  function derivar() {
    var cfg = {}; D.config.forEach(function (d) { cfg[d.id] = d; });
    // Si estaba viendo la quincena de hoy, la sigue viendo aunque un pago adelantado le cambie las fechas.
    var enActual = !S.cargado || !S.per || S.per.inicio === periodoDe(hoy()).inicio || (S.tab === 'pago' && S.per.inicio === periodoRitual().inicio);
    S.cats = cfg.presupuesto && Array.isArray(cfg.presupuesto.categorias) ? clone(cfg.presupuesto.categorias) : [];
    S.plan = cfg.plan ? clone(cfg.plan) : {};
    S.gastos = D.gastos.slice();
    S.ingresos = D.ingresos.slice();
    S.prestamos = D.prestamos.slice();
    S.abonos = D.abonos.slice();
    S.cuadres = D.cuadres.slice();
    S.retiros = D.retiros.slice();
    var p = {}; D.pagos.forEach(function (d) { p[d.id] = d; }); S.pagos = p;
    var di = {}; D.dias.forEach(function (d) { di[d.id] = d; }); S.dias = di;
    S.deudas = D.deudas.slice().sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    armarMedios();
    if (typeof MEMO !== 'undefined') MEMO = {};
    S.per = enActual ? (S.tab === 'pago' ? periodoRitual() : periodoDe(hoy())) : periodoDeClave(S.per.inicio);
    S.cargado = true;
  }
  function aplicarLocal(op) {
    var arr = D[op.col]; if (!arr) return;
    var i = -1; for (var j = 0; j < arr.length; j++) if (arr[j].id === op.id) { i = j; break; }
    if (op.op === 'del') { if (i >= 0) arr.splice(i, 1); return; }
    var doc = Object.assign({}, op.doc, { id: op.id });
    if (i >= 0) arr[i] = doc; else arr.push(doc);
  }
  function migrar() { migrarBolsa(); migrarV13(); migrarV15(); registrarHistorial(); }
  /* Esquema 15: arranca "Por repartir". El ritual en curso (o el del pago que ya entró) se cuenta con la regla nueva;
     lo que sobre de la quincena anterior pasa solo; las compras con tarjeta desde hoy salen de su bolsa. Los pagos fijos
     que ya estaban marcados quedan como pagados (antes marcar era pagar). Por asignar pasa a llamarse Por repartir. */
  function migrarV15() {
    if (!S.cats || !S.cats.length || S.puenteV < 2 || !S.plan || (Number(S.plan.esquema) || 0) < 13 || (Number(S.plan.esquema) || 0) >= 15) return;
    var plan = clone(S.plan), cats = clone(S.cats), ops = [], cur = periodoDe(hoy()), n = perSig(cur), R = ritualEmpezado(n) ? n : cur;
    plan.esquema = 15;
    plan.v15 = { ritual: R.inicio, sobrante: perAnt(R).inicio, tarjetas: hoy(), desde: ahoraISO() };
    var doc = S.pagos[R.inicio];
    if (doc && doc.marcas) {
      var d2 = clone(doc), cambio = false;
      Object.keys(d2.marcas).forEach(function (k) { var m = d2.marcas[k]; if (k.indexOf('fijo:') === 0 && m && m.hecho && !m.pagado) { m.pagado = entroPago(R.inicio); cambio = true; } });
      if (cambio) { d2.actualizado = ahoraISO(); ops.push(['pagos', R.inicio, d2]); }
    }
    cats.forEach(function (c) { if (c.id === 'por-asignar' && /^por asignar$/i.test(c.nombre || '')) c.nombre = 'Por repartir'; });
    ops.push(['config', 'presupuesto', { categorias: cats }], ['config', 'plan', plan]);
    guardarVarios(ops);
  }
  /* Esquema 13: (1) la reserva fija de efectivo desaparece: lo que tenía pasa a Por asignar y la billetera queda como una
     sola cuenta con el efectivo real; (2) la meta grande (plan.cajita.moto) pasa a "Mis planes" (plan.planes). */
  function migrarV13() {
    if (!S.cats || !S.cats.length || S.puenteV < 2 || !S.plan || (Number(S.plan.esquema) || 0) < 10 || (Number(S.plan.esquema) || 0) >= 13) return;
    var plan = clone(S.plan), cats = clone(S.cats), pa = catPorAsignar(), ops = [], t = hoy(), iso = ahoraISO();
    plan.esquema = 13;
    cats.forEach(function (c) {
      if (!esEfectivo(c) || !activo(c)) return;
      var v = Math.round(saldoReserva(catPorId(c.id) || c));
      if (v && pa) ops.push(['ingresos', nuevoId(), { fecha: t, mes: mesDe(t), monto: v, tipo: 'mover', origen: 'bol:' + c.id, destino: 'bol:' + pa.id, concepto: 'La reserva en efectivo pasa a ' + pa.nombre + ' (el efectivo se lleva aparte)', creado: iso }]);
      c.activo = false;
    });
    if (!Array.isArray(plan.planes)) {
      plan.planes = planesL().map(function (x) { return clone(x); });
      if (plan.cajita) delete plan.cajita.moto;
    }
    ops.push(['config', 'presupuesto', { categorias: cats }], ['config', 'plan', plan]);
    guardarVarios(ops);
  }
  /* Esquema 10: las categorías del día que no tienen tope propio se juntan en una sola "Plata del día" (la suma de sus
     presupuestos) y quedan como etiquetas. Vida social y las de temporada quedan aparte. Las quincenas anteriores no cambian. */
  function armarBolsa(cats, desde, mesB, topes) {
    var miembros = [], idx = -1;
    cats.forEach(function (c, i) {
      var r = rolBolsa(c); if (r === 'aparte') c.aparte = true;
      if (r === 'miembro') { miembros.push(c); if (idx < 0) idx = i; }
    });
    if (!miembros.length) return null;
    var tot = 0, pri = 0, tope = 0, conTope = false;
    miembros.forEach(function (c) {
      var v = Number(c.presupuesto) || 0; tot += v;
      pri += c.primera != null ? Number(c.primera) || 0 : Math.round(v / 2);
      if (topes && topes[c.id] != null) { conTope = true; tope += Number(topes[c.id]) || 0; delete topes[c.id]; } else tope += v;
      c.bolsa = 'etiqueta'; if (desde) { c.bolsaDesde = desde; c.bolsaMes = mesB; }
    });
    var pr = { tipo: 'dia', id: 'plata-dia', nombre: 'Plata del día', presupuesto: tot, primera: Math.min(pri, tot), reembolsable: false, bolsa: 'principal', icono: 'billete', color: '#2E7A4E' };
    if (desde) { pr.bolsaDesde = desde; pr.bolsaMes = mesB; }
    if (catPorIdEn(cats, pr.id)) pr.id = 'plata-dia-' + Math.random().toString(36).slice(2, 6);
    cats.splice(idx, 0, pr);
    if (topes && conTope) topes[pr.id] = tope;
    return pr;
  }
  function rolBolsa(c) {
    if (tipoDe(c) !== 'dia' || c.reembolsable || c.bolsa) return '';
    if ((c.soloMeses && c.soloMeses.length) || /social|fiesta|salida|planes/i.test((c.id || '') + ' ' + (c.nombre || ''))) return 'aparte';
    return c.activo === false || !(Number(c.presupuesto) > 0) ? '' : 'miembro';
  }
  function catPorIdEn(cats, id) { for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i]; return null; }
  function migrarBolsa() {
    if (!S.cats || !S.cats.length || S.puenteV < 2 || !S.plan || (Number(S.plan.esquema) || 0) >= 10) return;
    var plan = clone(S.plan), cats = clone(S.cats);
    plan.esquema = 10;
    if (!cats.some(esPrincipal)) {
      // Empieza en la quincena de hoy, salvo que en ella ya haya ajustado a mano alguna categoría del día: entonces, en la siguiente.
      var cur = periodoDe(hoy()), tocadas = cats.some(function (c) { return rolBolsa(c) === 'miembro' && marca(cur.inicio, 'bol:' + c.id); });
      var ini = tocadas ? perSig(cur) : cur;
      var topes = plan.proteccion && plan.proteccion.topes ? plan.proteccion.topes : null;
      armarBolsa(cats, ini.inicio, ini.mesFondo, topes);
    }
    guardarVarios([['config', 'presupuesto', { categorias: cats }], ['config', 'plan', plan]]);
  }
  /* Lo que tiene menos lo que debe, una foto por mes (se actualiza como mucho una vez al día). */
  function patrimonio() {
    var tiene = saldoCajita() + saldoCajitasExtra() + sum(apartadosVisibles(), saldoApartado) + esperadoDia().total;
    var debe = sum(S.deudas, saldoDeuda);
    return { tiene: tiene, debe: debe, neto: tiene - debe };
  }
  function historial() { var h = null; D.config.forEach(function (d) { if (d.id === 'historial') h = d; }); return (h && h.meses) || {}; }
  function registrarHistorial() {
    if (!S.cats || !S.cats.length || S.puenteV < 2) return;
    var t = hoy(), m = mesDe(t), h = historial(), e = h[m];
    if (e && e.f === t) return;
    var pt = patrimonio(), meses = clone(h);
    meses[m] = { tiene: Math.round(pt.tiene), debe: Math.round(pt.debe), f: t };
    guardar('config', 'historial', { meses: meses });
  }
  function sinId(doc) { var c = Object.assign({}, doc); delete c.id; return c; }
  function encolarOp(op) {
    aplicarLocal(op);
    COLA = COLA.filter(function (x) { return !(x.col === op.col && x.id === op.id); });
    COLA.push(op);
    lsSet(LS.cola, COLA); lsSet(LS.datos, D);
    derivar(); render(); programarEnvio();
  }
  function guardar(col, id, doc) { encolarOp({ op: 'put', col: col, id: String(id), doc: sinId(doc) }); }
  function borrar(col, id) { encolarOp({ op: 'del', col: col, id: String(id) }); }

  function llamar(cuerpo) {
    cuerpo.clave = CONN.k;
    return fetch(CONN.u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo), redirect: 'follow', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { if (!j || !j.ok) { var e = new Error((j && j.error) || 'error'); e.codigo = j && j.error; throw e; } return j; });
  }
  function anotarVersion(j) { var v = Number(j && j.version) || 1; if (v !== S.puenteV) { S.puenteV = v; lsSet(LS.puente, v); } }
  function programarEnvio(ms) { clearTimeout(timerEnvio); timerEnvio = setTimeout(enviar, ms == null ? 400 : ms); }
  function enviar() {
    if (enviando || !CONN) return Promise.resolve();
    if (!COLA.length) { if (estadoSync === 'guardando') estadoSync = 'ok'; pintarEstado(); return Promise.resolve(); }
    if (navigator.onLine === false) { estadoSync = 'sin-conexion'; pintarEstado(); return Promise.resolve(); }
    enviando = true; estadoSync = 'guardando'; pintarEstado();
    var lote = COLA.slice();
    return llamar({ accion: 'lote', cambios: lote }).then(function (j) {
      anotarVersion(j);
      COLA = COLA.filter(function (op) { return lote.indexOf(op) < 0; });
      lsSet(LS.cola, COLA);
      estadoSync = 'ok';
      ultimaSync = Date.now(); lsSet(LS.sync, ultimaSync);
      if (COLA.length) programarEnvio(200);
    }).catch(function (e) {
      estadoSync = e.codigo === 'clave' ? 'error-clave' : 'sin-conexion';
      programarEnvio(20000);
    }).then(function () { enviando = false; pintarEstado(); });
  }
  function sincronizar() {
    if (!CONN || sincronizando) return Promise.resolve();
    sincronizando = true;
    return enviar().then(function () {
      if (COLA.length) return;
      if (navigator.onLine === false) { estadoSync = 'sin-conexion'; return; }
      estadoSync = 'guardando'; pintarEstado('Actualizando…');
      return llamar({ accion: 'todo' }).then(function (j) {
        anotarVersion(j);
        D = normalizar(j.datos);
        COLA.forEach(aplicarLocal);
        lsSet(LS.datos, D);
        ultimaSync = Date.now(); lsSet(LS.sync, ultimaSync);
        estadoSync = 'ok'; derivar(); migrar(); render();
      });
    }).catch(function (e) {
      estadoSync = e && e.codigo === 'clave' ? 'error-clave' : 'sin-conexion';
    }).then(function () { sincronizando = false; pintarEstado(); });
  }
  function pintarEstado(texto) {
    var el = $('estado'); if (!el) return;
    el.className = 'estado ' + estadoSync;
    var t = texto;
    if (!t) {
      if (estadoSync === 'ok') t = COLA.length ? 'Guardando…' : 'Al día';
      else if (estadoSync === 'guardando') t = 'Guardando…';
      else if (estadoSync === 'error-clave') t = 'La conexión no es válida';
      else t = 'Sin conexión' + (COLA.length ? ' · ' + COLA.length + (COLA.length === 1 ? ' cambio pendiente' : ' cambios pendientes') : '');
    }
    el.querySelector('span').textContent = t;
    var info = $('infoSync');
    if (info) info.textContent = ((ultimaSync ? 'Última sincronización: ' + new Date(ultimaSync).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) + '. ' : '').replace('.. ', '. ')) + (COLA.length ? COLA.length + ' cambios esperando señal.' : 'Todo está guardado en su hoja de Google.');
  }

