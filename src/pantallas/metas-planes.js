  /* ===================== 16.2 · Metas: Ahorro, Deudas y Mis planes en la línea de vidrio ===================== */

  /* ---------- Otras deudas: fichas de vidrio con el color de quién es la deuda ---------- */
  function natDeDeuda(d) { return ahActivas().filter(function (c) { return c.tipo === 'natillera' && c.deuda === d.id; })[0] || null; }
  function fichaOtraDeuda(d) {
    var orig = filaOtraDeuda(d), i0 = orig.indexOf('</button>'), resto = i0 >= 0 ? orig.slice(i0 + 9, orig.lastIndexOf('</div>')) : '';
    var s = saldoDeuda(d), tp = tipoDeuda(d), nota = String(d.nota || ''), nat = natDeDeuda(d) || (/natillera/i.test(d.nombre + ' ' + nota) ? {} : null);
    var tono = s <= 0 ? 'verde' : (/icetex|estudi|universi/i.test(d.nombre || '') ? 'azul' : (nat ? 'vino' : 'gris'));
    var cu = nota.match(/(\d+)\s*de\s*(\d+)\s*cuotas/i), est;
    if (s <= 0) est = '<span class="ah-est ok">✓ Pagada' + (/paz y salvo/i.test(nota) ? ' · pida el paz y salvo' : '') + '</span>';
    else if (/mora/i.test(nota)) est = '<span class="ah-est mal">● En mora' + (/alivio/i.test(nota) ? ' · pregunte por el alivio' : '') + '</span>';
    else if (nat) est = '<span class="ah-est cru">Se cruza en la entrega' + (nat.entrega ? ' · ' + fCorta(nat.entrega) : '') + '</span>';
    else est = Number(d.cuota) ? '<span class="ah-est">Cuota ' + fmt(d.cuota) + (Number(d.diaPago) ? ' · día ' + d.diaPago : '') + '</span>' : '';
    var ab = S.verDeuda === d.id || !!panelDeuda(d);
    var h = '<section class="ah-v ah-deu ah-' + tono + '" id="deuda-' + esc(d.id) + '"><button type="button" class="ah-deu-cab" data-deuda-ver="' + esc(d.id) + '" aria-expanded="' + ab + '">' +
      '<span class="ah-top2"><span class="ah-nm">' + esc(tp.txt) + '<b>' + esc(d.nombre) + '</b></span><span class="ah-ic">' + svg(tp.ico, 22) + '</span></span>' +
      '<span class="ah-k">' + (s > 0 ? 'Debe' : 'Debía') + '</span><span class="ah-big2 num">' + fmt(Math.max(0, s)) + '</span>';
    if (cu && s > 0) { var van = Number(cu[1]), de = Number(cu[2]); h += '<span class="ah-ln"><i style="width:' + Math.round(van / de * 100) + '%"></i></span><span class="ah-lt"><span>' + van + ' de ' + de + ' cuotas pagadas</span><span>' + (Number(d.cuota) ? 'cuota ' + fmt(d.cuota) : '') + '</span></span>'; }
    h += est + '</button>' + (ab ? '<div class="ah-deu-cuerpo">' + resto + '</div>' : '') + '</section>';
    return h;
  }

  /* ---------- Mis planes ---------- */
  var MOTO_SVG = '<svg width="44" height="28" viewBox="0 0 64 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.4"><circle cx="13" cy="29" r="8.2"/><circle cx="51" cy="29" r="8.2"/></g><g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M13 29L27 26"/><path d="M51 29L45.5 12"/><path d="M41 8.5l6 1.2"/></g><g fill="currentColor"><circle cx="13" cy="29" r="2"/><circle cx="51" cy="29" r="2"/><path d="M23 19c2-5.5 11-7.5 19-4.5l2.2 3.8-21 2.4z"/><path d="M9 17.5l16.5-.8.4 3.4-15.6 1.2c-1.3.1-2.2-1.8-1.3-3.8z"/><rect x="24" y="20.5" width="14" height="8.5" rx="2.2"/><rect x="33" y="25" width="10" height="5.6" rx="2.2"/><circle cx="47.6" cy="15.2" r="3.2"/></g></svg>';
  var ICO_PLAN = { moto: MOTO_SVG, viaje: '✈️', casa: '🏠', estudio: '🎓', carro: '🚗', meta: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2.5 4L16 12H5"/></svg>' };
  function icoPlan(pl) { var k = pl.icono || (/moto|nmax|bmw/i.test(pl.nombre || '') ? 'moto' : 'meta'); return ICO_PLAN[k] || ICO_PLAN.meta; }
  function antesDelPlan(pl) {
    var pasos = escalera(), out = [];
    for (var i = 0; i < pasos.length; i++) { var p = pasos[i]; if (p.id === 'plan:' + pl.id || (p.dest === 'caj:' + pl.cajita && pl.cajita) || p.nombre === pl.nombre) break; if (!p.listo) out.push(p); }
    return out;
  }
  function calificar(aporte) {
    var q = Math.max(0, totalesPlan(mesDe(hoy())).queda - totalesPlan(mesDe(hoy())).bols);
    if (!q) return null; var r = aporte / q;
    return r <= 0.5 ? 0 : (r <= 0.8 ? 1 : (r <= 1 ? 2 : 3));
  }
  function fichaPlan(pl) {
    var a = avancePlan(pl), id = esc(pl.id), antes = antesDelPlan(pl), ap = Number(pl.aporte) || Math.max(100000, Math.round(a.falta / 36 / 100000) * 100000);
    var deu = antes.filter(function (p) { return p.dest.indexOf('deuda:') === 0; }).map(function (p) { var d = deudaPorId(p.dest.slice(6)) || {}, n = (d.alias && !d.tarjeta ? d.alias : p.nombre).replace(/^Tarjeta\s+/i, '').replace(/\s+Bancolombia$/i, ''); if (d.tarjeta) return 'la ' + n.replace(/\s+Gold$/i, ''); if (/^(pr[eé]stamo|deuda|cuota)/i.test(n)) return n.charAt(0).toLowerCase() + n.slice(1); return 'el ' + n; });
    var empieza = antes.length ? (deu.length ? 'Empieza cuando pague ' + deu.join(deu.length > 2 ? ', ' : ' y ').replace(/, ([^,]*)$/, ' y $1') : 'Empieza cuando llene el fondo') : 'Ya es su prioridad';
    var meses = ap > 0 ? Math.ceil(a.falta / ap) : 0, cal = calificar(ap), maxA = Math.max(ap, Math.round(Math.max(a.falta / 6, 3000000) / 100000) * 100000);
    var h = '<section class="ah-v ah-oro" id="plan-' + id + '"><div class="ah-top2"><div class="e-min-width-0"><p class="ah-nm">Plan<b>' + esc(pl.nombre) + '</b></p><span class="ah-est esp">' + (antes.length ? '⏳ ' : '★ ') + esc(empieza) + '</span></div><span class="ah-foto">' + icoPlan(pl) + '</span></div>' +
      '<p class="ah-big2 num">' + fmt(a.ahorrado) + ' <small>de ' + fmt(a.necesita) + '</small></p><div class="ah-ln"><i style="width:' + a.pct + '%"></i></div>' +
      '<p class="ah-lt1">Cuesta ' + fmt(a.total) + (a.abono ? ' · ' + esc(pl.abonoTexto ? 'la ' + pl.abonoTexto.replace(/^la\s+/i, '') + ' aporta ' : 'ya tiene ') + fmt(a.abono) : '') + (a.conCaj ? ' · se ahorra en ' + esc(nombreCaj(a.dest)) : '') + '</p>';
    if (a.falta > 0 && !S.abiertos['sim-' + pl.id]) h += '<button type="button" class="ah-sim-btn" data-abre-toggle="sim-' + id + '" aria-expanded="false"><span>¿Cuánto aportar al mes?</span><small>' + (meses ? meses + ' meses con ' + fmt(ap) + ' ›' : '›') + '</small></button>';
    else if (a.falta > 0) {
      h += '<div class="ah-sim"><div class="t"><span>Si le aporta al mes</span><b class="num" id="simV-' + id + '">' + fmt(ap) + '</b></div>' +
        '<input type="range" class="ah-range" min="100000" max="' + maxA + '" step="100000" value="' + ap + '" data-plan-aporte="' + id + '" aria-label="Aporte al mes">' +
        '<p class="res" id="simR-' + id + '">La tendría en <b>' + meses + ' ' + (meses === 1 ? 'mes' : 'meses') + '</b>' + (antes.length ? ' desde que empiece' : '') + '</p>' +
        (cal != null ? '<div class="ah-cal" id="simC-' + id + '">' + ['Cómoda', 'Manejable', 'Apretada', 'No alcanza'].map(function (x, i) { return '<span' + (i === cal ? ' class="on"' : '') + '>' + x + '</span>'; }).join('') + '</div>' : '') +
        (pl.fecha ? '<p class="ah-lt1">Para ' + esc(mesLabel(pl.fecha)) + ' necesitaría ' + fmt(a.falta / Math.max(1, mesesHasta(pl.fecha))) + ' al mes desde hoy.</p>' : '') + '</div>';
    } else h += '<p class="ah-nota">¡Plan completo!</p>';
    h += '<div class="ah-acs dos"><button type="button" class="ah-ac" data-plan-hoja="' + id + '"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></i>Editar</button>' + botonCirc('mas', 'Más', 'data-ah-mas="plan-' + id + '"', false, S.ahMas === 'plan-' + pl.id) + '</div>';
    if (S.ahMas === 'plan-' + pl.id) h += '<div class="ah-menu"><button type="button" data-plan-quitar="' + id + '">Quitar el plan</button></div>';
    h += '</section>';
    if (S.confirmPlan === pl.id) h += '<div class="confirma-quitar"><span>¿Quitar el plan <b>' + esc(pl.nombre) + '</b>? La plata de su Cajita no se toca.</span><div class="botones"><button type="button" class="sec peligro" data-plan-quitar-si="' + id + '">Sí, quitarlo</button><button type="button" class="sec" data-plan-cancelar="1">No</button></div></div>';
    return h;
  }
  function mesesHasta(m) { var n = 0, x = mesDe(hoy()); while (x < m && n < 240) { n++; x = addMes(x, 1); } return n; }
  function caminoHTML() {
    var r = reparto(), t = hoy(), pasos = escalera(), prot = proteccionActiva(), actual = (prot || t < r.fase2) ? 'colchon' : ((pasos.filter(function (x) { return !x.listo; })[0] || {}).id);
    var h = '<p class="ah-tt">El camino</p><p class="ah-sub">El orden de su plata extra: primero el fondo, después las deudas de interés más alto.</p><section class="ah-v ah-gl"><div class="ah-cam">';
    pasos.forEach(function (p, i) {
      var d = p.dest.indexOf('deuda:') === 0 ? deudaPorId(p.dest.slice(6)) : null, pct = null, det = p.detalle, val = '';
      if (p.id === 'colchon') { pct = Math.min(100, Math.round(saldoCajita() / Math.max(1, metaColchon()) * 100)); val = pct + ' %'; det = (p.id === actual ? 'Ahora · ' : '') + det; }
      else if (d) { val = p.listo ? 'Pagada' : fmt(saldoDeuda(d)); det = d.tasa ? pctTxt(tasaDe(d)) + ' % mes' + (i === 1 ? ' · la más cara, va primero' : '') : (/mora/i.test(d.nota || '') ? 'En mora · tasa sin anotar' : 'Tasa sin anotar'); }
      else { var pl = planesL().filter(function (x) { return 'plan:' + x.id === p.id || x.nombre === p.nombre; })[0]; if (pl) { var a = avancePlan(pl); val = fmt(a.necesita); det = a.conCaj ? 'Se ahorra en ' + nombreCaj(a.dest) : 'Con una Cajita aparte, para no mezclarla con el fondo'; } }
      h += '<div class="ah-paso2' + (p.listo ? ' hecho' : (p.id === actual ? ' on' : '')) + '"><span class="p">' + (p.listo ? '✓' : i + 1) + '</span><div><div class="h"><b>' + esc(p.nombre.replace(/^Colchón/, "Fondo")) + '</b><span class="num">' + esc(val) + '</span></div><small>' + esc(det) + '</small>' +
        (pct != null ? '<div class="ah-ln"><i style="width:' + pct + '%"></i></div>' : '') + '</div></div>';
    });
    return h + '</div></section>';
  }
  function fechasHTML() {
    var t = hoy(), todas = ((S.plan && S.plan.fechas) || []).slice(), meses = {};
    todas.forEach(function (f) { if (f.fecha >= addDias(t, -45)) meses[mesDe(f.fecha)] = 1; });
    meses[mesDe(t)] = 1;
    var lm = Object.keys(meses).sort().slice(0, 5), sel = S.fechaMes && meses[S.fechaMes] ? S.fechaMes : (lm.filter(function (m) { return m >= mesDe(t); })[0] || lm[0]);
    var deMes = todas.map(function (f, i) { return { f: f, i: i }; }).filter(function (x) { return mesDe(x.f.fecha) === sel; }).sort(function (a, b) { return a.f.fecha < b.f.fecha ? -1 : 1; });
    var color = function (f) { return f.hecho ? '#7DF2C8' : (f.fecha < t ? 'rgba(200,200,220,.55)' : (/llega|entra|pago de|comisi|primer pago/i.test(f.texto) ? '#F5C84C' : '#6FA8FF')); };
    var porDia = {}; deMes.forEach(function (x) { porDia[Number(x.f.fecha.slice(8))] = color(x.f); });
    var p1 = parseF(sel + '-01').getDay(), off = (p1 + 6) % 7, cel = '';
    for (var i = 0; i < off; i++) cel += '<span></span>';
    for (var d = 1; d <= diasMes(sel); d++) { var f = sel + '-' + pad(d); cel += '<span' + (f === t ? ' class="hoy"' : '') + '>' + d + (porDia[d] ? '<i style="background:' + porDia[d] + '"></i>' : '') + '</span>'; }
    var h = '<p class="ah-tt">Fechas de su plan</p><section class="ah-v ah-gl"><div class="ah-mes">' + lm.map(function (m) { return '<button type="button" data-fecha-mes="' + m + '" aria-pressed="' + (m === sel) + '">' + esc(mesLabel(m).slice(0, 3).toLowerCase()) + '</button>'; }).join('') + '</div>' +
      '<div class="ah-calg">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<span class="dn">' + x + '</span>'; }).join('') + cel + '</div>' +
      '<div class="ah-ley2"><span><i class="e-background-7df2c8"></i>Hecho</span><span><i class="e-background-6fa8ff"></i>Viene</span><span><i class="e-background-rgba-200-200-220-p55"></i>Ya pasó</span><span><i class="e-background-f5c84c"></i>Entra plata</span></div></section>';
    h += '<section class="ah-v ah-gl e-padding-top-4px" >' + (deMes.length ? deMes.map(function (x) {
      var k = x.f.fecha + '|' + x.f.texto, dd = parseF(x.f.fecha), c = color(x.f);
      var conf = S.confirmFecha === k ? '<div class="ah-conf"><button type="button" class="link peligro" data-fecha-quitar-si="' + esc(k) + '">Sí, quitar</button><button type="button" class="link" data-fecha-no="1">No</button></div>' : '';
      return '<div class="ah-ev"><span class="f">' + dd.getDate() + '<small>' + ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][dd.getDay()] + '</small></span><span class="tx">' + esc(x.f.texto) + (S.ahMas === 'f-' + k ? '<span class="ah-mini"><button type="button" data-fecha-quitar="' + esc(k) + '">Quitar</button></span>' : '') + conf + '</span>' +
        '<button type="button" class="st" style="--c:' + c + '" data-fecha-hecho="' + x.i + '" aria-label="' + (x.f.hecho ? 'Marcar como pendiente' : 'Marcar como hecha') + '">' + (x.f.hecho ? '✓' : '') + '</button><button type="button" class="ah-tres" data-ah-mas="f-' + esc(k) + '" aria-label="Más">⋯</button></div>';
    }).join('') : '<p class="ah-nota">No hay fechas en ' + esc(mesLabel(sel)) + '.</p>');
    h += S.nuevaFecha ? '<div class="editor"><div class="row2"><div><label class="lbl" for="nfFecha">Fecha</label><input id="nfFecha" type="date" value="' + esc(t) + '"></div><div><label class="lbl" for="nfTexto">Qué pasa</label><input id="nfTexto" type="text" maxlength="90" autocapitalize="sentences"></div></div>' +
      '<div class="botones"><button type="button" class="sec accent" data-fecha-guardar="1">Guardar</button><button type="button" class="link" data-fecha-cancelar="1">Cancelar</button></div></div>'
      : '<button type="button" class="ah-btn" data-fecha-nueva="1">Agregar fecha</button>';
    return h + '</section>';
  }
  function vistaPlanes() {
    var l = planesL(), h = l.map(fichaPlan).join('');
    h += (l.length ? '' : '<p class="vacio">Agregue lo que quiere lograr: la moto, un viaje, un curso.</p>') + '<button type="button" class="agregar" data-plan-hoja="nuevo">' + svg('mas', 18) + 'Nuevo plan</button>';
    return h + caminoHTML() + fechasHTML();
  }
  /* Editar un plan en 5 pasos, en hoja. */
  function hojaPlan(id) {
    var P = S.plE || (S.plE = clone(id === 'nuevo' ? { id: 'nuevo' } : (planesL().filter(function (x) { return x.id === id; })[0] || {}))), cjs = ahActivas().filter(function (c) { return tipoAh(c) === 'cajita'; });
    var modo = P.modo || (P.fecha && !P.aporte ? 'fecha' : 'aporte'), a = avancePlan(Object.assign({ monto: 0 }, P)), falta = Math.max(0, (Number(P.monto) || 0) - (Number(P.abono) || 0) - a.ahorrado);
    var res = modo === 'fecha' ? (P.fecha ? 'Para ' + mesLabel(P.fecha) + ' necesita ' + fmt(falta / Math.max(1, mesesHasta(P.fecha))) + ' al mes desde hoy.' : 'Elija el mes.') : (Number(P.aporte) ? 'La tendría ' + Math.ceil(falta / Number(P.aporte)) + ' meses después de empezar.' : 'Escriba cuánto pondría al mes.');
    var h = '<div class="asa"></div><div class="h1">' + (id === 'nuevo' ? 'Plan nuevo' : 'Editar plan') + '<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<div class="ah-paso"><span class="nu">1</span><div><b>Qué es</b><input id="peNombre" type="text" maxlength="40" autocapitalize="sentences" value="' + esc(P.nombre || '') + '" placeholder="Ej: Moto, viaje, curso">' +
      '<div class="ah-fotos">' + ['moto', 'viaje', 'casa', 'estudio', 'carro', 'meta'].map(function (k) { return '<button type="button" data-pe-ico="' + k + '" aria-pressed="' + ((P.icono || (/moto|nmax|bmw/i.test(P.nombre || '') ? 'moto' : 'meta')) === k) + '">' + ICO_PLAN[k].replace('width="44" height="28"', 'width="34" height="22"') + '</button>'; }).join('') + '</div></div></div>' +
      '<div class="ah-paso"><span class="nu">2</span><div><b>Cuánto cuesta</b><div class="row2"><div><label class="lbl" for="peMonto">Precio</label><input id="peMonto" type="text" inputmode="numeric" value="' + miles(P.monto) + '" placeholder="$ 0"></div>' +
      '<div><label class="lbl" for="peAbono">Ya pone</label><input id="peAbono" type="text" inputmode="numeric" value="' + miles(P.abono) + '" placeholder="$ 0"></div></div>' +
      '<label class="lbl" for="peAbonoTxt">De qué (opcional)</label><input id="peAbonoTxt" type="text" maxlength="30" value="' + esc(P.abonoTexto || '') + '" placeholder="Ej: la Nmax"><small>Le faltan ' + fmt(falta) + '</small></div></div>' +
      '<div class="ah-paso"><span class="nu">3</span><div><b>Cómo lo va a lograr</b><div class="ah-seg"><button type="button" data-pe-modo="aporte" aria-pressed="' + (modo === 'aporte') + '">Aporte fijo al mes</button><button type="button" data-pe-modo="fecha" aria-pressed="' + (modo === 'fecha') + '">Para una fecha</button></div>' +
      (modo === 'aporte' ? '<label class="lbl" for="peAporte">Aporte al mes</label><input id="peAporte" type="text" inputmode="numeric" value="' + miles(P.aporte) + '" placeholder="$ 0">' : '<label class="lbl" for="peFecha">Para cuándo</label><select id="peFecha"><option value="">Elija el mes</option>' + opcMeses(P.fecha, 1, 48) + '</select>') +
      '<p class="ah-res1">' + esc(res) + '</p></div></div>' +
      '<div class="ah-paso"><span class="nu">4</span><div><b>Dónde se ahorra</b><div class="ah-chips iz">' + (P.cajita === '__nueva' || !cjs.length ? '' : '') +
      cjs.map(function (c) { return '<button type="button" data-pe-caj="' + esc(c.id) + '" aria-pressed="' + (P.cajita === c.id) + '">' + esc(c.nombre) + '</button>'; }).join('') +
      '<button type="button" data-pe-caj="__nueva" aria-pressed="' + (P.cajita === '__nueva') + '">＋ Crear Cajita "' + esc((P.nombre || 'Plan').split(' ')[0]) + '"</button></div><small>Se crea aquí mismo. No se recomienda mezclarla con el fondo.</small></div></div>' +
      '<div class="ah-paso"><span class="nu">5</span><div><b>Su lugar en el camino</b><small>Va después del fondo y de las deudas: empieza a llenarse cuando terminen.</small></div></div>' +
      '<button type="button" class="primary e-width-100pct-margin-top-14px" data-pe-guardar="1" >Guardar</button>';
    return h;
  }
  function leerPE() {
    var P = S.plE || (S.plE = {}); var g = function (id) { var e = $(id); return e ? e.value : null; };
    var v; if ((v = g('peNombre')) != null) P.nombre = v; if ((v = g('peMonto')) != null) P.monto = num(v); if ((v = g('peAbono')) != null) P.abono = num(v);
    if ((v = g('peAbonoTxt')) != null) P.abonoTexto = v; if ((v = g('peAporte')) != null) P.aporte = num(v); if ((v = g('peFecha')) != null) P.fecha = v;
    return P;
  }
  function hojaExtra2(h) {
    if (h.indexOf('plan:') === 0) return hojaPlan(h.slice(5));
    if (h === 'ayuda') return hojaAyuda();
    if (h === 'cajhist') return hojaHistCaj();
    return '';
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if (t.closest('[data-caj-hist]')) { S.hoja = 'cajhist'; renderHoja(); return; }
    if ((b = t.closest('[data-plan-hoja]'))) { S.plE = null; S.ahMas = null; S.hoja = 'plan:' + b.getAttribute('data-plan-hoja'); renderHoja(); return; }
    if ((b = t.closest('[data-pe-ico]'))) { leerPE().icono = b.getAttribute('data-pe-ico'); renderHoja(); return; }
    if ((b = t.closest('[data-pe-modo]'))) { leerPE().modo = b.getAttribute('data-pe-modo'); renderHoja(); return; }
    if ((b = t.closest('[data-pe-caj]'))) { leerPE().cajita = b.getAttribute('data-pe-caj'); renderHoja(); return; }
    if (t.closest('[data-pe-guardar]')) { guardarPE(); return; }
    if ((b = t.closest('[data-fecha-mes]'))) { S.fechaMes = b.getAttribute('data-fecha-mes'); render(); return; }
    if ((b = t.closest('[data-fecha-hecho]'))) { var ix = Number(b.getAttribute('data-fecha-hecho')); planCon(function (pl) { var f = (pl.fechas || [])[ix]; if (f) { if (f.hecho) delete f.hecho; else f.hecho = true; } }); return; }
  });
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    var id = el.getAttribute('data-plan-aporte'); if (id) {
      var pl = planesL().filter(function (x) { return esc(x.id) === id; })[0]; if (!pl) return;
      var a = avancePlan(pl), v = Number(el.value) || 0, n = v ? Math.ceil(a.falta / v) : 0, c = calificar(v);
      var sv = $('simV-' + id), sr = $('simR-' + id), sc = $('simC-' + id);
      if (sv) sv.textContent = fmt(v); if (sr) sr.innerHTML = 'La tendría en <b>' + n + ' ' + (n === 1 ? 'mes' : 'meses') + '</b>' + (antesDelPlan(pl).length ? ' desde que empiece' : '');
      if (sc && c != null) sc.querySelectorAll('span').forEach(function (s, i) { s.className = i === c ? 'on' : ''; });
    }
    if (el.id === 'peAporte' || el.id === 'peMonto' || el.id === 'peAbono') { clearTimeout(S.peT); S.peT = setTimeout(function () { var pos = el.selectionStart, idd = el.id; leerPE(); renderHoja(); var e2 = $(idd); if (e2) { e2.focus(); try { e2.setSelectionRange(pos, pos); } catch (x) { } } }, 600); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    var id = el.getAttribute('data-plan-aporte'); if (id) { var v = Number(el.value) || 0; planCon(function (pl) { (pl.planes || []).forEach(function (x) { if (esc(x.id) === id) x.aporte = v; }); }); }
    if (el.id === 'peFecha') { leerPE(); renderHoja(); }
  });
  function guardarPE() {
    var P = leerPE(), nombre = String(P.nombre || '').trim();
    if (!nombre) { toast('Escriba qué plan es.'); return; }
    if (!(P.monto > 0)) { toast('Escriba cuánto cuesta.'); return; }
    var lista = clone(planesL()), nuevo = P.id === 'nuevo', x = nuevo ? { id: slug(nombre) } : (lista.filter(function (y) { return y.id === P.id; })[0] || { id: P.id }), nuevaCaj = null;
    x.nombre = nombre; x.monto = P.monto; x.abono = Math.min(P.abono || 0, P.monto);
    if (String(P.abonoTexto || '').trim()) x.abonoTexto = String(P.abonoTexto).trim(); else delete x.abonoTexto;
    if (P.icono) x.icono = P.icono;
    if ((P.modo || 'aporte') === 'aporte') { if (P.aporte) x.aporte = P.aporte; } else { if (P.fecha) x.fecha = P.fecha; else delete x.fecha; }
    if (P.cajita === '__nueva') { nuevaCaj = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nombre: nombre.split(' ')[0], tipo: 'cajita', saldoBase: 0, fechaBase: hoy(), baseCreado: ahoraISO(), tasa: tasaCajita(), meta: Math.max(0, P.monto - (P.abono || 0)) }; x.cajita = nuevaCaj.id; }
    else if (P.cajita) x.cajita = P.cajita;
    if (nuevo) lista.push(x); else lista = lista.map(function (y) { return y.id === x.id ? x : y; });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    S.hoja = null; S.plE = null; renderHoja();
    planCon(function (pl) { pl.planes = lista; if (nuevaCaj) pl.cajitas = (pl.cajitas || []).concat([nuevaCaj]); if (pl.cajita) delete pl.cajita.moto; });
    toast('Plan guardado');
  }
  /* v17.1 · Historial de la Cajita: un mes por fila, plegado (solo el mes actual abierto). La ficha no crece. */
  function hojaHistCaj() {
    var por = {}; movsCajDet('cajita').forEach(function (x) { var k = mesDe(x.f); (por[k] = por[k] || []).push(x); });
    var meses = Object.keys(por).sort().reverse();
    return '<div class="asa"></div><div class="h1">Historial · ' + esc(nombreAhorro()) + '<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      (meses.length ? meses.map(function (k, ix) {
        var l = por[k], neto = sum(l, function (x) { return x.v; });
        return '<details class="hj-mes"' + (ix === 0 ? ' open' : '') + '><summary><span>' + esc(mesLabel(k)) + '<small>' + l.length + (l.length === 1 ? ' movimiento' : ' movimientos') + '</small></span><b class="num' + (neto >= 0 ? ' up' : '') + '">' + (neto >= 0 ? '+ ' : '− ') + fmt(Math.abs(neto)) + '</b></summary>' + l.map(filaMovAh).join('') + '</details>';
      }).join('') : '<p class="ah-nota">Todavía no hay movimientos.</p>');
  }
  function hojaAyuda() {
    var sec = [['Hoy', 'Cuánto le queda para el día a día hasta el próximo pago. Anote cada gasto con el botón +.'], ['Plata', 'Dónde está su plata y qué debe: cuentas, tarjetas, deudas, lo que presta y lo que mueve entre cuentas.'],
      ['Pago', 'El ritual del 15 y del 30: marque cada pago fijo y lo que va a la Cajita cuando entre la plata.'], ['Metas', 'Hacia dónde va: su fondo, sus planes y cuándo queda libre de deudas. Toque la cajita para ver lo ganado y los movimientos.'],
      ['Mes', 'Cómo le fue en el mes, con sus gráficos.'], ['Cuadre', 'Una vez por semana, compare lo que dice la app con lo que dice el banco; la app ajusta las diferencias pequeñas.'], ['El ojo', 'Oculta todas las cifras con un toque, para cuando alguien mira la pantalla.']];
    return '<div class="asa"></div><div class="h1">Primeros pasos<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      sec.map(function (x) { return '<div class="ah-ayu"><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('');
  }
