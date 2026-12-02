  /* ===================== 16.2 · Ajustes en dos grupos y Mi plan con su flujo ===================== */
  function renderSeguridad() {
    var on = !!lsGet(LS.bloqueo, null), t = temaActual(), tp = totalesPlan(mesDe(hoy()));
    setHTML($('seguridad'), '<p class="ah-k e-margin-2px-4px-6px" >Su plata</p><div class="lista-aj">' +
      filaAj('lista', 'Mi plan', 'Cómo se reparte lo que entra · queda para guardar ' + fmt(tp.queda) + ' al mes', 'data-aj-vista="plan"') +
      filaAj('cara', 'Face ID', on ? 'Lo pide al abrir la app' : 'Apagado', 'data-faceid="' + (on ? 'off' : 'on') + '" role="switch" aria-checked="' + on + '"', '<span class="switch' + (on ? ' on' : '') + '" aria-hidden="true"><i></i></span>') +
      filaAj('luna', 'Cielo', { auto: 'Según la hora: el sol de Medellín', noche: 'Siempre de noche', dia: 'Siempre de día' }[t], 'data-aj-vista="tema"') + '</div>' +
      '<p class="ah-k e-margin-18px-4px-6px" >La app</p><div class="lista-aj">' +
      filaAj('tabla', 'Mis datos en Excel', 'Gastos, ingresos, deudas y más', 'data-descargar-datos="1"', '<span class="f">' + svg('saque', 16) + '</span>') +
      filaAj('refrescar', 'Conexión y actualización', 'Versión ' + VERSION_APP + ' · ' + (COLA.length ? COLA.length + ' cambios por guardar' : 'todo guardado'), 'data-aj-vista="conexion"') +
      filaAj('info', 'Primeros pasos y ayuda', 'Para quien empieza: cómo se usa cada parte', 'data-ah-ayuda="1"') + '</div>' +
      '<p class="hint e-text-align-center-margin-10px-0-0" >El ojo de arriba oculta las cifras con un toque.</p>');
  }
  function opcMesAj(sel, vacio) {
    var h = '<option value="">' + esc(vacio) + '</option>', m = addMes(mesDe(hoy()), -14), ya = false;
    for (var i = 0; i < 40; i++) { h += '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + esc(mesLabel(m)) + '</option>'; if (m === sel) ya = true; m = addMes(m, 1); }
    if (sel && !ya) h = '<option value="' + esc(sel) + '" selected>' + esc(mesLabel(sel)) + '</option>' + h;
    return h;
  }
  /* El flujo: de lo que entra, cuánto sale fijo, cuánto va al día a día, a los bolsillos y a la Cajita. */
  function flujoDe(v) {
    if (v === '15' || v === '30') {
      var q = periodoDe(hoy()); for (var k = 0; k < 3 && q.tipo !== v; k++) q = perSig(q);
      var it = itemsPago(q), dia = sum(it.bol.filter(esDia), function (c) { return presPer(c, q); });
      return { titulo: 'Entra el ' + fCorta(q.inicio), entra: it.tIng, fijo: it.tFij, dia: dia, bols: it.tBol - dia, caj: it.cajDef };
    }
    var tp = totalesPlan(mesDe(hoy()));
    return { titulo: 'Entra en ' + mesLabel(mesDe(hoy())).split(' ')[0], entra: tp.entra, fijo: tp.fijo, dia: tp.dia, bols: tp.bols, caj: tp.queda - tp.bols };
  }
  function flujoPlan() {
    var v = S.mpVista || 'mes', f = flujoDe(v), tot = Math.max(1, f.entra);
    var parts = [['Sale fijo', f.fijo, '#FF8A7A'], ['El día a día', f.dia, '#6FA8FF'], ['Bolsillos', f.bols, '#F5C84C'], [nombreAhorro().split(' ')[0] === 'Cajita' ? 'Cajita' : nombreAhorro(), f.caj, '#5BD9B5']].filter(function (p) { return p[1] > 0; });
    var W = 340, H = 160, gap = 6, avail = H - gap * Math.max(0, parts.length - 1), sy = 0, ty = 0, used = sum(parts, function (p) { return p[1]; }), base = Math.max(tot, used);
    var svgH = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><rect x="0" y="0" width="14" height="' + H + '" rx="5" fill="rgba(233,230,255,.9)"/>';
    parts.forEach(function (p) {
      var hs = p[1] / base * H, h = p[1] / base * avail, a1 = sy, a2 = sy + hs, b1 = ty, b2 = ty + h;
      svgH += '<path d="M14 ' + a1 + ' C' + (W * .5) + ' ' + a1 + ' ' + (W * .5) + ' ' + b1 + ' ' + (W - 14) + ' ' + b1 + ' L' + (W - 14) + ' ' + b2 + ' C' + (W * .5) + ' ' + b2 + ' ' + (W * .5) + ' ' + a2 + ' 14 ' + a2 + ' Z" fill="' + p[2] + '" opacity=".42"/>' +
        '<rect x="' + (W - 14) + '" y="' + b1 + '" width="14" height="' + Math.max(2, h) + '" rx="5" fill="' + p[2] + '"/>';
      sy = a2; ty = b2 + gap;
    });
    svgH += '</svg>';
    var ley = parts.map(function (p) { return '<span><i style="background:' + p[2] + '"></i>' + esc(p[0]) + '</span><span class="p">' + String(Math.round(p[1] / tot * 1000) / 10).replace('.', ',') + ' %</span><b class="num">' + fmt(p[1]) + '</b>'; }).join('');
    return '<div class="mp-seg">' + [['mes', 'Mes'], ['15', 'Pago del 15'], ['30', 'Pago del 30']].map(function (x) { return '<button type="button" data-mp-vista="' + x[0] + '" aria-pressed="' + (v === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<section class="ah-v mp-flujo"><p class="k">' + esc(f.titulo) + '</p><p class="v num">' + fmt(f.entra) + '</p>' + (f.entra > 0 ? svgH + '<div class="mp-ley">' + ley + '</div>' : '<p class="ah-nota">No hay ingresos anotados para ese pago.</p>') +
      (f.caj < 0 ? '<p class="ah-nota e-color-ffb0a6" >Sale más de lo que entra: faltan ' + fmt(-f.caj) + '.</p>' : '') + '</section>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-mp-vista]'))) { S.mpVista = b.getAttribute('data-mp-vista'); renderAjustes(); return; }
    if (t.closest('[data-ah-ayuda]')) { S.hoja = 'ayuda'; renderHoja(); return; }
    if (t.closest('[data-mp-deshacer]')) { deshacerPlan(); return; }
  });
  /* Se guarda solo: al cambiar cualquier dato de Mi plan. "Deshacer" vuelve a como estaba. */
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.closest || !el.closest('#ajustesBody') || el.closest('.mp-seg')) return;
    clearTimeout(S.mpT); S.mpT = setTimeout(autoGuardarPlan, 500);
  });
  function autoGuardarPlan() {
    if (!$('ajustesBody') || $('ajustesCard').hidden) return;
    S.mpAntes = { cats: clone(S.cats || []), plan: clone(S.plan || {}) };
    S.mpAuto = true; try { guardarAjustes(); } finally { S.mpAuto = false; }
    var el = $('mpGuardado'); if (!el) { el = document.createElement('div'); el.id = 'mpGuardado'; el.className = 'mp-guardado'; document.body.appendChild(el); }
    el.innerHTML = '<span>✓ Guardado</span><button type="button" data-mp-deshacer="1">Deshacer</button>'; el.hidden = false;
    clearTimeout(S.mpT2); S.mpT2 = setTimeout(function () { el.hidden = true; }, 4000);
  }
  function deshacerPlan() {
    var a = S.mpAntes; if (!a) return;
    guardarVarios([['config', 'presupuesto', { categorias: a.cats }], ['config', 'plan', a.plan]]);
    S.mpAntes = null; var el = $('mpGuardado'); if (el) el.hidden = true;
    renderAjustes(); toast('Listo: volvió a como estaba.');
  }
