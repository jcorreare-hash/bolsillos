  /* ---------- Ajustes ---------- */
  var filaCat, filaItem;
  /* Mi plan (v13): en cuatro recuadros que dicen qué va en cada uno —lo que entra, lo que sale fijo, el día a día y lo que
     guarda—, cada uno con su total del mes y, al final, la cuenta de lo que queda para guardar. Cada fila se abre para editarla. */
  function totalesPlan(mes) {
    var cats = (S.cats || []).filter(function (c) { return activo(c) && activaEn(c, mes); });
    var entra = sum(planL('ingresos').filter(function (i) { return activoItem(i, mes); }), function (i) { return Number(i.monto) || 0; });
    var fijo = sum(planL('fijos').filter(function (f) { return activoItem(f, mes); }), montoFijo);
    var dia = sum(cats.filter(esDia), function (c) { return presMes(c, mes); });
    var bols = sum(cats.filter(esApartado).filter(function (c) { return !c.reembolsable; }), function (c) { return presMes(c, mes); });
    return { entra: entra, fijo: fijo, dia: dia, bols: bols, queda: entra - fijo - dia };
  }
  function renderAjustes() {
    var body = $('ajustesBody'), mes = mesDe(hoy()), tp = totalesPlan(mes);
    var cats = S.cats || [];
    var deudaOpts = function (sel) { return '<option value="">Sin deuda</option>' + S.deudas.map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === sel ? ' selected' : '') + '>' + esc(d.nombre) + '</option>'; }).join(''); };
    var resumenCat = function (c) {
      if (!activo(c)) return 'Inactivo';
      if (esEtiqueta(c)) return 'Etiqueta de ' + nombreBolsa();
      var v = presMes(c, mes, true); if (c.anual) return 'Gastos del año';
      if (tipoDe(c) === 'reserva') return v ? fmt(v) + ' al mes' : 'Acumula';
      if (tipoDe(c) === 'fondo') return 'Fondo fijo' + (c.meta && c.meta.monto ? ' de ' + fmt(c.meta.monto) : '');
      return fmt(v) + ' al mes';
    };
    filaCat = function (c, i, nueva, tipoNueva) {
      var tipo = c.id ? tipoDe(c) : (tipoNueva || 'dia');
      return '<details class="ed-fila" data-id="' + esc(c.id || '') + '"' + (nueva ? ' open' : '') + '><summary><span>' + esc(c.nombre || 'Nuevo') + '</span><small>' + (c.id ? esc(resumenCat(c)) : '') + '</small></summary><div class="campos">' +
        '<label class="mini ancho">Nombre<input type="text" id="bc-n-' + i + '" class="e-nombre" maxlength="40" value="' + esc(c.nombre || '') + '"></label>' +
        (esEtiqueta(c) ? '<p class="mini hint ancho">Sin tope propio: sale de ' + esc(nombreBolsa()) + '.</p>' :
        '<label class="mini">Al mes<input type="text" id="bc-p-' + i + '" class="e-pres" inputmode="numeric" value="' + miles(c.presupuesto) + '"></label>' +
        '<label class="mini">Del 1 al 14<input type="text" id="bc-q-' + i + '" class="e-primera" inputmode="numeric" value="' + (c.primera != null ? (miles(c.primera) || '0') : '') + '" placeholder="Mitad"></label>') +
        '<label class="mini">Solo en el mes<select id="bc-s-' + i + '" class="e-solo">' + opcMesAj(c.soloMeses && c.soloMeses[0], 'Todos los meses') + '</select></label>' +
        '<label class="mini">Tipo<select id="bc-t-' + i + '" class="e-tipo">' + [['dia', 'Del día'], ['reserva', 'Acumula (disponible)'], ['apartado', 'Bolsillo del banco'], ['fondo', 'Fondo fijo']].map(function (o) { return '<option value="' + o[0] + '"' + (tipo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        (tipo !== 'dia' ? camposBolsa(c, i) : '') +
        '<label class="chk"><input type="checkbox" id="bc-a-' + i + '" class="e-activo"' + (activo(c) ? ' checked' : '') + '> Activo</label>' +
        '<label class="chk"><input type="checkbox" id="bc-r-' + i + '" class="e-reemb"' + (c.reembolsable ? ' checked' : '') + '> Reembolsable</label>' +
        (tipo === 'dia' && !c.bolsa && c.id ? '<label class="chk"><input type="checkbox" id="bc-x-' + i + '" class="e-aparte"' + (c.aparte ? ' checked' : '') + '> Aparte de ' + esc(nombreBolsa()) + '</label>' : '') +
        '<button type="button" class="link peligro" data-quitar-fila="1">Quitar</button></div></details>';
    };
    filaItem = function (tipo, x, i, nueva) {
      var sub = x.id ? (x.deuda && !Number(x.monto) ? 'Cuota de ' + (deudaPorId(x.deuda) ? corto(deudaPorId(x.deuda)) : 'la deuda') : fmt(tipo === 'fijo' ? montoFijo(x) : x.monto)) + ' · día ' + (String(x.dia) === '15' ? '15' : '30') + (activoItem(x, mes) ? '' : ' · no este mes') : '';
      return '<details class="ed-fila" data-id="' + esc(x.id || '') + '"' + (nueva ? ' open' : '') + '><summary><span>' + esc(x.nombre || 'Nuevo') + '</span><small>' + esc(sub) + '</small></summary><div class="campos">' +
        '<label class="mini ancho">Nombre<input type="text" id="' + tipo + '-n-' + i + '" class="e-nombre" maxlength="60" value="' + esc(x.nombre || '') + '"></label>' +
        '<label class="mini">Valor<input type="text" id="' + tipo + '-m-' + i + '" class="e-monto" inputmode="numeric" value="' + miles(x.monto) + '"' + (x.deuda ? ' placeholder="Cuota de la deuda"' : '') + '></label>' +
        '<label class="mini">Día de pago<select id="' + tipo + '-d-' + i + '" class="e-dia"><option value="15"' + (String(x.dia) === '15' ? ' selected' : '') + '>15</option><option value="30"' + (String(x.dia) !== '15' ? ' selected' : '') + '>30</option></select></label>' +
        '<label class="mini">Desde<select id="' + tipo + '-a-' + i + '" class="e-desde">' + opcMesAj(x.desde, 'Desde siempre') + '</select></label>' +
        '<label class="mini">Hasta<select id="' + tipo + '-b-' + i + '" class="e-hasta">' + opcMesAj(x.hasta, 'Sin fin') + '</select></label>' +
        (tipo === 'ing' && x.hasta ? '<div class="e-extender"><span>¿Se alargó? Hasta</span>' + [1, 2, 3].map(function (n) { var mm = addMes(x.hasta, n); return '<button type="button" class="chip" data-ext-hasta="' + tipo + '-b-' + i + '" data-mes="' + mm + '">' + esc(mesLabel(mm)) + '</button>'; }).join('') + '</div>' : '') +
        (tipo === 'fijo' ? '<label class="mini ancho">Abona a<select id="fijo-x-' + i + '" class="e-deuda">' + deudaOpts(x.deuda) + '</select></label>' : '') +
        '<button type="button" class="link peligro" data-quitar-fila="1">Quitar</button></div></details>';
    };
    // Lo que no aplica este mes (contratos que ya terminaron, lo de diciembre, lo inactivo) queda plegado aparte.
    var otros = function (html, n) { return n ? '<details class="otros"><summary>Otros meses o inactivos (' + n + ')</summary>' + html + '</details>' : ''; };
    var filasItems = function (tipo, l) {
      var o = l.map(function (x, i) { return { x: x, i: i }; }), si = o.filter(function (y) { return activoItem(y.x, mes); }), no = o.filter(function (y) { return !activoItem(y.x, mes); });
      return si.map(function (y) { return filaItem(tipo, y.x, y.i); }).join('') + otros(no.map(function (y) { return filaItem(tipo, y.x, y.i); }).join(''), no.length);
    };
    var filasCats = function (l) {
      var si = l.filter(function (o) { return activo(o.c) && activaEn(o.c, mes); }), no = l.filter(function (o) { return !(activo(o.c) && activaEn(o.c, mes)); });
      return si.map(function (o) { return filaCat(o.c, o.i); }).join('') + otros(no.map(function (o) { return filaCat(o.c, o.i); }).join(''), no.length);
    };
    var cDia = cats.map(function (c, i) { return { c: c, i: i }; }).filter(function (o) { return tipoDe(o.c) === 'dia'; });
    var cGuarda = cats.map(function (c, i) { return { c: c, i: i }; }).filter(function (o) { return tipoDe(o.c) !== 'dia'; });
    var caja = function (k, ico, titulo, total, linea, contenido, boton) { return '<details class="caja-plan" data-abre="cp-' + k + '"' + (S.abiertos['cp-' + k] ? ' open' : '') + '><summary><span class="cp-ico">' + svg(ico, 20) + '</span><span class="cp-tit">' + titulo + '</span><b class="num">' + fmt(total) + '</b></summary><div class="cp-body"><p class="hint e-margin-0" >' + linea + '</p>' + contenido + boton + '</div></details>'; };
    var pB = tp.queda > 0 ? Math.max(0, Math.min(100, Math.round(tp.bols / tp.queda * 100))) : 0;
    body.innerHTML = flujoPlan() +
      '<div class="lista-aj plan-lista">' +
      caja('ing', 'ingreso', 'Lo que entra', tp.entra, 'Honorarios y lo fijo del 15 o el 30. Lo extra se anota en Plata.',
        '<div id="edIng">' + filasItems('ing', planL('ingresos')) + '</div>',
        '<div class="botones"><button type="button" class="sec" data-agregar="ing">Agregar ingreso</button></div>') +
      caja('fij', 'pago', 'Lo que sale fijo', tp.fijo, 'Lo que paga en el ritual: servicios, PILA, cuotas, natillera.',
        '<div id="edFij">' + filasItems('fijo', planL('fijos')) + '</div>',
        '<div class="botones"><button type="button" class="sec" data-agregar="fijo">Agregar pago fijo</button></div>') +
      caja('dia', 'plata', 'El día a día', tp.dia, esc(nombreBolsa()) + ' y lo que va aparte con su tope.',
        '<div id="edDia" class="ed-cats">' + filasCats(cDia) + '</div>',
        '<div class="botones"><button type="button" class="sec" data-agregar="cat-dia">Agregar categoría</button></div>') +
      caja('gua', 'cajita', 'Lo que guardo', tp.bols, 'Bolsas que acumulan, el bolsillo del trabajo y Por repartir. La ' + esc(nombreAhorro()) + ' va en Metas.',
        '<div id="edGuarda" class="ed-cats">' + filasCats(cGuarda) + '</div>',
        '<div class="botones"><button type="button" class="sec" data-agregar="cat-guarda">Agregar bolsillo</button></div>') + '</div>' +
      '<section class="resumen"><p class="eyebrow">Queda para guardar · ' + esc(mesLabel(mes)) + '</p><p class="big num' + (tp.queda < 0 ? ' neg' : '') + '" style="font-size:2rem">' + fmt(tp.queda) + '</p>' +
      (tp.queda > 0 ? '<div class="hero-bar dos" role="img" aria-label="Bolsillos ' + pB + '%"><i style="width:' + pB + '%"></i></div><div class="hero-pie"><span>Bolsas <b class="num">' + fmt(tp.bols) + '</b></span><span>' + esc(nombreAhorro()) + ' <b class="num">' + fmt(tp.queda - tp.bols) + '</b></span></div>' : '<p class="meta">Lo fijo y el día a día pasan lo que entra.</p>') + '</section>' +
      '<button type="button" class="primary" id="guardarAjustes">Guardar mi plan</button>';
  }
  function slug(s) { var b = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30); return (b || 'item') + '-' + Math.random().toString(36).slice(2, 6); }
  function guardarAjustes() {
    var cats = [], viejos = {};
    (S.cats || []).forEach(function (c) { viejos[c.id] = c; });
    document.querySelectorAll('.ed-cats .ed-fila').forEach(function (f) {
      var nombre = f.querySelector('.e-nombre').value.trim(); if (!nombre) return;
      var id = f.getAttribute('data-id') || slug(nombre), prev = viejos[id] || {};
      var ep = f.querySelector('.e-pres'), eq = f.querySelector('.e-primera'), ex = f.querySelector('.e-aparte');
      var c = Object.assign({}, prev, { id: id, nombre: nombre, reembolsable: f.querySelector('.e-reemb').checked, tipo: f.querySelector('.e-tipo').value });
      // Las etiquetas de la bolsa guardan su presupuesto viejo (sirve para las quincenas de antes) y no se editan aquí.
      if (ep) c.presupuesto = num(ep.value); else if (c.presupuesto == null) c.presupuesto = 0;
      if (ex) { if (ex.checked) c.aparte = true; else delete c.aparte; }
      if (f.querySelector('.e-activo').checked) delete c.activo; else c.activo = false;
      if (c.tipo === 'reserva' && !c.fechaBase) c.fechaBase = addDias(periodoDe(hoy()).inicio, -1);
      if (eq) { var q = eq.value.trim(); if (q === '') delete c.primera; else c.primera = num(q); }
      var solo = f.querySelector('.e-solo').value;
      if (solo) c.soloMeses = [solo]; else delete c.soloMeses;
      leerCamposBolsa(f, c, prev);
      cats.push(c);
    });
    function leer(sel, lista) {
      var out = [], viejos2 = {};
      planL(lista).forEach(function (x) { viejos2[x.id] = x; });
      document.querySelectorAll(sel + ' .ed-fila').forEach(function (f) {
        var nombre = f.querySelector('.e-nombre').value.trim(); if (!nombre) return;
        var id = f.getAttribute('data-id') || slug(nombre);
        var x = Object.assign({}, viejos2[id] || {}, { id: id, nombre: nombre, monto: num(f.querySelector('.e-monto').value), dia: +f.querySelector('.e-dia').value });
        var a = f.querySelector('.e-desde').value, b = f.querySelector('.e-hasta').value;
        if (a) x.desde = a; else delete x.desde;
        if (b) x.hasta = b; else delete x.hasta;
        var dd = f.querySelector('.e-deuda'); if (dd) { if (dd.value) x.deuda = dd.value; else delete x.deuda; }
        out.push(x);
      });
      return out;
    }
    if (!cats.length) { toast('Deje al menos un bolsillo con nombre.'); return; }
    guardar('config', 'presupuesto', { categorias: cats });
    guardar('config', 'plan', Object.assign({}, S.plan || {}, { ingresos: leer('#edIng', 'ingresos'), fijos: leer('#edFij', 'fijos') }));
    renderAjustes(); if (!S.mpAuto) toast('Plan guardado');
  }

