/* Lane Lines: the glass day pill.
   A solid pill rides a rail. Inside it, an aria-hidden duplicate of the day labels is magnified
   and run through an feDisplacementMap lens, so letters bend at the rim as the pill springs past.
   Only transforms change per frame. The real labels are never filtered. */
(function () {
  'use strict';
  var LL = (window.LL = window.LL || {});
  var tabs = document.getElementById('tabs');
  if (!tabs) return;

  var btns = Array.prototype.slice.call(tabs.querySelectorAll('[role="tab"]'));
  var pill = document.getElementById('pill'), lens = document.getElementById('pill-lens'), copy = document.getElementById('pill-copy');
  var defs = document.querySelector('#filter-defs defs');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileMq = window.matchMedia('(max-width: 720px)');
  var MAG = 1.14, STIFF = 220, DAMP = 22;

  var cur = 0, x = 0, v = 0, target = 0, raf = 0, last = 0;
  var W = 96, pillW = 108, pillH = 52, drag = null, justDragged = false, lensOk = true;

  /* London today */
  var todayIdx = LL.DAYS ? LL.dayInfo(LL.todayKey()) : 0;
  if (todayIdx < 0) todayIdx = 0;
  btns[todayIdx].setAttribute('data-today', '');
  btns[todayIdx].setAttribute('aria-label', btns[todayIdx].getAttribute('aria-label') + ', today');

  /* duplicate label row (same class, same width, same gaps) */
  btns.forEach(function (b) {
    var f = document.createElement('span');
    f.className = 'face';
    f.textContent = b.textContent.trim();
    if (b.hasAttribute('data-today')) f.setAttribute('data-today', '');
    copy.appendChild(f);
  });

  function pos(i) { return btns[i].offsetLeft - (pillW - W) / 2; }

  function place() {
    var sx = 1 + Math.min(Math.abs(v) / 4000, 0.18);
    pill.style.transform = 'translate3d(' + x + 'px,0,0) scaleX(' + sx + ')';
    var cx = x + pillW / 2;
    var tx = pillW / 2 - MAG * cx;
    /* copy box top sits at rail y = 0 (pill-local y = -6); keep the pill centre fixed while magnifying */
    var ty = (6 + pillH / 2) * (1 - MAG);
    copy.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + MAG + ')';
  }

  function step(ts) {
    var dt = Math.min((ts - last) / 1000, 0.032); last = ts;
    var n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
    for (var i = 0; i < n; i++) {
      var a = -STIFF * (x - target) - DAMP * v;
      v += a * h; x += v * h;
    }
    place();
    if (Math.abs(x - target) < 0.05 && Math.abs(v) < 0.5) { x = target; v = 0; place(); raf = 0; return; }
    raf = requestAnimationFrame(step);
  }
  function go() {
    if (reduce.matches) {
      cancelAnimationFrame(raf); raf = 0; x = target; v = 0; place();
      pill.classList.remove('is-fade'); void pill.offsetWidth; pill.classList.add('is-fade');
      return;
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }

  /* displacement map: edges push outward, centre neutral (128,128) */
  function makeMap(w, h) {
    var sc = 2, c = document.createElement('canvas');
    c.width = w * sc; c.height = h * sc;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(c.width, c.height), d = img.data, r = c.height / 2, bez = r;
    for (var yy = 0; yy < c.height; yy++) {
      for (var xx = 0; xx < c.width; xx++) {
        var px = xx + 0.5, py = yy + 0.5;
        var qx = Math.min(Math.max(px, r), c.width - r);
        var dx = px - qx, dy = py - r, dist = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        var depth = r - dist, mag = 0;
        if (depth < bez) mag = Math.pow(1 - Math.max(depth, 0) / bez, 1.5);
        var o = (yy * c.width + xx) * 4;
        d[o] = Math.round(128 + (dx / dist) * mag * 127);
        d[o + 1] = Math.round(128 + (dy / dist) * mag * 127);
        d[o + 2] = 128; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  /* one filter per breakpoint, never mutated (Safari caches filter output by id) */
  function ensureFilter() {
    var supported = window.CSS && CSS.supports && CSS.supports('filter', 'url(#a)');
    if (!supported || !defs) { lensOk = false; tabs.classList.add('no-lens'); return; }
    var id = 'lens-A-' + (mobileMq.matches ? 'm' : 'd');
    if (!document.getElementById(id)) {
      try {
        var url = makeMap(pillW, pillH), scale = mobileMq.matches ? 20 : 26;
        defs.insertAdjacentHTML('beforeend',
          '<filter id="' + id + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">' +
          '<feImage href="' + url + '" xlink:href="' + url + '" preserveAspectRatio="none" result="map"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="map" scale="' + scale + '" xChannelSelector="R" yChannelSelector="G" result="disp"/>' +
          '<feColorMatrix in="disp" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
          '<feColorMatrix in="disp" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
          '<feColorMatrix in="disp" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>' +
          '<feOffset in="r" dx="1" dy="0" result="r2"/><feOffset in="b" dx="-1" dy="0" result="b2"/>' +
          '<feComposite in="r2" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg"/>' +
          '<feComposite in="rg" in2="b2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>' +
          '</filter>');
      } catch (e) { lensOk = false; tabs.classList.add('no-lens'); return; }
    }
    lensOk = true; tabs.classList.remove('no-lens');
    lens.style.filter = 'url(#' + id + ')';
  }

  var lastBp = null;
  function measure() {
    W = btns[0].getBoundingClientRect().width;
    pillW = pill.offsetWidth; pillH = pill.offsetHeight;
    if (lastBp !== mobileMq.matches) { lastBp = mobileMq.matches; ensureFilter(); }
    x = target = pos(cur); v = 0; place();
  }

  function select(i, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(btns.length - 1, i));
    var changed = i !== cur;
    cur = i;
    btns.forEach(function (b, k) {
      b.setAttribute('aria-selected', k === i ? 'true' : 'false');
      b.tabIndex = k === i ? 0 : -1;
    });
    if (changed || opts.force) {
      if (window.LL && LL.showDay) LL.showDay(btns[i].dataset.day, !opts.first);
      if (!opts.first && history.replaceState) history.replaceState(null, '', '#' + btns[i].dataset.day);
    }
    target = pos(i);
    if (opts.instant) { x = target; v = 0; place(); } else go();
    if (opts.focus) btns[i].focus();
  }
  LL.selectDay = function (key) {
    var i = btns.findIndex(function (b) { return b.dataset.day === key; });
    if (i > -1) select(i);
  };

  tabs.addEventListener('click', function (e) {
    if (justDragged) { justDragged = false; return; }
    var b = e.target.closest('[role="tab"]');
    if (b) select(btns.indexOf(b));
  });
  tabs.addEventListener('keydown', function (e) {
    var k = e.key, i = cur;
    if (k === 'ArrowRight') i = (cur + 1) % btns.length;
    else if (k === 'ArrowLeft') i = (cur + btns.length - 1) % btns.length;
    else if (k === 'Home') i = 0;
    else if (k === 'End') i = btns.length - 1;
    else return;
    e.preventDefault(); select(i, { focus: true });
  });
  tabs.addEventListener('focusin', function (e) {
    if (e.target.matches && e.target.matches(':focus-visible')) tabs.classList.add('is-focus');
  });
  tabs.addEventListener('focusout', function () { tabs.classList.remove('is-focus'); });

  /* drag the pill, snap to the nearest day on release */
  tabs.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !e.target.closest('[role="tab"]')) return;
    drag = { id: e.pointerId, sx: e.clientX, t: performance.now(), px: e.clientX, active: false };
  });
  tabs.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      if (Math.abs(e.clientX - drag.sx) < 6) return;
      drag.active = true; cancelAnimationFrame(raf); raf = 0;
      try { tabs.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    var now = performance.now(), dt = Math.max(1, now - drag.t);
    var rect = tabs.getBoundingClientRect();
    var nx = e.clientX - rect.left - pillW / 2;
    nx = Math.max(pos(0), Math.min(pos(btns.length - 1), nx));
    v = ((nx - x) / dt) * 1000; x = nx;
    drag.t = now; place();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var was = drag.active; drag = null;
    if (!was) return;
    justDragged = true; setTimeout(function () { justDragged = false; }, 60);
    var i = Math.round((x - pos(0)) / W);
    v = 0; select(i, { force: false });
    if (i === cur) { target = pos(cur); go(); }
  }
  tabs.addEventListener('pointerup', endDrag);
  tabs.addEventListener('pointercancel', endDrag);

  /* init: hash day, otherwise London today */
  function start() {
    measure();
    var h = (location.hash || '').slice(1), i = btns.findIndex(function (b) { return b.dataset.day === h; });
    if (i < 0) i = todayIdx;
    cur = -1;
    select(i, { instant: true, first: true, force: true });
    tabs.classList.add('is-enhanced');
  }
  start();

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); x = target = pos(cur); place(); });
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(tabs);
  mobileMq.addEventListener && mobileMq.addEventListener('change', measure);
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').slice(1), i = btns.findIndex(function (b) { return b.dataset.day === h; });
    if (i > -1) select(i);
  });
})();
