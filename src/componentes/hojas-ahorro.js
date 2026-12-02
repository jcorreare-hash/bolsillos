  /* ===================== 16.2 · Hojas de Ahorro: agregar, retirar, entrega de la natillera y ahorro nuevo ===================== */
  function hojaAgregar(key) {
    var A = S.ah || (S.ah = {}), principal = key === 'cajita', cj = principal ? null : cajExtra(key.slice(4)), tp = principal ? 'cajita' : tipoAh(cj);
    var nombre = principal ? nombreAhorro() : cj.nombre, saldo = saldoCaj(key), tz = tasaDeCaj(key), v = num(A.monto), pr = porRepartirHoy();
    var orig = lugaresPlata().filter(function (x) { return x.v !== key && !x.nu; }), de = A.de || (orig[0] && orig[0].v);
    var h = '<div class="asa"></div><div class="h1">' + (tp === 'natillera' ? 'Aporte a ' : (tp === 'efectivo' ? 'Guardar en ' : 'Agregar a ')) + esc(nombre) + '<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<div class="ah-escena">' + (tp === 'cajita' ? cajitaSvg(96, false) : '<span class="ah-ic grande ah-t-' + TIPOS_AH[tp].c + '">' + icoAh(tp, 40) + '</span>') + '</div>' +
      '<label class="cc-monto"><small>$</small><input id="ahMonto" type="text" inputmode="numeric" placeholder="0" value="' + esc(A.monto || '') + '" aria-label="Cuánto"></label>' +
      (pr > 0 && tp !== 'efectivo' ? '<div class="ah-chips"><button type="button" data-ah-todo="' + pr + '">Todo lo que sobra · <b class="num">' + fmt(pr) + '</b></button></div>' : '') +
      '<div class="ah-filas"><div class="f"><span>Sale de</span><select id="ahDe" data-ah-campo="1">' + orig.map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === de ? ' selected' : '') + '>' + esc(x.n) + ' · ' + fmt(x.s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="f"><span>Quedaría en ' + esc(nombre) + '</span><b class="num" id="ahQueda">' + fmt(saldo + v) + '</b></div>' +
      (tz ? '<div class="f"><span>Con eso gana al día</span><b class="num ok" id="ahGana">≈ ' + fmt(ganaDia(saldo + v, tz)) + '</b></div>' : '') + '</div>' +
      '<button type="button" class="primary" data-ah-agregar="' + esc(key) + '" style="width:100%;margin-top:14px">' + (v ? 'Agregar ' + fmt(v) : 'Agregar') + '</button>' +
      '<p class="cc-nota e-text-align-center" >Hágalo también en la app del banco: aquí queda anotado.</p>';
    return h;
  }
  function hojaRetirar(key) {
    var A = S.ah || (S.ah = {}), principal = key === 'cajita', cj = principal ? null : cajExtra(key.slice(4)), nombre = principal ? nombreAhorro() : cj.nombre;
    var saldo = saldoCaj(key), tz = tasaDeCaj(key), v = Math.min(num(A.monto), Math.max(0, saldo)), para = A.para || 'emergencia';
    var dest = lugaresPlata().filter(function (x) { return x.v !== key && !x.nu; }), a = A.a || (dest[0] && dest[0].v), lA = lugarPlata(a) || dest[0], deNu = principal || (cj && (cj.tipo || 'cajita') === 'cajita');
    var gmf = deNu && lA && !lA.nu ? Math.round(v * 0.004) : 0;
    var h = '<div class="asa"></div><div class="h1">' + (cj && cj.tipo === 'efectivo' ? 'Saqué de ' : 'Retirar de ') + esc(nombre) + '<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<label class="cc-monto"><small>$</small><input id="ahMonto" type="text" inputmode="numeric" placeholder="0" value="' + esc(A.monto || '') + '" aria-label="Cuánto saca"></label>' +
      '<p class="ah-k e-margin-12px-2px-6px" >¿Para qué es?</p><div class="ah-chips iz">' + [['emergencia', 'Una emergencia'], ['planeado', 'Algo planeado'], ['prestar', 'Prestarle a alguien'], ['otro', 'Otra cosa']].map(function (p) { return '<button type="button" data-ah-para="' + p[0] + '" aria-pressed="' + (para === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      (para === 'prestar' ? '<div class="e-margin-top-10px"><label class="lbl" for="ahPersona">¿A quién?</label><input id="ahPersona" type="text" maxlength="40" autocapitalize="words" value="' + esc(A.persona || '') + '"></div>' : '');
    if (principal) {
      var r0 = respaldoCalc(0), r1 = respaldoCalc(v + gmf), mc = metaColchon(), p0 = mc ? Math.round(saldo / mc * 100) : 0, p1 = mc ? Math.round(Math.max(0, saldo - v - gmf) / mc * 100) : 0;
      h += '<div class="ah-imp" id="ahImp"><div class="f"><span>Meses de respaldo</span><b><s>' + mesesCorto(r0.meses) + '</s> ' + mesesCorto(r1.meses) + ' meses</b></div>' +
        (tz ? '<div class="f"><span>Gana al día</span><b><s>' + fmt(ganaDia(saldo, tz)) + '</s> ' + fmt(ganaDia(Math.max(0, saldo - v - gmf), tz)) + '</b></div>' : '') +
        '<div class="f"><span>Meta del fondo</span><b><s>' + p0 + ' %</s> ' + p1 + ' %</b></div></div>';
    }
    h += '<div class="ah-filas">' + (para !== 'prestar' ? '<div class="f"><span>Va a</span><select id="ahA" data-ah-campo="1">' + dest.map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === a ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select></div>' : '') +
      (gmf ? '<div class="f"><span>4x1000 de ' + esc(entidadNu()) + '</span><b class="num">' + fmt(gmf) + '</b></div>' : '');
    if (principal) { var rep = proyeccionCajita(8).filter(function (x) { return x.aporte > 0; })[0]; if (rep) h += '<div class="f"><span>El plan lo repone</span><b>el ' + fCorta(rep.fecha) + '</b></div>'; }
    h += '</div><button type="button" class="primary" data-ah-retirar="' + esc(key) + '" style="width:100%;margin-top:14px;background:var(--surface-2);color:var(--ink)">' + (v ? 'Retirar ' + fmt(v) : 'Retirar') + '</button>' +
      '<p class="cc-nota e-text-align-center" >No se lo prohíbe: le muestra lo que cuesta antes de sacar.' + (para === 'prestar' ? ' Queda anotado en Le deben.' : '') + '</p>';
    return h;
  }
  function hojaEntrega(key) {
    var A = S.ah || (S.ah = {}), cj = cajExtra(key.slice(4)); if (!cj) return '';
    var aporto = Math.max(0, saldoCaj(key)), rec = num(A.monto), dl = cj.deuda ? deudaPorId(cj.deuda) : null, deb = dl ? Math.max(0, saldoDeuda(dl)) : 0, dif = rec - deb;
    var dest = lugaresPlata().filter(function (x) { return x.v !== key; }), a = A.a || 'cajita';
    var h = '<div class="asa"></div><div class="h1">Me entregaron la natillera<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<p class="hint e-margin-0-2px-6px" >Anote lo que le reconocieron y la app hace el cruce' + (dl ? ' con el préstamo' : '') + '.</p>' +
      '<div class="ah-filas"><div class="f"><span>Usted aportó</span><b class="num">' + fmt(aporto) + '</b></div></div>' +
      '<p class="ah-k e-margin-12px-2px-0" >Le reconocieron (ahorro + ganancias)</p><label class="cc-monto"><small>$</small><input id="ahMonto" type="text" inputmode="numeric" placeholder="0" value="' + esc(A.monto || '') + '"></label>';
    if (rec > 0) {
      h += '<div class="ah-res">' + (dl ? '<div class="f"><span>Le reconocieron</span><b class="num">' + fmt(rec) + '</b></div><div class="f"><span>Préstamo que se cruza</span><b class="num">− ' + fmt(deb) + '</b></div>' +
        '<div class="f tot"><span><b>' + (dif < 0 ? 'Le toca poner' : 'Le toca recibir') + '</b></span><b class="num">' + fmt(Math.abs(dif)) + '</b></div>' : '<div class="f tot"><span><b>Le toca recibir</b></span><b class="num">' + fmt(rec) + '</b></div>') + '</div>' +
        '<div class="ah-filas"><div class="f"><span>Ganó en la natillera</span><b class="num ' + (rec - aporto >= 0 ? 'ok' : '') + '">' + (rec - aporto >= 0 ? '+ ' : '− ') + fmt(Math.abs(rec - aporto)) + '</b></div>' +
        (dif !== 0 ? '<div class="f"><span>' + (dif < 0 ? 'Sale de' : 'Entra a') + '</span><select id="ahA" data-ah-campo="1">' + dest.filter(function (x) { return dif < 0 ? !x.nu : true; }).map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === (dif < 0 ? (A.a || dest[0].v) : a) ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select></div>' : '') + '</div>' +
        '<div class="ah-chk">' + (dl ? '<p>✓ La deuda de ' + esc(dl.nombre) + ' queda en $ 0</p>' : '') + '<p>✓ Se cierra esta natillera y su cuota sale del ritual</p><p>✓ La ganancia queda en el resumen del año</p></div>' +
        '<button type="button" class="primary" data-ah-entrega="' + esc(key) + '" style="width:100%;margin-top:14px">Registrar la entrega</button>';
    }
    return h;
  }
  /* Ahorro nuevo en 4 pasos: tipo, nombre, cómo se llena y hasta cuándo. */
  function hojaNuevoAh() {
    var N = S.ahN || (S.ahN = { tipo: 'cajita' }), tp = N.tipo, t = hoy();
    var h = '<div class="asa"></div><div class="h1">Nuevo ahorro<button type="button" class="cc-cerrar" data-cc-cerrar="1" aria-label="Cerrar">' + svg('cerrar', 16) + '</button></div>' +
      '<div class="ah-paso"><span class="nu">1</span><div><b>¿Dónde lo guarda?</b><div class="ah-tipos">' + ['cajita', 'natillera', 'cdt', 'efectivo'].map(function (k) { return '<button type="button" data-ah-ntipo="' + k + '" aria-pressed="' + (tp === k) + '"><i class="ah-t-' + TIPOS_AH[k].c + '">' + (k === 'cajita' ? cajitaSvg(44, false, 'mini') : icoAh(k, 24)) + '</i>' + esc(k === 'efectivo' ? 'Efectivo' : TIPOS_AH[k].n) + '</button>'; }).join('') + '</div><small>' + esc(TIPOS_AH[tp].s) + '</small></div></div>' +
      '<div class="ah-paso"><span class="nu">2</span><div><b>Nombre</b><input id="nwNombre" type="text" maxlength="30" autocapitalize="sentences" value="' + esc(N.nombre || '') + '" placeholder="' + ({ cajita: 'Ej: Moto, Viaje', natillera: 'Ej: Natillera de la familia', cdt: 'Ej: CDT Bancolombia', efectivo: 'Ej: Alcancía' }[tp]) + '"></div></div>';
    if (tp === 'natillera') {
      h += '<div class="ah-paso"><span class="nu">3</span><div><b>Cómo se llena</b><div class="row2"><div><label class="lbl" for="nwAporte">Aporte de ahorro</label><input id="nwAporte" type="text" inputmode="numeric" value="' + esc(N.aporte || '') + '" placeholder="$ 0"></div>' +
        '<div><label class="lbl" for="nwExtra">Extra (pollas, rifas)</label><input id="nwExtra" type="text" inputmode="numeric" value="' + esc(N.extra || '') + '" placeholder="$ 0"></div></div>' +
        '<label class="lbl">Con el pago del</label><div class="ah-chips iz">' + ['15', '30'].map(function (d) { return '<button type="button" data-ah-ndia="' + d + '" aria-pressed="' + ((N.dia || '30') === d) + '">' + d + '</button>'; }).join('') + '</div>' +
        '<label class="ah-sw"><input type="checkbox" id="nwRitual"' + (N.ritual !== false ? ' checked' : '') + '><span><b>Regla automática</b><small>La cuota sale sola en el ritual de cada pago; el extra cuenta como gasto.</small></span></label></div></div>' +
        '<div class="ah-paso"><span class="nu">4</span><div><b>Hasta cuándo</b><div class="row2"><div><label class="lbl" for="nwEntrega">Entrega</label><select id="nwEntrega">' + opcMeses(N.entrega || addMes(mesDe(t), 11), -1, 26) + '</select></div>' +
        '<div><label class="lbl" for="nwYa">Ya llevo</label><input id="nwYa" type="text" inputmode="numeric" value="' + esc(N.ya || '') + '" placeholder="$ 0"></div></div>' +
        '<label class="lbl" for="nwDeuda">¿Le prestó? (se cruza en la entrega)</label><select id="nwDeuda"><option value="">No me ha prestado</option>' + S.deudas.filter(function (d) { return !d.tarjeta && saldoDeuda(d) > 0; }).map(function (d) { return '<option value="' + esc(d.id) + '"' + (N.deuda === d.id ? ' selected' : '') + '>' + esc(d.nombre) + ' · ' + fmt(saldoDeuda(d)) + '</option>'; }).join('') + '</select></div></div>';
    } else if (tp === 'cdt') {
      h += '<div class="ah-paso"><span class="nu">3</span><div><b>El CDT</b><div class="row2"><div><label class="lbl" for="nwYa">Monto</label><input id="nwYa" type="text" inputmode="numeric" value="' + esc(N.ya || '') + '" placeholder="$ 0"></div>' +
        '<div><label class="lbl" for="nwTasa">Tasa (% E.A.)</label><input id="nwTasa" type="text" inputmode="decimal" value="' + esc(N.tasa || '') + '" placeholder="Ej: 10"></div></div></div></div>' +
        '<div class="ah-paso"><span class="nu">4</span><div><b>Hasta cuándo</b><div class="row2"><div><label class="lbl" for="nwAbrio">Lo abrió el</label><input id="nwAbrio" type="date" value="' + esc(N.abrio || t) + '"></div>' +
        '<div><label class="lbl" for="nwPlazo">Plazo</label><select id="nwPlazo">' + [90, 180, 360, 540, 720].map(function (d) { return '<option value="' + d + '"' + (String(N.plazo || 180) === String(d) ? ' selected' : '') + '>' + d + ' días</option>'; }).join('') + '</select></div></div>' +
        '<small>La app le muestra lo que va ganando y le avisa una semana antes de que venza.</small></div></div>';
    } else {
      h += '<div class="ah-paso"><span class="nu">3</span><div><b>' + (tp === 'efectivo' ? 'Cuánto tiene hoy' : 'Cuánto tiene y cuánto rinde') + '</b><div class="row2"><div><label class="lbl" for="nwYa">Tiene hoy</label><input id="nwYa" type="text" inputmode="numeric" value="' + esc(N.ya || '') + '" placeholder="$ 0"></div>' +
        (tp === 'cajita' ? '<div><label class="lbl" for="nwTasa">Tasa (% E.A.)</label><input id="nwTasa" type="text" inputmode="decimal" value="' + esc(N.tasa || tasaCajTxt(tasaCajita())) + '"></div>' : '<div></div>') + '</div></div></div>' +
        '<div class="ah-paso"><span class="nu">4</span><div><b>Meta (opcional)</b><input id="nwMeta" type="text" inputmode="numeric" value="' + esc(N.meta || '') + '" placeholder="$ 0"><small>' + (tp === 'efectivo' ? 'Cuenta en sus meses de respaldo porque la puede usar ya.' : 'Para llenarla, use Agregar en su ficha.') + '</small></div></div>';
    }
    return h + '<button type="button" class="primary e-width-100pct-margin-top-14px" data-ah-crear="1" >Crear ' + esc(tp === 'efectivo' ? 'efectivo guardado' : TIPOS_AH[tp].n.split(' ')[0].toLowerCase()) + '</button>';
  }
  function opcMeses(sel, desde, n) {
    var m = addMes(mesDe(hoy()), desde || 0), h = '';
    for (var i = 0; i < (n || 24); i++) { h += '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + esc(mesLabel(m)) + '</option>'; m = addMes(m, 1); }
    return h;
  }
  function hojaExtra(h) {
    var p = h.split('|');
    if (p[0] === 'agregar') return hojaAgregar(p[1]);
    if (p[0] === 'retirar') return hojaRetirar(p[1]);
    if (p[0] === 'entrega') return hojaEntrega(p[1]);
    if (h === 'ahorro-nuevo') return hojaNuevoAh();
    if (typeof hojaExtra2 === 'function') return hojaExtra2(h);
    return '';
  }
  function leerAh() {
    var A = S.ah || (S.ah = {}); ['ahMonto', 'ahDe', 'ahA', 'ahPersona'].forEach(function (id) { var e = $(id); if (e) A[{ ahMonto: 'monto', ahDe: 'de', ahA: 'a', ahPersona: 'persona' }[id]] = e.value; });
    var N = S.ahN; if (N) ['nwNombre', 'nwAporte', 'nwExtra', 'nwEntrega', 'nwYa', 'nwDeuda', 'nwTasa', 'nwAbrio', 'nwPlazo', 'nwMeta'].forEach(function (id) { var e = $(id); if (e) N[id.slice(2).toLowerCase()] = e.value; });
    if (N && $('nwRitual')) N.ritual = $('nwRitual').checked;
    return A;
  }
  function animarCajita(antes) {
    S.cajMoneda = Date.now(); render();
    var el = document.querySelector('[data-ah-saldo]'); if (!el) return;
    var fin = Number(el.getAttribute('data-ah-saldo')) || 0, t0 = performance.now();
    (function paso(ts) {
      var p = Math.min(1, (ts - t0) / 1100), v = antes + (fin - antes) * (1 - Math.pow(1 - p, 3)), e2 = document.querySelector('[data-ah-saldo]'); if (!e2) return;
      e2.textContent = fmt(Math.round(v));
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest) return;
    if ((b = t.closest('[data-caj-tapa]'))) { S.cajAbierta = !S.cajAbierta; render(); return; }
    if ((b = t.closest('[data-ah-mas]'))) { var k = b.getAttribute('data-ah-mas'); S.ahMas = S.ahMas === k ? null : k; render(); return; }
    if ((b = t.closest('[data-ah-libreta]'))) { var lk = b.getAttribute('data-ah-libreta'); S.ahLibreta = S.ahLibreta === lk ? null : lk; render(); return; }
    if ((b = t.closest('[data-ah-hoja]'))) { S.ah = {}; S.ahMas = null; S.hoja = b.getAttribute('data-ah-hoja'); renderHoja(); return; }
    if ((b = t.closest('[data-ah-nuevo]'))) { S.ahN = { tipo: b.getAttribute('data-ah-nuevo') }; S.hoja = 'ahorro-nuevo'; renderHoja(); return; }
    if ((b = t.closest('[data-ah-ntipo]'))) { leerAh(); S.ahN.tipo = b.getAttribute('data-ah-ntipo'); renderHoja(); return; }
    if ((b = t.closest('[data-ah-ndia]'))) { leerAh(); S.ahN.dia = b.getAttribute('data-ah-ndia'); renderHoja(); return; }
    if ((b = t.closest('[data-ah-todo]'))) { var A0 = leerAh(); A0.monto = miles(Number(b.getAttribute('data-ah-todo'))); var pa = catPorAsignar(); if (pa) A0.de = 'bol:' + pa.id; renderHoja(); return; }
    if ((b = t.closest('[data-ah-para]'))) { var A1 = leerAh(); A1.para = b.getAttribute('data-ah-para'); renderHoja(); return; }
    if ((b = t.closest('[data-ah-agregar]'))) { guardarAgregarAh(b.getAttribute('data-ah-agregar')); return; }
    if ((b = t.closest('[data-ah-retirar]'))) { guardarRetirarAh(b.getAttribute('data-ah-retirar')); return; }
    if ((b = t.closest('[data-ah-entrega]'))) { guardarEntregaNat(b.getAttribute('data-ah-entrega')); return; }
    if (t.closest('[data-ah-crear]')) { crearAhorro(); return; }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.getAttribute && e.target.getAttribute('data-ah-campo')) { leerAh(); renderHoja(); } });
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'ahMonto') return;
    var A = leerAh(), v = num(A.monto), h = S.hoja || '', key = h.split('|')[1];
    if (h.indexOf('agregar|') === 0) {
      var s = saldoCaj(key), tz = tasaDeCaj(key), q = $('ahQueda'), g = $('ahGana'), bt = document.querySelector('[data-ah-agregar]');
      if (q) q.textContent = fmt(s + v); if (g) g.textContent = '≈ ' + fmt(ganaDia(s + v, tz)); if (bt) bt.textContent = v ? 'Agregar ' + fmt(v) : 'Agregar';
    } else if (h.indexOf('retirar|') === 0 || h.indexOf('entrega|') === 0) {
      clearTimeout(S.ahT); S.ahT = setTimeout(function () { var el = $('ahMonto'), pos = el ? el.selectionStart : null; renderHoja(); var e2 = $('ahMonto'); if (e2) { e2.focus(); try { e2.setSelectionRange(pos, pos); } catch (x) { } } }, 450);
    }
  });
  function guardarAgregarAh(key) {
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var A = leerAh(), v = num(A.monto), de = lugarPlata(A.de) || lugaresPlata().filter(function (x) { return !x.nu; })[0], nombre = nombreCaj(key);
    if (v <= 0) { toast('Escriba cuánto.'); return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    var antes = saldoCaj(key), f = hoy();
    guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: v, tipo: 'mover', origen: de.v, destino: key, concepto: 'A ' + nombre, creado: ahoraISO() });
    S.hoja = null; S.ah = null; renderHoja();
    if (key === 'cajita') animarCajita(antes); else render();
    toast('Agregó ' + fmt(v) + ' a ' + nombre + '. Hágalo también en el banco.');
  }
  function guardarRetirarAh(key) {
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var A = leerAh(), v = num(A.monto), para = A.para || 'emergencia', nombre = nombreCaj(key), saldo = saldoCaj(key), f = hoy();
    if (v <= 0) { toast('Escriba cuánto saca.'); return; }
    if (v > saldo + 1) { toast('Solo tiene ' + fmt(saldo) + ' en ' + nombre + '.'); return; }
    var cj = key === 'cajita' ? null : cajExtra(key.slice(4)), deNu = !cj || (cj.tipo || 'cajita') === 'cajita';
    if (para === 'prestar') {
      var per = String(A.persona || '').trim(); if (!per) { toast('Escriba a quién le prestó.'); return; }
      guardar('prestamos', nuevoId(), { persona: per, monto: v, fecha: f, mes: mesDe(f), origen: key, nota: 'Desde ' + nombre, creado: ahoraISO() });
      toast('Préstamo a ' + per + ' anotado en Le deben.');
    } else {
      var a = lugarPlata(A.a) || lugaresPlata().filter(function (x) { return !x.nu && x.v !== key; })[0], doc = { fecha: f, mes: mesDe(f), monto: v, tipo: 'mover', origen: key, destino: a.v, concepto: ({ emergencia: 'Emergencia', planeado: 'Algo planeado', otro: 'Retiro' }[para]) + ' · de ' + nombre, creado: ahoraISO() };
      if (deNu && !a.nu) doc.costo = Math.round(v * 0.004);
      guardar('ingresos', nuevoId(), doc);
      toast('Sacó ' + fmt(v) + ' de ' + nombre + ' a ' + a.n + (doc.costo ? ' (4x1000: ' + fmt(doc.costo) + ')' : '') + '.');
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    S.hoja = null; S.ah = null; renderHoja(); render();
  }
  function guardarEntregaNat(key) {
    if (S.puenteV < 2) { toast('Primero actualice el puente de su hoja.'); return; }
    var A = leerAh(), rec = num(A.monto), cj = cajExtra(key.slice(4)), f = hoy(); if (!cj || rec <= 0) { toast('Escriba lo que le reconocieron.'); return; }
    var aporto = Math.max(0, saldoCaj(key)), gan = rec - aporto, dl = cj.deuda ? deudaPorId(cj.deuda) : null, deb = dl ? Math.max(0, saldoDeuda(dl)) : 0, dif = rec - deb;
    if (gan !== 0) guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: gan, tipo: gan > 0 ? 'otro' : 'ajuste', destino: key, concepto: gan > 0 ? 'Ganancia de ' + cj.nombre : 'Descuento de ' + cj.nombre, creado: ahoraISO() });
    var fAb = dl && dl.fechaBase && dl.fechaBase >= f ? addDias(dl.fechaBase, 1) : f;
    if (dl && deb > 0) guardar('abonos', nuevoId(), { deuda: dl.id, monto: deb, fecha: fAb, mes: mesDe(fAb), origen: key, nota: 'Cruce con ' + cj.nombre, creado: ahoraISO() });
    if (dif < 0) { var de = lugarPlata(A.a) || lugaresPlata().filter(function (x) { return !x.nu; })[0]; guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: -dif, tipo: 'mover', origen: de.v, destino: key, concepto: 'Diferencia del cruce con ' + cj.nombre, creado: ahoraISO() }); }
    else if (dif > 0) { var a = lugarPlata(A.a) || lugarPlata('cajita'); guardar('ingresos', nuevoId(), { fecha: f, mes: mesDe(f), monto: dif, tipo: 'mover', origen: key, destino: a.v, concepto: 'Entrega de ' + cj.nombre, creado: ahoraISO() }); }
    planCon(function (pl) {
      (pl.cajitas || []).forEach(function (c) { if (c.id === cj.id) { c.cerrada = f; c.entregada = { fecha: f, reconocido: rec, ganancia: gan }; } });
      (pl.fijos || []).forEach(function (x) { if (x.ahorro === key) x.hasta = mesDe(f); });
    });
    S.hoja = null; S.ah = null; renderHoja(); render();
    toast(dif < 0 ? 'Entrega registrada: puso ' + fmt(-dif) + ' y la deuda quedó en $ 0.' : 'Entrega registrada' + (dif > 0 ? ': recibió ' + fmt(dif) : '') + '.');
  }
  function crearAhorro() {
    leerAh(); var N = S.ahN || {}, tp = N.tipo || 'cajita', nombre = String(N.nombre || '').trim(), t = hoy(), ya = num(N.ya);
    if (!nombre) { toast('Escríbale un nombre.'); return; }
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), c = { id: id, nombre: nombre, tipo: tp, saldoBase: ya, fechaBase: t, baseCreado: ahoraISO(), meta: num(N.meta) || 0, tasa: 0 };
    if (tp === 'cajita') { var ts = leerTasa(N.tasa); c.tasa = ts == null ? tasaCajita() : ts; }
    if (tp === 'cdt') { var tc = leerTasa(N.tasa); if (!ya || tc == null) { toast('Escriba el monto y la tasa del CDT.'); return; } c.tasa = tc; c.fechaBase = N.abrio || t; c.vence = addDias(c.fechaBase, Number(N.plazo) || 180); }
    if (tp === 'natillera') {
      var ap = num(N.aporte), ex = num(N.extra); if (!ap) { toast('Escriba el aporte de ahorro.'); return; }
      c.aporte = ap; c.extra = ex; c.dia = N.dia || '30'; c.desde = t; c.entrega = (N.entrega || addMes(mesDe(t), 11)) + '-' + pad(Math.min(28, Number(c.dia) === 15 ? 15 : 28)); if (N.deuda) c.deuda = N.deuda;
    }
    planCon(function (pl) {
      pl.cajitas = (pl.cajitas || []).concat([c]);
      if (tp === 'natillera' && N.ritual !== false) pl.fijos = (pl.fijos || []).concat([{ id: 'nat-' + id, nombre: nombre + ' (ahorro' + (c.extra ? ' y pollas' : '') + ')', monto: c.aporte + (c.extra || 0), dia: Number(c.dia), desde: mesDe(t), hasta: mesDe(c.entrega), ahorro: 'caj:' + id, ahorroMonto: c.aporte }]);
    });
    S.hoja = null; S.ahN = null; renderHoja(); render(); toast(nombre + ' creado.');
  }

  /* El aporte de una natillera marcado en el ritual suma a su saldo (solo la parte de ahorro; el extra es gasto). */
  function movsCaj(key) {
    var principal = !key || key === 'cajita'; key = principal ? 'cajita' : key;
    var cj = cfgCaj(key), out = [], rid = principal ? '' : key.slice(4);
    if (principal) Object.keys(S.pagos).forEach(function (k) { var m = marca(k, 'cajita'); if (m && m.hecho && marcaDespues(k, m, cj)) out.push({ f: entroPago(k), v: Number(m.monto) || 0 }); });
    planL('fijos').forEach(function (fj) { if (fj.ahorro !== key) return; Object.keys(S.pagos).forEach(function (k) { var m = marca(k, 'fijo:' + fj.id); if (m && m.hecho && marcaDespues(k, m, cj)) out.push({ f: entroPago(k), v: Number(fj.ahorroMonto) || 0 }); }); });
    S.ingresos.forEach(function (i) {
      if (!despuesDeBase(i.fecha, i.creado, cj)) return;
      if (destinoDe(i) === key) out.push({ f: i.fecha, v: ingADestino(i) });
      if (i.tipo === 'mover' && i.origen === key) out.push({ f: i.fecha, v: -(Number(i.monto) || 0) - (Number(i.costo) || 0) });
    });
    S.prestamos.forEach(function (x) { if (x.origen === key && despuesDeBase(x.fecha, x.creado, cj)) out.push({ f: x.fecha, v: -((Number(x.monto) || 0) + (Number(x.costo) || 0)) }); });
    S.abonos.forEach(function (a) { if (a.origen === key && despuesDeBase(a.fecha, a.creado, cj)) out.push({ f: a.fecha, v: -(Number(a.monto) || 0) }); });
    S.retiros.forEach(function (r) { if ((r.cajita || '') === rid && despuesDeBase(r.fecha, r.creado, cj)) out.push({ f: r.fecha, v: -(Number(r.monto) || 0) }); });
    return out;
  }
