  /* ===================== 16.3 · Bolsas editables =====================
     En Ajustes › Mi plan › Lo que guardo, cada bolsillo deja cambiar su meta (cuánto, para cuándo y para qué), hasta qué
     mes va (después no recibe más plata; si le queda saldo sigue a la vista hasta que lo mueva) y quitar los montos
     especiales por mes. Desde Plata, cada bolsillo tiene "Editar" que abre esa fila. */
  function activaEn(c, mes) { return !(c.soloMeses && c.soloMeses.length && c.soloMeses.indexOf(mes) < 0) && !(c.hasta && mes > c.hasta); }
  function apartadosVisibles() {
    var mes = mesDe(hoy());
    return (S.cats || []).filter(esApartado).filter(function (c) {
      if (c.anual) return provisionesMes(c.id, mes) > 0 || planL('anuales').some(function (a) { return (a.bolsillo || 'gastos-anio') === c.id; }) || Math.round(saldoApartado(c)) !== 0;
      return activo(c) && ((tipoDe(c) === 'fondo' && !(c.hasta && mes > c.hasta)) || activaEn(c, mes)) || Math.round(saldoApartado(c)) !== 0;
    });
  }
  function resumenPorMes(c) {
    var ks = Object.keys(c.porMes || {}).sort(), out = [], i = 0;
    while (i < ks.length) {
      var j = i, v = Number(c.porMes[ks[i]]) || 0;
      while (j + 1 < ks.length && Number(c.porMes[ks[j + 1]]) === v && ks[j + 1] === addMes(ks[j], 1)) j++;
      var m = function (k) { return mesLabel(k).slice(0, 3).toLowerCase(); };
      out.push((i === j ? m(ks[i]) : m(ks[i]) + '–' + m(ks[j])) + ' ' + fmt(v));
      i = j + 1;
    }
    return out.join(' · ');
  }
  function camposBolsa(c, i) {
    var mt = c.meta || {}, tb = TIPOS_BOLSA[tipoBolsa(c)];
    var donde = tipoDe(c) === 'apartado' ? '<label class="mini ancho">Dónde está la plata<select class="e-donde"><option value="disp"' + (sobreDisp(c) ? ' selected' : '') + '>Dentro del disponible (solo en la app)</option><option value="bolsillo"' + (sobreDisp(c) ? '' : ' selected') + '>En un bolsillo de ' + esc(banco() || 'su banco') + '</option></select></label>' : '';
    return (tb ? '<p class="e-tipo">Tipo: <b>' + tb.nombre + '</b> · ' + tb.que + (c.tope ? ' Techo: ' + fmt(c.tope) + '.' : '') + '</p>' : '') + donde + '<label class="mini">Meta<input type="text" id="bc-mm-' + i + '" class="e-meta-m" inputmode="numeric" value="' + (mt.monto ? miles(mt.monto) : '') + '" placeholder="Sin meta"></label>' +
      '<label class="mini">Para cuándo<input type="date" id="bc-mf-' + i + '" class="e-meta-f" value="' + esc(mt.fecha || '') + '"></label>' +
      '<label class="mini ancho">Para qué<input type="text" id="bc-mt-' + i + '" class="e-meta-t" maxlength="60" value="' + esc(mt.texto || '') + '" placeholder="Opcional"></label>' +
      '<label class="mini">Hasta<select id="bc-h-' + i + '" class="e-hasta-c">' + opcMesAj(c.hasta, 'Sin fin') + '</select></label>' +
      (c.porMes && Object.keys(c.porMes).length ? '<p class="mini hint ancho">Montos especiales: ' + esc(resumenPorMes(c)) + '. Mandan sobre "Al mes".</p><label class="chk ancho"><input type="checkbox" class="e-pormes-quitar"> Quitar los montos especiales</label>' : '');
  }
  function leerCamposBolsa(f, c, prev) {
    var emm = f.querySelector('.e-meta-m'); if (!emm) return;
    var mm = num(emm.value), mf = (f.querySelector('.e-meta-f') || {}).value || '', mt = String((f.querySelector('.e-meta-t') || {}).value || '').trim();
    if (mm) { c.meta = Object.assign({}, prev.meta || {}, { monto: mm }); if (mf) c.meta.fecha = mf; else delete c.meta.fecha; if (mt) c.meta.texto = mt; else delete c.meta.texto; }
    else delete c.meta;
    var eh = (f.querySelector('.e-hasta-c') || {}).value || ''; if (eh) c.hasta = eh; else delete c.hasta;
    var pq = f.querySelector('.e-pormes-quitar'); if (pq && pq.checked) delete c.porMes;
    // v17.1 · Dónde vive la plata de la bolsa. Si cambia, la app recuerda moverla una vez en el banco.
    var ed = f.querySelector('.e-donde');
    if (ed) {
      var antes = sobreDisp(prev), ahora = ed.value === 'disp';
      if (ahora) c.enDisponible = true; else delete c.enDisponible;
      if (antes !== ahora) { var sv = Math.round(saldoApartado(prev)); setTimeout(function () { toast(sv > 0 ? (ahora ? 'En el banco, pase ' + fmt(sv) + ' del bolsillo ' + c.nombre + ' al disponible' : 'En el banco, cree el bolsillo ' + c.nombre + ' y pase ' + fmt(sv)) : (ahora ? c.nombre + ' queda dentro del disponible' : 'Cree el bolsillo ' + c.nombre + ' en el banco')); }, 400); }
    }
  }
  // Abrir Mi plan en la fila de un bolsillo.
  function editarBolsa(id) {
    irA('ajustes'); S.ajVista = 'plan'; S.abiertos['cp-gua'] = true; renderAjustes(); render(); window.scrollTo(0, 0);
    setTimeout(function () { var d = document.querySelector('#edGuarda .ed-fila[data-id="' + id + '"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 80);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-editar-bolsa]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); editarBolsa(b.getAttribute('data-editar-bolsa'));
  }, true);
