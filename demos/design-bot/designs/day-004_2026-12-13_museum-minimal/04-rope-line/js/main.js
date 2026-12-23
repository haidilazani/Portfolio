/* Rope Line: the walking dot.
   Scroll position maps to a length along the rope path; getPointAtLength() gives the dot's position.
   The page is never scroll-jacked: the dot reads the scroll, it does not drive it. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js-ready');

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wideMQ = window.matchMedia('(min-width: 900px)');

  var dialog = doc.getElementById('plan-dialog');
  var plan = doc.getElementById('plan');
  var home = doc.getElementById('plan-slot');
  var dialogSlot = doc.getElementById('dialog-slot');
  var openBtn = doc.querySelector('[data-plan-open]');
  var closeBtn = doc.querySelector('[data-plan-close]');

  /* ---------- Plan dialog (narrow screens) ---------- */
  function openPlan() {
    if (!dialog || !plan || !dialogSlot) { return; }
    dialogSlot.appendChild(plan);
    dialog.showModal();
  }
  function restorePlan() {
    if (plan && home && plan.parentNode !== home) { home.appendChild(plan); }
  }

  if (dialog && openBtn && typeof dialog.showModal === 'function') {
    openBtn.addEventListener('click', openPlan);
    if (closeBtn) { closeBtn.addEventListener('click', function () { dialog.close(); }); }
    dialog.addEventListener('close', restorePlan);
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) { dialog.close(); }
    });
    // Choosing a plinth in the dialog closes it; the hash link then scrolls to the plate.
    dialog.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#p"]') : null;
      if (link) { dialog.close(); }
    });
    var onWide = function () { if (wideMQ.matches && dialog.open) { dialog.close(); } };
    if (wideMQ.addEventListener) { wideMQ.addEventListener('change', onWide); }
    else if (wideMQ.addListener) { wideMQ.addListener(onWide); }
  } else if (openBtn) {
    openBtn.hidden = true;
  }

  /* ---------- Walking dot ---------- */
  var rope = doc.getElementById('rope');
  var walked = doc.getElementById('walked');
  var dot = doc.getElementById('dot');
  var plates = [].slice.call(doc.querySelectorAll('.plate'));
  var plinths = [].slice.call(doc.querySelectorAll('.plinth'));
  var indexLinks = [].slice.call(doc.querySelectorAll('[data-index-link]'));
  var readout = doc.getElementById('readout');
  var stripNum = doc.getElementById('strip-num');
  var stripTitle = doc.getElementById('strip-title');
  var stripRope = doc.getElementById('strip-rope');

  if (!rope || !walked || !dot || !plates.length || typeof rope.getTotalLength !== 'function') { return; }

  var TOTAL_M = 610;
  var L = rope.getTotalLength();
  var N = plates.length;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Find each plinth's length ratio along the path: the plinth coordinates are hand-set in the markup,
  // so we look for the closest point on the rope.
  var ts = plinths.map(function (g) {
    var x = parseFloat(g.getAttribute('data-x'));
    var y = parseFloat(g.getAttribute('data-y'));
    var best = 0;
    var bestD = Infinity;
    for (var s = 0; s <= L; s += 1) {
      var p = rope.getPointAtLength(s);
      var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best / L;
  });
  // Safety: if markup and plates disagree, fall back to even spacing.
  if (ts.length !== N) {
    ts = plates.map(function (_, i) { return (i + 1) / (N + 1); });
  }

  walked.style.strokeDasharray = L + ' ' + L;
  walked.style.strokeDashoffset = String(L);

  var ys = [];
  var tv = [];
  var fv = [];
  var tops = [];
  var bottoms = [];
  var offset = 0;

  function measure() {
    var hdr = doc.querySelector('.site-header');
    var strip = doc.querySelector('.strip');
    var top = hdr ? hdr.offsetHeight : 56;
    if (strip && window.getComputedStyle(strip).display !== 'none') { top += strip.offsetHeight; }
    offset = top + (window.innerHeight - top) / 2;
    var sy = window.pageYOffset || 0;
    ys = [offset];
    tv = [0];
    fv = [0];
    tops = [];
    bottoms = [];
    plates.forEach(function (p, i) {
      var r = p.getBoundingClientRect();
      var t0 = r.top + sy;
      tops.push(t0);
      bottoms.push(t0 + r.height);
      ys.push(t0 + r.height / 2);
      tv.push(ts[i]);
      fv.push(i);
    });
    if (ys[1] <= ys[0]) { ys[0] = ys[1] - 1; }
  }

  var lastT = -1;
  var lastNear = -2;
  var lastLit = -2;
  var lastReadout = '';
  var lastF = -1;
  var raf = 0;

  function setDot(t) {
    var pt = rope.getPointAtLength(L * t);
    dot.setAttribute('cx', pt.x.toFixed(2));
    dot.setAttribute('cy', pt.y.toFixed(2));
    walked.style.strokeDashoffset = (L * (1 - t)).toFixed(2);
  }

  function titleOf(i) { return plates[i].getAttribute('data-title') || ''; }

  function update() {
    raf = 0;
    if (!ys.length) { return; }
    var reduce = reduceMQ.matches;
    var probe = (window.pageYOffset || 0) + offset;

    var k = 0;
    while (k < ys.length - 2 && probe > ys[k + 1]) { k++; }
    var span = ys[k + 1] - ys[k];
    var u = span > 0 ? clamp((probe - ys[k]) / span, 0, 1) : 0;
    var t = tv[k] + (tv[k + 1] - tv[k]) * u;
    var f = fv[k] + (fv[k + 1] - fv[k]) * u;

    // Nearest plate: the one whose band the probe line sits in.
    var near = -1;
    if (probe >= tops[0]) {
      near = 0;
      for (var i = 0; i < tops.length; i++) { if (tops[i] <= probe) { near = i; } }
    }

    // Arrived: close to the centre of a plate.
    var lit = -1;
    if (near >= 0) {
      var half = (bottoms[near] - tops[near]) * 0.3;
      if (Math.abs(probe - ys[near + 1]) <= half) { lit = near; }
    }

    if (reduce) {
      t = near >= 0 ? tv[near + 1] : 0;
      f = near >= 0 ? near : 0;
      lit = near;
    }

    if (t !== lastT) { setDot(t); lastT = t; }

    if (near !== lastNear) {
      plates.forEach(function (p, idx) { p.classList.toggle('is-current', idx === near); });
      indexLinks.forEach(function (a, idx) {
        if (idx === near) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
      });
      if (stripNum) { stripNum.textContent = near >= 0 ? pad(near + 1) : 'Gate'; }
      if (stripTitle) { stripTitle.textContent = near >= 0 ? titleOf(near) : 'Marrow Street'; }
      lastNear = near;
    }

    if (lit !== lastLit) {
      plinths.forEach(function (g, idx) { g.classList.toggle('is-lit', idx === lit); });
      lastLit = lit;
    }

    if (stripRope && f !== lastF) {
      stripRope.style.setProperty('--p', (f / (N - 1)).toFixed(4));
      lastF = f;
    }

    if (readout) {
      var name = near >= 0 ? pad(near + 1) + ' ' + titleOf(near) : 'Gate';
      var text = 'You are at: ' + name + ' · ' + Math.round(t * TOTAL_M) + ' m of ' + TOTAL_M + ' m';
      if (text !== lastReadout) { readout.textContent = text; lastReadout = text; }
    }
  }

  function schedule() {
    if (!raf) { raf = window.requestAnimationFrame(update); }
  }

  function remeasure() {
    measure();
    lastT = -1; lastNear = -2; lastLit = -2; lastF = -1;
    schedule();
  }

  window.addEventListener('scroll', schedule, { passive: true });
  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(remeasure, 120);
  });
  window.addEventListener('load', remeasure);
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(remeasure); }
  if (reduceMQ.addEventListener) { reduceMQ.addEventListener('change', remeasure); }
  remeasure();

  /* ---------- Plinth numerals: hover and focus peek ---------- */
  indexLinks.forEach(function (a, idx) {
    var on = function () { if (plinths[idx]) { plinths[idx].classList.add('is-peek'); } };
    var off = function () { if (plinths[idx]) { plinths[idx].classList.remove('is-peek'); } };
    a.addEventListener('mouseenter', on);
    a.addEventListener('focus', on);
    a.addEventListener('mouseleave', off);
    a.addEventListener('blur', off);
  });

  /* ---------- Sun arriving: shadow fade on first sight ---------- */
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-seen');
          seen.unobserve(en.target);
        }
      });
    }, { threshold: 0.3 });
    plates.forEach(function (p) { seen.observe(p); });
  } else {
    plates.forEach(function (p) { p.classList.add('is-seen'); });
  }

  /* ---------- Keyboard: J/K and left/right step between plates ---------- */
  function go(i) {
    var el = plates[clamp(i, 0, N - 1)];
    if (!el) { return; }
    el.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: 'start' });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
    var tgt = e.target;
    var tag = tgt && tgt.tagName ? tgt.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tgt && tgt.isContentEditable)) { return; }
    if (dialog && dialog.open) { return; }
    var key = e.key;
    var onBody = !tgt || tgt === doc.body || tgt === root;
    var next = key === 'j' || key === 'J' || (onBody && key === 'ArrowRight');
    var prev = key === 'k' || key === 'K' || (onBody && key === 'ArrowLeft');
    if (!next && !prev) { return; }
    e.preventDefault();
    if (next) { go(lastNear + 1); }
    else if (lastNear > 0) { go(lastNear - 1); }
    else { window.scrollTo({ top: 0, behavior: reduceMQ.matches ? 'auto' : 'smooth' }); }
  });
})();
