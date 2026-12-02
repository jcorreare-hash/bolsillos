  /* ---------- Arranque ---------- */
  function iniciar() {
    S.dia = hoy();
    $('ingFecha').value = hoy(); $('presFecha').value = hoy();
    S.discreto = !!lsGet(LS.discreto, false); pintarDiscreto();
    $('btnAjustes').innerHTML = svg('ajustes', 20);
    document.querySelectorAll('[data-ico]').forEach(function (el) { el.innerHTML = svg(el.getAttribute('data-ico'), el.closest('.tab-mas') ? 30 : 24); });
    var h = (location.hash || '').replace('#', '');
    if (TABS.indexOf(h) >= 0) S.tab = h;
    if (S.tab === 'pago') S.per = periodoRitual();
    CONN = lsGet(LS.conn, null);
    if (!CONN) { mostrarConectar(); return; }
    D = normalizar(lsGet(LS.datos, null));
    COLA = lsGet(LS.cola, []);
    ultimaSync = lsGet(LS.sync, 0);
    S.puenteV = lsGet(LS.puente, 1);
    if (COLA.length) estadoSync = 'guardando';
    derivar(); mostrarApp(); bloquear();
    sincronizar();
    setInterval(function () { var a = cielo(); if (window.ccPonerCielo() !== a) render(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { var a = cielo(); if (window.ccPonerCielo() !== a) render(); } });
  }
