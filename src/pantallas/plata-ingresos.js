  /* ---------- Plata: ingresos y me deben ---------- */
  function lugaresActivos() {
    var mes = mesDe(hoy());
    var l = (S.cats || []).filter(function (c) { return activo(c) && !esEfectivo(c) && (tipoDe(c) === 'fondo' || esReserva(c) || (activaEn(c, mes) && presMes(c, mes) > 0)); });
    return l.filter(esReserva).concat(l.filter(function (c) { return !esReserva(c); }));
  }
  function cubreSeleccion() { return reembolsosPendientes().filter(function (g) { return S.ingCubre[g.id]; }); }
  function actualizarReparto() {
    var box = $('ingReparto'), monto = num($('ingMonto').value), html = '', dest = S.ingDestino || 'cajita', deuda = dest.indexOf('deuda:') === 0;
    var lugar = (deuda ? 'Abono a ' : 'Va a ') + nombreLugar(dest);
    if (S.ingTipo === 'reembolso') {
      var repone = sum(cubreSeleccion(), function (g) { return g.monto; });
      if (monto || repone) {
        if (repone) html += '<div><span>Repone su caja menor</span><span class="num">' + fmt(repone) + '</span></div>';
        if (monto && monto < repone) html += '<div class="mal">El valor es menor que lo que marcó.</div>';
        else if (monto > repone) html += '<div class="fuerte"><span>' + esc(lugar) + '</span><span class="num">' + fmt(monto - repone) + '</span></div>';
      }
    } else if (S.ingTipo === 'prestamo') {
      var x = prestamoPorId(S.ingPrestamo);
      if (x && monto) {
        var queda = saldoPrestamo(x) - monto;
        html += '<div class="fuerte"><span>' + esc(lugar) + '</span><span class="num">' + fmt(monto) + '</span></div>';
        html += queda > 0 ? '<div><span>' + esc(x.persona) + ' le queda debiendo</span><span class="num">' + fmt(queda) + '</span></div>' : '<div><span>Con esto ' + esc(x.persona) + ' queda a paz y salvo</span><span>✓</span></div>';
        if (queda < 0) html += '<div class="mal">Es más de lo que le debe (' + fmt(saldoPrestamo(x)) + ').</div>';
      }
    } else if (monto) html += '<div class="fuerte"><span>' + esc(lugar) + '</span><span class="num">' + fmt(monto) + '</span></div>';
    box.hidden = !html; box.innerHTML = html;
  }
  /* Destinos de un ingreso (v13: lista desplegable por grupos): ahorro, para gastar, bolsillos del banco y abonar a una deuda. */
  function gruposDestino() {
    var g = [], mes = mesDe(hoy());
    g.push(['Ahorro', [{ v: 'cajita', n: nombreAhorro() + ' (Fondo)' }].concat(cajitasExtra().map(function (c) { return { v: 'caj:' + c.id, n: c.nombre }; }))]);
    var gastar = lugaresActivos().filter(enDisponible).map(function (c) { return { v: 'bol:' + c.id, n: c.nombre }; });
    if (gastar.length) g.push(['Para gastar (saldo disponible)', gastar]);
    var bols = lugaresActivos().filter(esApartado).map(function (c) { return { v: 'bol:' + c.id, n: c.nombre }; });
    if (bols.length) g.push(['Bolsas y bolsillo', bols]);
    var deu = S.deudas.filter(function (d) { return saldoDeuda(d) > 0; }).map(function (d) { return { v: 'deuda:' + d.id, n: 'Abonar a ' + corto(d) }; });
    if (deu.length) g.push(['Abonar a una deuda', deu]);
    return g;
  }
  function destinoValido(v) { return gruposDestino().some(function (g) { return g[1].some(function (x) { return x.v === v; }); }); }
  function sugerenciaIngreso() {
    if (S.ingTipo === 'prestamo') { var x = prestamoPorId(S.ingPrestamo), o = x && x.origen; return o && destinoValido(o) ? o : 'cajita'; }
    var pa = catPorAsignar();
    if (S.ingTipo === 'reembolso') { var fo = v15() ? (S.cats || []).filter(function (c) { return tipoDe(c) === 'fondo' && activo(c); })[0] : null; return fo ? 'bol:' + fo.id : (pa ? 'bol:' + pa.id : 'cajita'); }
    var d = prioridadExtra($('ingFecha').value || hoy()).dest;
    return destinoValido(d) ? d : 'cajita';
  }
  function opcionesDestino(sel) {
    return gruposDestino().map(function (g) { return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === sel ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</optgroup>'; }).join('');
  }
  function renderFormIngreso() {
    var v2 = S.puenteV >= 2;
    $('puenteAviso').hidden = v2;
    $('ingGuardar').disabled = !v2; $('presGuardar').disabled = !v2;
    if ($('ingTipo').value !== S.ingTipo) $('ingTipo').value = S.ingTipo;
    var pend = prestamosPendientes();
    $('ingPrestamoWrap').hidden = S.ingTipo !== 'prestamo';
    if (S.ingPrestamo && !prestamoPorId(S.ingPrestamo)) S.ingPrestamo = null;
    if (document.activeElement !== $('ingPrestamos')) $('ingPrestamos').innerHTML = pend.length ? '<option value=""' + (S.ingPrestamo ? '' : ' selected') + ' disabled>Elija quién le pagó</option>' + pend.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === S.ingPrestamo ? ' selected' : '') + '>' + esc(x.persona) + ' · debe ' + fmt(saldoPrestamo(x)) + '</option>';
    }).join('') : '<option value="">Nadie le debe plata ahora</option>';
    var reemb = reembolsosPendientes();
    $('ingCubreWrap').hidden = S.ingTipo !== 'reembolso' || !reemb.length || !!v15();
    setHTML($('ingCubre'), reemb.map(function (g) {
      return '<label><input type="checkbox" data-cubre="' + esc(g.id) + '"' + (S.ingCubre[g.id] ? ' checked' : '') + '><span class="t">' + esc(g.nota || 'Caja menor') + ' · ' + fCorta(g.fecha) + '</span><span class="v">' + fmt(g.monto) + '</span></label>';
    }).join(''));
    $('ingConcepto').placeholder = { reembolso: 'Ej: Reembolso refrigerios', prestamo: 'Se llena solo', comision: 'Ej: Comisión de diciembre', negocio: 'Ej: Venta de…', extra: 'Ej: Asesoría, taller' }[S.ingTipo] || 'Ej: Regalo';
    $('ingDestinoLbl').textContent = S.ingTipo === 'prestamo' ? 'A dónde vuelve la plata' : 'A dónde va la plata';
    var sug = sugerenciaIngreso();
    if (!S.ingDestinoManual || !S.ingDestino || !destinoValido(S.ingDestino)) { S.ingDestino = sug; S.ingDestinoManual = false; }
    if (document.activeElement !== $('ingDestino')) $('ingDestino').innerHTML = opcionesDestino(S.ingDestino);
    $('ingDestinoSug').textContent = S.ingDestino === sug ? '✓ Sugerido' : 'Sugerido: ' + nombreLugar(sug).replace(/^la /, '');
    var pr = prioridadExtra($('ingFecha').value || hoy());
    $('ingInfoBtn').innerHTML = infoBtn('ingreso');
    $('ingInfoTxt').innerHTML = infoTxt('ingreso', 'Plata por fuera de los honorarios del 15 y del 30 (esos van en Pago). Un préstamo pagado vuelve a donde salió; un reembolso repone primero la caja menor.');
    $('ingSugerido').textContent = '';
    actualizarReparto();
  }
  /* Origen de un préstamo: la misma lista que el destino de un ingreso, sin las deudas. */
  function opcionesOrigen(sel) {
    return '<option value=""' + (sel ? '' : ' selected') + ' disabled>Elija de dónde</option>' + gruposDestino().filter(function (g) { return !/deuda/i.test(g[0]); }).map(function (g) {
      return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === sel ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  /* v15: el 4x1000 de sacar plata de Nu (la Cajita) lo calcula la app en los adelantos del trabajo. */
  function costoPrestamo(monto, origen) { return origen && esCajKey(origen) ? Math.round((Number(monto) || 0) * 0.004) : 0; }
  function actualizarCostoPres() {
    var el = $('presCosto'); if (!el) return;
    var c = S.presTipo === 'trabajo' ? costoPrestamo(num($('presMonto').value), S.presOrigen) : 0;
    el.hidden = !c; el.textContent = c ? '4x1000 al sacarlo de ' + nombreLugar(S.presOrigen).replace(/^la /, 'la ') + ': ' + fmt(c) + '. Sale también de ahí y queda como costo del trabajo.' : '';
  }
  function iniciales(n) { var w = String(n || '?').trim().split(/\s+/); return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase(); }
  function renderPlata() {
    var p = S.per, vista = S.plataVista || 'ing', esTrab = function (x) { return x.tipo === 'trabajo'; };
    var hayTrab = S.prestamos.some(esTrab), dv = S.debenVista || 'personas';
    var pendT = prestamosPendientes(), total = sum(pendT, saldoPrestamo);
    var pend = pendT.filter(function (x) { return dv === 'trabajo' ? esTrab(x) : !esTrab(x); }), totalV = sum(pend, saldoPrestamo);
    var ings = S.ingresos.filter(function (i) { return !INTERNOS[i.tipo] && i.fecha >= p.desde && i.fecha <= p.fin; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : (a.fecha > b.fecha ? -1 : ((a.creado || '') < (b.creado || '') ? 1 : -1)); });
    var reales = ings.filter(ingresoReal);
    var aCaj = sum(reales.filter(function (i) { return destinoDe(i) === 'cajita' || destinoDe(i).indexOf('caj:') === 0; }), ingADestino);
    var extra = sum(reales, function (i) { return i.monto; });
    var actual = p.inicio === periodoDe(hoy()).inicio;
    if (document.documentElement.hasAttribute('data-cielo')) {
      $('plataResumen').className = 'resumen cc-hub';
      setHTML($('plataResumen'), '<p class="cc-k">Todo lo que tiene</p><p class="cc-big"><small>$</small>' + cifra(totalTiene()) + '</p>' +
        '<div class="cc-pie"><span>Sin restar deudas</span></div>' + baldosasCuentas() +
        '<div class="cc-acc3"><button type="button" data-cc-plata-accion="ing" aria-pressed="' + (S.plataForm === 'ing') + '">' + svg('ingreso', 22) + 'Me entró</button>' +
        '<button type="button" data-cc-plata-accion="mover" aria-pressed="false">' + svg('flechas', 22) + 'Moví plata</button>' +
        '<button type="button" data-cc-plata-accion="pres" aria-pressed="' + (S.plataForm === 'pres') + '">' + svg('presta', 22) + 'Presté</button></div>' + filaPagoPlata());
    } else setHTML($('plataResumen'),
      '<p class="eyebrow">Entró extra ' + (actual ? 'esta quincena' : '· ' + esc(perLabel(p))) + '</p><p class="big">' + fmt(extra) + '</p>' +
      '<div class="mini2"><div><span>' + svg('cajita', 15) + 'A la Cajita</span><b>' + fmt(aCaj) + '</b></div><div><span>' + svg('personas', 15) + 'Le deben</span><b>' + fmt(total) + '</b></div></div>');
    document.querySelectorAll('[data-platavista]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-platavista') === vista)); });
    $('formIngreso').hidden = vista !== 'ing'; $('formPrestamo').hidden = vista !== 'pres';
    if (document.documentElement.hasAttribute('data-cielo')) { $('formIngreso').hidden = S.plataForm !== 'ing'; $('formPrestamo').hidden = S.plataForm !== 'pres'; }

    renderFormIngreso();
    if (document.activeElement !== $('presOrigenes')) $('presOrigenes').innerHTML = opcionesOrigen(S.presOrigen);
    var trab = S.presTipo === 'trabajo';
    document.querySelectorAll('[data-prestipo]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-prestipo') === (trab ? 'trabajo' : 'persona'))); });
    $('presPersonaLbl').textContent = trab ? 'Entidad' : 'A quién';
    $('presPersona').placeholder = trab ? 'Ej: FUPET' : 'Nombre';
    $('presNota').placeholder = trab ? 'Para qué' : 'Opcional';
    actualizarCostoPres();
    var personas = {}; S.prestamos.forEach(function (x) { if (x.persona) personas[x.persona.toLowerCase()] = x.persona; });
    $('personasList').innerHTML = Object.keys(personas).map(function (k) { return '<option value="' + esc(personas[k]) + '">'; }).join('');

    var html = '<div class="sec-head e-margin-0" ><h2>Le deben</h2><span class="num">' + fmt(totalV) + '</span></div>' +
      '<div class="seg" role="group" aria-label="Quién le debe"><button type="button" data-debenvista="trabajo" aria-pressed="' + (dv === 'trabajo') + '">Trabajo</button><button type="button" data-debenvista="personas" aria-pressed="' + (dv !== 'trabajo') + '">Personas</button></div>';
    if (dv === 'trabajo') {
      var anio = hoy().slice(0, 4), costoA = sum(S.prestamos.filter(function (x) { return esTrab(x) && x.fecha.slice(0, 4) === anio; }), function (x) { return Number(x.costo) || 0; });
      html += '<div class="mini2 claro"><div><span>Por cobrar</span><b>' + fmt(totalV) + '</b></div><div><span>Costo en ' + anio + ' (4x1000)</span><b>' + fmt(costoA) + '</b></div></div>';
    }
    if (!pend.length) html += '<p class="vacio">' + (dv === 'trabajo' ? 'No tiene plata adelantada por el trabajo.' : 'Nadie le debe.') + '</p>';
    pend.forEach(function (x) {
      var ab = sum(abonos(x.id), function (i) { return i.monto; }), s = saldoPrestamo(x), ab2 = S.presAbierto === x.id;
      html += '<div class="deuda"><button type="button" class="fila-deuda" data-pres-ver="' + esc(x.id) + '" aria-expanded="' + ab2 + '"><span class="avatar">' + esc(iniciales(x.persona)) + '</span>' +
        '<span><b>' + esc(x.persona) + '</b><small>' + (ab ? 'Abonó ' + fmt(ab) + ' · ' : '') + 'desde el ' + fCorta(x.fecha) + '</small></span><b class="s">' + fmt(s) + '</b></button>';
      if (ab2) {
        html += '<div class="kv e-margin-top-8px" ><span>' + (esTrab(x) ? 'Adelantó' : 'Prestó') + ' <b>' + fmt(x.monto) + '</b></span><span>Salió de <b>' + esc(nombreLugar(x.origen)) + '</b></span>' + (Number(x.costo) ? '<span>4x1000 <b>' + fmt(x.costo) + '</b></span>' : '') + '</div>' + (x.nota ? '<p class="hint">' + esc(x.nota) + '</p>' : '');
        if (S.confirmPres === x.id) html += '<div class="botones"><span class="hint">¿Borrar este préstamo?' + (ab ? ' Los pagos ya registrados se conservan.' : '') + '</span><button type="button" class="link peligro" data-pres-borrar-si="' + esc(x.id) + '">Sí, borrar</button><button type="button" class="link" data-pres-no="1">No</button></div>';
        else html += '<div class="botones"><button type="button" class="sec accent" data-pres-cobrar="' + esc(x.id) + '">Me pagó</button><button type="button" class="link" data-pres-borrar="' + esc(x.id) + '">Borrar</button></div>';
      }
      html += '</div>';
    });
    var saldados = S.prestamos.filter(function (x) { return saldoPrestamo(x) <= 0 && (dv === 'trabajo' ? esTrab(x) : !esTrab(x)); }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
    if (saldados.length) {
      html += '<details><summary class="e-font-size-0p95rem">Ya me pagaron (' + saldados.length + ')</summary>' + saldados.map(function (x) {
        var ult = abonos(x.id).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; })[0];
        return '<div class="fecha-item"><b>' + fCorta(x.fecha) + '</b><span>' + esc(x.persona) + (x.nota && esTrab(x) ? ' · ' + esc(x.nota) : '') + ' · ' + fmt(x.monto) + (ult ? ' · pagó el ' + fCorta(ult.fecha) : '') + (Number(x.costo) ? ' · costo ' + fmt(x.costo) : '') + ' ✓</span></div>';
      }).join('') + '</details>';
    }
    var cielo = document.documentElement.hasAttribute('data-cielo');
    if (cielo) { S._debenHtml = html; setHTML($('meDeben'), ''); $('meDeben').hidden = true; } else setHTML($('meDeben'), html);

    var h2 = '<div class="sec-head e-margin-0" ><h2>Entró esta quincena</h2><span class="num">' + perLabel(p) + '</span></div>';
    if (!ings.length) h2 += '<p class="vacio">Nada extra todavía.</p>';
    ings.forEach(function (i) {
      var x = i.tipo === 'prestamo' ? prestamoPorId(i.prestamo) : null;
      var det = (TIPOS_ING[i.tipo] || 'Ingreso') + ' · ' + fCorta(i.fecha) + ' · ' + (destinoDe(i).indexOf('deuda:') === 0 ? 'abono a ' : 'a ') + nombreLugar(destinoDe(i)) + (Number(i.repone) ? ' (' + fmt(i.repone) + ' repuso la caja menor)' : '');
      var grupo = S.ingresos.filter(function (x) { return x.id === (i.grupo || i.id) || (x.grupo && x.grupo === (i.grupo || i.id)); }).length;
      var acc = S.confirmIng === i.id ? (grupo > 1 ? '<span class="hint">Se borran las dos partes del reparto.</span>' : '') + '<button type="button" class="link peligro" data-ing-borrar-si="' + esc(i.id) + '">Sí, borrar</button><button type="button" class="link" data-ing-no="1">No</button>' : '<button type="button" class="link" data-ing-borrar="' + esc(i.id) + '">Borrar</button>';
      h2 += '<div class="mov"><span class="que">' + esc(i.concepto || (x ? 'Pago de ' + x.persona : 'Ingreso')) + '</span><span class="valor ' + (i.monto < 0 ? 'menos' : 'mas') + '">' + (i.monto < 0 ? '' : '+') + fmt(i.monto) + '</span><span class="det">' + esc(det) + '</span><span class="acc">' + acc + '</span></div>';
    });
    if (cielo) { S._ingHtml = h2; S._ingTotal = sum(ings.filter(ingresoReal), function (i) { return i.monto; }); setHTML($('ingresosPer'), ''); $('ingresosPer').hidden = true; } else setHTML($('ingresosPer'), h2);
    if (document.documentElement.hasAttribute('data-cielo')) renderCuentasPlata(p);
  }

