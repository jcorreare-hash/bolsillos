  /* v17.2 (propuesta) · Pantallas más cortas, estilo iPhone: lo principal arriba y el detalle a un toque.
     - listaPl([...]) junta filas en una lista agrupada (como Ajustes del iPhone).
     - filaPl(...) es una fila que abre su contenido debajo (S.abiertos[clave], el mismo interruptor de data-abre-toggle).
     - carrusel(...) pone tarjetas una al lado de la otra para deslizar (como Wallet), con puntos abajo. */
  function filaPl(clave, ico, color, titulo, sub, valor, cuerpo, attr) {
    var ab = !!(clave && S.abiertos[clave]), abre = clave && cuerpo != null;
    var btn = '<button type="button" class="pl-fila" ' + (abre ? 'data-abre-toggle="' + esc(clave) + '" aria-expanded="' + ab + '"' : (attr || '')) + '>' +
      '<span class="pl-ic" style="--c:' + color + '">' + svg(ico, 18) + '</span>' +
      '<span class="pl-t"><b>' + esc(titulo) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
      '<span class="pl-v">' + (valor == null ? '' : valor) + '</span><span class="pl-ch" aria-hidden="true">›</span></button>';
    var dentro = ab ? (typeof cuerpo === 'function' ? cuerpo() : cuerpo) : '';
    return '<div class="pl-item' + (ab ? ' abierto' : '') + '">' + btn + (ab ? '<div class="pl-cuerpo">' + dentro + '</div>' : '') + '</div>';
  }
  function listaPl(filas, tit, extra) {
    var l = filas.filter(Boolean); if (!l.length) return '';
    return (tit ? '<div class="pl-cab"><h2>' + esc(tit) + '</h2>' + (extra || '') + '</div>' : '') + '<section class="pl-lista">' + l.join('') + '</section>';
  }
  /* Parte un HTML hecho de varias <section> sueltas en una lista de secciones (para el carrusel de gráficos). */
  function secciones(html) {
    var out = [], i = 0, prof = 0, ini = -1, re = /<section\b|<\/section>/g, m;
    while ((m = re.exec(html))) {
      if (m[0] === '</section>') { prof--; if (prof === 0 && ini >= 0) { out.push(html.slice(ini, m.index + 10)); ini = -1; i = m.index + 10; } }
      else { if (prof === 0) ini = m.index; prof++; }
    }
    return out.length ? out : [html];
  }
  function carrusel(clave, slides) {
    slides = slides.filter(Boolean); if (slides.length < 2) return slides.join('');
    var k = Math.min((S.carr && S.carr[clave]) || 0, slides.length - 1);
    return '<div class="carr" data-carr="' + esc(clave) + '"><div class="carr-pista">' + slides.map(function (s) { return '<div class="carr-slide">' + s + '</div>'; }).join('') + '</div>' +
      '<div class="carr-puntos" aria-hidden="true">' + slides.map(function (s, n) { return '<i' + (n === k ? ' class="on"' : '') + '></i>'; }).join('') + '</div></div>';
  }
  /* Al volver a pintar, cada carrusel queda en la tarjeta donde estaba. */
  function restaurarCarr() {
    requestAnimationFrame(function () {
      document.querySelectorAll('[data-carr]').forEach(function (el) {
        var p = el.querySelector('.carr-pista'), k = (S.carr && S.carr[el.getAttribute('data-carr')]) || 0, s = p && p.children[k];
        if (s) p.scrollLeft = s.offsetLeft - p.firstElementChild.offsetLeft;
      });
    });
  }
  document.addEventListener('scroll', function (e) {
    var p = e.target; if (!p || !p.classList || !p.classList.contains('carr-pista')) return;
    var el = p.parentNode, w = p.firstElementChild ? p.firstElementChild.offsetWidth + 10 : 1, k = Math.round(p.scrollLeft / w);
    S.carr = S.carr || {}; S.carr[el.getAttribute('data-carr')] = k;
    el.querySelectorAll('.carr-puntos i').forEach(function (d, n) { d.classList.toggle('on', n === k); });
  }, true);

  /* Plata · las cuentas como baldosas bajo el total; al tocar una se abre su detalle (y se cierra al tocarla otra vez). */
  function baldosasCuentas() {
    var sh = saldoHoy(), l = [['banco', banco() || 'Banco', '#FDDA24', sh.banco], ['nu', entidadNu(), '#9B4DFF', saldoCajita() + saldoNuExtra()]];
    cajitasExtra().filter(function (c) { return !esNuTipo(c); }).forEach(function (cj) { l.push(['x' + cj.id, cj.nombre, '#45D6E8', saldoCaj('caj:' + cj.id)]); });
    l.push(['efe', 'Efectivo', '#A6E36B', sh.efectivo]);
    return '<div class="cc-ctas3" style="grid-template-columns:repeat(' + (l.length === 4 ? 2 : Math.min(3, l.length)) + ',minmax(0,1fr))">' + l.map(function (x) {
      return '<button type="button" data-cta-ver="' + esc(x[0]) + '" aria-pressed="' + (S.ctaVer === x[0]) + '"><small><i style="background:' + x[2] + '"></i>' + esc(x[1]) + '</small><b>' + fmt(x[3]) + '</b></button>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cta-ver]'); if (!b) return;
    var k = b.getAttribute('data-cta-ver'); S.ctaVer = S.ctaVer === k ? null : k; render();
  });

  /* Metas · lo que no es una meta en sí (respaldo, el camino, las fechas, los deseos, agregar) va en filas que se abren. */
  function filasMetas() {
    var r = respaldoCalc(), t = hoy(), pasos = escalera(), act = pasos.filter(function (x) { return !x.listo; })[0];
    var fs = ((S.plan && S.plan.fechas) || []).filter(function (f) { return !f.hecho && f.fecha >= t; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }), fx = fs[0];
    var ds = deseos(), an = planL('anuales');
    return listaPl([
      filaPl('mResp', 'objetivo', '#3DDC97', 'Meses de respaldo', 'Si no entra plata', r.cP > 0 ? mesesCorto(r.meses) + ' meses' : '—', fichaRespaldo),
      filaPl('mCamino', 'flechas', '#FFC84A', 'El camino', act ? 'Ahora: ' + act.nombre : 'Todo al día', null, caminoHTML),
      filaPl('mFechas', 'calendario', '#45D6E8', 'Fechas de su plan', fx ? fCorta(fx.fecha) + ' · ' + fx.texto : 'Sin fechas próximas', fs.length ? String(fs.length) : '', fechasHTML),
      ds.length ? filaPl('mDeseos', 'regalo', '#FF8FC7', 'Lista de deseos', ds.map(function (d) { return d.nombre; }).join(', '), String(ds.length), seccionDeseos) : '',
      an.length ? filaPl('mAnuales', 'calendario', '#FF8A65', 'Gastos del año', an.length + ' anotados', null, tarjetaAnuales) : '',
      filaPl('mAgregar', 'mas', '#9B4DFF', 'Agregar ahorro', 'Cajita, natillera, CDT o efectivo', null, tarjetaAgregarAhorro),
      filaPl(null, 'moto', '#FFC84A', 'Nuevo plan', 'La moto, un viaje, un curso', null, null, 'data-plan-hoja="nuevo"')
    ], 'Más');
  }
  /* Las filas que se abren fuera de Metas y de Plata (por ejemplo en Mes); en esas dos las atiende clicMetas. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-abre-toggle]'); if (!b || !b.isConnected || b.closest('#metasBody, #ccCuentas')) return; // si ya se volvió a pintar, clicMetas lo atendió
    var k = b.getAttribute('data-abre-toggle'); S.abiertos[k] = !S.abiertos[k]; render();
  });
