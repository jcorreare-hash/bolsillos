  /* ===================== 16.2 · Metas › Ahorro en vidrio =====================
     La Cajita viva (caja con moneda, centavos que suben, el plan a la vista), los otros tipos de ahorro (natillera, CDT,
     efectivo guardado) y la ficha de Meses de respaldo. Agregar y Retirar van en hojas. */
  var TIPOS_AH = {
    cajita: { n: 'Cajita o cuenta', s: 'La saca cuando quiera y rinde cada día.', c: 'esm' },
    natillera: { n: 'Natillera', s: 'Cuota fija y entrega en una fecha. Puede prestarle.', c: 'vino' },
    cdt: { n: 'CDT', s: 'Plata quieta en el banco hasta una fecha, con tasa fija.', c: 'azul' },
    efectivo: { n: 'Efectivo guardado', s: 'Alcancía o plata en la casa, con meta si quiere.', c: 'verde' }
  };
  function tipoAh(cj) { return (cj && TIPOS_AH[cj.tipo]) ? cj.tipo : 'cajita'; }
  /* Las natilleras ya entregadas (cerradas) salen de las listas, pero se siguen encontrando por su id para el historial. */
  function cajitasExtra() { return planL('cajitas').filter(function (c) { return !c.cerrada; }); }
  function cajExtra(id) { var l = planL('cajitas'); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function ahActivas() { return cajitasExtra(); }
  function ganaDia(saldo, t) { return saldo > 0 && t > 0 ? saldo * (Math.pow(1 + t / 100, 1 / 365) - 1) : 0; }
  function icoAh(tipo, w) {
    w = w || 26;
    var S2 = function (p) { return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
    if (tipo === 'natillera') return S2('<circle cx="12" cy="12.5" r="3.2" fill="currentColor"/><circle cx="12" cy="3.8" r="1.7"/><circle cx="19.6" cy="9" r="1.7"/><circle cx="17.2" cy="19.2" r="1.7"/><circle cx="6.8" cy="19.2" r="1.7"/><circle cx="4.4" cy="9" r="1.7"/>');
    if (tipo === 'cdt') return S2('<path d="M5 20v-5M10 20v-8M15 20v-11M20 20V5"/>');
    if (tipo === 'efectivo') return S2('<path d="M5 12c0-3.5 3-6 7-6 1.5-1.5 3.5-1.8 4.5-1.3-.5 1-.5 2 0 2.6 1 .9 1.6 2 1.8 3.2H20v3h-1.7c-.5 1.3-1.4 2.3-2.6 3v2.5h-2.4v-1.8h-3.6V19H7.3v-2.8C5.9 15.2 5 13.7 5 12z"/><circle cx="15.3" cy="10.3" r=".6" fill="currentColor"/>');
    return cajitaSvg(w * 1.6, false, 'mini');
  }
  /* La Cajita: caja en tres cuartos, lila, con una moneda entrando por la ranura. Abierta: la tapa arriba y las monedas adentro. */
  var CAJ_N = 0;
  function cajitaSvg(w, abierta, clase) {
    var u = 'cj' + (++CAJ_N), my = 28;
    var defs = '<defs><linearGradient id="' + u + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1ECFF"/><stop offset="1" stop-color="#C2B2FF"/></linearGradient>' +
      '<linearGradient id="' + u + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9C84F6"/><stop offset="1" stop-color="#6A50D6"/></linearGradient>' +
      '<linearGradient id="' + u + 't" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B9A4FF"/><stop offset="1" stop-color="#8F72F5"/></linearGradient>' +
      '<radialGradient id="' + u + 'o" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF3C2"/><stop offset=".55" stop-color="#FFCB3F"/><stop offset="1" stop-color="#DE9C14"/></radialGradient>' +
      '<clipPath id="' + u + 'c"><rect x="0" y="0" width="96" height="41.6"/></clipPath></defs>';
    var cuerpo = '<ellipse cx="50" cy="88" rx="36" ry="4.5" fill="rgba(0,0,0,.28)"/>' +
      '<path d="M14 46h52v34a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="url(#' + u + 'f)"/><path d="M66 46l18-10v34a4 4 0 0 1-2 3.5L66 84z" fill="url(#' + u + 'l)"/>' +
      '<rect x="22" y="58" width="36" height="14" rx="4" fill="#8F72F5" opacity=".22"/><circle cx="40" cy="65" r="3.4" fill="#8F72F5" opacity=".55"/>';
    var tapa;
    if (abierta) tapa = '<path d="M14 46l18-10h52L66 46z" fill="#3A2486"/><ellipse cx="38" cy="43" rx="8" ry="2.6" fill="#E2A21A"/><ellipse cx="38" cy="41.4" rx="8" ry="2.6" fill="#FFD25A"/>' +
      '<ellipse cx="55" cy="42" rx="8" ry="2.6" fill="#E2A21A"/><ellipse cx="55" cy="40.4" rx="8" ry="2.6" fill="#FFD25A"/><ellipse cx="66" cy="39" rx="7" ry="2.3" fill="#FFE08A"/>' +
      '<g class="tapa"><path d="M32 36h52l-6-24H26z" fill="url(#' + u + 't)"/></g><path d="M44 30l2-4M52 28v-5M60 30l2-4" stroke="#FFE7A3" stroke-width="2" stroke-linecap="round"/>';
    else tapa = '<g class="tapa"><path d="M14 46l18-10h52L66 46z" fill="url(#' + u + 't)"/><path d="M14 46h52l18-10" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none"/>' +
      '<path d="M36.5 41.6h26" stroke="#2A1A6E" stroke-width="4.2" stroke-linecap="round"/></g>' +
      '<g clip-path="url(#' + u + 'c)"><g class="moneda"><circle cx="49.5" cy="' + my + '" r="12.5" fill="url(#' + u + 'o)"/><circle cx="49.5" cy="' + my + '" r="9" fill="none" stroke="#C98A12" stroke-width="1.3"/>' +
      '<text x="49.5" y="' + (my + 5) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="#8A5A00" font-family="inherit">$</text></g></g>' +
      (clase === 'mini' ? '' : '<g class="brillos"><path d="M33 14l4 3.4M66 14l-4 3.4M49.5 4v5" stroke="#FFE7A3" stroke-width="2.2" stroke-linecap="round"/></g>');
    return '<svg class="ah-caja' + (clase ? ' ' + clase : '') + '" width="' + w + '" height="' + w + '" viewBox="0 0 96 96" aria-hidden="true">' + defs + cuerpo + tapa + '</svg>';
  }

  /* ---------- Resumen: total ahorrado con una barra por tipo ---------- */
  function colorTipo(t) { return { cajita: '#9B4DFF', natillera: '#E0577A', cdt: '#6F9BFF', efectivo: '#9BD06A' }[t] || '#9B4DFF'; }
  function resumenAhorro() {
    var items = [{ n: 'Cajita', v: Math.max(0, saldoCajita()), t: 'cajita', libre: true }];
    ahActivas().forEach(function (c) { var tp = tipoAh(c); items.push({ n: c.nombre, v: Math.max(0, saldoCaj('caj:' + c.id)), t: tp, libre: tp === 'cajita' || tp === 'efectivo' }); });
    var tot = sum(items, function (x) { return x.v; }), libre = sum(items.filter(function (x) { return x.libre; }), function (x) { return x.v; });
    var bar = items.filter(function (x) { return x.v > 0; }).map(function (x, i) { return '<i style="flex:' + Math.max(1, Math.round(x.v)) + ';background:' + (i === 0 ? 'linear-gradient(90deg,#8E6CF7,#B48CFF)' : colorTipo(x.t)) + '"></i>'; }).join('');
    return '<section class="ah-sum"><p class="k">Ahorrado en total</p><p class="v num">' + fmt(tot) + '</p>' + (tot > 0 ? '<div class="ah-bar">' + bar + '</div>' : '') +
      '<div class="ah-ley">' + items.map(function (x, i) { return '<span><i style="background:' + colorTipo(x.t) + '"></i>' + esc(x.n) + ' <b class="num">' + fmt(x.v) + '</b></span>'; }).join('') + '</div>' +
      (libre < tot ? '<p class="h">Puede sacar ya ' + fmt(libre) + '</p>' : '') + '</section>';
  }

  /* ---------- La Cajita viva ---------- */
  function cajAlDia() {
    var q = periodoDe(hoy()); if (q.inicio < inicioApp()) return true;
    var m = marca(q.inicio, 'cajita'); if (m && m.hecho) return true;
    return itemsPago(q).cajDef <= 0;
  }
  function movsCajDet(key) {
    var principal = !key || key === 'cajita'; key = principal ? 'cajita' : key;
    var cj = cfgCaj(key), out = [], rid = principal ? '' : key.slice(4);
    if (principal) Object.keys(S.pagos).forEach(function (k) { var m = marca(k, 'cajita'); if (m && m.hecho && Number(m.monto)) out.push({ f: entroPago(k), v: Number(m.monto) || 0, t: 'Pago del ' + fCorta(k), s: 'En el ritual' }); });
    planL('fijos').forEach(function (fj) { if (fj.ahorro !== key) return; Object.keys(S.pagos).forEach(function (k) { var m = marca(k, 'fijo:' + fj.id); if (m && m.hecho) out.push({ f: entroPago(k), v: Number(fj.ahorroMonto) || 0, t: 'Aporte', s: 'En el ritual del ' + fCorta(k) }); }); });
    S.ingresos.forEach(function (i) {
      if (destinoDe(i) === key) out.push({ f: i.fecha, v: ingADestino(i), t: i.tipo === 'mover' ? 'Agregó' : (i.concepto || 'Entró'), s: i.tipo === 'mover' ? (i.concepto || '') : '' });
      if (i.tipo === 'mover' && i.origen === key) out.push({ f: i.fecha, v: -(Number(i.monto) || 0) - (Number(i.costo) || 0), t: 'Sacó', s: i.concepto || '' });
    });
    S.prestamos.forEach(function (x) { if (x.origen === key) out.push({ f: x.fecha, v: -((Number(x.monto) || 0) + (Number(x.costo) || 0)), t: 'Préstamo a ' + (x.persona || ''), s: '' }); });
    S.abonos.forEach(function (a) { if (a.origen === key) { var d = deudaPorId(a.deuda); out.push({ f: a.fecha, v: -(Number(a.monto) || 0), t: 'Abono a ' + (d ? d.nombre : 'una deuda'), s: '' }); } });
    S.retiros.forEach(function (r) { if ((r.cajita || '') === rid) out.push({ f: r.fecha, v: -(Number(r.monto) || 0), t: 'Gasto: ' + (r.motivo || 'retiro'), s: '' }); });
    return out.sort(function (a, b) { return a.f < b.f ? 1 : (a.f > b.f ? -1 : 0); });
  }
  function filaMovAh(m) {
    var ic = m.v >= 0 ? '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>' : '<path d="M12 14V3M7.5 7.5L12 3l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>';
    return '<div class="ah-mv"><i><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ic + '</svg></i><span>' + esc(m.t) + '<small>' + fCorta(m.f) + (m.s ? ' · ' + esc(m.s) : '') + '</small></span><b class="num">' + (m.v >= 0 ? '+ ' : '− ') + fmt(Math.abs(m.v)) + '</b></div>';
  }
  var ICO_AC = {
    agregar: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    retirar: '<path d="M12 14V3M7.5 7.5L12 3l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    meta: '<path d="M5 21V4"/><path d="M5 4h11l-2.5 4L16 12H5"/>',
    mas: '<circle cx="6" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="12" r="1" fill="currentColor"/>',
    libreta: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M8 3v18M11 8h5M11 12h5M11 16l1.5 1.5L16 14"/>',
    entrega: '<path d="M4 12h16M12 4v16"/><rect x="3" y="8" width="18" height="12" rx="2"/>'
  };
  function botonCirc(ico, txt, attr, pri, on) {
    return '<button type="button" class="ah-ac' + (pri ? ' pri' : '') + '" ' + attr + ' aria-pressed="' + !!on + '"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICO_AC[ico] + '</svg></i>' + esc(txt) + '</button>';
  }
  function fichaCajita() {
    var ec = estadoCajita(), saldo = ec.saldo, mc = metaColchon(), tz = ec.tasa, ab = !!S.cajAbierta, pct = mc ? Math.min(100, Math.round(saldo / mc * 100)) : 0;
    var gd = ganaDia(saldo, tz), cae = S.cajMoneda && Date.now() - S.cajMoneda < 1500;
    var h = '<section class="ah-v ah-caj" id="ahCajita"><div class="ah-top"><div><p class="ah-nm">' + esc(nombreAhorro()) + (tz ? ' · ' + tasaCajTxt(tz) + ' % E.A.' : '') + '<b>Fondo</b></p>' +
      '<p class="ah-big num" data-ah-saldo="' + saldo + '">' + fmt(saldo) + '</p></div>' +
      '<button type="button" class="ah-cj' + (cae ? ' cae' : '') + '" data-caj-tapa="1" aria-label="' + (ab ? 'Cerrar la cajita' : 'Abrir la cajita: lo ganado y los movimientos') + '">' + cajitaSvg(104, ab) + '<small>' + (ab ? 'toque para cerrar' : 'toque para abrir') + '</small></button>' +
      (tz ? '<p class="ah-gana"><i></i><span>Rinde hoy + <b class="num" data-ah-hoy="' + gd.toFixed(4) + '">' + hoyGanado(gd) + '</b> de ' + fmt(gd) + '</span></p>' : '<p class="ah-gana">Sin rendimiento: anote la tasa en Más › Corregir</p>') + '</div>';
    if (!ab) {
      var cub = huecoCubierto();
      if (cub && mc) {
        var enC = Math.min(saldo, cub.monto), resp = Math.max(0, saldo - cub.monto);
        h += '<div class="ah-meta"><div class="ah-ln dos"><i class="en" style="width:' + Math.min(100, enC / mc * 100).toFixed(1) + '%"></i><i style="width:' + Math.min(100 - Math.min(100, enC / mc * 100), resp / mc * 100).toFixed(1) + '%"></i></div>' +
          '<div class="ah-ene"><div class="e"><b>' + txtCubierto(cub, saldo) + '</b><span>' + fmt(enC) + '</span></div><div class="r"><b>Respaldo real</b><span>' + fmt(resp) + '</span></div></div>' +
          '<div class="ah-lt"><span><b>' + pct + ' %</b> de la meta de ' + fmt(mc) + '</span><span>' + (saldo >= mc ? '¡Meta lista!' : 'Faltan ' + fmt(mc - saldo)) + '</span></div></div>';
      } else h += '<div class="ah-meta"><div class="ah-ln"><i style="width:' + pct + '%"></i></div><div class="ah-lt"><span><b>' + pct + ' %</b> de la meta de ' + fmt(mc) + '</span><span>' + (saldo >= mc ? '¡Meta lista!' : 'Faltan ' + fmt(mc - saldo)) + '</span></div></div>';
      h += seccionPlanFondo(saldo, mc);
      if (saldo >= mc) { var sig = escalera().filter(function (x) { return x.id !== 'colchon' && !x.listo; })[0]; h += '<p class="ah-nota">Llegó a la meta. ' + (saldo > mc ? 'Los ' + fmt(saldo - mc) + ' de más van a: ' + esc(sig ? sig.nombre : 'sus planes') + '.' : 'Lo que entre de más va a: ' + esc(sig ? sig.nombre : 'sus planes') + '.') + '</p>'; }
    } else {
      var rm = tz ? crecerT(saldo, 30, tz) - saldo : 0, todos = movsCajDet('cajita'), mv = todos.slice(0, 3), mesH = mesDe(hoy());
      var delMes = todos.filter(function (x) { return mesDe(x.f) === mesH; }), entM = sum(delMes.filter(function (x) { return x.v > 0; }), function (x) { return x.v; }), salM = sum(delMes.filter(function (x) { return x.v < 0; }), function (x) { return -x.v; });
      var rt = rendTotal('cajita');
      h += '<div class="ah-dentro"><p class="cab">Rendimientos</p>' +
        (rt != null ? '<div class="f"><span>Desde que creó la Cajita</span><b class="up num">+ ' + fmt(rt) + '</b></div>' :
          (ec.desde ? '<div class="f"><span>Desde el ' + fCorta(ec.desde) + '</span><b class="up num">+ ' + fmt(ec.rend) + '</b></div>' : '')) +
        '<div class="f"><span>En un mes, al ritmo de hoy</span><b class="num">≈ ' + fmt(rm) + '</b></div>' +
        '<p class="cab">Este mes</p><div class="cj-mes"><div><small>Entró</small><b class="up">+ ' + fmt(entM) + '</b></div><div><small>Salió</small><b>' + (salM ? '− ' + fmt(salM) : fmt(0)) + '</b></div></div>' +
        '<p class="cab">Últimos movimientos</p>' + (mv.length ? mv.map(filaMovAh).join('') : '<p class="ah-nota">Todavía no hay movimientos desde el último saldo real.</p>') +
        (todos.length > 3 ? '<button type="button" class="cj-hist" data-caj-hist="1"><span>Ver historial</span><span>' + todos.length + ' ›</span></button>' : '') + '</div>';
    }
    h += '<div class="ah-acs">' + botonCirc('agregar', 'Agregar', 'data-ah-hoja="agregar|cajita"', true) + botonCirc('retirar', 'Retirar', 'data-ah-hoja="retirar|cajita"') +
      botonCirc('meta', 'Meta', 'data-cajp="cajita|meta"', false, panelCaj('cajita') === 'meta') + botonCirc('mas', 'Más', 'data-ah-mas="cajita"', false, S.ahMas === 'cajita') + '</div>';
    if (S.ahMas === 'cajita') h += '<div class="ah-menu"><button type="button" data-cajp="cajita|editar">Editar datos</button><button type="button" data-cc-mover="cajita">Mover a otra cuenta</button><button type="button" data-cajp="cajita|corregir">Corregir saldo o tasa</button><button type="button" data-cajp="cajita|saque">Anotar un gasto pagado desde la Cajita</button></div>';
    h += '</section>';
    return h + panelCajita();
  }
  /* Los editores de siempre (Meta, Corregir, gasto desde la Cajita), debajo de la ficha. */
  function panelCajita() {
    var pn = panelCaj('cajita'), mc = metaColchon(), panel = '';
    if (pn === 'editar') {
      var cjc = (S.plan && S.plan.cajita) || {}, emerg = cjc.emergencias !== false;
      panel = '<div class="editor e-margin-0"><h3 class="e-margin-0">Editar datos · ' + esc(nombreAhorro()) + '</h3>' +
        '<div class="row2"><div><label class="lbl" for="cjeNombre">Nombre</label><input id="cjeNombre" type="text" maxlength="30" autocapitalize="words" value="' + esc(nombreAhorro()) + '"></div>' +
        '<div><label class="lbl" for="cjeEntidad">Entidad</label><input id="cjeEntidad" type="text" maxlength="30" autocapitalize="words" value="' + esc(String(appCfg().entidad || '')) + '"></div></div>' +
        '<div class="row2"><div><label class="lbl" for="cjeTasa">Tasa (% E.A.)</label><input id="cjeTasa" type="text" inputmode="decimal" value="' + esc(tasaCajTxt(tasaCajita())) + '"></div>' +
        '<div><label class="lbl" for="cjeMeta">Meta</label><input id="cjeMeta" type="text" inputmode="numeric" value="' + miles(mc) + '"></div></div>' +
        '<div><label class="lbl" for="cjeSaldo">Saldo de hoy</label><input id="cjeSaldo" type="text" inputmode="numeric" placeholder="Igual: ' + esc(miles(saldoCajita()) || '0') + '"></div>' +
        '<button type="button" class="qa-noplan" data-cje-emerg="1" role="switch" aria-checked="' + emerg + '"><span><b>Es mi fondo de emergencias</b><small>Cuenta en Meses de respaldo y en el hueco entre ingresos</small></span><span class="switch' + (emerg ? ' on' : '') + '" aria-hidden="true"><i></i></span></button>' +
        '<div class="botones"><button type="button" class="sec accent" data-cje-guardar="1">Guardar</button><button type="button" class="link" data-cajp="cajita|editar">Cancelar</button></div></div>';
    }
    if (pn === 'meta') panel = '<div class="editor e-margin-0" ><h3 class="e-margin-0">Meta del fondo</h3><div class="row2 e-align-items-end" ><div><label class="lbl" for="metaCaj">Meta</label><input id="metaCaj" type="text" inputmode="numeric" value="' + miles(mc) + '"></div>' +
      '<div class="botones e-margin-0" ><button type="button" class="sec accent" data-meta-caj-guardar="1">Guardar</button><button type="button" class="link" data-meta-caj-no="1">Cancelar</button></div></div>' +
      '<p class="hint e-margin-0" >Un mes normal le cuesta ≈ ' + fmt(costoMes(false)) + ': ' + fmt(mc) + ' son ' + mesesTxt(mc / Math.max(1, costoMes(false))) + '.</p></div>';
    else if (pn === 'corregir') panel = '<div class="editor e-margin-0" ><h3 class="e-margin-0">Corregir con la app de ' + esc(entidadAhorro()) + '</h3><div class="row2"><div><label for="cajReal" class="lbl">Saldo real de hoy</label><input id="cajReal" type="text" inputmode="numeric" placeholder="' + esc(miles(saldoCajita())) + '"></div>' +
      '<div><label for="cajTasa" class="lbl">Tasa (% E.A.)</label><input id="cajTasa" type="text" inputmode="decimal" value="' + esc(tasaCajTxt(tasaCajita())) + '"></div></div>' +
      '<div><label for="cajRend" class="lbl">Rendimientos totales (opcional)</label><input id="cajRend" type="text" inputmode="decimal" placeholder="' + esc(rendTotal('cajita') != null ? miles(rendTotal('cajita')) : 'Lo que dice «Así ha crecido tu dinero»') + '"></div>' +
      '<p class="hint e-margin-0" >Si solo cambió la tasa (Nu Plus), deje el saldo en blanco: rige desde hoy.</p><div class="botones"><button type="button" class="sec accent" data-cajreal="1">Actualizar</button><button type="button" class="link" data-cajp="cajita|corregir">Cancelar</button></div></div>';
    else if (pn === 'saque') panel = formRetiro();
    return panel ? '<section class="card">' + panel + '</section>' : '';
  }

  /* ---------- Los otros ahorros ---------- */
  function fichaExtra(cj) {
    var key = 'caj:' + cj.id, id = esc(cj.id), tp = tipoAh(cj), ec = estadoCaj(key), saldo = ec.saldo, meta = Number(cj.meta) || 0, t = hoy();
    var h = '<section class="ah-v ah-' + TIPOS_AH[tp].c + '" id="caj-' + id + '"><div class="ah-top2"><p class="ah-nm">' + esc(TIPOS_AH[tp].n) + '<b>' + esc(cj.nombre) + '</b></p><span class="ah-ic">' + icoAh(tp, 26) + '</span></div>';
    var linea = '', sub = '', acs = '';
    if (tp === 'natillera') {
      var n = Number(cj.aportes) || 0, ap = Number(cj.aporte) || 0, ent = cj.entrega || '';
      var meses = 0; if (cj.desde && ent) { var m = mesDe(cj.desde); while (m <= mesDe(ent) && meses < 60) { meses++; m = addMes(m, 1); } }
      var pctN = meses && ap ? Math.min(100, Math.round(saldo / (meses * ap) * 100)) : 0;
      linea = '<div class="ah-ln"><i style="width:' + pctN + '%"></i></div><div class="ah-lt"><span>' + (ap ? fmt(ap) + ' al mes' : 'Sin aporte fijo') + (cj.extra ? ' · ' + fmt(cj.extra) + ' de pollas' : '') + '</span><span>' + (ent ? (ent === t ? 'Entrega hoy' : (ent < t ? 'Terminó el ' + fCorta(ent) + ' · falta la entrega' : 'Entrega el ' + fCorta(ent))) : '') + '</span></div>';
      var dl = cj.deuda ? deudaPorId(cj.deuda) : null;
      if (dl && saldoDeuda(dl) > 0) sub = '<div class="ah-cru"><span>Le prestó <b class="num">' + fmt(saldoDeuda(dl)) + '</b> · se cruza en la entrega</span></div>';
      acs = botonCirc('agregar', 'Aporte', 'data-ah-hoja="agregar|' + key + '"', true) + botonCirc('entrega', 'Entrega', 'data-ah-hoja="entrega|' + key + '"') + botonCirc('libreta', 'Libreta', 'data-ah-libreta="' + id + '"', false, S.ahLibreta === cj.id) + botonCirc('mas', 'Más', 'data-ah-mas="' + id + '"', false, S.ahMas === cj.id);
      if (S.ahLibreta === cj.id) sub += libretaNat(cj);
    } else if (tp === 'cdt') {
      var ini = cj.fechaBase || t, ven = cj.vence || t, tot = Math.max(1, diasEntre(ini, ven)), van = Math.max(0, Math.min(tot, diasEntre(ini, t)));
      linea = '<div class="ah-ln"><i style="width:' + Math.round(van / tot * 100) + '%"></i></div><div class="ah-lt"><span>' + (t >= ven ? 'Venció' : 'Día ' + van + ' de ' + tot) + (ec.tasa ? ' · ' + tasaCajTxt(ec.tasa) + ' % E.A.' : '') + '</span><span>' + (t >= ven ? fCorta(ven) : 'vence ' + fCorta(ven)) + '</span></div>';
      sub = t >= ven ? '<p class="ah-nota">Ya venció: renuévelo o muévalo con Más › Mover.</p>' : (diasEntre(t, ven) <= 7 ? '<p class="ah-nota">Vence en ' + diasEntre(t, ven) + ' días: decida si lo renueva.</p>' : '');
      acs = botonCirc('retirar', 'Mover', 'data-cc-mover="' + key + '"') + botonCirc('mas', 'Más', 'data-ah-mas="' + id + '"', false, S.ahMas === cj.id);
    } else {
      var pc = meta ? Math.min(100, Math.round(saldo / meta * 100)) : 0;
      linea = meta ? '<div class="ah-ln"><i style="width:' + pc + '%"></i></div><div class="ah-lt"><span>' + pc + ' % de ' + fmt(meta) + '</span><span>' + (tp === 'efectivo' ? 'en la casa' : (ec.tasa ? tasaCajTxt(ec.tasa) + ' % E.A.' : '')) + '</span></div>' :
        (ec.tasa ? '<p class="ah-gana"><i></i>Gana ≈ ' + fmt(ganaDia(saldo, ec.tasa)) + ' al día · ' + tasaCajTxt(ec.tasa) + ' % E.A.</p>' : '');
      acs = botonCirc('agregar', tp === 'efectivo' ? 'Guardé' : 'Agregar', 'data-ah-hoja="agregar|' + key + '"', true) + botonCirc('retirar', tp === 'efectivo' ? 'Saqué' : 'Retirar', 'data-ah-hoja="retirar|' + key + '"') + botonCirc('mas', 'Más', 'data-ah-mas="' + id + '"', false, S.ahMas === cj.id);
    }
    h += '<p class="ah-big2 num">' + fmt(saldo) + '</p>' + linea + sub + '<div class="ah-acs' + (tp === 'cdt' ? ' dos' : '') + '">' + acs + '</div>';
    if (S.ahMas === cj.id) h += '<div class="ah-menu">' + (tp !== 'cdt' ? '<button type="button" data-cc-mover="' + esc(key) + '">Mover a otra cuenta</button>' : '') + '<button type="button" data-cajp="' + esc(key) + '|editar">Editar</button><button type="button" data-ce-quitar="' + id + '">Quitar</button></div>';
    h += '</section>';
    var pn = panelCaj(key), panel = '';
    if (S.confirmCaj === cj.id) panel = '<div class="confirma-quitar"><span>¿Quitar <b>' + esc(cj.nombre) + '</b>?' + (Math.round(saldo) > 0 ? ' Aún tiene ' + fmt(saldo) + ': muévalos antes o dejan de contarse.' : '') + '</span><div class="botones"><button type="button" class="sec peligro" data-ce-quitar-si="' + id + '">Sí, quitarlo</button><button type="button" class="sec" data-ce-cancelar="1">No</button></div></div>';
    else if (pn === 'editar') panel = '<div class="editor e-margin-0" ><div class="row2"><div><label class="lbl" for="ceNombre">Nombre</label><input id="ceNombre" type="text" maxlength="30" autocapitalize="words" value="' + esc(cj.nombre) + '"></div>' +
      '<div><label class="lbl" for="ceMeta">Meta</label><input id="ceMeta" type="text" inputmode="numeric" value="' + miles(meta) + '" placeholder="$ 0"></div></div>' +
      '<div class="row2"><div><label class="lbl" for="ceSaldo">Saldo real de hoy</label><input id="ceSaldo" type="text" inputmode="numeric" placeholder="Igual: ' + esc(miles(saldo) || '0') + '"></div>' +
      '<div><label class="lbl" for="ceTasa">Tasa (% E.A.)</label><input id="ceTasa" type="text" inputmode="decimal" value="' + esc(tasaCajTxt(ec.tasa)) + '"></div></div>' +
      '<div class="botones"><button type="button" class="sec accent" data-ce-guardar="' + id + '">Guardar</button><button type="button" class="link" data-ce-cancelar="1">Cancelar</button></div></div>';
    if (panel) h += '<section class="card">' + panel + '</section>';
    return h;
  }
  function libretaNat(cj) {
    var meses = [], m = mesDe(cj.desde || hoy()), fin = mesDe(cj.entrega || hoy()), hechos = {};
    planL('fijos').forEach(function (fj) { if (fj.ahorro !== 'caj:' + cj.id) return; Object.keys(S.pagos).forEach(function (k) { var mk = marca(k, 'fijo:' + fj.id); if (mk && mk.hecho) hechos[mesDe(k)] = true; }); });
    var previos = Number(cj.aportesPrevios) || 0, i = 0;
    while (m <= fin && meses.length < 24) { meses.push({ m: m, ok: hechos[m] || i < previos }); m = addMes(m, 1); i++; }
    return '<div class="ah-lib">' + meses.map(function (x) { return '<span class="' + (x.ok ? 'ok' : '') + '">' + esc(mesLabel(x.m).slice(0, 3).toLowerCase()) + '<b>' + (x.ok ? '✓' : '·') + '</b></span>'; }).join('') + '</div>';
  }

  /* ---------- Meses de respaldo: lo que se puede usar ya en una emergencia ---------- */
  /* 17.1.2 · Los meses de respaldo se cuentan con lo que de verdad pide cada quincena en modo protección (fijos, PILA,
     pagos de las tarjetas y bolsas con sus topes), como las fechas de "le alcanza". Antes se dividía por costoMes(true),
     que miraba solo esta quincena (las tarjetas ya pagadas daban $0) y dejaba por fuera la PILA: daba casi el doble. */
  function salidasProteccion() {
    var pr0 = S.plan ? S.plan.proteccion : null, l = [];
    if (S.plan) S.plan.proteccion = Object.assign({}, pr0 || {}, { activo: true, desde: hoy() });
    try { var q = periodoDe(hoy()); for (var k = 0; k < 36; k++) { q = perSig(q); var it = itemsPago(q); l.push(Math.max(0, it.tFij + it.tBol)); } }
    finally { if (S.plan) S.plan.proteccion = pr0; }
    return l;
  }
  function mesesQueDura(monto, l) {
    var acc = 0;
    for (var i = 0; i < l.length; i++) { if (!l[i]) continue; if (acc + l[i] > monto) return i / 2 + (monto - acc) / l[i] / 2; acc += l[i]; }
    return l.length / 2;
  }
  function respaldoCalc(menos) {
    var mc = metaColchon(), caj = Math.max(0, saldoCajita() - (menos || 0)), efe = 0, l = salidasProteccion();
    ahActivas().forEach(function (c) { if (tipoAh(c) === 'efectivo') efe += Math.max(0, saldoCaj('caj:' + c.id)); });
    var col = Math.min(caj, mc) + efe, meses = mesesQueDura(col, l), metaMeses = mesesQueDura(mc + efe, l);
    var cP = meses > 0 ? Math.round(col / meses) : sum(l.slice(0, 2), function (x) { return x; });
    return { meses: meses, metaMeses: metaMeses, caj: caj, efe: efe, cP: cP };
  }
  function mesesCorto(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  function fichaRespaldo() {
    var r = respaldoCalc(), pr = proteccion(), pct = r.metaMeses ? Math.min(100, Math.round(r.meses / r.metaMeses * 100)) : 0;
    var h = '<section class="ah-v ah-resp"><div class="ah-top2"><div><p class="ah-k">Meses de respaldo</p><p class="ah-big2">' + (r.cP > 0 ? mesesCorto(r.meses) + ' meses' : '—') + '</p></div><span class="ah-pill">Si no entra plata</span></div>' +
      '<div class="ah-ln"><i style="width:' + pct + '%"></i></div><p class="ah-lt1">Con lo que tiene hoy, a ≈ ' + fmt(r.cP) + ' al mes en modo protección. Con la meta: ' + mesesCorto(r.metaMeses) + ' meses.</p>' + duracionFondo() +
      '<div class="ah-cu"><span><i class="e-background-9b4dff"></i>Cajita · cuenta ya</span><b class="num">' + fmt(r.caj) + '</b></div>';
    ahActivas().forEach(function (c) {
      var tp = tipoAh(c); if (tp === 'cajita') return;
      var v = saldoCaj('caj:' + c.id), cuando = tp === 'efectivo' ? 'cuenta ya' : 'cuenta desde ' + (tp === 'cdt' ? 'que venza' : 'la entrega');
      h += '<div class="ah-cu' + (tp === 'efectivo' ? '' : ' tenue') + '"><span><i style="background:' + colorTipo(tp) + '"></i>' + esc(c.nombre) + ' · ' + cuando + '</span><b class="num">' + fmt(v) + '</b></div>';
    });
    var sp = susAPausar(), spN = sp.map(function (x) { return x.nombre; }).join(', ').replace(/, ([^,]*)$/, ' y $1'), spV = sum(sp, function (x) { return precioSus(x, '9999'); });
    if (pr.activo) h += '<p class="ah-nota">Modo protección activo desde el ' + fCorta(pr.desde) + '.' + (sp.length ? ' Cancele en cada app: ' + esc(spN) + '.' : '') + '</p><button type="button" class="ah-btn" data-proteccion="off">Desactivar el modo protección</button>';
    else if (S.confirmProteccion) h += '<p class="ah-nota">Desde el próximo pago: ' + esc(topesTxt()) + (sp.length ? '; se pausan ' + esc(spN) + ' (' + fmt(spV) + ' menos al mes)' : '') + ', y lo extra al fondo. ¿Lo activa?</p><div class="botones"><button type="button" class="sec accent" data-proteccion="on">Sí, activarlo</button><button type="button" class="link" data-proteccion="no">No</button></div>';
    else h += '<button type="button" class="ah-btn" data-proteccion="pedir">Activar modo protección</button>';
    return h + '</section>';
  }
  function tarjetaAgregarAhorro() {
    return '<section class="ah-v ah-add"><p class="t">Agregar ahorro</p><p class="s">Cada tipo con su forma de ahorrar</p><div class="ah-tipos">' +
      ['cajita', 'natillera', 'cdt', 'efectivo'].map(function (k) { return '<button type="button" data-ah-nuevo="' + k + '"><i class="ah-t-' + TIPOS_AH[k].c + '">' + (k === 'cajita' ? cajitaSvg(46, false, 'mini') : icoAh(k, 26)) + '</i>' + esc(k === 'efectivo' ? 'Efectivo' : TIPOS_AH[k].n) + '</button>'; }).join('') + '</div></section>';
  }
  function vistaAhorro() {
    return resumenAhorro() + fichaCajita() + ahActivas().map(fichaExtra).join('') + fichaRespaldo() + tarjetaAgregarAhorro() + (planL('anuales').length ? tarjetaAnuales() : '');
  }

  /* ---------- Los centavos de la Cajita suben en vivo (lo que gana en el día, repartido segundo a segundo) ---------- */
  /* Lo que va ganando hoy: lo del día repartido segundo a segundo. Nu lo abona al cerrar el día; el saldo de arriba no cambia. */
  function hoyGanado(dia) {
    var d = new Date(), frac = (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400, v = dia * frac, ent = Math.floor(v), cen = Math.floor((v - ent) * 100);
    return '$\u00a0' + miles(ent) + ',' + (cen < 10 ? '0' : '') + cen;
  }
  function tickCajita() {
    var el = document.querySelector('[data-ah-hoy]'); if (!el || document.hidden) return;
    el.textContent = hoyGanado(Number(el.getAttribute('data-ah-hoy')) || 0);
  }
  setInterval(tickCajita, 1000);

  /* ---------- 16.3 · Rendimientos desde que creó la Cajita ----------
     La app solo conoce lo que rindió desde el último saldo real. El total sale del dato del banco (Nu: «Así ha crecido tu
     dinero») guardado en plan.cajita.rendTotal con su fecha (rendFecha), más lo que la app cuenta desde ese día.
     Nu suma el rendimiento del día hacia las 2:30 a. m.; la app, a las 12:01: un dato tomado antes de las 3 a. m. es de ayer.
     Al corregir el saldo, el total se vuelve a anclar solo, para no perder lo ganado antes. */
  function rendHasta(key, t) {
    var cj = cfgCaj(key), tz = tasaDeCaj(key), s = Number(cj.saldoBase) || 0, fb = cj.fechaBase || '0000';
    if (fb === '0000' || t <= fb) return 0;
    var d = fb, rend = 0;
    movsCaj(key).filter(function (e) { return e.f <= t; }).map(function (e) { return { f: e.f < d ? d : e.f, v: e.v }; })
      .sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : 0); })
      .forEach(function (e) { var n = crecerT(s, diasEntre(d, e.f), tz); rend += n - s; s = n + e.v; d = e.f; });
    var fin = crecerT(s, diasEntre(d, t), tz); rend += fin - s;
    return rend;
  }
  function rendTotal(key) {
    var cj = cfgCaj(key);
    if (cj.rendTotal == null || !cj.rendFecha) return null;
    var f = cj.rendFecha > (cj.fechaBase || '0000') ? cj.rendFecha : (cj.fechaBase || cj.rendFecha);
    return Math.round(Number(cj.rendTotal) + rendHasta(key, hoy()) - rendHasta(key, f));
  }
  function leerDecimal(x) {
    var s = String(x == null ? '' : x).replace(/[$\s]/g, '');
    if (!s) return null;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
    var v = parseFloat(s); return isFinite(v) && v >= 0 ? v : null;
  }
  // Antes de que se guarde la corrección (fase de captura): el total queda anclado en el plan que se va a guardar.
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-cajreal]') || !S.plan) return;
    var el = $('cajRend'), rv = el ? leerDecimal(el.value) : null, v = num(($('cajReal') || {}).value), cj = S.plan.cajita = Object.assign({}, S.plan.cajita || {});
    var tsRaw = String(($('cajTasa') || {}).value || '').trim(), ts = leerTasa(tsRaw), cambiaTasa = ts != null && Math.abs(ts - tasaCajita()) > 0.001;
    if (rv != null) {
      var rf = new Date().getHours() < 3 ? addDias(hoy(), -1) : hoy();
      if (!v && !cambiaTasa) { e.stopPropagation(); planCon(function (pl) { pl.cajita = Object.assign({}, pl.cajita || {}, { rendTotal: Math.round(rv * 100) / 100, rendFecha: rf }); }); toast('Rendimientos de la Cajita actualizados'); return; }
      cj.rendTotal = Math.round(rv * 100) / 100; cj.rendFecha = rf;
    } else if ((v || cambiaTasa) && rendTotal('cajita') != null) { cj.rendTotal = rendTotal('cajita'); cj.rendFecha = hoy(); }
  }, true);
