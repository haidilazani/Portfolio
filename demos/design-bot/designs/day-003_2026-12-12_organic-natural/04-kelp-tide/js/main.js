/* Kelp Tide: depth, breathing blobs, velocity-swayed fronds, menu. Plain JS, no libraries. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileMQ = window.matchMedia('(max-width: 899px)');
  var reduce = reduceMQ.matches;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* ---------- water colour by depth ---------- */
  var STOPS = [
    [0, [23, 51, 47]], [3, [19, 48, 45]], [6, [17, 41, 42]], [9, [14, 34, 36]],
    [11, [12, 32, 32]], [14, [11, 25, 24]], [16, [9, 20, 19]], [18, [7, 16, 15]]
  ];
  function colourAt(d) {
    d = clamp(d, 0, 18);
    for (var i = 1; i < STOPS.length; i++) {
      if (d <= STOPS[i][0]) {
        var a = STOPS[i - 1], b = STOPS[i], t = (d - a[0]) / (b[0] - a[0]);
        return 'rgb(' + Math.round(lerp(a[1][0], b[1][0], t)) + ',' + Math.round(lerp(a[1][1], b[1][1], t)) + ',' + Math.round(lerp(a[1][2], b[1][2], t)) + ')';
      }
    }
    var l = STOPS[STOPS.length - 1][1];
    return 'rgb(' + l[0] + ',' + l[1] + ',' + l[2] + ')';
  }

  var sea = $('.sea');
  var ruler = $('[data-ruler]');
  var readNum = $('[data-read]');
  var miniN = $('[data-mini]');
  var miniBar = $('[data-bar]');
  var navEl = $('.nav');
  var PX_PER_M = 48;

  var anchors = [];
  function measure() {
    var vh = window.innerHeight;
    var maxY = Math.max(1, root.scrollHeight - vh);
    var list = $$('[data-depth]').map(function (el) {
      var r = el.getBoundingClientRect();
      return { y: r.top + window.scrollY + r.height / 2 - vh / 2, d: parseFloat(el.getAttribute('data-depth')) };
    });
    if (!list.length) return;
    list[0].y = 0;
    list[list.length - 1].y = maxY;
    for (var i = 1; i < list.length; i++) {
      list[i].y = clamp(list[i].y, list[i - 1].y + 1, maxY);
    }
    anchors = list;
  }
  function depthAt(y) {
    if (!anchors.length) return 0;
    if (y <= anchors[0].y) return anchors[0].d;
    for (var i = 1; i < anchors.length; i++) {
      if (y <= anchors[i].y) {
        var a = anchors[i - 1], b = anchors[i];
        var t = (y - a.y) / Math.max(1, b.y - a.y);
        return lerp(a.d, b.d, t);
      }
    }
    return anchors[anchors.length - 1].d;
  }

  var lastZone = '', lastRead = '', lastMini = '', lastBg = '';
  function applyDepth(y) {
    var d = clamp(depthAt(y), 0, 18);
    if (ruler) ruler.style.transform = 'translate3d(0,' + (-d * PX_PER_M).toFixed(1) + 'px,0)';
    var txt = (d < 10 ? '0' : '') + d.toFixed(1);
    if (txt !== lastRead && readNum) { readNum.textContent = txt; lastRead = txt; }
    var mini = pad2(Math.round(d)) + ' m';
    if (mini !== lastMini && miniN) { miniN.textContent = mini; lastMini = mini; }
    if (miniBar) miniBar.style.transform = 'scaleY(' + (d / 18).toFixed(3) + ')';
    var bg = colourAt(d - 2) + '|' + colourAt(d + 2);
    if (bg !== lastBg && sea) {
      var parts = bg.split('|');
      sea.style.setProperty('--bg-a', parts[0]);
      sea.style.setProperty('--bg-b', parts[1]);
      sea.style.setProperty('--caustic', clamp(1 - d / 8, 0, 1).toFixed(2));
      lastBg = bg;
    }
    var zone = d < 3 ? 'surface' : d < 9 ? 'shelf' : d < 14 ? 'mid' : d < 17 ? 'deep' : 'seabed';
    if (zone !== lastZone) { root.setAttribute('data-zone', zone); lastZone = zone; }
    if (navEl) navEl.classList.toggle('is-scrolled', y > 40);
  }

  /* ---------- blob geometry ---------- */
  function f(n) { return n.toFixed(1); }
  // Closed Catmull-Rom to cubic Bezier. Always: M + n C + Z.
  function blobPath(r, cx, cy, R, sx, sy) {
    var n = r.length, pts = [], i;
    for (i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 - Math.PI / 2;
      pts.push([cx + Math.cos(a) * R * r[i] * sx, cy + Math.sin(a) * R * r[i] * sy]);
    }
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
           f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' +
           f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + 'Z';
  }

  // Each silhouette has its own three states (10 radii each).
  var SHAPES = {
    bulb:   { sx: 1,   sy: 1,  period: 12, s: [[1, .9, .78, .7, .76, .92, 1, .88, .72, .8], [.92, 1, .86, .74, .7, .84, .96, .98, .8, .7], [.84, .94, 1, .84, .72, .76, .9, 1, .9, .76]] },
    kelp:   { sx: 1,   sy: 1,  period: 10, s: [[.7, .85, 1, .95, .8, .72, .8, .95, 1, .82], [.76, .8, .94, 1, .88, .7, .74, .88, .98, .9], [.66, .9, 1, .9, .76, .78, .86, 1, .94, .78]] },
    pan:    { sx: 2,   sy: 1,  period: 14, s: [[.62, .8, 1, 1, .84, .6, .82, 1, 1, .78], [.7, .74, .96, 1, .9, .66, .76, .98, 1, .84], [.58, .86, 1, .94, .78, .62, .88, 1, .96, .74]] },
    ribbon: { sx: .8,  sy: 1,  period: 9,  s: [[1, .9, .7, .72, .9, 1, .88, .68, .74, .92], [.94, 1, .78, .66, .82, .96, 1, .74, .7, .86], [1, .84, .74, .8, .96, .92, .84, .7, .8, 1]] },
    sheet:  { sx: 1.2, sy: .8, period: 11, s: [[.8, .96, .9, .92, .98, .82, .96, .9, .94, .98], [.84, .92, .96, .88, .94, .86, .92, .96, .9, .94], [.78, 1, .88, .94, .9, .8, 1, .88, .96, .92]] },
    dulse:  { sx: 1.6, sy: 1,  period: 13, s: [[1, .8, .9, .7, .95, .8, 1, .74, .92, .76], [.86, 1, .76, .92, .84, .96, .78, 1, .82, .9], [.96, .74, .96, .78, 1, .7, .94, .8, .98, .72]] }
  };

  var blobs = [];
  var scratch = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  $$('svg[data-blob]').forEach(function (svg, i) {
    var def = SHAPES[svg.getAttribute('data-blob')];
    var paths = $$('.blob__shape', svg);
    if (!def || !paths.length) return;
    var vb = svg.viewBox.baseVal;
    var cx = vb.width / 2, cy = vb.height / 2;
    var b = {
      svg: svg, paths: paths, def: def, cx: cx, cy: cy,
      R: Math.min(cx / def.sx, cy / def.sy) * 0.94,
      period: def.period + (i % 3) * 0.7, phase: i * 3.7, focus: 0, live: false
    };
    blobs.push(b);
    setBlob(b, def.s[0], 1);
  });
  function setBlob(b, radii, swell) {
    var r = radii;
    if (swell !== 1) { for (var i = 0; i < r.length; i++) scratch[i] = radii[i] * swell; r = scratch; }
    var d = blobPath(r, b.cx, b.cy, b.R, b.def.sx, b.def.sy);
    for (var k = 0; k < b.paths.length; k++) b.paths[k].setAttribute('d', d);
  }
  var mixed = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var vh = window.innerHeight;
  function stepBlob(b, dt) {
    var rect = b.svg.getBoundingClientRect();
    var dist = Math.abs(rect.top + rect.height / 2 - vh / 2) / (vh * 0.6);
    b.focus += (Math.max(0, 1 - dist) - b.focus) * 0.04;
    b.phase += (dt / 1000) * (1 + b.focus);
    var w = (Math.PI * 2) / b.period;
    var s1 = 0.5 + 0.5 * Math.sin(b.phase * w);
    var s2 = 0.8 * (0.5 + 0.5 * Math.sin(b.phase * w * 0.73 + 1.3));
    var S = b.def.s, swell = 1 + 0.06 * b.focus;
    for (var i = 0; i < 10; i++) {
      var m = S[0][i] + (S[1][i] - S[0][i]) * s1;
      mixed[i] = (m + (S[2][i] - m) * s2) * swell;
    }
    setBlob(b, mixed, 1);
  }

  /* ---------- hero surface line ---------- */
  var surfFill = $('.surface-fill'), surfLine = $('.surface-line');
  var heroEl = $('.hero');
  var heroLive = false;
  function surfacePath(t) {
    var N = 9, W = 1440, pts = [], i;
    for (i = 0; i < N; i++) {
      var y = 150 + 8 * Math.sin(t * 0.5 + i * 0.9) + 4 * Math.sin(t * 0.31 + i * 1.7);
      pts.push([(i / (N - 1)) * W, y]);
    }
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (i = 0; i < N - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(N - 1, i + 2)];
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
           f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d;
  }
  var surfT = 0;
  function stepSurface(dt) {
    surfT += dt / 1000;
    var d = surfacePath(surfT);
    if (surfLine) surfLine.setAttribute('d', d);
    if (surfFill) surfFill.setAttribute('d', d + 'L1440 0L0 0Z');
  }

  /* ---------- fronds ---------- */
  var swayEls = $$('[data-sway]');
  swayEls.forEach(function (el) { el.style.setProperty('--vel', '0'); });
  var vel = 0, lastWritten = 0;
  function writeVel(v) {
    var k = mobileMQ.matches ? 0.5 : 1;
    var out = (v * k).toFixed(2);
    if (out === lastWritten) return;
    lastWritten = out;
    for (var i = 0; i < swayEls.length; i++) swayEls[i].style.setProperty('--vel', out);
  }

  if ('IntersectionObserver' in window) {
    var swayIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('on-screen', e.isIntersecting); });
    });
    swayEls.forEach(function (el) { swayIO.observe(el); });

    var liveIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === heroEl) { heroLive = e.isIntersecting; }
        else {
          for (var i = 0; i < blobs.length; i++) if (blobs[i].svg === e.target) blobs[i].live = e.isIntersecting;
        }
      });
      wake();
    }, { rootMargin: '150% 0px 150% 0px' });
    blobs.forEach(function (b) { liveIO.observe(b.svg); });
    if (heroEl) liveIO.observe(heroEl);
  } else {
    blobs.forEach(function (b) { b.live = true; });
    heroLive = true;
    swayEls.forEach(function (el) { el.classList.add('on-screen'); });
  }

  /* ---------- the one frame loop ---------- */
  var raf = 0, lastTs = 0, lastY = window.scrollY, lastDepthY = -1, scrollPending = true;
  var frames = 0, frameSum = 0, slow = false;

  function wake() { if (!raf && !document.hidden) { lastTs = 0; raf = requestAnimationFrame(tick); } }

  function tick(ts) {
    raf = 0;
    var dt = lastTs ? Math.min(ts - lastTs, 100) : 16.7;
    var rawDt = lastTs ? ts - lastTs : 16.7;
    lastTs = ts;
    var y = window.scrollY;

    if (y !== lastDepthY || scrollPending) { applyDepth(y); lastDepthY = y; scrollPending = false; }

    var keep = false;
    if (!reduce) {
      var dy = y - lastY;
      vel += (clamp(dy, -60, 60) - vel) * 0.08;
      if (Math.abs(vel) < 0.04 && dy === 0) vel = 0; else keep = true;
      writeVel(vel);

      var anyLive = false, i;
      for (i = 0; i < blobs.length; i++) if (blobs[i].live) { anyLive = true; break; }
      if ((anyLive || heroLive) && !slow) {
        if (anyLive) for (i = 0; i < blobs.length; i++) if (blobs[i].live) stepBlob(blobs[i], dt);
        if (heroLive) stepSurface(dt);
        keep = true;
        // low-power check over the first 60 steady frames
        if (frames < 70 && rawDt < 200) {
          frames++;
          if (frames > 10) frameSum += rawDt;
          if (frames === 70 && frameSum / 60 > 24) { slow = true; }
        }
      }
    }
    lastY = y;
    if (keep) raf = requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', function () { wake(); }, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; measure(); scrollPending = true; wake(); }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } } else wake();
  });
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function () { measure(); scrollPending = true; wake(); });
    ro.observe(document.body);
  }
  window.addEventListener('load', function () { measure(); scrollPending = true; wake(); });

  /* ---------- reveals ---------- */
  var revealEls = $$('.rv, .draw');
  function revealAll() { revealEls.forEach(function (el) { el.classList.add('in'); }); }
  root.classList.add('js-ready');
  if (reduce || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var rvIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { if (!el.hasAttribute('data-intro')) rvIO.observe(el); });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { $$('[data-intro]').forEach(function (el) { el.classList.add('in'); }); });
    });
  }

  /* reduced motion can change while the page is open */
  function onReduceChange() {
    reduce = reduceMQ.matches;
    if (reduce) {
      vel = 0; writeVel(0);
      blobs.forEach(function (b) { setBlob(b, b.def.s[0], 1); });
      revealAll();
    } else { wake(); }
  }
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduceChange);
  else if (reduceMQ.addListener) reduceMQ.addListener(onReduceChange);

  /* ---------- menu ---------- */
  var menu = $('#menu');
  var openBtn = $('[data-menu-open]');
  var closeBtn = $('[data-menu-close]');
  var inertTargets = [$('.nav'), $('main'), $('.foot'), $('.skip')];
  var lastFocus = null;
  function setInert(on) {
    inertTargets.forEach(function (el) { if (el) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } });
  }
  function openMenu() {
    var r = openBtn.getBoundingClientRect();
    menu.style.setProperty('--ox', (r.left + r.width / 2) + 'px');
    menu.style.setProperty('--oy', (r.top + r.height / 2) + 'px');
    lastFocus = document.activeElement;
    menu.removeAttribute('inert');
    setInert(true);
    menu.classList.add('is-open');
    openBtn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
  }
  function closeMenu(returnFocus) {
    menu.classList.remove('is-open');
    menu.setAttribute('inert', '');
    setInert(false);
    openBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) (openBtn.offsetParent ? openBtn : lastFocus || document.body).focus();
  }
  if (menu && openBtn && closeBtn) {
    openBtn.addEventListener('click', openMenu);
    closeBtn.addEventListener('click', function () { closeMenu(true); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); return; }
      if (e.key === 'Tab') {
        var items = $$('a, button', menu);
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // if the viewport grows past the menu breakpoint, close it
    window.matchMedia('(min-width: 900px)').addEventListener && window.matchMedia('(min-width: 900px)').addEventListener('change', function (e) {
      if (e.matches && menu.classList.contains('is-open')) closeMenu(false);
    });
  }

  /* ---------- small interactions ---------- */
  $$('[data-add]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? 'Added to box' : 'Add to box';
    });
  });

  var form = $('[data-news]');
  if (form) {
    var input = $('input', form), msg = $('.news__msg', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.value || !input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        msg.textContent = 'Please enter an email address, like you@example.com.';
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      msg.textContent = 'Thank you. The first tide table lands next month.';
      form.reset();
    });
    input.addEventListener('input', function () { input.removeAttribute('aria-invalid'); });
  }

  var topBtn = $('[data-top]');
  if (topBtn) topBtn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    var h = $('#top'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  });

  // wholesale anchor target and in-page jumps keep focus sensible
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (t && !t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    });
  });

  measure();
  applyDepth(window.scrollY);
  wake();
})();
