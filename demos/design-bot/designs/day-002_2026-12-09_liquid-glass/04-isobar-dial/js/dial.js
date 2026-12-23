/* The glass dial: a draggable lens with three detents.
   Only an aria-hidden duplicate of the labels is refracted. The real buttons are never filtered. */
(function () {
  'use strict';

  var dial = document.getElementById('dial');
  if (!dial) return;
  var ns = (window.Isobar = window.Isobar || {});
  var radios = [].slice.call(dial.querySelectorAll('[role="radio"]'));
  var lens = dial.querySelector('.lens');
  var inner = dial.querySelector('.lens__inner');
  var copy = dial.querySelector('.lens__copy');
  var caption = document.getElementById('range-caption');
  var stage = document.getElementById('stage');
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');

  var STEP = 88, MAXX = STEP * 2;
  var K = 260, C = 22, SUB = 1 / 120;
  var CAPS = ['Next 6 h, every 10 min', 'Next 24 h, every hour', 'Next 7 days, every 6 h'];
  var IDS = ['hour', 'day', 'week'];

  var idx = 0, x = 0, v = 0, tx = 0, raf = 0, last = 0, acc = 0;
  var dragging = false, lastTouch = -1e9, visibleChapter = -1, syncTimer = 0;

  /* ---------- refraction filter, built once ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var filterCount = 0;

  function makeDisplacementMap(w, h, r, bevel) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    var img = g.createImageData(w, h);
    var cl = r, cr = w - r, cy = h / 2;
    for (var y = 0; y < h; y++) {
      for (var X = 0; X < w; X++) {
        var px = X + 0.5, py = y + 0.5;
        var qx = px < cl ? cl : (px > cr ? cr : px);
        var dx = px - qx, dy = py - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var depth = r - dist;
        var R = 128, G = 128;
        if (depth > 0 && depth < bevel && dist > 0) {
          var t = 1 - depth / bevel;
          var amt = t * t;
          /* sample inward at the rim, so the edge looks like a thick lens */
          R = 128 - (dx / dist) * amt * 127;
          G = 128 - (dy / dist) * amt * 127;
        }
        var o = (y * w + X) * 4;
        img.data[o] = R; img.data[o + 1] = G; img.data[o + 2] = 128; img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function el(name, attrs) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function buildRefraction() {
    var defs = document.getElementById('iso-defs');
    if (!defs || !(window.CSS && CSS.supports && CSS.supports('filter', 'url(#a)'))) return;
    try {
      var id = 'iso-refract-' + (++filterCount);   /* new ID each rebuild: Safari caches filter output by ID */
      var url = makeDisplacementMap(88, 56, 28, 10);
      var f = el('filter', { id: id, x: 0, y: 0, width: 88, height: 56, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
      var im = el('feImage', { x: 0, y: 0, width: 88, height: 56, preserveAspectRatio: 'none', result: 'map' });
      im.setAttribute('href', url);
      im.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', url);
      f.appendChild(im);
      f.appendChild(el('feDisplacementMap', { 'in': 'SourceGraphic', in2: 'map', scale: 14, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' }));
      f.appendChild(el('feColorMatrix', { 'in': 'd', values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', result: 'r0' }));
      f.appendChild(el('feOffset', { 'in': 'r0', dx: 1, dy: 0, result: 'r' }));
      f.appendChild(el('feColorMatrix', { 'in': 'd', values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', result: 'g' }));
      f.appendChild(el('feColorMatrix', { 'in': 'd', values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', result: 'b0' }));
      f.appendChild(el('feOffset', { 'in': 'b0', dx: -1, dy: 0, result: 'b' }));
      f.appendChild(el('feComposite', { 'in': 'r', in2: 'g', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'rg' }));
      f.appendChild(el('feComposite', { 'in': 'rg', in2: 'b', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'fr' }));
      f.appendChild(el('feComposite', { 'in': 'd', in2: 'fr', operator: 'arithmetic', k1: 0, k2: 0.65, k3: 0.35, k4: 0 }));
      defs.innerHTML = '';
      defs.appendChild(f);
      inner.style.filter = 'url(#' + id + ')';
      dial.classList.add('has-refract');
    } catch (err) {
      inner.style.filter = '';
    }
  }

  /* ---------- motion ---------- */
  function apply() {
    var s = Math.min(Math.abs(v) / 4000, 0.12);
    var st = (!s || rm.matches) ? '' : ' scale(' + (1 + s).toFixed(4) + ',' + (1 - s / 2).toFixed(4) + ')';
    lens.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)' + st;
    copy.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
  }

  function step(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= SUB) {
      var a = -K * (x - tx) - C * v;
      v += a * SUB;
      x += v * SUB;
      acc -= SUB;
    }
    if (Math.abs(x - tx) < 0.05 && Math.abs(v) < 0.5) { x = tx; v = 0; apply(); return; }
    apply();
    raf = requestAnimationFrame(step);
  }

  function run() {
    if (rm.matches) { x = tx; v = 0; apply(); return; }
    if (!raf) { last = performance.now(); acc = 0; raf = requestAnimationFrame(step); }
  }

  /* ---------- state ---------- */
  function clampI(i) { return Math.max(0, Math.min(2, i)); }

  function setIndex(i, opts) {
    opts = opts || {};
    i = clampI(i);
    var changed = i !== idx;
    idx = i;
    tx = i * STEP;
    radios.forEach(function (r, n) {
      r.setAttribute('aria-checked', n === i ? 'true' : 'false');
      r.tabIndex = n === i ? 0 : -1;
    });
    dial.dataset.i = i;
    document.documentElement.style.setProperty('--range', i);
    if (stage) stage.style.setProperty('--range', i);
    if (caption && caption.textContent !== CAPS[i]) caption.textContent = CAPS[i];
    if (ns.map) ns.map.setRange(i);
    if (opts.user) lastTouch = Date.now();
    run();
    if (opts.user && changed && opts.scroll !== false) {
      var target = document.getElementById(IDS[i]);
      if (target) target.scrollIntoView({ behavior: rm.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  radios.forEach(function (r, n) {
    r.addEventListener('click', function () { setIndex(n, { user: true }); });
  });

  dial.addEventListener('keydown', function (e) {
    var n = idx;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = idx + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = idx - 1;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = 2;
    else return;
    e.preventDefault();
    n = clampI(n);
    setIndex(n, { user: true });
    radios[n].focus();
  });

  dial.addEventListener('focusin', function (e) { dial.classList.toggle('is-focus', e.target.matches && e.target.matches(':focus-visible')); });
  dial.addEventListener('focusout', function () { dial.classList.remove('is-focus'); });

  /* ---------- drag ---------- */
  var sx0 = 0, x0 = 0, prevX = 0, prevT = 0, vel = 0;

  function rubber(raw) {
    if (raw < 0) return raw * 0.35;
    if (raw > MAXX) return MAXX + (raw - MAXX) * 0.35;
    return raw;
  }

  lens.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    dial.classList.add('is-drag');
    sx0 = e.clientX; x0 = x; v = 0; vel = 0;
    prevX = x; prevT = performance.now();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    try { lens.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    lastTouch = Date.now();
  });

  lens.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    x = rubber(x0 + (e.clientX - sx0));
    var now = performance.now();
    var dt = Math.max(1, now - prevT) / 1000;
    vel = vel * 0.6 + ((x - prevX) / dt) * 0.4;
    prevX = x; prevT = now;
    v = vel;
    apply();
    if (ns.map) ns.map.setBlend(Math.max(0, Math.min(2, x / STEP)));
    lastTouch = Date.now();
  });

  function release() {
    if (!dragging) return;
    dragging = false;
    dial.classList.remove('is-drag');
    var n = clampI(Math.round((x + vel * 0.12) / STEP));
    v = Math.max(-2500, Math.min(2500, vel));
    setIndex(n, { user: true });
  }
  lens.addEventListener('pointerup', release);
  lens.addEventListener('pointercancel', release);
  lens.addEventListener('lostpointercapture', release);

  /* ---------- scroll binding ---------- */
  function syncFromScroll() {
    syncTimer = 0;
    if (visibleChapter < 0 || visibleChapter === idx) return;
    var wait = 4000 - (Date.now() - lastTouch);
    if (wait > 0) { syncTimer = setTimeout(syncFromScroll, wait + 30); return; }
    setIndex(visibleChapter, { user: false, scroll: false });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var n = IDS.indexOf(en.target.id);
        if (en.isIntersecting) visibleChapter = n;
        else if (visibleChapter === n) visibleChapter = -1;
      });
      if (!syncTimer) syncFromScroll();
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    IDS.forEach(function (id) { var c = document.getElementById(id); if (c) io.observe(c); });
  }

  ns.dial = { setIndex: setIndex };

  buildRefraction();
  setIndex(0, { user: false, scroll: false });
  apply();
})();
