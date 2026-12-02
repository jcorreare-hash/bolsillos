  /* ===================== v16 · Metas › Deudas: las tarjetas como plásticos =====================
     Dos tarjetas completas, una debajo de otra, con sus colores reales. Al tocarla gira: al frente el disponible y si está
     al día; atrás el nombre oficial, lo que debe, el cupo y el próximo pago. Debajo, sus botones. */
  var COLORES_TC = { oro: 'Dorada', morada: 'Morada', negra: 'Negra', azul: 'Azul', verde: 'Verde' };
  function colorTC(d) { return COLORES_TC[d.color] ? d.color : claseTC(d); }
  function estadoTC(d, s, pp) {
    if (s <= 0) return { cls: 'ok', txt: '✓ Sin deuda' };
    if (!pp) return { cls: 'ok', txt: '' };
    if (pp.e.k === 0 && pp.falta > 0) {
      if (pp.vencido) return { cls: 'mal', txt: 'Venció el ' + fCorta(pp.e.pago) };
      var dl = diasEntre(hoy(), pp.e.pago);
      return { cls: dl <= 3 ? 'mal' : 'aviso', txt: 'Pague ' + (dl === 0 ? 'hoy' : dl === 1 ? 'mañana' : 'antes del ' + fCorta(pp.e.pago)) };
    }
    return { cls: 'ok', txt: '✓ Al día' };
  }
  function tarjetaDeuda(d) {
    var id = esc(d.id), est = estadoDeuda(d), s = est.saldo, cupo = Number(d.cupo) || 0, pn = panelDeuda(d), pp = diaCorte(d) ? proximoPago(d) : null;
    var col = colorTC(d), girada = !!(S.tcAtras && S.tcAtras[d.id]), ext = extractoPendiente(d), e = estadoTC(d, s, pp), tasa = tasaDe(d), manejo = Number(d.manejo) || 0;
    var ent = d.entidad || '', nom = d.alias || d.nombre, disp = Math.max(0, cupo - s);
    var fr = '<span class="tc-cara tc-fr"><span class="r"><span class="nm">' + (ent ? '<small>' + esc(ent) + '</small>' : '') + esc(nom) + '</span><span class="chipc" aria-hidden="true"></span></span>' +
      '<span class="mid"><span class="kk">' + (cupo ? 'Disponible' : 'Debe') + '</span><span class="vv">' + fmt(cupo ? disp : s) + '</span></span>' +
      '<span class="pie3">' + (e.txt ? '<span class="okc ' + e.cls + '">' + esc(e.txt) + '</span>' : '<span></span>') + '<span class="gira">' + svg('refrescar', 14) + 'Ver más</span></span></span>';
    /* v16: el reverso muestra lo mismo en todas las tarjetas: nombre oficial, debe y cupo con su barra, próximo pago,
       fechas de corte y de pago, tasa y cuota de manejo. */
    var prox = '<span class="dd2"><span>Próximo pago</span><span>' + (pp ? (pp.falta < pp.v ? 'Faltan ' : (montoExtracto(d, pp.e).real ? '' : '≈ ')) + '<b>' + fmt(pp.falta) + '</b>' : '<b>—</b>') + '</span></span>';
    var tasaTxt = tasa ? 'Tasa <b>' + pctTxt(tasa) + ' % mes</b>' + (d.pagaTotal ? ' · 0 % a una cuota' : '') : 'Tasa <b>sin anotar</b>';
    var dorso = '<span class="tc-cara tc-dorso"><span class="banda"></span><span class="dorso">' + '<span class="of">' + esc(d.oficial || nombreTC(d)) + '</span>' +
      '<span class="dd2"><span>Debe <b>' + fmt(s) + '</b></span>' + (cupo ? '<span>Cupo <b>' + fmt(cupo) + '</b></span>' : '<span>Cupo <b>—</b></span>') + '</span>' +
      (cupo ? '<span class="br"><i style="flex:' + Math.max(1, Math.round(s)) + ';background:#FF6B5B"></i><i style="flex:' + Math.max(1, Math.round(disp)) + ';background:#3DDC97"></i></span>' : '') +
      '<span class="linea"></span>' + prox +
      '<span class="tcmini"><span>Corte <b>' + (pp ? fCorta(pp.e.corte) : 'día ' + (d.corte || '—')) + '</b></span><span>Pago <b>' + (pp ? fCorta(pp.e.pago) : 'día ' + (d.diaPago || '—')) + '</b></span><span class="gira">' + svg('refrescar', 13) + 'Volver</span></span>' +
      '<span class="tcmini"><span>' + tasaTxt + '</span><span>Manejo <b>' + fmt(manejo) + '</b></span></span></span></span>';
    var h = '<section class="tc-wrap" id="deuda-' + id + '">' +
      '<button type="button" class="tc tc-' + col + (girada ? ' girada' : '') + '" data-tc-girar="' + id + '" aria-pressed="' + girada + '" aria-label="' + esc(nombreTC(d)) + ': ' + (girada ? 'toque para volver' : 'toque para ver más') + '"><span class="tc-in">' + fr + dorso + '</span></button>' +
      '<div class="tc-accw"><div class="tc-acc">' + [['check', 'Pagar', 'data-deuda-pagar', pn === 'pagar'], ['factura', 'Extracto', 'data-extracto', pn === 'extracto', !!ext], ['historial', 'Pagos', 'data-deuda-pagos', pn === 'pagos'], ['puntos', '', 'data-deuda-mas', pn === 'mas' || pn === 'editar' || pn === 'quitar']]
        .map(function (a) { return '<button type="button" ' + a[2] + '="' + id + '" aria-pressed="' + !!a[3] + '"' + (a[1] ? '' : ' aria-label="Más opciones"') + '>' + (a[1] ? esc(a[1]) : svg('puntos', 20)) + (a[4] ? '<i class="punto" aria-label="pendiente"></i>' : '') + '</button>'; }).join('') + '</div>' + (pn === 'mas' && !S.masVista ? panelMas(d, est).replace('class="menu-mas"', 'class="menu-mas flota"') : '') + '</div>';
    if (pp && s > 0) h += '<button type="button" class="tc-prox" data-tc-ver="' + id + '"><span class="t"><small>' + (tieneCuotas(d) ? 'Próximo pago · con sus compras a cuotas' : 'Próximo extracto') + '</small><b>' + (montoExtracto(d, pp.e).real ? '' : '≈ ') + fmt(pp.falta) + '</b> el ' + fCorta(pp.e.pago) + '</span><span>Cómo se arma ›</span></button>';
    return h + panelesDeuda(d, est) + '</section>';
  }
  /* La hoja de una tarjeta: cómo se arma el próximo pago y, si tiene compras a cuotas, la gráfica de lo que viene. */
  function hojaTarjeta(id) {
    var d = deudaPorId(id); if (!d) return '';
    var pp = proximoPago(d); if (!pp) return '<div class="asa"></div><div class="h1">' + esc(nombreTC(d)) + '<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div><p class="cc-nota">Faltan las fechas de corte y de pago.</p>';
    var e = pp.e, m = montoExtracto(d, e), cu = tieneCuotas(d);
    var h = '<div class="asa"></div><div class="h1">' + esc(nombreTC(d)) + ' · ' + (cu ? 'compras a cuotas' : 'próximo extracto') + '<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<p class="cc-sub">Corte ' + fCorta(e.corte) + ' · pagar antes del ' + fLarga(e.pago) + (d.ciclo ? ' · ' + esc(d.ciclo) : '') + '</p>' +
      '<p class="cc-k e-margin-top-16px" >' + (m.real ? 'Va a pagar (del extracto)' : 'Va a pagar') + '</p><p class="cc-tot e-margin-top-6px" ><small>' + (m.real ? '$' : '≈ $') + '</small>' + cifra(pp.falta) + '</p>';
    if (pp.falta < pp.v) h += '<p class="cc-sub">De ' + fmt(pp.v) + ' · ya le pagó ' + fmt(pp.v - pp.falta) + '</p>';
    var filas = [];
    if (m.real) filas.push(['Pago del extracto', 'Lo anotó al revisar el extracto', m.v]);
    else if (cu) {
      filas.push(['Cuotas de las compras', cuotasEn(d, e.corte).vivas + ' compras a cuotas', m.capital]);
      filas.push(['Intereses', 'Sobre lo que falta de cada compra', m.interes]);
      if (m.manejo) filas.push(['Cuota de manejo', '', m.manejo]);
      if (m.compras) filas.push(['Compras a una cuota y suscripciones', 'Del ' + fCorta(addDias(e.ant, 1)) + ' al ' + fCorta(e.corte), m.compras]);
    } else if (m.saldo) {
      var base = estadoDeuda(d).saldo, subs = cobrosSus(d.tarjeta, hoy(), e.corte);
      filas.push(['Ya lleva', 'Desde el corte del ' + fCorta(ultimoCorteDe(d) || hoy()), base, 'ok']);
      subs.forEach(function (x) { filas.push([x.sus.nombre, fCorta(x.fecha), x.monto]); });
      S.gastos.filter(function (g) { return g.medio === d.tarjeta && g.fecha > hoy() && g.fecha <= e.corte; }).forEach(function (g) { filas.push([g.nota || 'Compra', fCorta(g.fecha), g.monto]); });
      var resto = m.v - base - sum(subs, function (x) { return x.monto; });
      if (resto > 0.5) filas.push([Number(d.manejo) && Math.round(resto) === Number(d.manejo) ? 'Cuota de manejo' : 'Intereses y manejo', fCorta(e.corte), resto]);
    } else {
      cobrosSus(d.tarjeta, e.ant, e.corte).forEach(function (x) { filas.push([x.sus.nombre, fCorta(x.fecha), x.monto]); });
      if (m.manejo) filas.push(['Cuota de manejo', fCorta(e.corte), m.manejo]);
    }
    h += '<p class="cc-h3">Así se arma</p><div class="cc-cta">' + filas.map(function (f) { return '<div class="c1"><span class="t">' + esc(f[0]) + (f[1] ? '<small>' + esc(f[1]) + '</small>' : '') + '</span><span class="v">' + fmt(f[2]) + '</span></div>'; }).join('') + '</div>';
    if (!m.real && !cu && (d.pagaTotal || !tasaDe(d))) h += '<p class="cc-nota">La paga completa en cada extracto: sin intereses. Si compra algo más con ella antes del ' + fCorta(e.corte) + ', se suma aquí.</p>';
    if (cu) {
      var l = extractosDe(d, 24).slice(1), filasG = [];
      for (var i = 0; i < l.length; i++) { var mm = montoExtracto(d, l[i]); if (!mm.capital && filasG.length) break; filasG.push({ e: l[i], m: mm }); }
      if (filasG.length) h += '<p class="cc-h3">Lo que va a pagar cada mes</p>' + graficoCuotas(filasG);
      var hoyC = cuotasHoy(d), fin = filasG.length ? filasG[filasG.length - 1].e : null;
      h += '<div class="cc-trio e-grid-template-columns-1fr-1fr-margin-top-12px" ><div><span class="k">Falta de las compras a cuotas</span><span class="v">' + fmt(sum(hoyC, function (x) { return x.pend; })) + '</span><small>' + hoyC.length + (hoyC.length === 1 ? ' compra' : ' compras') + '</small></div>' +
        '<div><span class="k">Termina de pagar</span><span class="v">' + (fin ? mesLabel(mesDe(fin.pago)) : '—') + '</span><small>si no compra más a cuotas</small></div></div>';
      if (d.nota) h += '<p class="cc-nota">' + esc(d.nota) + '</p>';
      var ab = !!S.verCuotas;
      h += '<button type="button" class="cc-fila-ver" data-ver-cuotas="1" aria-expanded="' + ab + '">' + (ab ? 'Ocultar las compras a cuotas ⌃' : 'Ver las ' + hoyC.length + ' compras a cuotas ›') + '</button>';
      if (ab) h += '<div class="cc-cta">' + hoyC.map(function (x) { var c = x.c; return '<div class="c1"><span class="t">' + esc(c.n || 'Compra') + '<small>' + (c.f ? fCorta(c.f) + ' ' + c.f.slice(0, 4) + ' · ' : '') + 'cuota ' + x.van + ' de ' + x.de + (c.tasa ? ' · ' + String(c.tasa).replace('.', ',') + ' % mes' : '') + '</small></span><span class="v">' + fmt(x.pend) + '</span></div>'; }).join('') + '</div>' +
        '<p class="cc-nota">Lo que falta de cada compra. Con cada extracto la app corre una cuota sola.</p>';
    }
    return h;
  }
  function graficoCuotas(L) {
    var W = 340, H = 160, n = L.length, bw = Math.max(8, Math.min(22, (W - (n - 1) * 5) / n)), gap = n > 1 ? (W - n * bw) / (n - 1) : 0;
    var max = Math.max.apply(null, L.map(function (x) { return x.m.v; }).concat([1])), Y = function (v) { return v / max * (H - 36); };
    var bars = L.map(function (x, i) {
      var X = i * (bw + gap), y = H - 18, seg = function (v, col) { var h = Y(v); y -= h; return h > 0.3 ? '<rect x="' + X.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" style="fill:' + col + '"/>' : ''; };
      var r = seg((x.m.manejo || 0) + (x.m.compras || 0), 'var(--track)') + seg(x.m.interes || 0, 'var(--coral)') + seg(x.m.capital || 0, '#D9B45A');
      var mes = MESES[parseF(x.e.pago).getMonth()].slice(0, 3);
      return r + '<text x="' + (X + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle" style="font:700 10px var(--font-body);fill:var(--muted)">' + mes + '</text>';
    }).join('');
    var lbl = function (i, a) { var X = i * (bw + gap) + (a === 'start' ? 0 : a === 'end' ? bw : bw / 2); return '<text x="' + X.toFixed(1) + '" y="' + (H - 24 - Y(L[i].m.v)).toFixed(1) + '" text-anchor="' + a + '" style="font:600 10.5px var(--font-num);fill:var(--ink)">' + cifra(L[i].m.v) + '</text>'; };
    var idx = [0]; for (var i = 1; i < n - 2; i++) if (L[i].m.v < L[i - 1].m.v * 0.7) { idx.push(i); break; } if (n > 1 && idx.indexOf(n - 1) < 0 && n - 1 - idx[idx.length - 1] >= 3) idx.push(n - 1);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;margin-top:6px;overflow:visible" role="img" aria-label="Pago de cada mes">' + bars + idx.map(function (i, k) { return lbl(i, k === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'); }).join('') + '</svg>' +
      '<div class="cc-ley"><span><i class="e-background-d9b45a"></i>Cuotas</span><span><i class="e-background-var-coral"></i>Intereses</span><span><i class="e-background-var-track"></i>Manejo y compras</span></div>';
  }
  /* Editar una tarjeta: entidad, nombre oficial, nombre en la app, cupo, fechas, tasa, manejo, color y saldo. */
  function panelEditar(d, s) {
    var id = esc(d.id), tc = !!d.tarjeta;
    var campo = function (k, lbl, val, extra, sub) { return '<div><label class="lbl" for="' + k + '-' + id + '">' + lbl + '</label><input id="' + k + '-' + id + '" type="text" ' + (extra || '') + ' value="' + esc(val == null ? '' : val) + '">' + (sub ? '<p class="hint e-margin-4px-0-0" >' + sub + '</p>' : '') + '</div>'; };
    if (!tc) return '<div class="panel"><h3>Editar datos</h3>' + campo('dn', 'Nombre', d.nombre || '', 'maxlength="60"') + '<div class="row2">' + campo('ds', 'Saldo de hoy', miles(s), 'inputmode="numeric"') + campo('dc', 'Cuota', miles(d.cuota), 'inputmode="numeric"') + '</div>' +
      '<div class="row2">' + campo('dt', 'Interés mensual (%)', d.tasa != null && d.tasa !== '' ? String(d.tasa).replace('.', ',') : '', 'inputmode="decimal" placeholder="Ej: 2,12"') + campo('dm', 'Cuota de manejo', miles(d.manejo), 'inputmode="numeric" placeholder="$ 0"') + '</div>' +
      '<div class="botones"><button type="button" class="sec accent" data-deuda-guardar="' + id + '">Guardar</button><button type="button" class="link" data-deuda-cancelar="1">Cancelar</button></div></div>';
    var col = colorTC(d);
    return '<div class="panel"><h3>Editar tarjeta</h3>' +
      campo('dex', 'Entidad', d.entidad || '', 'maxlength="30" placeholder="Ej: Bancolombia"') +
      campo('dof', 'Nombre oficial', d.oficial || '', 'maxlength="70" placeholder="Como sale en el reverso"', 'Sale en el reverso de la tarjeta.') +
      campo('dal', 'Nombre en la app', d.alias || '', 'maxlength="24" placeholder="Ej: Amex Gold"', 'Corto, como usted la llama.') +
      '<div class="row2">' + campo('dq', 'Cupo', miles(d.cupo), 'inputmode="numeric" placeholder="$ 0"') + campo('ds', 'Debe hoy', miles(s), 'inputmode="numeric"') + '</div>' +
      '<div class="row2">' + campo('dk', 'Día de corte', d.corte || '', 'inputmode="numeric" maxlength="2"') + campo('dp', 'Día de pago', d.diaPago || '', 'inputmode="numeric" maxlength="2"') + '</div>' +
      '<p class="hint e-margin-0" >Si cae domingo o festivo, pasa al siguiente día hábil. Si su banco tiene calendario (como el ciclo 15 de Bancolombia), cambie las fechas en "Fechas de corte y pago".</p>' +
      '<div class="row2">' + campo('dt', 'Tasa (% mes)', d.tasa != null && d.tasa !== '' ? String(d.tasa).replace('.', ',') : '', 'inputmode="decimal" placeholder="Ej: 2,1"') + campo('dm', 'Cuota de manejo', miles(d.manejo), 'inputmode="numeric" placeholder="$ 0"') + '</div>' +
      '<label class="tc-check"><input type="checkbox" id="dpt-' + id + '"' + (d.pagaTotal ? ' checked' : '') + '><span><b>La pago completa cada mes</b><small>Sin intereses: la tasa queda solo de referencia (las compras a una cuota van al 0 %).</small></span></label>' +
      campo('dc', 'Pago del último extracto', miles(d.cuota), 'inputmode="numeric"', 'El que anotó al revisar el extracto. Los que vienen los calcula la app.') +
      '<div><span class="lbl">Color</span><div class="tc-colores" role="group" aria-label="Color">' + Object.keys(COLORES_TC).map(function (k) { return '<button type="button" class="tcc tcc-' + k + '" data-tc-color="' + k + '" aria-pressed="' + (k === col) + '" aria-label="' + COLORES_TC[k] + '"></button>'; }).join('') + '</div></div>' +
      '<div class="botones"><button type="button" class="sec accent" data-deuda-guardar="' + id + '">Guardar</button><button type="button" class="link" data-deuda-cancelar="1">Cancelar</button></div></div>';
  }
  /* Fechas de corte y pago: las de los próximos extractos; si el banco dice otra fecha, se cambia aquí y queda en su calendario. */
  function panelFechas(d) {
    var id = esc(d.id), l = extractosDe(d, 6);
    return '<div class="panel"><h3>Fechas de corte y pago</h3><p class="hint e-margin-0" >' + (calendarioDe(d).length ? 'Del calendario de ' + esc(d.entidad || 'su banco') + (d.ciclo ? ' (' + esc(d.ciclo) + ')' : '') + '. ' : '') + 'Si el banco dice otra fecha, cámbiela.</p>' +
      l.map(function (e, i) { return '<div class="row2"><div><label class="lbl" for="fc-' + id + '-' + i + '">Corte</label><input id="fc-' + id + '-' + i + '" type="date" value="' + e.corte + '"></div><div><label class="lbl" for="fp-' + id + '-' + i + '">Pagar antes del</label><input id="fp-' + id + '-' + i + '" type="date" value="' + e.pago + '"></div></div>'; }).join('') +
      '<div class="botones"><button type="button" class="sec accent" data-fechas-guardar="' + id + '" data-n="' + l.length + '">Guardar</button><button type="button" class="link" data-deuda-cancelar="1">Cancelar</button></div></div>';
  }
  function panelMas(d, est) {
    var id = esc(d.id), v = S.masVista, s = est.saldo;
    if (v) {
      var tit = { proy: 'Proyección', sus: 'Suscripciones', det: 'Detalle', fechas: 'Fechas' }[v], body;
      if (v === 'fechas') return panelFechas(d);
      if (v === 'proy') body = proyeccionDeuda(d, s);
      else if (v === 'sus') { var donde = 'tc:' + d.tarjeta, l = planL('suscripciones').filter(function (x) { return x.medio === d.tarjeta; }); body = '<div class="lista-mini">' + itemsSus(l, donde) + '</div>' + (S.editSus && S.susDonde === donde ? formSus(d.tarjeta) : '<button type="button" class="sec" data-sus-nueva="' + esc(donde) + '" style="justify-self:start">Agregar suscripción</button>'); }
      else body = detalleDeuda(d, est);
      return '<div class="panel"><div class="cab"><button type="button" class="aj-volver e-padding-0" data-mas-vista="" >' + svg('volver', 18) + 'Más</button><h3 class="e-margin-0">' + tit + '</h3></div>' + body + '</div>';
    }
    var nSus = d.tarjeta ? planL('suscripciones').filter(function (x) { return x.medio === d.tarjeta && x.activa !== false; }) : [];
    var it = function (ico, txt, sub, attr, cls) { return '<button type="button" ' + attr + (cls ? ' class="' + cls + '"' : '') + '>' + svg(ico, 20) + '<span>' + esc(txt) + (sub ? '<small> · ' + esc(sub) + '</small>' : '') + '</span><span>›</span></button>'; };
    if (d.tarjeta) return '<div class="menu-mas">' +
      (diaCorte(d) && s > 0 ? it('lista', tieneCuotas(d) ? 'Compras a cuotas' : 'Próximo extracto', tieneCuotas(d) ? cuotasHoy(d).length + ' compras' : '', 'data-tc-ver="' + id + '"') : '') +
      it('lapiz', 'Editar tarjeta', 'nombre, cupo, tasa, color', 'data-deuda-editar="' + id + '"') +
      (diaCorte(d) ? it('calendario', 'Fechas de corte y pago', d.ciclo || '', 'data-mas-vista="fechas"') : '') +
      it('play', 'Suscripciones', nSus.length ? nSus.length + ' · ' + fmt(sum(nSus, function (x) { return precioSus(x, hoy()); })) + ' al mes' : 'ninguna', 'data-mas-vista="sus"') +
      it('notas', 'Detalle', 'notas y tasa', 'data-mas-vista="det"') +
      it('basura', 'Quitar la tarjeta', '', 'data-deuda-quitar="' + id + '"', 'peligro') + '</div>';
    return '<div class="menu-mas">' +
      (s > 0 ? it('grafico', 'Proyección', '', 'data-mas-vista="proy"') : '') +
      it('notas', 'Detalle', 'notas, tasa', 'data-mas-vista="det"') +
      it('lapiz', 'Editar datos', 'saldo, cuota, tasa', 'data-deuda-editar="' + id + '"') +
      it('basura', 'Quitar la deuda', '', 'data-deuda-quitar="' + id + '"', 'peligro') + '</div>';
  }
  /* Clics de las tarjetas (girar, color, fechas, ver la hoja). */
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-tc-girar]'))) { var gid = b.getAttribute('data-tc-girar'); S.tcAtras = S.tcAtras || {}; S.tcAtras[gid] = !S.tcAtras[gid]; b.classList.toggle('girada', !!S.tcAtras[gid]); b.setAttribute('aria-pressed', String(!!S.tcAtras[gid])); return; }
    if ((b = t.closest('[data-tc-ver]'))) { S.hoja = 'tc:' + b.getAttribute('data-tc-ver'); S.verCuotas = false; renderHoja(); return; }
    if (t.closest('[data-ver-cuotas]')) { S.verCuotas = !S.verCuotas; renderHoja(); return; }
    if ((b = t.closest('[data-tc-color]'))) { var w = b.closest('.tc-colores'); w.querySelectorAll('[data-tc-color]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
    if ((b = t.closest('[data-fechas-guardar]'))) {
      var fid = b.getAttribute('data-fechas-guardar'), fd = deudaPorId(fid), n = Number(b.getAttribute('data-n')) || 0; if (!fd) return;
      var cal = calendarioDe(fd).slice(), viejos = extractosDe(fd, n - 1);
      for (var i = 0; i < n; i++) {
        var c = (($('fc-' + fid + '-' + i) || {}).value || ''), pg = (($('fp-' + fid + '-' + i) || {}).value || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(c) || !/^\d{4}-\d{2}-\d{2}$/.test(pg)) continue;
        var vj = viejos[i]; if (vj && vj.corte === c && vj.pago === pg && !cal.some(function (x) { return mesDe(x[0]) === mesDe(c); })) continue;
        cal = cal.filter(function (x) { return mesDe(x[0]) !== mesDe(c); }); cal.push([c, pg]);
      }
      cal.sort(function (a, b2) { return a[0] < b2[0] ? -1 : 1; });
      S.masVista = null; cerrarPanelesDeuda(); guardar('deudas', fid, Object.assign({}, fd, { calendario: cal }));
      toast('Fechas guardadas'); return;
    }
  });
