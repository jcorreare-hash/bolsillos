  /* ===================== v17 · El escudo del día de pago y el + con menú =====================
     El escudo no está siempre: sale el día de pago (o cuando entra un ingreso) y se va solo al terminar de repartir.
     Primero pregunta "¿Ya le llegó?"; con el pago marcado, "Primero repártalo". "Después" lo achica a una línea hasta
     el día siguiente (en este celular): no se puede ignorar para siempre, pero nunca bloquea. */
  function estadoEscudo() {
    var p = periodoRitual(); if (!p || p.pago > hoy() || p.inicio < inicioApp()) return null;
    var it = itemsPago(p); if (!it.ing.length) return null;
    var llego = 0, entro = 0, pend = 0;
    it.ing.forEach(function (i) { var m = marca(p.inicio, 'ing:' + i.id); if (m && m.hecho) { llego++; entro += it.val('ing:' + i.id, Number(i.monto) || 0); } });
    it.fij.forEach(function (f) { var m = marca(p.inicio, 'fijo:' + f.id); if (!(m && m.hecho) && it.val('fijo:' + f.id, montoFijo(f, p)) > 0) pend++; });
    it.bol.filter(esApartado).forEach(function (c) { var m = marca(p.inicio, 'bol:' + c.id); if (!(m && m.hecho) && presPer(c, p) > 0) pend++; });
    var mc = marca(p.inicio, 'cajita'); if (!(mc && mc.hecho)) pend++;
    if (!llego) return { paso: 'llego', p: p, clave: p.inicio + ':llego' };
    if (!pend) return null;
    return { paso: 'repartir', p: p, entro: entro, clave: p.inicio + ':repartir' };
  }
  function escudoPospuesto(e) { try { var x = JSON.parse(localStorage.getItem('cc.escudo') || 'null'); return !!(x && x.k === e.clave && x.f === hoy()); } catch (err) { return false; } }
  function htmlEscudo() {
    var e = estadoEscudo(); if (!e) return '';
    var dia = parseF(e.p.pago).getDate();
    if (escudoPospuesto(e)) return '<button type="button" class="cc-escudo-mini" data-ir="pago">' + (e.paso === 'llego' ? '¿Ya le llegó el pago del ' + dia + '?' : 'Pago del ' + dia + ' sin repartir') + '<span>›</span></button>';
    if (e.paso === 'llego') return '<section class="cc-escudo"><p class="k">Hoy es día de pago</p><h3>¿Ya le llegó?</h3><p>Cuando llegue, márquelo y lo reparte antes de gastar.</p>' +
      '<div class="b"><button type="button" class="primary" data-ir="pago">Sí, ya llegó</button><button type="button" class="sec" data-escudo-despues="1">Todavía no</button></div></section>';
    return '<section class="cc-escudo"><p class="k">Llegó el pago del ' + dia + (e.entro ? ' · ' + fmt(e.entro) : '') + '</p><h3>Primero repártalo</h3><p>Así cada peso tiene su trabajo antes de gastar.</p>' +
      '<div class="b"><button type="button" class="primary" data-ir="pago">Repartir ahora</button><button type="button" class="sec" data-escudo-despues="1">Después</button></div></section>';
  }
  /* En Plata: la entrada al reparto del pago (antes estaba en Hoy). */
  function filaPagoPlata() {
    var p = periodoRitual(), e = estadoEscudo();
    var est = e ? (e.paso === 'llego' ? '¿Ya le llegó?' : 'Falta repartir') : 'Repartido ✓ · el próximo es el ' + fCorta(perSig(p).pago);
    return '<button type="button" class="cc-pagof' + (e ? ' pend' : '') + '" data-ir="pago">' + svg('pago', 20) + '<span><b>Repartir el pago</b><small>Pago del ' + fCorta(p.pago) + ' · ' + est + '</small></span><span class="ch">›</span></button>';
  }

  /* El +: un toque anota un gasto, como siempre. Mantenerlo presionado abre Ingreso, Mover plata y Cuadre, con el
     fondo borroso; el + gira y se vuelve ✕ para cerrar. */
  function pintarMasMenu() {
    var m = $('masMenu'), bar = $('tabbar'); if (!m) return;
    m.hidden = !S.masMenu; if (bar) bar.classList.toggle('menu', !!S.masMenu);
    var mas = document.querySelector('.tab-mas'); if (mas) mas.setAttribute('aria-label', S.masMenu ? 'Cerrar' : 'Anotar un gasto (mantenga presionado para más)');
  }
  (function () {
    var tm = null, largo = false;
    function cancelar() { clearTimeout(tm); tm = null; }
    document.addEventListener('pointerdown', function (e) {
      if (!(e.target.closest && e.target.closest('.tab-mas')) || S.masMenu) return;
      largo = false; cancelar();
      tm = setTimeout(function () { largo = true; S.masMenu = true; pintarMasMenu(); try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) {} }, 450);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { document.addEventListener(ev, cancelar); });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.tab-mas')) e.preventDefault(); });
    // En captura: el toque largo no abre Anotar, y con el menú abierto el ✕ lo cierra.
    document.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('.tab-mas'))) return;
      if (largo || S.masMenu) { e.stopImmediatePropagation(); e.preventDefault(); if (!largo) { S.masMenu = false; pintarMasMenu(); } largo = false; }
    }, true);
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t.closest) return;
      if (S.masMenu && t.closest('#masMenu')) { S.masMenu = false; pintarMasMenu(); }
      if (t.closest('[data-escudo-despues]')) {
        var es = estadoEscudo(); if (es) { try { localStorage.setItem('cc.escudo', JSON.stringify({ k: es.clave, f: hoy() })); } catch (err) {} }
        render(); return;
      }
    });
  })();
  /* v17 · Extender el "Hasta" de un ingreso: un toque elige el mes (luego se guarda el plan como siempre). */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ext-hasta]'); if (!b) return;
    var sel = $(b.getAttribute('data-ext-hasta')), m = b.getAttribute('data-mes'); if (!sel) return;
    if (!Array.prototype.some.call(sel.options, function (o) { return o.value === m; })) { var o = document.createElement('option'); o.value = m; o.textContent = mesLabel(m); sel.appendChild(o); }
    sel.value = m; sel.dispatchEvent(new Event('change', { bubbles: true }));
    b.parentNode.querySelectorAll('[data-ext-hasta]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    toast('Hasta ' + mesLabel(m) + ': guarde el plan para que quede');
  });
  /* v17 · Editar datos del fondo, igual que los demás ahorros. */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-cje-emerg]')) { var sw = t.closest('[data-cje-emerg]'), on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', String(on)); sw.querySelector('.switch').classList.toggle('on', on); return; }
    if (!t.closest('[data-cje-guardar]')) return;
    var nom = String(($('cjeNombre') || {}).value || '').trim(), ent = String(($('cjeEntidad') || {}).value || '').trim();
    var tr = String(($('cjeTasa') || {}).value || '').trim(), ts = leerTasa(tr), meta = num(($('cjeMeta') || {}).value);
    var sr = String(($('cjeSaldo') || {}).value || '').trim(), sv = num(sr), emerg = ($('cjeEmerg') || document.querySelector('[data-cje-emerg]')).getAttribute('aria-checked') === 'true';
    if (!nom) { toast('Escriba el nombre.'); return; }
    if (tr && ts == null) { toast('Escriba la tasa como la ve en su banco, por ejemplo 9,35.'); return; }
    var cambiaTasa = ts != null && Math.abs(ts - tasaCajita()) > 0.001, ahora = saldoCajita();
    S.cajEditar = null; S.ahMas = null;
    planCon(function (pl) {
      pl.app = Object.assign({}, pl.app || {}, { ahorro: nom }); if (ent) pl.app.entidad = ent;
      pl.cajita = Object.assign({}, pl.cajita || {});
      if (meta) pl.cajita.meta = meta;
      if (sr !== '' || cambiaTasa) Object.assign(pl.cajita, { saldoBase: sr !== '' ? sv : ahora, fechaBase: hoy(), baseCreado: ahoraISO() });
      if (ts != null) pl.cajita.tasa = ts;
      if (emerg) delete pl.cajita.emergencias; else pl.cajita.emergencias = false;
    });
    toast(nom + ' actualizado');
  });
  /* v17.1 · El menú "⋯" de una cuenta se cierra al tocar fuera de él. */
  document.addEventListener('click', function (e) {
    if (!S.ahMas || !e.target.closest) return;
    if (e.target.closest('[data-ah-mas]')) return;
    var dentro = e.target.closest('.ah-menu');
    S.ahMas = null;
    if (!dentro) { var y = window.scrollY; render(); window.scrollTo(0, y); }
  });
  /* El menú flotante de una tarjeta también se cierra al tocar fuera. */
  document.addEventListener('click', function (e) {
    if (!S.masDeuda || S.masVista || !e.target.closest) return;
    if (e.target.closest('[data-deuda-mas]') || e.target.closest('.menu-mas')) return;
    S.masDeuda = null; var y = window.scrollY; render(); window.scrollTo(0, y);
  });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-aj-salir]')) irA(S.tabPrevio || 'hoy'); });
  /* v17.1 · Abrir o cerrar un grupo de "Su plata". */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-grp]'); if (!b) return;
    var g = b.getAttribute('data-grp'); S.grpAbierto = S.grpAbierto || {}; S.grpAbierto[g] = !S.grpAbierto[g];
    var y = window.scrollY; render(); window.scrollTo(0, y);
  });
