
  var MEDIOS_BASE = [
    { id: 'debito', nombre: 'Débito / bolsillo' },
    { id: 'nequi', nombre: 'Transferencia' },
    { id: 'efectivo', nombre: 'Efectivo' }
  ];
  var MEDIOS = MEDIOS_BASE.slice();
  /* Las tarjetas de crédito salen de las deudas que tienen "tarjeta": cada una es un medio de pago. */
  function armarMedios() {
    // Primero la tarjeta que más usa (por número de gastos); a igual uso, el orden de las deudas.
    var usos = {}; (S.gastos || []).forEach(function (g) { usos[g.medio] = (usos[g.medio] || 0) + 1; });
    var tcs = (S.deudas || []).filter(function (d) { return d.tarjeta; }).map(function (d, i) { return { id: d.tarjeta, nombre: nombreTC(d), tarjeta: true, n: usos[d.tarjeta] || 0, i: i }; });
    tcs.sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    MEDIOS = MEDIOS_BASE.concat(tcs.map(function (m) { return { id: m.id, nombre: m.nombre, tarjeta: true }; }));
  }
  function tarjetas() { return MEDIOS.filter(function (m) { return m.tarjeta; }); }
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var VERSION_APP = '17.1';
  var TABS = ['hoy', 'plata', 'pago', 'metas', 'mes', 'ajustes'];
  var COLECCIONES = ['gastos', 'ingresos', 'dias', 'deudas', 'pagos', 'config', 'prestamos', 'abonos', 'cuadres', 'retiros'];
  var LS = { conn: 'bolsillos.conexion', datos: 'bolsillos.datos', cola: 'bolsillos.cola', sync: 'bolsillos.sync', navegador: 'bolsillos.navegador', puente: 'bolsillos.puente', discreto: 'bolsillos.discreto', bloqueo: 'bolsillos.bloqueo', cubrir: 'bolsillos.cubrir' };
  var TIPOS_ING = { reembolso: 'Reembolso', comision: 'Comisión', negocio: 'Negocio o venta', extra: 'Trabajo extra', prestamo: 'Pago de préstamo', otro: 'Otro ingreso', ajuste: 'Ajuste del cuadre', mover: 'Movió plata', barrido: 'Sobrante de la quincena', cajero: 'Retiro de cajero' };
  // Movimientos internos: no son plata que entra
  var INTERNOS = { mover: 1, barrido: 1, cajero: 1 };
  function ingresoReal(i) { return !INTERNOS[i.tipo] && i.tipo !== 'ajuste'; }
  var ICONOS = {
    control: '<path d="M7 8h10a5 5 0 0 1 4.9 6l-.4 2a2.6 2.6 0 0 1-4.6 1L15.5 15h-7L7.1 17a2.6 2.6 0 0 1-4.6-1l-.4-2A5 5 0 0 1 7 8z"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="15.5" cy="11" r=".9" fill="currentColor"/><circle cx="17.5" cy="13" r=".9" fill="currentColor"/>',
    archivo: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/>',
    salud: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    volver: '<path d="M15 5l-7 7 7 7"/>',
    comida: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3.5 4-3.5 8H17"/>',
    cafe: '<path d="M4 9h12v4a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H15"/><path d="M8 3c-.6 1 .6 2 0 3M12 3c-.6 1 .6 2 0 3"/>',
    social: '<path d="M7 3h10l-1.2 6.5a3.8 3.8 0 0 1-7.6 0z"/><path d="M12 13.5V20M8.5 20h7"/>',
    moto: '<circle cx="6" cy="16" r="3"/><circle cx="18" cy="16" r="3"/><path d="M6 16l4-6h4.5l3.5 6M13 10l-1.2-3H15"/>',
    maletin: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
    cajita: '<path d="M4.5 12a7.5 6.5 0 0 1 15 0v2.5a4 4 0 0 1-2 3.4V20h-3v-1.6h-5V20h-3v-2.1a4 4 0 0 1-2-3.4z"/><path d="M10 6.2V4.5h4v1.7M16 11.5h.01"/>',
    fuera: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v6M12 16.5h.01"/>',
    asignar: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
    billete: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
    regalo: '<rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M3.5 13h17M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>',
    calendario: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3"/>',
    etiqueta: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.5"/>',
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    ojoNo: '<path d="M4 4l16 16M10 6c.7-.2 1.3-.3 2-.3C18 5.7 21.5 12 21.5 12a17 17 0 0 1-3 3.7M14.1 14.2A2.8 2.8 0 0 1 9.8 10M6.7 7.3C4 9 2.5 12 2.5 12S6 18.3 12 18.3c1.6 0 3-.4 4.2-1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    gasto: '<path d="M12 14V3M7.5 7.5L12 3l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    ingreso: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    cuadre: '<path d="M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0zM12 4v16M8 20h8"/>',
    pago: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    hoy: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.6" fill="currentColor" stroke="none"/>',
    plata: '<rect x="2.5" y="6.5" width="19" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.8v4.4M17.5 9.8v4.4"/>',
    metas: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    mes: '<path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/>',
    borrar: '<path d="M9 6h11v12H9l-6-6z"/><path d="M12.5 10l4 4M16.5 10l-4 4"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    cajero: '<rect x="3" y="5" width="18" height="10" rx="2"/><path d="M7 15v4h10v-4M12 8.5v3M10.5 10h3"/>',
    presta: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 9h5M18.5 6.5 21 9l-2.5 2.5"/>',
    flechas: '<path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3"/>',
    tarjeta: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
    banco: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    historial: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4.5V9H8M12 8v4.5l3 2"/>',
    factura: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    puntos: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
    grafico: '<path d="M4 19h16M5 15l4.5-5 4 3 5.5-7"/>',
    lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    basura: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
    objetivo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    ajustar: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    saque: '<path d="M7 17 17 7M9 7h8v8"/>',
    escuela: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c3 2.3 8 2.3 11 0v-4.5M21.5 9.5V15"/>',
    personas: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    cara: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16c1.5 1 3.5 1 5 0"/>',
    tabla: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15"/>',
    refrescar: '<path d="M20 12a8 8 0 0 1-14.5 4.6M4 12a8 8 0 0 1 14.5-4.6"/><path d="M19 3.5v4.5h-4.5M5 20.5V16h4.5"/>',
    luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    lista: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4 6.5l1 1 2-2M4 12l1 1 2-2M4 17.5l1 1 2-2"/>',
    filtro: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
    repetir: '<path d="M17 3.5l3 3-3 3M20 6.5H8a4 4 0 0 0-4 4M7 20.5l-3-3 3-3M4 17.5h12a4 4 0 0 0 4-4"/>',
    notas: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12.5h6M9 16.5h3"/>'
  };
  function svg(n, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 22) + '" height="' + (s || 22) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[n] || ICONOS.etiqueta) + '</svg>'; }
  var ESTILOS = [[/aliment|comida|mercado|almuerzo/i, 'comida', '#2E7A4E'], [/hormiga|caf/i, 'cafe', '#A8620B'], [/social|fiesta|salida|planes/i, 'social', '#7A4E9A'], [/transp|moto|nmax|gasolina/i, 'moto', '#2F6690'], [/caja.?menor|trabajo|refriger/i, 'maletin', '#6B5E4B'], [/asignar|saldo.?normal/i, 'asignar', '#9A6B00'], [/fuera/i, 'fuera', '#B23A2E'], [/efectivo/i, 'billete', '#4F7A3A'], [/temporada|diciembre|regalo|navidad/i, 'regalo', '#B4483A'], [/suscrip/i, 'play', '#5B5F97'], [/a(ñ|n)o|anual/i, 'calendario', '#8A5A2B']];
  function estiloCat(c) {
    if (!c) return { i: 'etiqueta', c: '#5F6B60' };
    if (c.icono || c.color) return { i: c.icono || 'etiqueta', c: vivo(c.color || '#5F6B60') };
    var t = (c.id || '') + ' ' + (c.nombre || '');
    for (var k = 0; k < ESTILOS.length; k++) if (ESTILOS[k][0].test(t)) return { i: ESTILOS[k][1], c: vivo(ESTILOS[k][2]) };
    return { i: 'etiqueta', c: vivo('#5F6B60') };
  }

  var $ = function (id) { return document.getElementById(id); };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseF(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); }
  function hoy() { return ymd(new Date()); }
  function addDias(s, n) { var d = parseF(s); d.setDate(d.getDate() + n); return ymd(d); }
  function mesDe(s) { return s.slice(0, 7); }
  function addMes(mes, n) { var p = mes.split('-').map(Number); var d = new Date(p[0], p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function diasMes(mes) { var p = mes.split('-').map(Number); return new Date(p[0], p[1], 0).getDate(); }
  function pago30(mes) { return Math.min(30, diasMes(mes)); }
  function fCorta(s) { var d = parseF(s); return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3); }
  function fLarga(s) { var d = parseF(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3); }
  function mesLabel(m) { var p = m.split('-'); return MESES[+p[1] - 1] + ' ' + p[0]; }
  function diasEntre(a, b) { return Math.round((parseF(b) - parseF(a)) / 86400000); }
  function fmt(n) { if (S.discreto) return '$\u00a0•••••'; n = Number(n) || 0; var v = Math.round(Math.abs(n)).toLocaleString('es-CO'); return (n < 0 ? '−$\u00a0' : '$\u00a0') + v; }
  function num(s) { return parseInt(String(s == null ? '' : s).replace(/\D/g, ''), 10) || 0; }
  function miles(n) { return n ? Math.round(Number(n)).toLocaleString('es-CO') : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function medio(id) { for (var i = 0; i < MEDIOS.length; i++) if (MEDIOS[i].id === id) return MEDIOS[i]; return { id: id, nombre: id ? String(id).replace(/^tc_/, 'Tarjeta ') : 'Sin medio', tarjeta: /^tc_/.test(id || '') }; }
  function sum(arr, f) { var t = 0; arr.forEach(function (x) { t += Number(f ? f(x) : x) || 0; }); return t; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function nuevoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esApp() { return window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches); }
  function ahoraISO() { return new Date().toISOString(); }

  /* Quincenas: el pago entra al final del día, así que ese día todavía se gasta con la quincena anterior.
     El pago del 15 cubre del 16 al 30 y el del 30 cubre del 31 (o del 1) al 15. En febrero, el pago del 28 cubre del 1 al 15.
     "inicio" es el día del pago (así se guardan las marcas del ritual) y "desde" es el primer día que cubre. */
  function periodoNominal(f) {
    var mes = mesDe(f), d = +f.slice(8), p30 = pago30(mes);
    if (d >= 16 && d <= p30) return { inicio: mes + '-15', desde: mes + '-16', fin: mes + '-' + pad(p30), tipo: '15', mesPago: mes, mesFondo: mes, parte: 'segunda' };
    if (d > p30) { var nx = addMes(mes, 1), k = mes + '-' + pad(p30); return { inicio: k, desde: addDias(k, 1), fin: nx + '-15', tipo: '30', mesPago: mes, mesFondo: nx, parte: 'primera' }; }
    var pv = addMes(mes, -1), kp = pv + '-' + pad(pago30(pv));
    return { inicio: kp, desde: addDias(kp, 1), fin: mes + '-15', tipo: '30', mesPago: pv, mesFondo: mes, parte: 'primera' };
  }
  /* Pago adelantado (v12): si el pago entra antes del día (fin de semana, festivo), la quincena nueva empieza al día
     siguiente de que entró. Esa fecha queda guardada en el ritual de ese pago ("entro"); sin ella, vale el día del pago.
     "pago" es el día en que de verdad entró; "inicio" sigue siendo la llave del ritual (el 15 o el 30). */
  function entroPago(k) {
    var d = (typeof S !== 'undefined' && S && S.pagos) ? S.pagos[k] : null, e = d && d.entro;
    return e && e < k && diasEntre(e, k) <= 10 ? e : k;
  }
  function periodoDe(f) {
    var p = periodoNominal(f), n = periodoNominal(addDias(p.fin, 1));
    if (entroPago(n.inicio) < f) { p = n; n = periodoNominal(addDias(p.fin, 1)); }
    p.pago = entroPago(p.inicio); p.desde = addDias(p.pago, 1); p.fin = entroPago(n.inicio);
    return p;
  }
  function periodoDeClave(k) { return periodoDe(addDias(entroPago(k), 1)); }
  /* ¿Esta marca del ritual es posterior al último saldo real? Si la marca tiene hora (v12), manda la hora;
     si no, la fecha en que entró el pago. */
  function marcaDespues(k, m, cb) {
    if (m && m.t && cb.baseCreado) return m.t > cb.baseCreado;
    return entroPago(k) > (cb.fechaBase || '0000');
  }
  function perSig(p) { return periodoDe(addDias(p.fin, 1)); }
  function perAnt(p) { return periodoDe(addDias(p.desde, -1)); }
  function perLabel(p) { return fCorta(p.desde) + ' – ' + fCorta(p.fin); }
  /* El día de pago, el ritual que toca es el de la quincena que empieza mañana. */
  function periodoRitual() { var p = periodoDe(hoy()), n = perSig(p); return n.pago <= hoy() ? n : p; }

  var S = {
    tab: 'hoy', per: periodoDe(hoy()), mes: mesDe(hoy()), dia: hoy(),
    cats: null, plan: null, gastos: [], cargado: false, ingresos: [], pagos: {}, dias: {}, deudas: [], prestamos: [], abonos: [],
    puenteV: 1, pagoDeuda: null, pagoOrigen: null, pagoDraft: null, confirmAbono: null, sim: {}, abiertos: {},
    selCat: null, selMedio: 'debito', editId: null, confirmDel: null,
    editDeuda: null, confirmDeuda: null, pendiente: {},
    cuadrar: null,
    ingTipo: 'negocio', ingDestino: 'cajita', ingPrestamo: null, ingCubre: {},
    presOrigen: null, confirmIng: null, confirmPres: null,
    cuadres: [], cuadreAbierto: false, cuadreVals: {}, cuadreAccion: null, cuadrarAp: null,
    retiros: [], retiroAbierto: false, retiroResp: {}, retiroDraft: {}, confirmRetiro: null,
    confirmProteccion: false,
    movQ: '', movCat: null, movAbierto: null, cajeroAbierto: null, movVer: false, movDia: null, ingDestinoManual: false,
    editMetaCaj: false, cajMover: null, cajEditar: null, cajNueva: false, confirmCaj: null, editPlan: null, confirmPlan: null, nuevaFecha: false, confirmFecha: null,
    discreto: false, info: {}, qa: null, mesVista: 'resumen', editAnual: null, editSus: null, susDonde: null, susAbiertos: {}, metasVista: 'ahorro', tabPrevio: 'hoy', revisarDeuda: null, confirmAnual: null, confirmSus: null, confirmMov: null
  };

