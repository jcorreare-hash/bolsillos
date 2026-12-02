  /* ===================== 16.3 · Proyección del fondo con los pies en la tierra =====================
     La línea del plan solo cuenta plata confirmada (lo que está en Mi plan). Encima, dos cosas:
     · Hasta cuándo alcanza: si no entra nada, la fecha en que el fondo ya no cubre la quincena, gastando como hoy y
       con el modo protección desde que deje de entrar plata.
     · ¿Y si arranca el…?: un escenario que el usuario escoge (ver v17 · El hueco). La línea del escenario va punteada;
       la del plan no cambia. */
  /* v17 · El hueco y el escenario, para cualquier usuario (en la 16.3 estaban hechos a la medida de Jorge: buscaban un
     ingreso llamado "Coordinación" y traían fechas fijas).
     · El hueco: la primera quincena en que un ingreso que se venía repitiendo ya se acabó (por su "Hasta") y lo que entra
       según el plan no cubre lo que el plan gasta. Sin ingresos con fecha de fin no hay hueco: un salario fijo no lo tiene.
     · El ingreso de referencia: el que se venía repitiendo y se acabó de último antes del hueco (los pagos de una sola
       vez no cuentan), con sus días de pago y los gastos fijos que terminan el mismo mes (la PILA, por ejemplo).
     · El escenario: "¿y si un ingreso así arranca el día X?". El usuario mueve la línea amarilla; la fecha se guarda en
       plan.escenario como supuesto, nunca como ingreso, y deja de usarse cuando el hueco se corre (al registrar el
       ingreso real o extender su "Hasta"). */
  function recurrente(i) { return !!i.hasta && (!i.desde || String(i.desde) < String(i.hasta)); }
  function hueco() {
    if (MEMO.hueco !== undefined) return MEMO.hueco;
    var ings = planL('ingresos').filter(recurrente), res = null;
    if (ings.length) {
      var q = periodoDe(hoy()), ini = inicioApp();
      for (var k = 0; k < 48 && !res; k++, q = perSig(q)) {
        if (q.inicio < ini) continue;
        var acabados = ings.filter(function (i) { return String(i.hasta) < q.mesPago; });
        if (!acabados.length) continue;
        var it = itemsPago(q);
        if (it.tIng >= it.tFij + it.tBol) continue;
        acabados.sort(function (a, b) { return String(b.hasta).localeCompare(String(a.hasta)); });
        res = { inicio: q.inicio, ref: refIngreso(acabados[0]) };
      }
    }
    MEMO.hueco = res;
    return res;
  }
  function primeraPalabra(t) { return String(t || '').toLowerCase().replace(/[^a-záéíóúñü0-9 ]/g, ' ').trim().split(/\s+/)[0] || ''; }
  function refIngreso(i) {
    var mismo = planL('ingresos').filter(function (x) { return recurrente(x) && String(x.nombre || '') === String(i.nombre || ''); });
    var montos = {}, hasta = '';
    mismo.forEach(function (x) {
      var d = String(x.dia);
      if (!montos[d] || String(x.hasta) > montos[d].h) montos[d] = { m: Number(x.monto) || 0, h: String(x.hasta) };
      if (String(x.hasta) > hasta) hasta = String(x.hasta);
    });
    var costos = planL('fijos').filter(function (f) { return recurrente(f) && String(f.hasta) === hasta; });
    return { nombre: String(i.nombre || 'el ingreso'), montos: montos, hasta: hasta, costos: costos };
  }
  // Lo que entraría en el pago q si el ingreso arranca el día sc.ini: proporcional a los días trabajados (mes de 30 días).
  function ingEsc(sc, q) {
    var m = sc.ref.montos[q.tipo]; if (!m) return 0;
    var mes = q.mesPago; if (mes < sc.ini.slice(0, 7)) return 0;
    var quincenal = Object.keys(sc.ref.montos).length > 1;
    var a = quincenal && q.tipo === '30' ? 16 : 1, b = quincenal && q.tipo === '15' ? 15 : 30;
    var d0 = mes === sc.ini.slice(0, 7) ? Math.min(30, +sc.ini.slice(8)) : 1;
    return Math.round(m.m * Math.max(0, b - Math.max(a, d0) + 1) / (b - a + 1));
  }
  // Los gastos fijos que van con ese ingreso vuelven desde el mes en que arranca, salvo que el plan ya traiga uno igual.
  function costoEsc(sc, q) {
    if (q.mesPago < sc.ini.slice(0, 7)) return 0;
    return sum(sc.ref.costos.filter(function (f) { return String(f.dia) === q.tipo && !activoItem(f, q.mesPago); }), function (f) {
      var ya = planL('fijos').some(function (g) { return g !== f && String(g.dia) === q.tipo && activoItem(g, q.mesPago) && primeraPalabra(g.nombre) === primeraPalabra(f.nombre); });
      return ya ? 0 : (Number(f.monto) || 0);
    });
  }
  var ESC_DIAS = 120; // la línea amarilla va desde el hueco hasta 4 meses después
  function escenario() {
    var hu = hueco(); if (!hu) return null;
    var lim = addDias(hu.inicio, ESC_DIAS), f = String(((S.plan || {}).escenario || {}).fecha || '');
    if (!f || f < hu.inicio || f > lim) f = addDias(hu.inicio, 30);
    return { ref: hu.ref, ini: f, hueco: hu.inicio, lim: lim };
  }
  /* Lo que el fondo tiene que cubrir en el hueco: lo que falta en cada pago desde el hueco hasta que el ingreso del
     escenario vuelve a cubrir lo del plan. Se nombra por el mes que cubre ("Enero cubierto ✓"). */
  function huecoCubierto() {
    if (MEMO.cubierto !== undefined) return MEMO.cubierto;
    var sc = ((S.plan || {}).cajita || {}).emergencias === false ? null : escenario(), res = null;
    if (sc) {
      var l = proyFondo(24, sc), falta = 0, primero = '', ultimo = '';
      for (var i = 0; i < l.length; i++) {
        if (l[i].fecha < sc.hueco) continue;
        if (l[i].aporte >= 0 && l[i].fecha > sc.ini) break;
        if (l[i].aporte < 0) { falta += -l[i].aporte; primero = primero || l[i].fecha; ultimo = l[i].fecha; }
      }
      if (falta > 0) {
        var m1 = parseF(addDias(primero, 7)).getMonth(), m2 = parseF(addDias(ultimo, 7)).getMonth();
        var nom = m1 === m2 ? MESES[m1] : MESES[m1].slice(0, 3) + '–' + MESES[m2].slice(0, 3).toLowerCase();
        res = { monto: Math.round(falta), mes: nom.charAt(0).toUpperCase() + nom.slice(1), varios: m1 !== m2 };
      }
    }
    MEMO.cubierto = res;
    return res;
  }
  function txtCubierto(c, saldo) {
    return saldo >= c.monto ? c.mes + (c.varios ? ' cubiertos ✓' : ' cubierto ✓') : c.mes + ': faltan ' + fmt(c.monto - saldo);
  }
  /* El fondo quincena a quincena. esc = { ref, ini } o null; protDesde = fecha desde la que se simula el modo protección. */
  function proyFondo(n, sc, protDesde) {
    var pr0 = S.plan ? S.plan.proteccion : null, r = reparto(), meta = metaColchon(), out = [];
    if (protDesde && S.plan) S.plan.proteccion = Object.assign({}, pr0 || {}, { activo: true, desde: protDesde });
    try {
      var s = saldoCajita(), q = periodoDe(hoy()), ini = inicioApp(), d = hoy();
      for (var k = 0; k < 80 && out.length < n; k++, q = perSig(q)) {
        if (q.inicio < ini) continue;
        var mc = marca(q.inicio, 'cajita');
        if (mc && mc.hecho) continue;
        var it = itemsPago(q), v = (mc && mc.monto != null) ? Number(mc.monto) : it.cajDef, entra = it.tIng;
        if (sc) { var e = ingEsc(sc, q); v += e - costoEsc(sc, q); entra += e; }
        if (q.inicio > d) { s = crecer(s, diasEntre(d, q.inicio)); d = q.inicio; }
        s = Math.round(s + v);
        // Con el fondo lleno, desde la fase 2 lo de más sigue la escalera (Amex, ICETEX…): el fondo no pasa de la meta.
        var sobra = 0;
        if (sc && meta && s > meta && q.inicio >= (r.fase2 || '')) { sobra = s - meta; s = meta; }
        out.push({ fecha: q.inicio, aporte: v, saldo: s, entra: entra, sobra: sobra });
      }
    } finally { if (S.plan) S.plan.proteccion = pr0; }
    return out;
  }
  /* La última fecha de pago en que el fondo todavía cubre la quincena (null si alcanza todo el horizonte). */
  function alcanzaHasta(l) {
    for (var i = 0; i < l.length; i++) if (l[i].saldo < 0) return i ? l[i - 1].fecha : hoy();
    return null;
  }
  function aguanta() {
    var N = 36, base = proyFondo(N), hu = hueco(), sin = hu ? hu.inicio : null;
    var prot = sin ? proyFondo(N, null, sin) : base;
    return { normal: alcanzaHasta(base), prot: alcanzaHasta(prot), sin: sin, horizonte: base.length ? base[base.length - 1].fecha : hoy() };
  }
  // Sin el año, salvo que la fecha quede a más de 11 meses (así no se confunde con la de este año).
  function fMes(f) { var d = parseF(f); return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3) + (diasEntre(hoy(), f) > 330 ? ' ' + f.slice(0, 4) : ''); }
  /* La sección "Si sigue el plan" de la ficha del fondo. */
  function seccionPlanFondo(saldo, mc) {
    var N = 12, base = proyFondo(N);
    if (!base.length) return '';
    var sc = escenario(), lEsc = sc ? proyFondo(N, sc) : null, nota = '', vuelve = '';
    if (lEsc) {
      var minV = Infinity, minF = '', amex = '', rojo = '';
      lEsc.forEach(function (x) {
        if (x.saldo < minV) { minV = x.saldo; minF = x.fecha; }
        if (!rojo && x.saldo < 0) rojo = x.fecha;
        if (!amex && x.sobra > 0) amex = x.fecha;
      });
      for (var j = 0; j < lEsc.length; j++) if (lEsc[j].fecha > minF && mc && lEsc[j].saldo >= mc) { vuelve = lEsc[j].fecha; break; }
      var cab = 'Si arranca el ' + fMes(sc.ini) + ': ', fin = lEsc[lEsc.length - 1];
      nota = rojo ? cab + 'no alcanza; el fondo quedaría en rojo el ' + fMes(rojo) + '.' :
        cab + 'baja hasta ' + fmt(minV) + ' (' + fMes(minF) + ')' + (vuelve ? ' y vuelve a la meta el ' + fMes(vuelve) + (amex ? '; de ahí, lo de más va a ' + siguientePaso() : '') + '.' : (fin.saldo > minV ? ' y el ' + fMes(fin.fecha) + ' va en ' + fmt(fin.saldo) + '.' : '.'));
    }
    var est = cajAlDia() ? '<span class="ok">● Al día</span>' : '<span class="av">● Falta marcar el aporte en Pago</span>';
    if (!S.planAbierto) {
      var linea = lEsc ? (vuelve ? 'Si un ingreso así arranca el ' + fMes(sc.ini) + ', vuelve a la meta el ' + fMes(vuelve) : nota) : 'Vea cómo va el fondo pago a pago';
      return '<button type="button" class="ah-plan pf-cerrado" data-plan-abrir="1"><div class="t"><b>Si sigue el plan</b>' + est + '</div><p class="pf-res"><span>' + esc(linea) + '</span><span class="pf-ch">›</span></p></button>';
    }
    var cos = sc && sc.ref.costos.length ? sc.ref.costos.map(function (f) { return primeraPalabra(f.nombre).toUpperCase() === 'PILA' ? 'PILA' : f.nombre; }).join(', ') : '';
    var h = '<div class="ah-plan"><div class="t"><b>Si sigue el plan</b>' + est + '<button type="button" class="pf-cerrar" data-plan-abrir="1" aria-label="Ocultar la gráfica">⌃</button></div>' +
      graficoCajita(base, saldo, mc, { esc: lEsc, nota: nota, ley: cos ? 'Escenario (con ' + cos + ')' : 'Escenario', mk: sc ? sc.ini : null, mkDesde: sc ? sc.hueco : null, mkHasta: sc ? sc.lim : null });
    if (sc) h += '<p class="pf-hint">Deslice la línea amarilla: ¿y si un ingreso como ' + esc(sc.ref.nombre) + ' arranca ese día? Es solo un supuesto; no se suma al plan.</p>';
    return h + '</div>';
  }
  function mesesHorizonte(ag) { return Math.round(diasEntre(hoy(), ag.horizonte) / 30) + ' meses'; }
  function siguientePaso() { var sig = escalera().filter(function (x) { return x.id !== 'colchon' && !x.listo; })[0]; return sig ? String(sig.nombre).replace(/^Tarjeta\s+/i, 'la ') : 'sus planes'; }
  /* Para la ficha de Meses de respaldo: con lo que ya está en el plan, hasta cuándo alcanza el fondo. */
  function duracionFondo() {
    var ag = aguanta(); if (!ag.sin) return '';
    var f = function (x) { return x ? 'hasta el ' + fMes(x) : 'más de ' + mesesHorizonte(ag); };
    return '<p class="pf-tit">Con lo que ya está en el plan, le alcanza:</p><div class="pf-dur"><div><span>Gastando como hoy</span><b>' + f(ag.normal) + '</b></div><div><span>En modo protección</span><b>' + f(ag.prot) + '</b></div></div>';
  }
  /* La línea amarilla se arrastra con el dedo: mientras se mueve muestra la fecha; al soltar, la guarda como supuesto. */
  (function () {
    var arr = null, lista = null;
    function xs(e, el) { var r = el.getBoundingClientRect(), c = e.touches ? e.touches[0] : e; return (c.clientX - r.left) / r.width * 340; }
    function cerca(x) { var m = lista[0]; lista.forEach(function (q) { if (Math.abs(q[0] - x) < Math.abs(m[0] - x)) m = q; }); return m; }
    function mover(e) {
      if (!arr) return; var m = cerca(xs(e, arr)), g = arr.querySelector('.mk'), t = g && g.querySelector('text');
      if (g) g.setAttribute('transform', 'translate(' + m[0].toFixed(1) + ' 0)');
      if (t) t.textContent = '‹ ' + m[2] + ' ›';
      if (e.cancelable) e.preventDefault();
    }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('.cc-gcaj[data-esc-x]'); if (!el) return;
      arr = el; lista = JSON.parse(el.getAttribute('data-esc-x')); mover(e);
    });
    document.addEventListener('pointermove', mover, { passive: false });
    document.addEventListener('pointerup', function (e) {
      if (!arr) return; var m = cerca(xs(e, arr)); arr = null;
      if (((S.plan || {}).escenario || {}).fecha === m[1]) return;
      planCon(function (pl) { pl.escenario = { fecha: m[1] }; });
      var y = window.scrollY; render(); window.scrollTo(0, y);
    });
  })();

