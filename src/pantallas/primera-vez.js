  /* ---------- Primera vez: armar el plan con una hoja nueva ---------- */
  function esHojaNueva() { return !!S.cargado && !(S.cats && S.cats.length) && !(S.plan && S.plan.inicioApp); }
  /* Con qué pago se cubre una cuota: si vence del 1 al 15, con el del 30 anterior; si vence del 16 en adelante, con el del 15. */
  function diaRitual(diaPago) { var d = Number(diaPago) || 0; return d && d > 15 ? 15 : 30; }
  var FIJOS_SUG = [['Arriendo o administración', 30], ['Servicios públicos', 15], ['Internet y celular', 15], ['Seguridad social (PILA)', 15]];
  var CATS_SUG = ['Alimentación', 'Transporte', 'Gastos hormiga', 'Vida social'];
  function filaFijoIni(n, dia) {
    return '<div class="ini-fila" data-ini-fijo><label class="ancho">Nombre<input type="text" class="i-nombre" maxlength="60" value="' + esc(n || '') + '"></label>' +
      '<label>Valor al mes<input type="text" class="i-monto" inputmode="numeric" placeholder="$ 0"></label>' +
      '<label>Con el pago del<select class="i-dia"><option value="15"' + (dia === 15 ? ' selected' : '') + '>15</option><option value="30"' + (dia !== 15 ? ' selected' : '') + '>30</option></select></label></div>';
  }
  function filaCatIni(n) {
    return '<div class="ini-fila dos" data-ini-cat><label>Nombre<input type="text" class="i-nombre" maxlength="40" value="' + esc(n || '') + '"></label>' +
      '<label>Al mes<input type="text" class="i-monto" inputmode="numeric" placeholder="$ 0"></label></div>';
  }
  function filaDeudaIni(pref) {
    var x = pref || '';
    return '<div class="ini-deuda" data-ini-deuda><label class="ancho">Nombre<input type="text" class="i-nombre" maxlength="60" placeholder="Ej: Tarjeta Visa, crédito de libre inversión"></label>' +
      '<label class="ancho">Tipo<select class="i-tipo"><option value="tarjeta">Tarjeta de crédito</option><option value="credito">Crédito o préstamo</option></select></label>' +
      '<label>Debe hoy<input type="text" class="i-saldo" inputmode="numeric" placeholder="$ 0"></label>' +
      '<label>Paga al mes<input type="text" class="i-cuota" inputmode="numeric" placeholder="Cuota o pago mínimo"></label>' +
      '<label>Día en que vence<input type="text" class="i-dpago" inputmode="numeric" maxlength="2" placeholder="1 a 31"></label>' +
      '<label>Día de corte<input type="text" class="i-corte" inputmode="numeric" maxlength="2" placeholder="Solo tarjetas"></label>' +
      '<label class="ancho">Interés mensual (%)<input type="text" class="i-tasa" inputmode="decimal" placeholder="Opcional, ej: 2,1"></label>' + x + '</div>';
  }
  function mostrarInicio() {
    $('pantallaConectar').hidden = true; $('pantallaApp').hidden = true; $('tabbar').hidden = true;
    var el = $('pantallaInicio'); if (!el.hidden) return; // no borrar lo que ya escribió
    el.hidden = false;
    setHTML($('inicioBody'),
      '<img class="logo" src="icons/icon-180.png" alt=""><div><h1 class="marca">Cuentas <span>Claras</span></h1><p class="lema">Armemos su plan. Son unos 5 minutos y todo se puede cambiar después en Ajustes.</p></div>' +
      '<div class="card"><h2>1 · Lo que le entra</h2><p class="hint">La app trabaja por quincenas: el pago del 15 cubre del 16 a fin de mes y el del 30 cubre del 1 al 15. Si le pagan una vez al mes, ponga todo en el día en que le pagan.</p>' +
      '<div class="row2"><div><label class="lbl" for="in-p15">Pago del 15</label><input id="in-p15" type="text" inputmode="numeric" placeholder="$ 0"></div><div><label class="lbl" for="in-p30">Pago del 30</label><input id="in-p30" type="text" inputmode="numeric" placeholder="$ 0"></div></div>' +
      '<div class="row2"><div><label class="lbl" for="in-ing">De dónde viene</label><input id="in-ing" type="text" maxlength="40" value="Sueldo"></div><div><label class="lbl" for="in-banco">Su banco</label><input id="in-banco" type="text" maxlength="30" placeholder="Ej: Bancolombia"></div></div></div>' +
      '<div class="card"><h2>2 · Pagos fijos</h2><p class="hint">Lo que paga cada mes sí o sí. Deje en blanco lo que no tenga. Las cuotas de sus deudas van en el paso 4.</p><div id="in-fijos">' + FIJOS_SUG.map(function (f) { return filaFijoIni(f[0], f[1]); }).join('') + '</div>' +
      '<div class="botones"><button type="button" class="sec" data-ini-agregar="fijo">Agregar otro</button></div></div>' +
      '<div class="card"><h2>3 · El día a día</h2><p class="hint">Cuánto quiere gastar al mes en cada cosa; la app lo parte en las dos quincenas. Gastos hormiga son los pequeños: café, antojos, propinas. Para lo que no estaba en el plan, la app crea sola "Fuera del plan".</p><div id="in-cats">' + CATS_SUG.map(filaCatIni).join('') + '</div>' +
      '<div class="botones"><button type="button" class="sec" data-ini-agregar="cat">Agregar otra</button></div>' +
      '<div class="e-margin-top-12px"><label class="lbl" for="in-queda">¿Cuánto le queda hoy para el día a día hasta el próximo pago?</label><input id="in-queda" type="text" inputmode="numeric" placeholder="Opcional"><span class="hint">Así la app arranca con lo que de verdad tiene en esta quincena.</span></div></div>' +
      '<div class="card"><h2>4 · Deudas y tarjetas</h2><p class="hint">Opcional. Cada tarjeta de crédito queda también como forma de pago al anotar un gasto, y lo que compre con ella suma a su deuda.</p><div id="in-deudas"></div>' +
      '<div class="botones"><button type="button" class="sec" data-ini-agregar="deuda">Agregar deuda o tarjeta</button></div></div>' +
      '<div class="card"><h2>5 · Su ahorro</h2><p class="hint">Primero se llena el colchón para emergencias; lo que pase de ahí va a su meta grande (un viaje, estudiar, la cuota inicial de algo), si tiene una.</p>' +
      '<div class="row2"><div><label class="lbl" for="in-donde">Dónde ahorra</label><input id="in-donde" type="text" maxlength="30" placeholder="Ej: Nu"></div><div><label class="lbl" for="in-ahorro">Tiene hoy</label><input id="in-ahorro" type="text" inputmode="numeric" placeholder="$ 0"></div></div>' +
      '<div class="row2"><div><label class="lbl" for="in-meta">Meta del colchón</label><input id="in-meta" type="text" inputmode="numeric" placeholder="Opcional"></div><div><label class="lbl" for="in-tasa">Rinde (% E.A.)</label><input id="in-tasa" type="text" inputmode="decimal" placeholder="Opcional"></div></div>' +
      '<p class="hint">Lo ideal es un colchón de 3 a 6 meses de gastos. Si deja la meta en blanco, la app le pone 3 meses.</p>' +
      '<div class="row2"><div><label class="lbl" for="in-mg">Meta grande</label><input id="in-mg" type="text" maxlength="40" placeholder="Opcional: un viaje"></div><div><label class="lbl" for="in-mgv">Cuánto</label><input id="in-mgv" type="text" inputmode="numeric" placeholder="$ 0"></div></div></div>' +
      '<p id="inicioError" class="aviso error" hidden></p>' +
      '<button type="button" class="primary" data-ini-guardar="1">Empezar a usar la app</button>' +
      '<p class="hint e-text-align-center" >Sus datos quedan solo en su hoja de Google.</p>');
  }
  function leerFilas(sel, f) { var out = []; document.querySelectorAll(sel).forEach(function (el) { var x = f(el); if (x) out.push(x); }); return out; }
  function valDe(el, c) { var i = el.querySelector(c); return i ? String(i.value || '').trim() : ''; }
  function dia31(v) { var n = num(v); return n >= 1 && n <= 31 ? n : 0; }
  /* Una deuda nueva (y, si tiene cuota, su pago fijo en el ritual). La usan la configuración inicial y "Agregar deuda". */
  function armarDeuda(x, orden) {
    // "Debe hoy" es lo que debía al empezar el día: lo que compre hoy con la tarjeta ya suma.
    var id = slug(x.nombre), d = { id: id, nombre: x.nombre, saldoBase: x.saldo || 0, fechaBase: addDias(hoy(), -1), cuota: x.cuota || 0, orden: orden };
    if (x.diaPago) d.diaPago = x.diaPago;
    if (x.tipo === 'tarjeta') { d.tarjeta = 'tc_' + id; if (x.corte) d.corte = x.corte; if (x.cupo) d.cupo = x.cupo; if (x.manejo) d.manejo = x.manejo; }
    if (x.tipo === 'prestamo') d.clase = 'prestamo';
    if (x.tasa != null) d.tasa = x.tasa;
    var fijo = x.cuota ? { id: 'f-' + id, nombre: (x.tipo === 'tarjeta' ? 'Pago de ' : 'Cuota de ') + x.nombre, monto: 0, dia: diaRitual(x.diaPago), deuda: id } : null;
    return { deuda: d, fijo: fijo };
  }
  function leerDeuda(el) {
    var nombre = valDe(el, '.i-nombre'); if (!nombre) return null;
    var tasaTxt = valDe(el, '.i-tasa'), tasa = tasaTxt ? parseFloat(tasaTxt.replace(',', '.')) : null;
    return { nombre: nombre, tipo: valDe(el, '.i-tipo') || 'credito', saldo: num(valDe(el, '.i-saldo')), cuota: num(valDe(el, '.i-cuota')), diaPago: dia31(valDe(el, '.i-dpago')), corte: dia31(valDe(el, '.i-corte')), tasa: isFinite(tasa) && tasa >= 0 && tasa < 15 ? Math.round(tasa * 100) / 100 : null, cupo: num(valDe(el, '.i-cupo')), manejo: num(valDe(el, '.i-manejo')) };
  }
  /* Varios cambios de una vez: se aplican todos y la pantalla se dibuja una sola vez. */
  function guardarVarios(ops) {
    ops.forEach(function (o) { var op = { op: 'put', col: o[0], id: String(o[1]), doc: sinId(o[2]) }; aplicarLocal(op); COLA = COLA.filter(function (x) { return !(x.col === op.col && x.id === op.id); }); COLA.push(op); });
    lsSet(LS.cola, COLA); lsSet(LS.datos, D); derivar(); render(); programarEnvio();
  }
  function guardarInicio() {
    var err = $('inicioError'); err.hidden = true;
    var falla = function (m) { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center' }); };
    var t = hoy(), iso = ahoraISO(), p15 = num($('in-p15').value), p30 = num($('in-p30').value), nomIng = $('in-ing').value.trim() || 'Sueldo';
    if (!p15 && !p30) return falla('Escriba al menos uno de los dos pagos (el del 15 o el del 30).');
    var cats = leerFilas('[data-ini-cat]', function (el) { var n = valDe(el, '.i-nombre'), m = num(valDe(el, '.i-monto')); return n && m > 0 ? { tipo: 'dia', id: slug(n), nombre: n, presupuesto: m, reembolsable: false } : null; });
    if (!cats.length) return falla('Ponga cuánto quiere gastar al mes en al menos una cosa del día a día.');
    cats.push({ tipo: 'dia', id: 'fuera-del-plan', nombre: 'Fuera del plan', presupuesto: 0, reembolsable: false });
    armarBolsa(cats, '', '', null);
    cats.push({ id: 'por-asignar', nombre: 'Por repartir', presupuesto: 0, reembolsable: false, tipo: 'reserva', saldoBase: 0, fechaBase: addDias(periodoDe(t).inicio, -1), baseCreado: iso });
    var fijos = leerFilas('[data-ini-fijo]', function (el) { var n = valDe(el, '.i-nombre'), m = num(valDe(el, '.i-monto')); return n && m > 0 ? { id: slug(n), nombre: n, monto: m, dia: Number(valDe(el, '.i-dia')) === 15 ? 15 : 30 } : null; });
    var deudas = [], ops = [];
    leerFilas('[data-ini-deuda]', leerDeuda).forEach(function (x, i) { var a = armarDeuda(x, i + 1); deudas.push(a.deuda); if (a.fijo) fijos.push(a.fijo); });
    var ingresos = [];
    if (p15) ingresos.push({ id: 'ing-15', nombre: nomIng, monto: p15, dia: 15 });
    if (p30) ingresos.push({ id: 'ing-30', nombre: nomIng, monto: p30, dia: 30 });
    var gastoMes = sum(cats.filter(function (c) { return !esEtiqueta(c); }), function (c) { return c.presupuesto; }) + sum(fijos, function (f) { return Number(f.monto) || 0; }) + sum(deudas, function (d) { return d.cuota; });
    var meta = num($('in-meta').value) || Math.max(1000000, Math.round(gastoMes * 3 / 100000) * 100000);
    var donde = $('in-donde').value.trim(), tasa = leerTasa($('in-tasa').value);
    var cajita = { meta: meta, saldoBase: num($('in-ahorro').value), fechaBase: t, baseCreado: iso };
    if (tasa) cajita.tasa = tasa;
    var mgv = num($('in-mgv').value); if (mgv) cajita.moto = { monto: mgv, abono: 0, texto: $('in-mg').value.trim() || 'Meta grande' };
    var plan = { ingresos: ingresos, fijos: fijos, inicioApp: t, cajita: cajita, fechas: [], esquema: 10, proteccion: { activo: false }, reparto: { pct: 20 }, suscripciones: [], anuales: [],
      app: { banco: $('in-banco').value.trim(), entidad: donde, ahorro: donde ? 'Cajita de ' + donde : '' } };
    // Lo que le queda hoy: la plata del día de esta quincena se ajusta a lo que de verdad tiene.
    var queda = num($('in-queda').value), per = periodoDe(t);
    if (queda) {
      var parte = per.parte, mesF = per.mesFondo, base = cats.filter(function (c) { return c.presupuesto > 0 && !esEtiqueta(c); });
      var tot = sum(base, function (c) { return parteMes(c, mesF, parte); }), marcas = {}, acum = 0;
      base.forEach(function (c, i) { var v = i === base.length - 1 ? queda - acum : Math.round(parteMes(c, mesF, parte) * queda / (tot || 1)); acum += v; marcas['bol:' + c.id] = { monto: Math.max(0, v) }; });
      ops.push(['pagos', per.inicio, { marcas: marcas, actualizado: iso }]);
    }
    ops.unshift(['config', 'plan', plan]);
    ops.unshift(['config', 'presupuesto', { categorias: cats }]);
    deudas.forEach(function (d) { ops.push(['deudas', d.id, d]); });
    $('pantallaInicio').hidden = true;
    guardarVarios(ops);
    mostrarApp(); window.scrollTo(0, 0);
    toast('¡Listo! Haga su primer cuadre cuando pueda: así la app arranca con lo que de verdad tiene.');
  }
  $('pantallaInicio').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ini-agregar]');
    if (b) {
      var k = b.getAttribute('data-ini-agregar'), box = $(k === 'fijo' ? 'in-fijos' : k === 'cat' ? 'in-cats' : 'in-deudas');
      box.insertAdjacentHTML('beforeend', k === 'fijo' ? filaFijoIni('', 30) : k === 'cat' ? filaCatIni('') : filaDeudaIni());
      var ult = box.lastElementChild.querySelector('input'); if (ult) ult.focus();
      return;
    }
    if (e.target.closest('[data-ini-guardar]')) guardarInicio();
  });
  $('usarNavegador').addEventListener('click', function () { lsSet(LS.navegador, true); $('instalar').hidden = true; });
  /* Guía de la primera vez: copiar el código del puente y el mensaje para Claude. */
  function textoPrompt() {
    var link = location.origin + location.pathname.replace(/index\.html$/, '');
    return 'Hola, Claude. Voy a empezar a usar Cuentas Claras, una app web de finanzas personales (' + link + '). La app no guarda mis datos: los guarda en mi propia hoja de Google, conectada con un "puente" de Apps Script que yo mismo publico. Ayúdame paso a paso, con palabras sencillas y una cosa a la vez:\n\n' +
      '1. Conectar la app. Crear una hoja en blanco con mi cuenta personal de Google (no la del trabajo), pegar el código del puente en Extensiones › Apps Script, implementarlo como aplicación web (Ejecutar como: Yo; Quién tiene acceso: Cualquier persona), autorizar los permisos, ejecutar la función crearCodigo y pegar en la app el código de la celda A2 de la pestaña "conexion". Antes de seguir, pregúntame en qué paso voy y qué veo en la pantalla.\n\n' +
      '2. Armar mi plan. Hazme preguntas, una por una, sobre lo que me entra en cada quincena (el 15 y el 30), mis pagos fijos, lo que gasto en el día a día, mis deudas y tarjetas, y mi ahorro. Luego propónme presupuestos realistas por categoría y una meta de colchón de 3 a 6 meses de gastos, para llenar la configuración inicial de la app.\n\n' +
      '3. Enseñarme a usarla: anotar cada gasto y con qué lo pagué, el ritual del día de pago (primero el ahorro, luego los pagos fijos, luego los bolsillos), el cuadre de cada semana y la revisión del extracto de las tarjetas.\n\n' +
      'Importante: nunca me pidas el código de conexión, la clave ni contraseñas. Eso es solo mío.';
  }
  function copiarTexto(txt, listo) {
    var ta = $('guiaCopia');
    var mostrar = function () { ta.value = txt; ta.hidden = false; ta.focus(); ta.select(); toast('Selecciónelo todo y cópielo'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { ta.hidden = true; toast(listo); }, mostrar);
    else mostrar();
  }
  $('guiaConectar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-copiar-guia]'); if (!b) return;
    if (b.getAttribute('data-copiar-guia') === 'prompt') { copiarTexto(textoPrompt(), 'Mensaje copiado: péguelo en Claude'); return; }
    b.disabled = true;
    fetch('./puente.gs?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
      .then(function (txt) { copiarTexto(txt, 'Código del puente copiado: péguelo en Apps Script'); })
      .catch(function () { toast('No se pudo traer el código del puente. Revise la señal e intente otra vez.'); })
      .then(function () { b.disabled = false; });
  });
  $('formConectar').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('conectarError'); err.hidden = true;
    var c;
    try { c = decodificar($('codigo').value); } catch (x) { err.textContent = 'Ese código no es válido. Copie la celda A2 completa de la pestaña conexion.'; err.hidden = false; return; }
    var btn = $('btnConectar'); btn.disabled = true; btn.textContent = 'Conectando…';
    CONN = c;
    llamar({ accion: 'todo' }).then(function (j) {
      lsSet(LS.conn, CONN); anotarVersion(j);
      D = normalizar(j.datos); COLA = []; lsSet(LS.datos, D); lsSet(LS.cola, COLA);
      ultimaSync = Date.now(); lsSet(LS.sync, ultimaSync); estadoSync = 'ok';
      derivar(); migrar(); mostrarApp(); toast('Conectada con su hoja');
    }).catch(function (x) {
      CONN = null;
      err.textContent = x && x.codigo === 'clave' ? 'La clave del código no coincide con la del puente. Vuelva a generar el código.' : 'No se pudo conectar. Revise que el puente esté publicado y que tenga señal.';
      err.hidden = false;
    }).then(function () { btn.disabled = false; btn.textContent = 'Conectar'; });
  });

