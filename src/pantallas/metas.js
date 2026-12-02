  /* ---------- Metas ---------- */
  /* Historial de pagos de una deuda (v13): todos, con su fecha, aunque el saldo se haya corregido después con el extracto.
     El saldo se sigue calculando solo con los pagos posteriores al último saldo real (pagosDeuda). */
  function historialPagos(d) {
    var out = [], fijos = fijosDeDeuda(d.id);
    S.abonos.forEach(function (a) { if (a.deuda === d.id) out.push({ fecha: a.fecha, monto: Number(a.monto) || 0, tipo: 'abono', origen: a.origen, id: a.id }); });
    Object.keys(S.pagos).forEach(function (k) { var e = entroPago(k); fijos.forEach(function (f) { var m = marca(k, 'fijo:' + f.id); if (m && m.hecho) out.push({ fecha: e, monto: Number(m.monto) || 0, tipo: 'ritual' }); }); });
    return out.sort(function (a, b) { return a.fecha < b.fecha ? 1 : (a.fecha > b.fecha ? -1 : 0); });
  }
  function celda(k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; }
  /* Ficha de una tarjeta (v13): lo mismo para todas, en el mismo orden. El detalle (cuotas del Mac, tasas, notas) va plegado. */
  /* v14: interés de una deuda: el del extracto si lo anotó; si no, el estimado con la tasa. */
  function pctTxt(t) { return String(Math.round(t * 10000) / 100).replace('.', ','); }
  function eaTxt(t) { return String(Math.round((Math.pow(1 + t, 12) - 1) * 1000) / 10).replace('.', ','); }
  function interesDeuda(d, s) {
    if (d.interesMes != null && d.interesMes !== '') return { v: Number(d.interesMes) || 0, ext: true };
    return { v: Math.max(0, s) * tasaInteres(d), ext: false };
  }
  function anillo(pct, centro, sub, tam) {
    tam = tam || 116; var c = tam / 2, r = c - 9, L = 2 * Math.PI * r, f = Math.max(0, Math.min(1, pct || 0));
    return '<svg class="anillo" width="' + tam + '" height="' + tam + '" viewBox="0 0 ' + tam + ' ' + tam + '" role="img" aria-label="' + esc(centro + ' ' + sub) + '">' +
      '<circle class="pista" cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke-width="10"/>' +
      '<circle class="avance" cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + L.toFixed(1) + '" stroke-dashoffset="' + (L * (1 - f)).toFixed(1) + '" transform="rotate(-90 ' + c + ' ' + c + ')"' + (f ? '' : ' style="display:none"') + '/>' +
      '<text x="' + c + '" y="' + (c + 3) + '" text-anchor="middle" font-size="' + Math.round(tam / 5) + '" font-weight="800">' + esc(centro) + '</text>' +
      '<text class="s" x="' + c + '" y="' + (c + tam / 6.5) + '" text-anchor="middle" font-size="11">' + esc(sub) + '</text></svg>';
  }
  function accBtn(ico, txt, attr, on, punto) { return '<button type="button" class="acc-btn" ' + attr + ' aria-pressed="' + !!on + '"><span>' + svg(ico, 21) + '</span>' + esc(txt) + (punto ? '<i class="punto" aria-label="pendiente"></i>' : '') + '</button>'; }
  /* Qué recuadro tiene abierto una deuda (solo uno a la vez). */
  function panelDeuda(d) {
    if (S.revisarDeuda === d.id) return 'extracto';
    if (S.pagoDeuda === d.id) return 'pagar';
    if (S.editDeuda === d.id) return 'editar';
    if (S.confirmDeuda === d.id) return 'quitar';
    if (S.pagosDeuda === d.id) return 'pagos';
    if (S.masDeuda === d.id) return 'mas';
    return '';
  }
  function cerrarPanelesDeuda() { S.revisarDeuda = null; S.pagoDeuda = null; S.editDeuda = null; S.confirmDeuda = null; S.pagosDeuda = null; S.masDeuda = null; S.masVista = null; S.pagoOrigen = null; S.pagoDraft = null; S.confirmAbono = null; S.editSus = null; S.susDonde = null; S.confirmSus = null; }
  function abrirPanelDeuda(tipo, id) {
    var d = deudaPorId(id); if (!d) return;
    var cur = panelDeuda(d), mismo = cur === tipo || (tipo === 'mas' && (cur === 'editar' || cur === 'quitar'));
    cerrarPanelesDeuda();
    if (!mismo) { if (tipo === 'pagar') S.pagoDeuda = id; else if (tipo === 'extracto') S.revisarDeuda = id; else if (tipo === 'pagos') S.pagosDeuda = id; else if (tipo === 'mas') S.masDeuda = id; }
    if (!d.tarjeta) S.verDeuda = id;
    render();
  }
  function opcionesPagoDeuda(fp, sel) {
    var l = [];
    if (fp) l.push(['ritual', 'Cuota del pago del ' + fCorta(fp.periodo.inicio) + ' (ritual)']);
    if (catPorAsignar()) l.push(['disponible', 'Disponible ' + (banco() || 'del banco') + ' (Por repartir)']);
    l.push(['cajita', nombreAhorro()]);
    cajitasExtra().forEach(function (c) { l.push(['caj:' + c.id, c.nombre]); });
    l.push(['otro', 'Otra plata (no se descuenta)']);
    return l.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
  }
  function panelPagar(d) {
    var id = esc(d.id), hoyF = (S.pagoDraft && S.pagoDraft.fecha) || hoy(), fp = fijoPendiente(d, hoyF);
    var origen = S.pagoOrigen || (fp ? 'ritual' : (catPorAsignar() ? 'disponible' : 'cajita'));
    if (origen === 'ritual' && !fp) origen = 'cajita';
    var montoDef = S.pagoDraft && S.pagoDraft.monto != null ? S.pagoDraft.monto : miles(Number(d.cuota) || 0);
    var nota = { ritual: 'Queda marcado también en el ritual de Pago.', disponible: 'Se descuenta de Por repartir.', cajita: 'Se descuenta de la Cajita.', otro: 'Baja la deuda sin descontarse de ninguna parte.' }[origen] || 'Se descuenta de esa Cajita.';
    return '<div class="panel"><h3>Registrar un pago que ya hizo</h3><div class="row2"><div><label class="lbl" for="dp-' + id + '">Cuánto pagó</label><input id="dp-' + id + '" type="text" inputmode="numeric" value="' + esc(montoDef) + '"></div>' +
      '<div><label class="lbl" for="df-' + id + '">Fecha</label><input id="df-' + id + '" type="date" value="' + esc(hoyF) + '"></div></div>' +
      '<div><label class="lbl" for="do-' + id + '">De dónde salió</label><select id="do-' + id + '" class="sel-grande" data-pago-origen-sel="' + id + '">' + opcionesPagoDeuda(fp, origen) + '</select><p class="hint e-margin-6px-0-0" >' + nota + '</p></div>' +
      '<div class="botones"><button type="button" class="sec accent" data-pagodeuda-guardar="' + id + '">Registrar pago</button><button type="button" class="link" data-deuda-cancelar="1">Cancelar</button></div></div>';
  }
  function panelPagos(d) {
    var hist = historialPagos(d);
    return '<div class="panel"><h3>Pagos</h3>' + (hist.length ? hist.map(function (p) {
      var acc = '';
      if (p.tipo === 'abono' && p.origen === 'ingreso') acc = ' <span class="hint">(se borra en Plata)</span>';
      else if (p.tipo === 'abono') acc = S.confirmAbono === p.id ? ' <button type="button" class="link peligro" data-abono-borrar-si="' + esc(p.id) + '">Sí, borrar</button><button type="button" class="link" data-abono-no="1">No</button>' : ' <button type="button" class="link" data-abono-borrar="' + esc(p.id) + '">Borrar</button>';
      return '<div class="fecha-item"><b>' + fCorta(p.fecha) + '</b><span><b class="num">' + fmt(p.monto) + '</b> ' + ORIGEN_ABONO[p.tipo === 'ritual' ? 'ritual' : (p.origen || 'otro')] + acc + '</span></div>';
    }).join('') : '<p class="vacio">Todavía no hay pagos registrados.</p>') + '</div>';
  }
  function panelQuitar(d) {
    var id = esc(d.id), nSus = d.tarjeta ? planL('suscripciones').filter(function (x) { return x.medio === d.tarjeta; }).length : 0;
    return '<div class="confirma-quitar"><span>¿Quitar <b>' + esc(d.nombre) + '</b> de la app? Se pierden su saldo, cuota y fechas' + (d.tarjeta ? ', y deja de salir como forma de pago' : '') + '.' + (nSus ? ' Sus ' + nSus + ' suscripciones quedan sin tarjeta.' : '') + ' No se puede deshacer.</span>' +
      '<div class="botones"><button type="button" class="sec peligro" data-deuda-quitar-si="' + id + '">Sí, quitar</button><button type="button" class="sec" data-deuda-cancelar="1">No</button></div></div>';
  }
  function detalleDeuda(d, est) {
    var s = est.saldo, tasa = tasaInteres(d), cd = diaCorte(d), det = [], manejo = Number(d.manejo) || 0;
    if (d.tarjeta && d.corte) {
      var c = ultimoCorteDe(d) || ultimoCorte(d.corte), carg = sum(S.gastos.filter(function (g) { return g.medio === d.tarjeta && g.fecha > c; }), function (g) { return g.monto; }) + sum(cobrosSus(d.tarjeta, c, hoy()), function (x) { return x.monto; });
      if (carg) det.push(['Compras desde el corte del ' + fCorta(c), fmt(carg)]);
    }
    if (est.cargos) det.push(['Intereses y manejo estimados desde el ' + fCorta(d.fechaBase), fmt(est.cargos)]);
    if (s > 0 && (tasa || manejo) && cd) { var pr = proyectar(d, s, 0), px = pr && pr.filas.length ? pr.filas[0] : { fecha: proximaFechaDia(cd), cargo: s * tasa + manejo }; det.push(['Se suma en el corte del ' + fCorta(px.fecha), '≈ ' + fmt(px.cargo)]); }
    if (tasaDe(d)) det.push(['Tasa', pctTxt(tasaDe(d)) + ' % mes · ' + eaTxt(tasaDe(d)) + ' % E.A.']);
    if (d.tarjeta && d.pagaTotal) det.push(['A una cuota', 'Sin intereses']);
    if (d.corte && !d.tarjeta) det.push(['Día de corte', String(d.corte)]);
    if (Number(d.diaPago) && !d.tarjeta) det.push(['Día de pago', String(d.diaPago)]);
    return '<dl class="kv-filas">' + det.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd class="num">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' + (d.nota ? '<p class="hint e-margin-0" >' + esc(d.nota) + '</p>' : '');
  }
  function proyeccionDeuda(d, s) {
    var id = esc(d.id), pr = s > 0 ? proyectar(d, s, 0) : null;
    if (!pr) return '<p class="vacio">No hay nada que proyectar.</p>';
    var txt = pr.nunca ? '<p class="delta-mal">Con ' + fmt(d.cuota) + ' al mes no baja: los intereses se comen el pago.</p>' :
      '<p>Pagando <b>' + fmt(d.cuota) + '</b> al mes queda en cero en <b>' + pr.meses + (pr.meses === 1 ? ' mes' : ' meses') + '</b> (' + mesLabel(mesDe(pr.fin)) + ') y paga ≈ <b>' + fmt(pr.total) + '</b> de intereses y manejo.</p>';
    var filas = pr.filas.slice(0, 12).map(function (f) { return '<span>' + mesCorto(f.fecha) + '</span><span class="num">+' + fmt(f.cargo) + '</span><span class="num">' + fmt(f.saldo) + '</span>'; }).join('');
    var sv = S.sim[d.id] || 0, simTxt = '';
    if (sv) {
      var con = proyectar(d, s, sv);
      if (!con) simTxt = '<p class="delta-ok">Con ' + fmt(sv) + ' hoy queda pagada.</p>';
      else if (con.nunca) simTxt = '<p class="delta-mal">Aun con ese abono la cuota no alcanza.</p>';
      else if (!pr.nunca) simTxt = '<p class="delta-ok">Con ' + fmt(sv) + ' extra hoy: ' + con.meses + ' meses (' + (pr.meses - con.meses) + ' antes) y se ahorra ≈ ' + fmt(pr.total - con.total) + '.</p>';
      else simTxt = '<p class="delta-ok">Con ese abono termina en ' + con.meses + ' meses y paga ≈ ' + fmt(con.total) + '.</p>';
    }
    return txt + (filas ? '<div class="proy"><span class="k">Corte</span><span class="k">Se suma</span><span class="k">Queda</span>' + filas + '</div>' : '') +
      '<div class="row2 e-align-items-end" ><div><label class="lbl" for="sim-' + id + '">Si abono extra hoy</label><input id="sim-' + id + '" type="text" inputmode="numeric" value="' + miles(sv) + '" placeholder="$ 0"></div><button type="button" class="sec" data-simular="' + id + '">Simular</button></div>' + simTxt;
  }
  function panelesDeuda(d, est) {
    var pn = panelDeuda(d);
    if (pn === 'extracto') return editorExtracto(d);
    if (pn === 'pagar') return panelPagar(d);
    if (pn === 'editar') return panelEditar(d, est.saldo);
    if (pn === 'quitar') return panelQuitar(d);
    if (pn === 'pagos') return panelPagos(d);
    if (pn === 'mas') return S.masVista || !d.tarjeta ? panelMas(d, est) : '';
    return '';
  }
  /* Tarjeta de crédito (v14, opción A): pago del mes en grande, barra del cupo con lo que debe y lo libre, cuatro botones y,
     abajo, manejo a la izquierda e intereses a la derecha. */
  /* Otras deudas: una fila cada una (ícono, cuota, interés y saldo); al tocarla, sus botones. */
  function filaOtraDeuda(d) {
    var id = esc(d.id), est = estadoDeuda(d), s = est.saldo, tp = tipoDeuda(d), abierta = S.verDeuda === d.id || !!panelDeuda(d), pn = panelDeuda(d);
    var tasa = tasaDe(d), im = interesDeuda(d, s), lim = Number(d.diaPago) ? proximaFechaDia(Number(d.diaPago)) : '';
    var l1 = s > 0 ? (Number(d.cuota) ? 'Cuota ' + fmt(d.cuota) : 'Sin cuota') + (lim ? ' · vence ' + diaCorto(lim).toLowerCase() : '') : 'Pagada ✓';
    var l2 = s > 0 ? (tasa || im.ext ? 'Interés ' + (tasa ? pctTxt(tasa) + '% mes · ' : '') + (im.ext ? '' : '≈ ') + fmt(im.v) + ' al mes' : 'Interés: tasa sin anotar') : '';
    var h = '<div class="deuda ' + tp.cls + '" id="deuda-' + id + '" style="--dc:' + tp.color + '"><button type="button" class="fila-deuda" data-deuda-ver="' + id + '" aria-expanded="' + abierta + '"><span class="dc-ico">' + svg(tp.ico, 20) + '</span>' +
      '<span><b>' + esc(d.nombre) + '</b><small>' + esc(l1) + '</small>' + (l2 ? '<small>' + esc(l2) + '</small>' : '') + '</span><b class="s">' + (s > 0 ? fmt(s) : '$ 0') + '</b></button>';
    if (abierta) h += '<div class="acciones tres e-margin-top-10px" >' + (s > 0 ? accBtn('check', 'Pagar', 'data-deuda-pagar="' + id + '"', pn === 'pagar') : '') + accBtn('historial', 'Pagos', 'data-deuda-pagos="' + id + '"', pn === 'pagos') + accBtn('puntos', 'Más', 'data-deuda-mas="' + id + '"', pn === 'mas' || pn === 'editar' || pn === 'quitar') + '</div>' + panelesDeuda(d, est);
    return h + '</div>';
  }
  /* Deuda nueva: primero qué es (tarjeta, préstamo, deuda); después los datos, con la tasa de interés. */
  function formNuevaDeuda() {
    var tp = S.nuevaTipo || 'tarjeta', tc = tp === 'tarjeta';
    return '<section class="card" id="nuevaDeuda" data-ini-deuda><h2>Deuda nueva</h2><div class="seg" role="group" aria-label="Qué es">' +
      [['tarjeta', 'Tarjeta'], ['prestamo', 'Préstamo'], ['credito', 'Deuda']].map(function (x) { return '<button type="button" data-nueva-tipo="' + x[0] + '" aria-pressed="' + (tp === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<input type="hidden" class="i-tipo" value="' + tp + '">' +
      '<div><label class="lbl">Nombre<input type="text" class="i-nombre" maxlength="60" placeholder="' + (tc ? 'Ej: Visa Bancolombia' : tp === 'prestamo' ? 'Ej: Préstamo de mi tío' : 'Ej: ICETEX') + '"></label></div>' +
      '<div class="row2"><label class="lbl">Debe hoy<input type="text" class="i-saldo" inputmode="numeric" placeholder="$ 0"></label><label class="lbl">' + (tc ? 'Pago del mes' : 'Cuota') + '<input type="text" class="i-cuota" inputmode="numeric" placeholder="$ 0"></label></div>' +
      '<div class="row2"><label class="lbl">Día de pago<input type="text" class="i-dpago" inputmode="numeric" maxlength="2" placeholder="1 a 31"></label><label class="lbl">Interés mensual (%)<input type="text" class="i-tasa" inputmode="decimal" placeholder="Ej: 2,1"></label></div>' +
      (tc ? '<div class="row2"><label class="lbl">Cupo total<input type="text" class="i-cupo" inputmode="numeric" placeholder="$ 0"></label><label class="lbl">Cuota de manejo<input type="text" class="i-manejo" inputmode="numeric" placeholder="$ 0"></label></div>' +
        '<div class="row2"><label class="lbl">Día de corte<input type="text" class="i-corte" inputmode="numeric" maxlength="2" placeholder="1 a 31"></label><span></span></div>' : '') +
      '<div class="botones"><button type="button" class="primary e-flex-1" data-deuda-crear="1" >Guardar</button><button type="button" class="link" data-deuda-crear-no="1">Cancelar</button></div></section>';
  }
  function tipoDeuda(d) {
    if (d.tarjeta) return { cls: 't-tarjeta', ico: 'tarjeta', txt: 'Tarjeta de crédito', color: 'var(--accent)' };
    if (/icetex|estudi|universi/i.test(d.nombre || '')) return { cls: 't-deuda', ico: 'escuela', txt: 'Crédito educativo', color: '#2F6690' };
    if (d.clase === 'prestamo' || /natillera|pr[eé]stamo|familia|amig/i.test(d.nombre || '')) return { cls: 't-prestamo', ico: 'presta', txt: 'Préstamo', color: '#7A4E9A' };
    return { cls: 't-deuda', ico: 'banco', txt: 'Deuda', color: '#2F6690' };
  }
  /* Mover plata entre Cajitas o entre una Cajita y Por asignar (el saldo disponible). */
  /* La Cajita (v14, opción B): un anillo con el % de la meta, el saldo, lo que falta y lo que rinde al mes; cuatro botones. */
  function panelCaj(key) {
    var ex = key !== 'cajita', id = ex ? key.slice(4) : '';
    if (S.cajMover === key) return 'mover';
    if (ex ? S.retiroAbierto === id : S.retiroAbierto === true) return 'saque';
    if (!ex && S.editMetaCaj) return 'meta';
    if (!ex && S.abiertos.cajreal) return 'corregir';
    if (!ex && S.cajEditar === 'cajita') return 'editar';
    if (ex && (S.cajEditar === id || S.confirmCaj === id)) return 'editar';
    return '';
  }
  /* Una Cajita creada por el usuario: su saldo, su tasa, su meta y para qué plan es. */
  /* Una Cajita creada por el usuario, con el mismo diseño: su anillo (si tiene meta), su tasa y para qué plan es. */
  /* Mis planes: cada plan con su meta, lo que ya pone otra cosa (la Nmax) y la Cajita donde se ahorra. */
  /* Mis planes: cada plan con su barra, la fecha, lo que ya pone otra cosa (la Nmax) y su Cajita. */
  /* Fechas de su plan: se pueden agregar y quitar. */
  var PREGUNTAS = [['emergencia', '¿Es una emergencia de verdad?'], ['inevitable', '¿Era inevitable?'], ['urgente', '¿Tenía que ser ya, sin esperar a la próxima quincena?']];
  function formRetiro() {
    var R = S.retiroResp, d = S.retiroDraft || {};
    var rc = typeof S.retiroAbierto === 'string' ? cajExtra(S.retiroAbierto) : null;
    var h = '<div class="editor e-margin-top-4px-border-top-1px-solid-var-line-pad" ><h3>Saqué de ' + (rc ? esc(rc.nombre) : 'la Cajita') + '</h3>' +
      '<div class="row2"><div><label class="lbl" for="rtMonto">Cuánto sacó</label><input id="rtMonto" type="text" inputmode="numeric" placeholder="$ 0" value="' + esc(d.monto || '') + '"></div>' +
      '<div><label class="lbl" for="rtFecha">Fecha</label><input id="rtFecha" type="date" value="' + esc(d.fecha || hoy()) + '"></div></div>' +
      '<div><label class="lbl" for="rtMotivo">Para qué</label><input id="rtMotivo" type="text" maxlength="60" autocapitalize="sentences" placeholder="Ej: error en el trabajo, regalo" value="' + esc(d.motivo || '') + '"></div><div>' +
      PREGUNTAS.map(function (p) {
        return '<div class="pregunta"><span>' + p[1] + '</span><div class="chips"><button type="button" class="chip" data-rt="' + p[0] + ':si" aria-pressed="' + (R[p[0]] === 'si') + '">Sí</button><button type="button" class="chip" data-rt="' + p[0] + ':no" aria-pressed="' + (R[p[0]] === 'no') + '">No</button></div></div>';
      }).join('') + '</div>';
    var resp = PREGUNTAS.map(function (p) { return R[p[0]]; }), todas = resp.every(Boolean), alguna = resp.indexOf('no') >= 0;
    if (alguna) h += '<p class="veredicto mal">No pasa las tres preguntas, así que no es una emergencia. ¿Puede esperar, o pagarse con Vida social o con lo que tiene por asignar? Si la saca igual, queda anotada como gusto.</p>';
    else if (todas) h += '<p class="veredicto bien">Pasa las tres: para esto es el colchón. Después, repóngalo poco a poco.</p>';
    h += '<p class="hint">Este retiro ya cuenta como el gasto: no lo anote otra vez en Hoy.</p>' +
      '<div class="botones"><button type="button" class="sec accent" data-retiro-guardar="1">' + (alguna ? 'Registrarlo igual' : 'Registrar retiro') + '</button><button type="button" class="link" data-retiro-cancelar="1">Cancelar</button></div></div>';
    return h;
  }
  function topesSugeridos() {
    var t = {};
    (S.cats || []).forEach(function (c) { if (!esDia(c) || !activo(c) || c.bolsa || /aliment|comida|mercado/i.test(c.nombre || '') || !(Number(c.presupuesto) > 0)) return; t[c.id] = Math.round(Number(c.presupuesto) / 2 / 1000) * 1000; });
    return t;
  }
  function topesTxt() {
    var tp = proteccion().topes || {}, l = Object.keys(tp).map(function (id) { var c = catPorId(id); return c ? c.nombre + ' ' + fmt(tp[id]) : null; }).filter(Boolean);
    return l.length ? l.join(', ').replace(/, ([^,]*)$/, ' y $1') + ' al mes' : 'los bolsillos con tope';
  }
  function tarjetaPatrimonio() {
    var pt = patrimonio();
    return '<section class="card">' + cab('Patrimonio', 'patrimonio') +
      infoTxt('patrimonio', 'Cajita + bolsillos + plata del día, menos las deudas. Debe ir subiendo cada mes.') +
      '<p class="grande' + (pt.neto < 0 ? ' delta-mal' : '') + '">' + fmt(pt.neto) + '</p>' +
      '<div class="kv"><span>Tiene <b>' + fmt(pt.tiene) + '</b></span><span>Debe <b>' + fmt(pt.debe) + '</b></span></div>' +
      '<button type="button" class="link fuerte e-justify-self-start" data-ver-graficos="1" >Ver cómo va mes a mes</button></section>';
  }
  /* Gastos del año: lo que no es de todos los meses, repartido en las quincenas que faltan. */
  function tarjetaAnuales() {
    var l = planL('anuales').slice().sort(function (a, b) { return (proximaAnual(a) || '9') < (proximaAnual(b) || '9') ? -1 : 1; }), mes = mesDe(hoy());
    var tot = sum(l, function (a) { return a.anual ? a.monto : (proximaAnual(a) ? a.monto : 0); });
    var h = '<section class="card">' + cab('Gastos del año', 'anuales', '<span class="num">' + fmt(tot) + '</span>') +
      infoTxt('anuales', 'Lo que no es de todos los meses (SOAT, regalos, celular). Se reparte en las quincenas que faltan y aparece en el ritual de Pago.');
    h += '<div class="lista-mini">' + (l.length ? l.map(function (a) {
      var f = proximaAnual(a), b = a.bolsillo ? catPorId(a.bolsillo) : null, prov = provisionAnual(a, mes), sub;
      if (!f) sub = 'Ya pasó';
      else if (b) sub = 'Se ahorra en ' + b.nombre + ' (lleva ' + fmt(saldoApartado(b)) + ')';
      else sub = prov ? 'Guarde ' + fmt(Math.round(prov / 2)) + ' por quincena' : 'No alcanza a ahorrarse: páguelo con Por repartir';
      var acc = S.confirmAnual === a.id ? '<span class="hint">¿Quitarlo?</span><button type="button" class="link peligro" data-anual-quitar-si="' + esc(a.id) + '">Sí, quitar</button><button type="button" class="link" data-anual-no="1">No</button>' : '<button type="button" class="link" data-anual-editar="' + esc(a.id) + '">Editar</button><button type="button" class="link" data-anual-quitar="' + esc(a.id) + '">Quitar</button>';
      return '<div class="item"><span><b>' + esc(a.nombre) + '</b><br><small>' + (f ? fCorta(f) + (a.anual ? ' · cada año' : '') : '') + ' · ' + esc(sub) + '</small></span><b class="num">' + fmt(a.monto) + '</b><span class="acc">' + acc + '</span></div>';
    }).join('') : '<p class="vacio">Agregue lo que se le viene en el año: regalos, cumpleaños, matrícula, celular.</p>') + '</div>';
    h += S.editAnual ? formAnual() : '<button type="button" class="sec e-justify-self-start" data-anual-nuevo="1" >Agregar gasto del año</button>';
    return h + '</section>';
  }
  function formAnual() {
    var a = S.editAnual === 'nuevo' ? { nombre: '', monto: 0, fecha: '', anual: true } : (planL('anuales').filter(function (x) { return x.id === S.editAnual; })[0] || {});
    var aps = (S.cats || []).filter(function (c) { return esApartado(c) && !c.anual && !c.reembolsable; });
    return '<div class="editor"><div class="row2"><div><label class="lbl" for="anNombre">Qué es</label><input id="anNombre" type="text" maxlength="50" autocapitalize="sentences" value="' + esc(a.nombre) + '" placeholder="Ej: Regalos de Navidad"></div>' +
      '<div><label class="lbl" for="anMonto">Cuánto</label><input id="anMonto" type="text" inputmode="numeric" value="' + miles(a.monto) + '" placeholder="$ 0"></div></div>' +
      '<div class="row2"><div><label class="lbl" for="anFecha">Para cuándo</label><input id="anFecha" type="date" value="' + esc(a.fecha || '') + '"></div>' +
      '<div><label class="lbl" for="anDonde">Dónde se ahorra</label><select id="anDonde"><option value="">Gastos del año</option>' + aps.map(function (c) { return '<option value="' + esc(c.id) + '"' + (a.bolsillo === c.id ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('') + '</select></div></div>' +
      '<label class="chk e-display-flex-gap-8px-align-items-center" ><input type="checkbox" id="anAnual"' + (a.anual !== false ? ' checked' : '') + '> Se repite cada año</label>' +
      '<div class="botones"><button type="button" class="sec accent" data-anual-guardar="1">Guardar</button><button type="button" class="link" data-anual-cancelar="1">Cancelar</button></div></div>';
  }
  function itemsSus(l, donde) {
    var t0 = hoy();
    return l.length ? l.map(function (x) {
      var k = donde + '|' + x.id, de = ' data-donde="' + esc(donde) + '"';
      var acc = S.confirmSus === k ? '<span class="hint">¿Quitarla?</span><button type="button" class="link peligro" data-sus-quitar-si="' + esc(x.id) + '">Sí, quitar</button><button type="button" class="link" data-sus-no="1">No</button>' : '<button type="button" class="link" data-sus-editar="' + esc(x.id) + '"' + de + '>Editar</button><button type="button" class="link" data-sus-quitar="' + esc(x.id) + '"' + de + '>Quitar</button>';
      var promo = (x.desde && x.desde > t0 ? ' · empieza el ' + fCorta(x.desde) : '') + (x.sube && Number(x.sube.monto) && t0 < x.sube.fecha ? ' · sube a ' + fmt(x.sube.monto) + ' el ' + fCorta(x.sube.fecha) : '');
      if ((proteccion().pausarSus || []).indexOf(x.id) >= 0) promo += susPausada(x, t0) ? ' · pausada (modo protección)' : ' · se pausa en modo protección';
      return '<div class="item"><span><b>' + esc(x.nombre) + '</b><br><small>Cada ' + (Number(x.dia) || '—') + (donde === 'general' ? ' · ' + esc(medio(x.medio).nombre) : '') + promo + '</small></span><b class="num">' + fmt(precioSus(x, t0)) + '</b><span class="acc">' + acc + '</span></div>';
    }).join('') : '<p class="vacio">' + (donde === 'general' ? 'No tiene suscripciones registradas.' : 'Ninguna en esta tarjeta.') + '</p>';
  }
  function tarjetaSuscripciones() {
    var l = planL('suscripciones'), act = l.filter(function (x) { return x.activa !== false; }), t0 = hoy(), tot = sum(act, function (x) { return precioSus(x, t0); }), luego = sum(act, function (x) { return precioSus(x, '9999'); });
    var h = '<section class="card">' + cab('Suscripciones', 'suscripciones', '<span class="num">' + fmt(tot) + ' al mes</span>') +
      infoTxt('suscripciones', 'Se cobran solas el día del cobro: no las anote como gasto. Al año suman ' + fmt(luego * 12) + '.');
    h += '<div class="lista-mini">' + itemsSus(l, 'general') + '</div>';
    if (luego > tot) h += '<p class="hint">Cuando terminen las promociones: ' + fmt(luego) + ' al mes.</p>';
    h += S.editSus && S.susDonde === 'general' ? formSus(tarjetas().length ? tarjetas()[0].id : 'debito') : '<button type="button" class="sec e-justify-self-start" data-sus-nueva="general" >Agregar suscripción</button>';
    return h + '</section>';
  }
  function formSus(medioDef) {
    var x = S.editSus === 'nueva' ? { nombre: '', monto: 0, dia: '', medio: medioDef || (tarjetas().length ? tarjetas()[0].id : 'debito') } : (planL('suscripciones').filter(function (y) { return y.id === S.editSus; })[0] || {});
    return '<div class="editor"><div class="row2"><div><label class="lbl" for="suNombre">Cuál</label><input id="suNombre" type="text" maxlength="40" autocapitalize="words" value="' + esc(x.nombre) + '" placeholder="Ej: Spotify"></div>' +
      '<div><label class="lbl" for="suMonto">Cuánto al mes</label><input id="suMonto" type="text" inputmode="numeric" value="' + miles(x.monto) + '" placeholder="$ 0"></div></div>' +
      '<div class="row2"><div><label class="lbl" for="suDia">Día del cobro</label><input id="suDia" type="text" inputmode="numeric" maxlength="2" value="' + esc(x.dia || '') + '" placeholder="Ej: 12"></div>' +
      '<div><label class="lbl" for="suMedio">Con qué</label><select id="suMedio">' + MEDIOS.map(function (m) { return '<option value="' + m.id + '"' + (x.medio === m.id ? ' selected' : '') + '>' + esc(m.nombre) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="row2"><div><label class="lbl" for="suSube">Después sube a (opcional)</label><input id="suSube" type="text" inputmode="numeric" value="' + (x.sube ? miles(x.sube.monto) : '') + '" placeholder="$ 0"></div>' +
      '<div><label class="lbl" for="suSubeF">Sube desde</label><input id="suSubeF" type="date" value="' + esc(x.sube ? x.sube.fecha : '') + '"></div></div>' +
      '<div><label class="lbl" for="suDesde">Primer cobro que cuenta la app</label><input id="suDesde" type="date" value="' + esc(x.desde || hoy()) + '">' +
      '<span class="hint">La app la suma sola desde esta fecha. Si el cobro de este mes ya lo anotó como compra, ponga la fecha del próximo.</span></div>' +
      '<div class="botones"><button type="button" class="sec accent" data-sus-guardar="1">Guardar</button><button type="button" class="link" data-sus-cancelar="1">Cancelar</button></div></div>';
  }
  /* Revisión del extracto: el día después del corte de cada tarjeta. */
  function corteDe(d) { return d && d.tarjeta && diaCorte(d) ? ultimoCorteDe(d) : null; }
  function extractoPendiente(d) {
    var uc = corteDe(d); if (!uc || hoy() <= uc) return null;
    if ((d.revisado || '') >= uc || (d.fechaBase || '') >= uc) return null;
    return uc;
  }
  function editorExtracto(d) {
    var id = esc(d.id), s = saldoDeuda(d), uc = corteDe(d);
    return '<div class="editor e-margin-top-2px" ><p class="e-margin-0"><b>Revisión del extracto</b> · corte del ' + fCorta(uc) + '</p>' +
      '<div><label class="lbl" for="rx-s-' + id + '">¿Cuánto debe hoy según la app del banco?</label><input id="rx-s-' + id + '" type="text" inputmode="numeric" value="' + miles(s) + '"><p class="hint e-margin-4px-0-0" >La app calcula ' + fmt(s) + '. Si el banco dice otra cosa, escriba lo del banco.</p></div>' +
      '<div class="row2"><div><label class="lbl" for="rx-p-' + id + '">Lo que va a pagar de este extracto</label><input id="rx-p-' + id + '" type="text" inputmode="numeric" value="' + miles(d.cuota) + '"></div>' +
      '<div><label class="lbl" for="rx-f-' + id + '">Fecha límite</label><input id="rx-f-' + id + '" type="date" value="' + esc(uc ? pagoDeCorte(d, uc) : '') + '"></div></div>' +
      '<div class="row2"><div><label class="lbl" for="rx-i-' + id + '">Intereses de este extracto</label><input id="rx-i-' + id + '" type="text" inputmode="numeric" placeholder="$ 0"></div>' +
      '<div><label class="lbl" for="rx-m-' + id + '">Cuota de manejo</label><input id="rx-m-' + id + '" type="text" inputmode="numeric" value="' + miles(d.manejo) + '" placeholder="$ 0"></div></div>' +
      '<p class="hint e-margin-0" >Si el extracto trae pago total y pago mínimo, anote el que va a pagar. Los intereses y la cuota de manejo salen en el detalle del extracto.</p>' +
      '<div class="botones"><button type="button" class="sec accent" data-extracto-guardar="' + id + '">Guardar</button><button type="button" class="link" data-extracto-cancelar="1">Cancelar</button></div></div>';
  }


