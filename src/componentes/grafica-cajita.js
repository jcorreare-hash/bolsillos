  /* ===================== v16 · Cajita: la gráfica de "Si sigue el plan de pagos" =====================
     Cómo iría la Cajita quincena a quincena si sigue el plan: la línea menta con su área, la meta punteada, el cero y el
     punto de hoy. Las cifras respetan el ojo (modo discreto). La tabla de siempre queda debajo. */
  function graficoCajita(pj, saldo, meta, o) {
    o = o || {};
    var P = [{ f: hoy(), v: saldo, hoy: true }].concat(pj.map(function (x) { return { f: x.fecha, v: x.saldo }; }));
    var E = o.esc ? [saldo].concat(o.esc.map(function (x) { return x.saldo; })) : null;
    if (P.length < 2) return '';
    var MK = o.mk != null, W = 340, H = MK ? 214 : 190, x0 = 8, x1 = W - 8, top = MK ? 42 : 18, bot = H - 28, vals = P.map(function (p) { return p.v; }), todos = E ? vals.concat(E) : vals;
    var max = Math.max.apply(null, todos.concat([meta || 0])) * 1.06, min = Math.min(0, Math.min.apply(null, todos)) * 1.08;
    if (max <= min) max = min + 1;
    var X = function (i) { return x0 + i * (x1 - x0) / (P.length - 1); }, Y = function (v) { return top + (max - v) / (max - min) * (bot - top); };
    var pts = P.map(function (p, i) { return [X(i), Y(p.v)]; });
    var linea = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    var y0 = Y(0), area = linea + ' L' + x1 + ' ' + y0.toFixed(1) + ' L' + x0 + ' ' + y0.toFixed(1) + ' Z';
    var xFecha = function (f) { for (var i = 1; i < P.length; i++) if (P[i].f >= f) { var a = P[i - 1].f, b = P[i].f, k = diasEntre(a, b) ? diasEntre(a, f) / diasEntre(a, b) : 1; return X(i - 1) + k * (X(i) - X(i - 1)); } return X(P.length - 1); };
    var dias = []; if (MK) for (var df = o.mkDesde; df <= o.mkHasta && df <= P[P.length - 1].f; df = addDias(df, 1)) dias.push([Math.round(xFecha(df) * 10) / 10, df, fMes(df)]);
    var txt = function (x, y, t, a, cls) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + a + '" class="' + cls + '">' + esc(t) + '</text>'; };
    var h = '<svg class="cc-gcaj" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cómo iría la Cajita si sigue el plan de pagos"' + (dias.length ? ' data-esc-x="' + esc(JSON.stringify(dias)) + '"' : '') + '>' +
      '<defs><linearGradient id="gCaj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g1"/><stop offset="1" class="g2"/></linearGradient></defs>';
    if (meta && meta <= max) h += '<line x1="' + x0 + '" y1="' + Y(meta).toFixed(1) + '" x2="' + x1 + '" y2="' + Y(meta).toFixed(1) + '" class="meta"/>' + txt(x1, Y(meta) + (Y(meta) - top < 14 ? 14 : -6), 'Meta ' + fmt(meta), 'end', 'k');
    h += '<line x1="' + x0 + '" y1="' + y0.toFixed(1) + '" x2="' + x1 + '" y2="' + y0.toFixed(1) + '" class="cero"/>' +
      '<path d="' + area + '" fill="url(#gCaj)"/><path d="' + linea + '" class="ln"/>'
    // El escenario (16.3): la misma escala, punteado y sin área; termina con su cifra.
    if (E) { var pe = E.map(function (v, i) { return [X(i), Y(v)]; }); h += '<path d="' + pe.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + '" class="esc"/>'; var qe = pe[pe.length - 1]; h += '<circle cx="' + qe[0].toFixed(1) + '" cy="' + qe[1].toFixed(1) + '" r="4" class="pesc"/>'; }
    if (MK) { var mx = xFecha(o.mk);
      h += '<g class="mk" transform="translate(' + mx.toFixed(1) + ' 0)"><line x1="0" y1="26" x2="0" y2="' + y0.toFixed(1) + '"/><rect x="-36" y="4" width="72" height="22" rx="11"/><text x="0" y="19" text-anchor="middle">‹ ' + esc(fMes(o.mk)) + ' ›</text></g>'; }
    // Puntos: hoy, el más alto y el último (en coral si queda en rojo).
    var iMax = vals.indexOf(Math.max.apply(null, vals)), last = P.length - 1, marca = [0];
    if (iMax !== 0 && iMax !== last) marca.push(iMax); marca.push(last);
    marca.forEach(function (i) {
      var neg = P[i].v < 0, q = pts[i], a = i === 0 ? 'start' : (i === last ? 'end' : 'middle'), tx = q[0], ty = q[1] - 10;
      // Si el punto está muy arriba, la cifra va al lado (no encima de la meta ni cortada).
      if (q[1] < top + 16) { a = q[0] > W / 2 ? 'end' : 'start'; tx = q[0] + (a === 'start' ? 9 : -9); ty = q[1] + 4; }
      h += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (i === 0 ? 5 : 4) + '" class="' + (i === 0 ? 'p0' : (neg ? 'pneg' : 'p')) + '"/>' +
        txt(tx, ty, (neg ? '−$ ' : '$ ') + cifra(P[i].v), a, neg ? 'vneg' : 'v');
    });
    // Fechas abajo: hoy, una en la mitad y la última.
    var mid = Math.round(last / 2);
    h += txt(X(0), H - 8, 'Hoy', 'start', 'k') + (last > 3 ? txt(X(mid), H - 8, fCorta(P[mid].f), 'middle', 'k') : '') + txt(X(last), H - 8, fCorta(P[last].f), 'end', 'k') + '</svg>';
    var cruza = null; for (var i = 1; i < P.length; i++) if (P[i].v < 0) { cruza = P[i]; break; }
    var llega = null; if (meta) for (var j = 1; j < P.length; j++) if (P[j].v >= meta && P[0].v < meta) { llega = P[j]; break; }
    var ult = P[P.length - 1];
    var nota = cruza ? 'Con el plan como va, la Cajita quedaría en rojo el ' + fCorta(cruza.f) + ': faltaría plata que hoy no está en el plan.' :
      (llega ? 'Con el plan, llega a la meta el ' + fCorta(llega.f) + (meta && ult.v < meta ? ' y después baja: el ' + fCorta(ult.f) + ' quedaría en ' + fmt(ult.v) + '.' : '.') : 'Así iría la Cajita con cada pago del plan.');
    if (o.nota != null) nota = o.nota;
    return h + (E ? '<p class="cc-gcaj-ley"><span><i></i>Plan (confirmado)</span><span><i class="e"></i>' + esc(o.ley || 'Escenario') + '</span></p>' : '') + (nota ? '<p class="cc-gcaj-nota">' + esc(nota) + '</p>' : '');
  }
