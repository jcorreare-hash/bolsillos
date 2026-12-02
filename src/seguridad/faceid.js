  /* ---------- Bloqueo con Face ID (llave de acceso del celular; la cara nunca sale del iPhone) ---------- */
  function b64u(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function deB64u(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  function azar(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function activarFaceId() {
    if (!window.PublicKeyCredential || !navigator.credentials) { toast('Este navegador no permite Face ID para la app.'); return; }
    navigator.credentials.create({ publicKey: { challenge: azar(32), rp: { name: 'Cuentas Claras', id: location.hostname }, user: { id: azar(16), name: 'cuentas-claras', displayName: 'Cuentas Claras' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } })
      .then(function (cred) { lsSet(LS.bloqueo, { id: b64u(cred.rawId) }); toast('Listo: la app pedirá Face ID al abrir'); render(); })
      .catch(function () { toast('No se pudo activar Face ID.'); });
  }
  var ocultaDesde = 0;
  /* Cubierta de privacidad: al salir de la app (o al abrir el selector de apps) se tapan las cifras con el logo. Si por
     algo quedara puesta al volver, se quita con un toque. */
  function cubrirOn() { return lsGet(LS.cubrir, true) !== false; }
  function cubrir(si) { var c = $('cubierta'); if (c) { if (si) { try { $('cbLogo').innerHTML = logoCielo(); } catch (e) {} } c.hidden = !(si && CONN && cubrirOn()); } }
  window.addEventListener('blur', function () { cubrir(true); });
  window.addEventListener('focus', function () { cubrir(false); });
  window.addEventListener('pageshow', function () { cubrir(false); });
  $('cubierta').addEventListener('pointerdown', function () { cubrir(false); });
  function bloquear() { if (!lsGet(LS.bloqueo, null) || !CONN) return; $('bloqueo').hidden = false; $('bloqueoError').hidden = true; $('bloqueoCodigo').hidden = true; $('bqCara').innerHTML = svg('cara', 84); try { window.ccPonerCielo(); $('bqLogo').innerHTML = logoCielo(); $('bqSaludo').textContent = saludo(); } catch (e) {} }
  function desbloquear() { $('bloqueo').hidden = true; $('codigoBloqueo').value = ''; }
  $('btnDesbloquear').addEventListener('click', function () {
    var bq = lsGet(LS.bloqueo, null); if (!bq) { desbloquear(); return; }
    navigator.credentials.get({ publicKey: { challenge: azar(32), allowCredentials: [{ type: 'public-key', id: deB64u(bq.id) }], userVerification: 'required', timeout: 60000, rpId: location.hostname } })
      .then(desbloquear).catch(function () { var e = $('bloqueoError'); e.textContent = 'No se pudo confirmar. Intente otra vez o entre con su código.'; e.hidden = false; });
  });
  $('btnSinFaceId').addEventListener('click', function () { $('bloqueoCodigo').hidden = false; $('codigoBloqueo').focus(); });
  $('btnCodigoBloqueo').addEventListener('click', function () {
    var c = null; try { c = decodificar($('codigoBloqueo').value); } catch (x) {}
    if (c && CONN && c.k === CONN.k) { desbloquear(); toast('Bienvenido'); return; }
    var e = $('bloqueoError'); e.textContent = 'Ese código no corresponde a esta app.'; e.hidden = false;
  });

  $('ajustesBody').addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-agregar]'))) {
      var tipo = b.getAttribute('data-agregar'), n = 'n' + Date.now();
      var agregar = function (cont, html) { var o = cont.querySelector(':scope > details.otros'); if (o) o.insertAdjacentHTML('beforebegin', html); else cont.insertAdjacentHTML('beforeend', html); };
      if (tipo === 'cat-dia') agregar($('edDia'), filaCat({ id: '', nombre: '', presupuesto: 0 }, n, true, 'dia'));
      else if (tipo === 'cat-guarda') agregar($('edGuarda'), filaCat({ id: '', nombre: '', presupuesto: 0 }, n, true, 'apartado'));
      else agregar($(tipo === 'ing' ? 'edIng' : 'edFij'), filaItem(tipo, { id: '', nombre: '', monto: 0, dia: 30 }, n, true));
      setTimeout(function () { var el = document.getElementById((tipo.indexOf('cat') === 0 ? 'bc' : tipo) + '-n-' + n); if (el) el.focus(); }, 30);
      return;
    }
    if (t.closest('[data-quitar-fila]')) { t.closest('.ed-fila').remove(); return; }
    if (t.id === 'guardarAjustes') guardarAjustes();
  });

  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.getAttribute && d.getAttribute('data-sus-tc')) S.susAbiertos[d.getAttribute('data-sus-tc')] = d.open; }, true);
  window.addEventListener('online', function () { sincronizar(); });
  window.addEventListener('offline', function () { estadoSync = 'sin-conexion'; pintarEstado(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { ocultaDesde = Date.now(); cubrir(true); if (S.movVer) { cerrarMovs(); if (CONN && D && S.tab === 'hoy') renderMovs(S.per); } return; }
    cubrir(false);
    if (document.visibilityState !== 'visible' || !CONN) return;
    if (ocultaDesde && Date.now() - ocultaDesde > 60000) bloquear();
    if (S.dia !== hoy()) {
      // Cambió el día con la app abierta: volver a la quincena y al mes de hoy.
      S.dia = hoy(); S.per = S.tab === 'pago' ? periodoRitual() : periodoDe(S.dia); S.mes = mesDe(S.dia);
      $('ingFecha').value = S.dia; $('presFecha').value = S.dia;
    }
    if (Date.now() - ultimaSync > 30000 || COLA.length) sincronizar();
    render();
  });

  /* v17 · Cambiar el código de conexión: se prueba el código nuevo contra el puente antes de guardarlo; si falla,
     sigue el de antes. Los cambios pendientes de este celular se conservan y se envían con el código nuevo. */
  $('btnCodigoNuevo').addEventListener('click', function () {
    var err = $('codigoNuevoError'), btn = $('btnCodigoNuevo'), c = null, viejo = CONN; err.hidden = true;
    try { c = decodificar($('codigoNuevo').value); } catch (x) { err.textContent = 'Ese código no es válido. Copie la celda A2 completa de la pestaña conexion.'; err.hidden = false; return; }
    btn.disabled = true; btn.textContent = 'Probando…'; CONN = c;
    llamar({ accion: 'todo' }).then(function (j) {
      lsSet(LS.conn, CONN); anotarVersion(j); $('codigoNuevo').value = ''; $('cambiarCodigo').open = false;
      toast('Listo: este celular ya usa el código nuevo'); sincronizar();
    }).catch(function (x) {
      CONN = viejo;
      err.textContent = x && x.codigo === 'clave' ? 'Ese código no coincide con el puente. ¿Ya ejecutó cambiarCodigo en la hoja?' : 'No se pudo probar el código. Revise la señal e intente otra vez.';
      err.hidden = false;
    }).then(function () { btn.disabled = false; btn.textContent = 'Usar el código nuevo'; });
  });
