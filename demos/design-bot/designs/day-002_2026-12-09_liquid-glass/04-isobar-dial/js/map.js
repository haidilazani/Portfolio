/* Isobar map: seeded pressure field, marching squares on a coarse grid, drawn to canvas.
   All labels (H, L, legend) are painted inside the canvas, never as positioned DOM nodes. */
(function () {
  'use strict';

  var wrap = document.getElementById('map-wrap');
  var canvas = document.getElementById('map');
  if (!wrap || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var ns = (window.Isobar = window.Isobar || {});
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TAU = Math.PI * 2;
  var LOOP_MS = 12000;

  var COL = { bg: '#0E1013', iso: '#FF8A1F', coast: '#4A5563', wind: '#7C8EA3', text: '#C3CEDB' };
  var COAST = 'M-5 62 C8 58 14 66 24 60 C32 55 30 46 38 44 C48 41 46 52 56 54 C66 56 70 46 80 48 C90 50 92 60 105 58 M62 14 C70 10 78 14 76 22 C74 30 64 30 60 24 C58 20 58 17 62 14 Z M12 24 C18 20 26 24 22 30 C18 34 10 30 12 24 Z';
  var coastPath = typeof Path2D === 'function' ? new Path2D(COAST) : null;

  /* per range: Hour, Day, Week */
  var PRM = {
    interval: [2, 4, 4],
    sigma: [0.15, 0.21, 0.30],
    drift: [0.05, 0.14, 0.26],
    amp: [1, 1.1, 1.25],
    loopH: [6, 24, 168]
  };
  var FPS = [30, 20, 20];

  function at(arr, r) {
    r = Math.max(0, Math.min(2, r));
    var i = Math.min(1, Math.floor(r));
    return arr[i] + (arr[i + 1] - arr[i]) * (r - i);
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* five pressure centres, same every visit: +1 high, -1 low */
  var rnd = mulberry32(57280);
  var SRC = [];
  [[1, 0.30, 0.16], [-1, 0.74, 0.30], [1, 0.68, 0.64], [-1, 0.26, 0.72], [-1, 0.56, 0.90]].forEach(function (s, k) {
    SRC.push({
      u: s[1] + (rnd() - 0.5) * 0.1,
      v: s[2] + (rnd() - 0.5) * 0.08,
      a: s[0] * (10 + rnd() * 9),
      s: 0.8 + rnd() * 0.45,
      n: 1 + (k % 2),
      ph: rnd() * TAU,
      ph2: rnd() * TAU
    });
  });
  var CX = [], CY = [], SG = [], CU = [], CV = [];

  /* state */
  var W = 1, H = 1, dpr = 1, aspect = 1, cols = 40, rows = 64, grid = new Float32Array(cols * rows);
  var sx = 1, sy = 1;
  var rb = 0, rbT = 0;           /* displayed and target range, 0..2 */
  var base = 0.25, baseT = 0;    /* loop phase anchor */
  var dirty = true, visible = true, raf = 0, lastFrame = 0, lastDraw = 0, lastRO = 0, scrubbing = false;
  var elP = document.getElementById('ro-p');
  var elT = document.getElementById('ro-t');
  var scrub = document.getElementById('scrub');

  function params(r) {
    return {
      interval: at(PRM.interval, r),
      sigma: at(PRM.sigma, r),
      drift: at(PRM.drift, r),
      amp: at(PRM.amp, r),
      loopH: at(PRM.loopH, r)
    };
  }

  function prep(tau, p) {
    for (var k = 0; k < SRC.length; k++) {
      var s = SRC[k];
      var cu = s.u + p.drift * Math.cos(TAU * s.n * tau + s.ph);
      var cv = s.v + p.drift * 0.8 * Math.sin(TAU * s.n * tau + s.ph2);
      CU[k] = cu; CV[k] = cv;
      CX[k] = cu * aspect; CY[k] = cv;
      var sg = p.sigma * s.s;
      SG[k] = 1 / (2 * sg * sg);
    }
  }
  function pf(x, y, p) {
    var v = 1013;
    for (var k = 0; k < SRC.length; k++) {
      var dx = x - CX[k], dy = y - CY[k];
      v += SRC[k].a * p.amp * Math.exp(-(dx * dx + dy * dy) * SG[k]);
    }
    return v;
  }

  function seg(p, x1, y1, x2, y2) {
    p.moveTo(x1 * sx, y1 * sy);
    p.lineTo(x2 * sx, y2 * sy);
  }

  function cell(p, i, j, a, b, c, d, L) {
    var idx = (a >= L ? 8 : 0) | (b >= L ? 4 : 0) | (c >= L ? 2 : 0) | (d >= L ? 1 : 0);
    if (idx === 0 || idx === 15) return;
    var tx = i + (L - a) / (b - a), ty = j;
    var rx = i + 1, ry = j + (L - b) / (c - b);
    var bx = i + (L - d) / (c - d), by = j + 1;
    var lx = i, ly = j + (L - a) / (d - a);
    switch (idx) {
      case 1: case 14: seg(p, lx, ly, bx, by); break;
      case 2: case 13: seg(p, bx, by, rx, ry); break;
      case 3: case 12: seg(p, lx, ly, rx, ry); break;
      case 4: case 11: seg(p, tx, ty, rx, ry); break;
      case 5: seg(p, tx, ty, lx, ly); seg(p, bx, by, rx, ry); break;
      case 6: case 9: seg(p, tx, ty, bx, by); break;
      case 7: case 8: seg(p, tx, ty, lx, ly); break;
      case 10: seg(p, tx, ty, rx, ry); seg(p, lx, ly, bx, by); break;
    }
  }

  function resize() {
    W = Math.max(1, wrap.clientWidth);
    H = Math.max(1, wrap.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    aspect = W / H;
    rows = 64;
    cols = Math.max(32, Math.min(160, Math.round(64 * aspect)));
    grid = new Float32Array(cols * rows);
    sx = W / (cols - 1);
    sy = H / (rows - 1);
    dirty = true;
    kick();
  }

  function tauNow(now) {
    if (rm.matches) return base;
    return (base + (now - baseT) / LOOP_MS) % 1;
  }

  function halo(text, x, y) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = COL.bg;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  function draw(now) {
    var tau = tauNow(now);
    var p = params(rb);
    var iv = p.interval;

    /* readout numbers: trend over a short slice of the loop, scaled to hPa per 3 h */
    var cxm = aspect * 0.5, cym = 0.55;
    prep(((tau - 0.03) % 1 + 1) % 1, p);
    var p0 = pf(cxm, cym, p);
    prep(tau, p);
    var p1 = pf(cxm, cym, p);
    var per3 = Math.max(-9.9, Math.min(9.9, (p1 - p0) * (3 / (p.loopH * 0.03))));

    /* field on the coarse grid */
    for (var j = 0; j < rows; j++) {
      var y = j / (rows - 1);
      for (var i = 0; i < cols; i++) {
        grid[j * cols + i] = pf(i / (cols - 1) * aspect, y, p);
      }
    }

    /* contours */
    var pn = new Path2D(), pb = new Path2D();
    for (var jj = 0; jj < rows - 1; jj++) {
      for (var ii = 0; ii < cols - 1; ii++) {
        var o = jj * cols + ii;
        var a = grid[o], b = grid[o + 1], c = grid[o + cols + 1], d = grid[o + cols];
        var mn = a < b ? a : b; if (c < mn) mn = c; if (d < mn) mn = d;
        var mx = a > b ? a : b; if (c > mx) mx = c; if (d > mx) mx = d;
        var k0 = Math.ceil(mn / iv), k1 = Math.floor(mx / iv);
        for (var k = k0; k <= k1; k++) {
          cell(((k % 5) + 5) % 5 === 0 ? pb : pn, ii, jj, a, b, c, d, k * iv);
        }
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, W, H);

    /* coastline, uniform scale, centred */
    if (coastPath) {
      var cs = Math.max(W, H) / 100;
      ctx.save();
      ctx.translate((W - 100 * cs) / 2, (H - 100 * cs) / 2);
      ctx.scale(cs, cs);
      ctx.lineWidth = 1 / cs;
      ctx.strokeStyle = COL.coast;
      ctx.stroke(coastPath);
      ctx.restore();
    }

    /* wind arrows: parallel to isobars, length from pressure gradient */
    var ay = 8, ax = Math.max(3, Math.min(18, Math.round(8 * aspect)));
    var cw = W / ax, ch = H / ay, maxLen = Math.min(cw, ch) * 0.85;
    var wp = new Path2D(), e = 0.012;
    for (var wy = 0; wy < ay; wy++) {
      for (var wx = 0; wx < ax; wx++) {
        var fx = (wx + 0.5) / ax * aspect, fy = (wy + 0.5) / ay;
        var gx = (pf(fx + e, fy, p) - pf(fx - e, fy, p)) / (2 * e);
        var gy = (pf(fx, fy + e, p) - pf(fx, fy - e, p)) / (2 * e);
        var gm = Math.sqrt(gx * gx + gy * gy);
        var len = Math.min(1, gm / 70) * maxLen;
        if (len < 4) continue;
        var ux = gy / gm, uy = -gx / gm;
        var px = (wx + 0.5) * cw, py = (wy + 0.5) * ch;
        var x1 = px - ux * len / 2, y1 = py - uy * len / 2, x2 = px + ux * len / 2, y2 = py + uy * len / 2;
        wp.moveTo(x1, y1); wp.lineTo(x2, y2);
        var ang = Math.atan2(uy, ux);
        wp.moveTo(x2, y2); wp.lineTo(x2 - 4 * Math.cos(ang - 0.5), y2 - 4 * Math.sin(ang - 0.5));
        wp.moveTo(x2, y2); wp.lineTo(x2 - 4 * Math.cos(ang + 0.5), y2 - 4 * Math.sin(ang + 0.5));
      }
    }
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COL.wind;
    ctx.globalAlpha = 0.7;
    ctx.stroke(wp);

    ctx.globalAlpha = 0.85;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = COL.iso;
    ctx.lineWidth = 1;
    ctx.stroke(pn);
    ctx.lineWidth = 1.6;
    ctx.stroke(pb);
    ctx.globalAlpha = 1;

    /* H and L glyphs, painted in the canvas */
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COL.iso;
    ctx.lineJoin = 'round';
    for (var s = 0; s < SRC.length; s++) {
      var hx = CU[s] * W, hy = CV[s] * H;
      if (hx < 16 || hx > W - 16 || hy < 18 || hy > H - 22) continue;
      ctx.font = '600 14px "Spline Sans Mono", ui-monospace, monospace';
      halo(SRC[s].a > 0 ? 'H' : 'L', hx, hy);
      ctx.font = '500 10px "Spline Sans Mono", ui-monospace, monospace';
      halo(String(Math.round(pf(CX[s], CY[s], p))), hx, hy + 14);
    }

    /* legend */
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '500 10px "Spline Sans Mono", ui-monospace, monospace';
    ctx.fillStyle = COL.text;
    halo('every ' + (rbT < 0.5 ? 2 : 4) + ' hPa', 8, H - 8);

    if (!wrap.classList.contains('is-live')) wrap.classList.add('is-live');

    /* DOM readout, a few times a second */
    if (now - lastRO > 240 || dirty) {
      lastRO = now;
      if (elP) {
        var arrow = per3 > 0.05 ? '↑' : per3 < -0.05 ? '↓' : '→';
        elP.textContent = Math.round(p1) + ' hPa ' + arrow + ' ' + Math.abs(per3).toFixed(1) + ' / 3h';
      }
      if (elT) {
        var r = Math.round(rb);
        var txt;
        if (r === 0) { var m = Math.round(tau * 36) * 10; txt = 'T+' + Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
        else if (r === 1) txt = 'T+' + Math.round(tau * 24) + ' h';
        else txt = 'T+' + (Math.round(tau * 14) / 2).toString() + ' d';
        elT.textContent = txt;
      }
      if (scrub && !scrubbing) scrub.value = String(Math.round(tau * 1000));
    }
  }

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var dt = Math.min(0.1, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    var blending = Math.abs(rbT - rb) > 0.003;
    if (blending) {
      if (rm.matches) rb = rbT; else rb += (rbT - rb) * (1 - Math.exp(-dt / 0.14));
      dirty = true;
    } else if (rb !== rbT) { rb = rbT; dirty = true; }
    var playing = !rm.matches;
    if (!playing && !dirty) return;
    var gap = 1000 / FPS[rbT < 0.5 ? 0 : 1];
    if (playing && !dirty && now - lastDraw < gap - 2) { raf = requestAnimationFrame(frame); return; }
    lastDraw = now;
    draw(now);
    dirty = false;
    if (playing || Math.abs(rbT - rb) > 0.003) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  ns.map = {
    setRange: function (i) { rbT = Math.max(0, Math.min(2, i)); if (rm.matches) rb = rbT; dirty = true; kick(); },
    setBlend: function (f) { rbT = rb = Math.max(0, Math.min(2, f)); dirty = true; kick(); }
  };

  /* time scrubber: moves the loop to where you drag it */
  if (scrub) {
    scrub.addEventListener('pointerdown', function () { scrubbing = true; });
    window.addEventListener('pointerup', function () { scrubbing = false; });
    scrub.addEventListener('keydown', function () { scrubbing = true; });
    scrub.addEventListener('keyup', function () { scrubbing = false; });
    scrub.addEventListener('input', function () {
      base = (+scrub.value) / 1000;
      baseT = performance.now();
      dirty = true;
      kick();
    });
  }

  if (window.ResizeObserver) new ResizeObserver(resize).observe(wrap);
  else window.addEventListener('resize', resize);

  var stage = document.getElementById('stage');
  if (stage && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) { baseT = performance.now(); base = tauNow(baseT); dirty = true; kick(); }
    }, { threshold: 0 }).observe(stage);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { dirty = true; kick(); } });
  if (rm.addEventListener) rm.addEventListener('change', function () { dirty = true; kick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { dirty = true; kick(); });

  baseT = performance.now();
  resize();
})();
