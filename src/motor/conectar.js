  /* ---------- Conectar ---------- */
  function decodificar(txt) {
    var s = String(txt || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var json = decodeURIComponent(escape(atob(s)));
    var o = JSON.parse(json);
    if (!o || typeof o.u !== 'string' || !/^https:\/\/script\.google\.com\/.+\/exec$/.test(o.u) || typeof o.k !== 'string' || o.k.length < 20) throw new Error('codigo');
    return { u: o.u, k: o.k };
  }
  function mostrarConectar() {
    $('pantallaApp').hidden = true; $('tabbar').hidden = true; $('pantallaConectar').hidden = false;
    $('instalar').hidden = esApp() || lsGet(LS.navegador, false);
  }
  function mostrarApp() {
    $('pantallaConectar').hidden = true;
    if (esHojaNueva()) { mostrarInicio(); return; }
    $('pantallaInicio').hidden = true; $('pantallaApp').hidden = false; $('tabbar').hidden = false;
    render();
  }

