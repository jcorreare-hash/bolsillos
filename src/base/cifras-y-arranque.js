  /* 16.3 · Cifras grandes simétricas: todas parten del mismo tamaño y, si una no cabe en el ancho, se achica solo esa. */
  function ajustarCifras() {
    document.querySelectorAll('.cc-big').forEach(function (el) {
      el.style.fontSize = '';
      if (!el.clientWidth || el.scrollWidth <= el.clientWidth + 1) return;
      var fs = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = Math.floor(fs * el.clientWidth / el.scrollWidth * 0.98) + 'px';
    });
  }
  (function () {
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; ajustarCifras(); }); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', ajustarCifras);
  })();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
  iniciar();
