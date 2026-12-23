/* Parametric specimen plates. Every plate is drawn in the browser as inline SVG:
   ink line, hatched fills, scale bar, registration marks. No images. */
(function () {
  'use strict';

  var INK = '#16191C', PAPER = '#F7F3E7', INK2 = '#3F4A52';

  function rng(seed) {
    var a = (seed * 2654435761) >>> 0;
    if (!a) a = 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function f(n) { return Math.round(n * 10) / 10; }
  /* path data builder: strings pass through, numbers are rounded */
  function D() {
    var s = '';
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      s += (typeof v === 'number' ? f(v) : v) + ' ';
    }
    return s;
  }
  function P(d, o) {
    o = o || {};
    return '<path d="' + d + '" fill="' + (o.fill || 'none') + '" stroke="' + (o.stroke || INK) +
      '" stroke-width="' + (o.sw || 1.1) + '" stroke-linecap="round" stroke-linejoin="round"' +
      (o.eo ? ' fill-rule="evenodd"' : '') + (o.op ? ' opacity="' + o.op + '"' : '') + '/>';
  }
  function L(x1, y1, x2, y2, o) { return P(D('M', x1, y1, 'L', x2, y2), o); }
  function E(cx, cy, rx, ry, o, rot) {
    o = o || {};
    return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) +
      '" fill="' + (o.fill || 'none') + '" stroke="' + (o.stroke || INK) + '" stroke-width="' + (o.sw || 1.1) + '"' +
      (rot ? ' transform="rotate(' + f(rot) + ' ' + f(cx) + ' ' + f(cy) + ')"' : '') + '/>';
  }
  function C(cx, cy, r, o) { return E(cx, cy, r, r, o); }
  function poly(pts, o) {
    var d = '';
    for (var i = 0; i < pts.length; i++) d += D(i ? 'L' : 'M', pts[i][0], pts[i][1]);
    return P(d + (o && o.open ? '' : 'Z'), o);
  }
  function limb(A, B, w1, w2, o) {
    var dx = B[0] - A[0], dy = B[1] - A[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    return poly([
      [A[0] + nx * w1 / 2, A[1] + ny * w1 / 2], [B[0] + nx * w2 / 2, B[1] + ny * w2 / 2],
      [B[0] - nx * w2 / 2, B[1] - ny * w2 / 2], [A[0] - nx * w1 / 2, A[1] - ny * w1 / 2]
    ], o || { fill: PAPER, sw: 0.9 });
  }
  function qpt(p0, c, p1, u) {
    var v = 1 - u;
    return [v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0], v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1]];
  }
  function bz(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ];
  }

  var G = {};

  /* 1. ammonite: logarithmic spiral with ribs and a hatched body chamber */
  G.ammonite = function (c) {
    var r = c.r, s = '', cx = 200, cy = 232, PI2 = Math.PI * 2;
    var turns = 3.0 + r() * 0.6, th1 = turns * PI2;
    var b = Math.log(136 / 5) / th1, rot = r() * PI2, k = Math.exp(-PI2 * b);
    function R(t) { return 5 * Math.exp(b * t); }
    function pt(t, m) {
      var rr = R(t) * (m === undefined ? 1 : m), an = t + rot;
      return [cx + rr * Math.cos(an), cy + rr * Math.sin(an)];
    }
    var t, i, d = '', p;
    for (t = 0; t <= th1; t += 0.05) { p = pt(t); d += D(t === 0 ? 'M' : 'L', p[0], p[1]); }
    s += P(d + 'Z', { fill: PAPER, stroke: 'none' });
    /* ribs between the whorl and the one before it */
    for (t = 0.5; t < th1; t += 0.17) {
      if (R(t) < 14) continue;
      var a0 = pt(t, k), a1 = pt(t), cc = pt(t - 0.22, (1 + k) / 2 * 1.04);
      s += P(D('M', a0[0], a0[1], 'Q', cc[0], cc[1], a1[0], a1[1]), { sw: 0.7 });
    }
    /* hatched body chamber */
    var hp = [];
    for (t = th1 - Math.PI; t <= th1; t += 0.05) hp.push(pt(t));
    for (t = th1; t >= th1 - Math.PI; t -= 0.05) hp.push(pt(t, k));
    s += poly(hp, { fill: c.H2, sw: 0.6 });
    /* keel line */
    d = '';
    for (t = th1 - PI2 * 1.1; t <= th1; t += 0.05) { p = pt(t, 0.93); d += D(t <= th1 - PI2 * 1.1 + 0.01 ? 'M' : 'L', p[0], p[1]); }
    s += P(d, { sw: 0.6 });
    d = '';
    for (t = 0; t <= th1; t += 0.05) { p = pt(t); d += D(t === 0 ? 'M' : 'L', p[0], p[1]); }
    s += P(d, { sw: 1.4 });
    var q0 = pt(th1), q1 = pt(th1, k);
    s += L(q0[0], q0[1], q1[0], q1[1], { sw: 1.3 });
    return s;
  };

  /* 2. trilobite: cephalon, segmented thorax along a spine, pygidium */
  G.trilobite = function (c) {
    var r = c.r, s = '', n = 9 + Math.floor(r() * 3), tilt = (r() - 0.5) * 10, segH = 15, y0 = 176, i;
    s += '<g transform="rotate(' + f(tilt) + ' 200 250)">';
    for (i = 0; i < n; i++) {
      var y = y0 + i * segH, w = 84 - i * (40 / n), ax = 25 - i * (9 / n);
      for (var sg = -1; sg <= 1; sg += 2) {
        s += P(D('M', 200 + sg * ax, y, 'C', 200 + sg * (ax + w * 0.35), y - 1, 200 + sg * (w * 0.8), y + 3, 200 + sg * w, y + segH * 0.85,
          'L', 200 + sg * (w - 3), y + segH, 'C', 200 + sg * (w * 0.7), y + segH - 1, 200 + sg * (ax + 8), y + segH - 3, 200 + sg * ax, y + segH - 1, 'Z'), { fill: PAPER });
        s += L(200 + sg * (ax + 3), y + segH * 0.42, 200 + sg * (w - 6), y + segH * 0.7, { sw: 0.6 });
      }
      s += P(D('M', 200 - ax, y, 'Q', 200, y - 3, 200 + ax, y, 'L', 200 + ax, y + segH - 1, 'Q', 200, y + segH - 4, 200 - ax, y + segH - 1, 'Z'), { fill: (i % 2) ? c.H2 : PAPER });
    }
    /* pygidium */
    var yE = y0 + n * segH, wp = 42;
    s += P(D('M', 200 - wp, yE, 'C', 200 - wp, yE + 34, 200 - 22, yE + 56, 200, yE + 58, 'C', 200 + 22, yE + 56, 200 + wp, yE + 34, 200 + wp, yE, 'Z'), { fill: PAPER });
    for (i = 1; i <= 5; i++) {
      for (sg = -1; sg <= 1; sg += 2) {
        s += P(D('M', 200 + sg * 10, yE + i * 8, 'Q', 200 + sg * wp * 0.6, yE + i * 8 + 1, 200 + sg * wp * (1 - i * 0.12), yE + i * 8 + 9), { sw: 0.7 });
      }
    }
    s += P(D('M', 186, yE, 'Q', 188, yE + 30, 200, yE + 46, 'Q', 212, yE + 30, 214, yE), { fill: c.H2, sw: 0.9 });
    /* cephalon */
    s += P(D('M', 116, 174, 'C', 112, 120, 150, 96, 200, 96, 'C', 250, 96, 288, 120, 284, 174, 'Q', 200, 184, 116, 174, 'Z'), { fill: PAPER, sw: 1.3 });
    s += L(116, 174, 102, 198, { sw: 1.2 }) + L(284, 174, 298, 198, { sw: 1.2 });
    s += P(D('M', 124, 168, 'C', 130, 128, 160, 108, 200, 106, 'C', 240, 108, 270, 128, 276, 168), { sw: 0.6 });
    s += P(D('M', 182, 178, 'C', 174, 140, 184, 112, 200, 108, 'C', 216, 112, 226, 140, 218, 178, 'Z'), { fill: c.H1, sw: 1 });
    for (i = 0; i < 3; i++) {
      s += L(186 - i, 156 - i * 14, 193, 156 - i * 14, { sw: 0.7 }) + L(214 + i, 156 - i * 14, 207, 156 - i * 14, { sw: 0.7 });
    }
    s += P(D('M', 158, 142, 'Q', 150, 128, 162, 122, 'Q', 172, 130, 168, 144, 'Z'), { fill: c.H2, sw: 0.9 });
    s += P(D('M', 242, 142, 'Q', 250, 128, 238, 122, 'Q', 228, 130, 232, 144, 'Z'), { fill: c.H2, sw: 0.9 });
    s += '</g>';
    return s;
  };

  /* 3. beetle: elytra with striae, pronotum, head, jointed legs */
  G.beetle = function (c) {
    var r = c.r, s = '', w = 0.88 + r() * 0.3, cx = 200, sg, li, u, k;
    var legs = [[[38, 168], [104, 136], [142, 164]], [[54, 226], [122, 212], [162, 252]], [[56, 292], [116, 322], [138, 376]]];
    for (sg = -1; sg <= 1; sg += 2) {
      for (li = 0; li < 3; li++) {
        var lg = legs[li], j = (r() - 0.5) * 10;
        var A = [cx + sg * lg[0][0], lg[0][1]], B = [cx + sg * lg[1][0], lg[1][1] + j], T = [cx + sg * lg[2][0], lg[2][1] + j];
        s += limb(A, B, 8, 5.5) + limb(B, T, 5, 3);
        var dx = T[0] - B[0], dy = T[1] - B[1], ln = Math.sqrt(dx * dx + dy * dy) || 1;
        var e1 = [T[0] + dx / ln * 16, T[1] + dy / ln * 16];
        s += L(T[0], T[1], e1[0], e1[1], { sw: 1.2 });
        s += L(e1[0], e1[1], e1[0] + dx / ln * 5 - dy / ln * 4, e1[1] + dy / ln * 5 + dx / ln * 4, { sw: 0.9 });
        s += L(e1[0], e1[1], e1[0] + dx / ln * 5 + dy / ln * 4, e1[1] + dy / ln * 5 - dx / ln * 4, { sw: 0.9 });
        s += C(B[0], B[1], 3, { fill: PAPER, sw: 0.9 });
      }
    }
    /* antennae */
    for (sg = -1; sg <= 1; sg += 2) {
      var a0 = [cx + sg * 14, 104], ac = [cx + sg * 64, 84], a1 = [cx + sg * (74 + r() * 8), 44];
      s += P(D('M', a0[0], a0[1], 'Q', ac[0], ac[1], a1[0], a1[1]), { sw: 0.8 });
      for (k = 1; k <= 10; k++) {
        var bp = qpt(a0, ac, a1, k / 10);
        s += C(bp[0], bp[1], 2.2 + (k > 7 ? 0.6 : 0), { fill: PAPER, sw: 0.8 });
      }
      s += P(D('M', cx + sg * 12, 106, 'Q', cx + sg * 20, 92, cx + sg * 12, 82), { sw: 1.1 });
    }
    /* elytra */
    var ery = 106, ecy = 292;
    s += E(cx, ecy, 64 * w, ery, { fill: PAPER, sw: 1.3 });
    function striae(sgn, kk) {
      var pts = [];
      for (u = -0.93; u <= 0.931; u += 0.1) {
        pts.push([cx + sgn * (64 * w * (kk / 6.2)) * Math.sqrt(1 - u * u), ecy + u * ery * 0.97]);
      }
      return pts;
    }
    var hp = striae(1, 3.6), hq = striae(1, 6.0).reverse();
    s += poly(hp.concat(hq), { fill: c.H2, sw: 0.5 });
    for (sg = -1; sg <= 1; sg += 2) {
      for (k = 1; k <= 5; k++) s += poly(striae(sg, k), { open: true, sw: 0.6 });
    }
    s += L(cx, 188, cx, 396, { sw: 0.9 });
    /* pronotum, scutellum, head */
    s += E(cx, 164, 52 * w, 27, { fill: PAPER, sw: 1.2 });
    for (k = 0; k < 14; k++) {
      var px = cx + (r() - 0.5) * 70 * w, py = 164 + (r() - 0.5) * 30;
      if (Math.abs(px - cx) / (50 * w) * Math.abs(px - cx) / (50 * w) + (py - 164) * (py - 164) / 600 < 0.8) s += C(px, py, 0.9, { fill: INK, sw: 0.4 });
    }
    s += poly([[194, 190], [206, 190], [200, 201]], { fill: c.H1, sw: 0.8 });
    s += E(cx, 118, 23, 19, { fill: PAPER, sw: 1.2 });
    s += E(cx - 15, 114, 5, 8, { fill: c.H1, sw: 0.8 }, -12) + E(cx + 15, 114, 5, 8, { fill: c.H1, sw: 0.8 }, 12);
    s += P(D('M', 192, 102, 'Q', 182, 90, 190, 80), { sw: 1.2 }) + P(D('M', 208, 102, 'Q', 218, 90, 210, 80), { sw: 1.2 });
    return s;
  };

  /* 4. moth: mirrored wings with veins, border hatching, scale spots */
  G.moth = function (c) {
    var r = c.r, s = '', i, t, p;
    var fTop = [[206, 214], [250, 150], [320, 112], [352, 142]], fOut = [[352, 142], [362, 180], [330, 226], [212, 246]];
    var hTop = [[210, 244], [272, 236], [326, 262], [324, 324]], hOut = [[324, 324], [318, 356], [262, 350], [214, 292]];
    function wing(top, out, base, nv) {
      var o = '';
      o += P(D('M', top[0][0], top[0][1], 'C', top[1][0], top[1][1], top[2][0], top[2][1], top[3][0], top[3][1],
        'C', out[1][0], out[1][1], out[2][0], out[2][1], out[3][0], out[3][1], 'Z'), { fill: PAPER, sw: 1.3 });
      var band = [], inner = [];
      for (t = 0; t <= 1.001; t += 0.06) {
        p = bz(out[0], out[1], out[2], out[3], t);
        band.push(p);
        inner.push([base[0] + (p[0] - base[0]) * 0.84, base[1] + (p[1] - base[1]) * 0.84]);
      }
      o += poly(band.concat(inner.reverse()), { fill: c.H1, sw: 0.5 });
      for (i = 0; i < nv; i++) {
        var pe = bz(out[0], out[1], out[2], out[3], (i + 0.5) / nv);
        o += P(D('M', base[0], base[1], 'Q', (base[0] + pe[0]) / 2, (base[1] + pe[1]) / 2 + 7, pe[0], pe[1]), { sw: 0.7 });
      }
      for (i = 1; i <= 2; i++) {
        var pt2 = bz(top[0], top[1], top[2], top[3], 0.45 + i * 0.22);
        o += P(D('M', base[0], base[1], 'Q', (base[0] + pt2[0]) / 2, (base[1] + pt2[1]) / 2 + 6, pt2[0], pt2[1]), { sw: 0.7 });
      }
      for (i = 0; i < 3; i++) {
        var sp = bz(out[0], out[1], out[2], out[3], 0.2 + r() * 0.6);
        var q = [base[0] + (sp[0] - base[0]) * (0.55 + r() * 0.12), base[1] + (sp[1] - base[1]) * (0.55 + r() * 0.12)];
        o += E(q[0], q[1], 8 + r() * 5, 5 + r() * 4, { fill: c.H2, sw: 0.8 }, r() * 80 - 40);
      }
      return o;
    }
    var half = wing(hTop, hOut, [214, 258], 6) + wing(fTop, fOut, [210, 228], 7);
    /* antenna with barbs */
    var a0 = [203, 192], ac = [215, 150], a1 = [238, 124];
    half += P(D('M', a0[0], a0[1], 'Q', ac[0], ac[1], a1[0], a1[1]), { sw: 1 });
    for (i = 1; i <= 12; i++) {
      var ap = qpt(a0, ac, a1, i / 12);
      half += L(ap[0], ap[1], ap[0] + 6, ap[1] - 3, { sw: 0.6 }) + L(ap[0], ap[1], ap[0] - 3, ap[1] + 5, { sw: 0.6 });
    }
    s += half + '<g transform="translate(400 0) scale(-1 1)">' + half + '</g>';
    /* body */
    s += E(200, 288, 9.5, 42, { fill: PAPER, sw: 1.1 });
    for (i = 1; i < 9; i++) {
      var yy = 288 - 42 + i * 9.3, hw = 9.5 * Math.sqrt(Math.max(0, 1 - Math.pow((yy - 288) / 42, 2)));
      s += L(200 - hw, yy, 200 + hw, yy, { sw: 0.5 });
    }
    s += E(200, 228, 12, 24, { fill: c.H2, sw: 1.1 });
    s += C(200, 196, 8.5, { fill: PAPER, sw: 1.1 }) + C(196, 194, 2.2, { fill: INK, sw: 0.4 }) + C(204, 194, 2.2, { fill: INK, sw: 0.4 });
    return s;
  };

  /* 5. fern pinna: rachis, paired pinnae, pinnules */
  G.fern = function (c) {
    var r = c.r, s = '', N = 15 + Math.floor(r() * 5), amp = 14 + r() * 14, ph = r() * 6, i, k, sg, y;
    function rx(yy) { return 200 + amp * Math.sin((420 - yy) / 350 * Math.PI * 0.9 + ph); }
    var d = '';
    for (y = 436; y >= 66; y -= 10) d += D(y === 436 ? 'M' : 'L', rx(y), y);
    s += P(d, { sw: 1.8 });
    for (i = 0; i < N; i++) {
      var t = i / (N - 1), yy = 404 - t * 312, x = rx(yy);
      var len = (120 * Math.sin(Math.PI * (t * 0.85 + 0.12))) * (0.92 + r() * 0.16) + 8;
      var a = (58 - 28 * t) * Math.PI / 180;
      for (sg = -1; sg <= 1; sg += 2) {
        var ex = x + sg * len * Math.cos(a), ey = yy - len * Math.sin(a);
        var mx = x + sg * len * 0.5 * Math.cos(a), my = yy - len * 0.5 * Math.sin(a) - len * 0.07;
        s += P(D('M', x, yy, 'Q', mx, my, ex, ey), { sw: 1 });
        var m = Math.max(2, Math.floor(len / 9));
        for (k = 1; k <= m; k++) {
          var u = k / (m + 1), q = qpt([x, yy], [mx, my], [ex, ey], u);
          var lw = (6 + 7 * (1 - u * 0.5)) * (len / 120 + 0.45);
          var ang = Math.atan2(ey - yy, ex - x) * 180 / Math.PI + (sg < 0 ? -62 : 62);
          s += E(q[0], q[1], lw, lw * 0.36, { fill: (k % 2) ? c.H2 : PAPER, sw: 0.8 }, ang + 90);
        }
      }
    }
    s += E(rx(78), 76, 6, 15, { fill: c.H1, sw: 0.8 }, 0);
    return s;
  };

  /* 6. feather: rachis plus barbs */
  G.feather = function (c) {
    var r = c.r, s = '', bend = (30 + r() * 30) * (r() > 0.5 ? 1 : -1), i, sg;
    function X(t) { return 200 + bend * t * t; }
    function Y(t) { return 440 - t * 372; }
    function T(t) {
      var dx = 2 * bend * t, dy = -372, l = Math.sqrt(dx * dx + dy * dy);
      return [dx / l, dy / l];
    }
    var tipsL = [], tipsR = [], midR = [], steps = 64;
    var wmax = { '-1': 60, '1': 48 };
    var barbs = '';
    for (i = 0; i < steps; i++) {
      var t = 0.13 + (i / (steps - 1)) * 0.86, tg = T(t), px = X(t), py = Y(t);
      for (sg = -1; sg <= 1; sg += 2) {
        var wv = wmax[sg] * Math.sin(Math.PI * Math.pow(t, 0.75)) * Math.min(1, (t - 0.12) * 6);
        var phi = sg * (0.95 + (r() - 0.5) * 0.12), cs = Math.cos(phi), sn = Math.sin(phi);
        var bx = tg[0] * cs - tg[1] * sn, by = tg[0] * sn + tg[1] * cs;
        var Lb = wv / 0.8 * (0.94 + r() * 0.1);
        if (r() < 0.07) Lb *= 0.62;
        if (Lb < 1) continue;
        var tx = px + bx * Lb, ty = py + by * Lb;
        barbs += L(px, py, tx, ty, { sw: 0.5 });
        if (sg < 0) tipsL.push([tx, ty]); else { tipsR.push([tx, ty]); midR.push([px + bx * Lb * 0.45, py + by * Lb * 0.45]); }
      }
    }
    var vane = [[X(0.13), Y(0.13)]].concat(tipsL, [[X(1), Y(1)]], tipsR.slice().reverse());
    s += poly(vane, { fill: PAPER, stroke: 'none' });
    s += poly(midR.concat([[X(1), Y(1)]]).concat([[X(0.13), Y(0.13)]]), { fill: c.H2, stroke: 'none', op: 0.7 });
    s += barbs;
    /* rachis as a tapering polygon */
    var left = [], right = [];
    for (i = 0; i <= 40; i++) {
      var tt = i / 40, g = T(tt), nx = -g[1], ny = g[0], hw = 2.6 * (1 - tt * 0.8) + 0.4;
      left.push([X(tt) + nx * hw, Y(tt) + ny * hw]);
      right.push([X(tt) - nx * hw, Y(tt) - ny * hw]);
    }
    s += poly(left.concat(right.reverse()), { fill: PAPER, sw: 0.9 });
    s += E(X(0), 440, 3.6, 1.6, { fill: PAPER, sw: 0.9 });
    if (c.seed === 101) { /* eye feather: ocellus near the tip */
      var ex = X(0.84), ey = Y(0.84);
      s += E(ex, ey, 17, 24, { fill: PAPER, sw: 1 }, -6) + E(ex, ey, 12, 18, { fill: c.H1, sw: 0.8 }, -6) + E(ex, ey, 7, 11, { fill: PAPER, sw: 0.8 }, -6) + E(ex, ey, 3.4, 6, { fill: c.H1, sw: 0.6 }, -6);
    }
    return s;
  };

  /* 7. gastropod: stacked, offset whorls with growth lines and aperture */
  G.gastropod = function (c) {
    var r = c.r, s = '', tall = (c.seed % 2) === 0, i, u;
    var n = tall ? 7 : 3, ratio = tall ? 0.78 : 0.55, base = tall ? 92 : 120, flat = tall ? 0.6 : 0.82;
    var W = [];
    var cy = tall ? 350 : 318, prevRy = 0;
    for (i = 0; i < n; i++) {
      var rx = base * Math.pow(ratio, i), ry = rx * flat;
      if (i > 0) cy = cy - prevRy * 0.75 - ry * 0.55;
      W.push({ rx: rx, ry: ry, cx: 200 - i * (tall ? 0 : 0) + (r() - 0.5) * 3, cy: cy });
      prevRy = ry;
    }
    s += '<g transform="rotate(-8 200 260)">';
    var apex = W[n - 1];
    s += poly([[apex.cx - apex.rx * 0.5, apex.cy - apex.ry * 0.4], [apex.cx + 2, apex.cy - apex.ry - 16], [apex.cx + apex.rx * 0.5, apex.cy - apex.ry * 0.4]], { fill: PAPER, sw: 1 });
    for (i = n - 1; i >= 0; i--) {
      var w = W[i];
      s += E(w.cx, w.cy, w.rx, w.ry, { fill: PAPER, sw: 1.2 });
      var rib = '';
      var step = Math.max(0.1, 0.9 / (w.rx / 5));
      for (u = -0.86; u <= 0.87; u += step) {
        var yt = w.cy - w.ry * Math.sqrt(1 - u * u), yb = w.cy + w.ry * Math.sqrt(1 - u * u), xx = w.cx + u * w.rx;
        rib += D('M', xx, yt, 'Q', xx + 4 + u * 4, w.cy, xx - w.rx * 0.05, yb);
      }
      s += P(rib, { sw: 0.6 });
      /* hatched shadow on the right of the whorl */
      var sp = [], sq = [];
      for (u = 0.35; u <= 0.991; u += 0.06) {
        sp.push([w.cx + u * w.rx, w.cy - w.ry * Math.sqrt(1 - u * u)]);
        sq.push([w.cx + u * w.rx, w.cy + w.ry * Math.sqrt(1 - u * u)]);
      }
      s += poly(sp.concat(sq.reverse()), { fill: c.H2, sw: 0.5 });
    }
    var b0 = W[0];
    var ax = b0.cx + b0.rx * 0.3, ay = b0.cy + b0.ry * 0.28;
    s += E(ax, ay, b0.rx * 0.26, b0.ry * 0.42, { fill: PAPER, sw: 1.4 }, -18);
    s += E(ax + 2, ay + 1, b0.rx * 0.17, b0.ry * 0.3, { fill: c.H1, sw: 0.7 }, -18);
    s += '</g>';
    return s;
  };

  /* 8. quartz cluster: hexagonal prisms in front of a hatched matrix */
  G.quartz = function (c) {
    var r = c.r, s = '', i, cr = [], n = 8 + Math.floor(r() * 3);
    for (i = 0; i < n; i++) {
      var bx = 100 + (i + r() * 0.8) * (200 / n);
      var mid = 1 - Math.abs(bx - 200) / 110;
      cr.push({
        bx: bx, by: 396 - r() * 16,
        a: (bx - 200) * 0.32 + (r() - 0.5) * 12,
        L: 60 + mid * 100 + r() * 55,
        w: 20 + r() * 20 + mid * 8
      });
    }
    cr.sort(function (p, q) { return p.w - q.w; });
    for (i = 0; i < cr.length; i++) {
      var k = cr[i], hw = k.w / 2, apx = (r() - 0.5) * k.w * 0.25, ap = -k.L - k.w * 0.75;
      s += '<g transform="translate(' + f(k.bx) + ' ' + f(k.by) + ') rotate(' + f(k.a) + ')">';
      s += poly([[-hw, 14], [-hw, -k.L], [apx, ap], [hw, -k.L], [hw, 14]], { fill: PAPER, sw: 1.2 });
      s += poly([[-hw, 14], [-hw, -k.L], [-hw / 2, -k.L], [-hw / 2, 14]], { fill: c.H2, sw: 0.5, stroke: 'none' });
      s += L(-hw / 2, 14, -hw / 2, -k.L, { sw: 0.8 }) + L(hw / 2, 14, hw / 2, -k.L, { sw: 0.8 });
      s += L(-hw, -k.L, hw, -k.L, { sw: 1 });
      s += L(-hw / 2, -k.L, apx, ap, { sw: 0.8 }) + L(hw / 2, -k.L, apx, ap, { sw: 0.8 });
      s += poly([[-hw, -k.L], [-hw / 2, -k.L], [apx, ap]], { fill: c.H1, sw: 0.5, stroke: 'none' });
      /* growth lines */
      for (var g = 1; g < 4; g++) s += L(-hw / 2 + 2, -k.L * (g / 4.5), hw / 2 - 2, -k.L * (g / 4.5) - 2, { sw: 0.4, op: 0.7 });
      s += '</g>';
    }
    /* matrix */
    var m = 'M 48 424';
    var x;
    for (x = 52; x <= 352; x += 22) m += D('L', x, 392 + (r() - 0.5) * 18 + Math.abs(x - 200) * 0.08);
    m += 'L 352 424 Z';
    s += P(m, { fill: PAPER, sw: 1.3 });
    s += P(m, { fill: c.H1, sw: 0.5, stroke: 'none' });
    for (i = 0; i < 5; i++) s += P(D('M', 70 + r() * 230, 404 + r() * 14, 'q', 10, -4, 18 + r() * 12, 1), { sw: 0.6 });
    return s;
  };

  /* 9. leaf venation */
  G.leaf = function (c) {
    var r = c.r, s = '', mode = c.seed % 3, i, j, sg;
    function W(t) {
      var base = Math.sin(Math.PI * Math.pow(t, 0.7)) * (mode === 2 ? 88 : 70);
      if (mode === 0) return base * (1 + 0.035 * Math.sin(t * 90));
      if (mode === 1) return base * (0.66 + 0.34 * Math.pow(Math.abs(Math.cos(t * Math.PI * 3.5)), 0.6));
      return base * (0.7 + 0.3 * Math.pow(Math.abs(Math.cos(t * Math.PI * 2.5 + 0.6)), 0.7));
    }
    function Yt(t) { return 420 - t * 350; }
    var lp = [], rp = [], t;
    for (t = 0; t <= 1.0001; t += 0.01) { lp.push([200 - W(t), Yt(t)]); rp.push([200 + W(t), Yt(t)]); }
    s += poly(lp.concat(rp.slice().reverse()), { fill: PAPER, sw: 1.3 });
    var half = [[200, 420]].concat(lp.slice(1), [[200, Yt(1)]]);
    s += poly(half, { fill: c.H2, sw: 0.5, stroke: 'none', op: 0.8 });
    s += P(D('M', 200, 420, 'Q', 204, 430, 207, 442), { sw: 1.8 });
    s += L(200, 420, 200, Yt(0.985), { sw: 1.7 });
    var n = 9 + Math.floor(r() * 3), veins = { '-1': [], '1': [] };
    for (i = 1; i <= n; i++) {
      var tk = 0.1 + 0.78 * i / n, y = Yt(tk), t2 = Math.min(0.99, tk + 0.15);
      for (sg = -1; sg <= 1; sg += 2) {
        var p0 = [200, y], p1 = [200 + sg * W(t2) * 0.9, Yt(t2)], cc = [200 + sg * W(tk) * 0.6, y - 5];
        s += P(D('M', p0[0], p0[1], 'Q', cc[0], cc[1], p1[0], p1[1]), { sw: 0.9 });
        veins[sg].push([p0, cc, p1]);
      }
    }
    for (sg = -1; sg <= 1; sg += 2) {
      var vs = veins[sg];
      for (i = 0; i < vs.length - 1; i++) {
        for (j = 1; j <= 3; j++) {
          var uu = 0.22 + j * 0.19, a = qpt(vs[i][0], vs[i][1], vs[i][2], uu), b = qpt(vs[i + 1][0], vs[i + 1][1], vs[i + 1][2], uu);
          s += L(a[0], a[1], b[0], b[1], { sw: 0.4 });
        }
      }
    }
    return s;
  };

  /* 10. radiolarian: concentric lattice shells, pores and spines */
  G.radiolarian = function (c) {
    var r = c.r, s = '', cx = 200, cy = 236, R = [24, 52, 88, 126], i, j;
    function circ(rr) {
      return D('M', cx - rr, cy, 'a', rr, rr, 0, 1, 0, 2 * rr, 0, 'a', rr, rr, 0, 1, 0, -2 * rr, 0);
    }
    var nS = 16 + Math.floor(r() * 8);
    for (i = 0; i < nS; i++) {
      var an = i / nS * Math.PI * 2 + (r() - 0.5) * 0.04, ca = Math.cos(an), sa = Math.sin(an);
      var len = (i % 3 === 0) ? 166 + r() * 10 : (i % 3 === 1 ? 146 : 134);
      s += L(cx + ca * R[3], cy + sa * R[3], cx + ca * len, cy + sa * len, { sw: i % 2 ? 0.8 : 1.1 });
      if (i % 3 === 0) {
        s += L(cx + ca * (len - 6), cy + sa * (len - 6), cx + (ca * (len - 6)) - sa * 3.5, cy + (sa * (len - 6)) + ca * 3.5, { sw: 0.7 });
        s += L(cx + ca * (len - 6), cy + sa * (len - 6), cx + (ca * (len - 6)) + sa * 3.5, cy + (sa * (len - 6)) - ca * 3.5, { sw: 0.7 });
      }
    }
    s += C(cx, cy, R[3], { fill: PAPER, sw: 1.3 });
    s += P(circ(R[3]) + circ(R[2]), { fill: c.H2, eo: true, sw: 0.7 });
    s += P(circ(R[1]) + circ(R[0]), { fill: c.H1, eo: true, sw: 0.9 });
    s += C(cx, cy, R[0], { fill: PAPER, sw: 1.1 });
    s += C(cx, cy, R[0] * 0.45, { fill: c.H1, sw: 0.8 });
    for (i = 0; i < nS; i++) {
      var a2 = i / nS * Math.PI * 2;
      s += L(cx + Math.cos(a2) * R[0], cy + Math.sin(a2) * R[0], cx + Math.cos(a2) * R[2], cy + Math.sin(a2) * R[2], { sw: 0.45 });
    }
    for (j = 1; j <= 3; j++) {
      var cnt = Math.round(Math.PI * 2 * R[j] / 15);
      for (i = 0; i < cnt; i++) {
        var aa = (i + (j % 2) * 0.5) / cnt * Math.PI * 2;
        s += C(cx + Math.cos(aa) * R[j], cy + Math.sin(aa) * R[j], 2.9, { fill: PAPER, sw: 0.7 });
      }
    }
    return s;
  };

  var BARS = {
    ammonite: '10 mm', trilobite: '10 mm', beetle: '5 mm', moth: '10 mm', fern: '50 mm',
    feather: '20 mm', gastropod: '10 mm', quartz: '20 mm', leaf: '20 mm', radiolarian: '100 µm'
  };
  var SCALES = {
    ammonite: '1:1.5', trilobite: '1.5:1', beetle: '3:1', moth: '1:1', fern: '1:2',
    feather: '1:2', gastropod: '2:1', quartz: '1:1.5', leaf: '1:1', radiolarian: '250:1'
  };

  function frame(fam, plateNo) {
    var s = '';
    s += '<rect x="16" y="16" width="368" height="468" fill="none" stroke="' + INK + '" stroke-width="0.7"/>';
    var cs = [[34, 34], [366, 34], [34, 466], [366, 466]];
    for (var i = 0; i < cs.length; i++) {
      var x = cs[i][0], y = cs[i][1];
      s += L(x - 8, y, x + 8, y, { sw: 0.7 }) + L(x, y - 8, x, y + 8, { sw: 0.7 }) + C(x, y, 3.6, { sw: 0.7 });
    }
    /* scale bar */
    s += '<rect x="58" y="446" width="80" height="4" fill="none" stroke="' + INK + '" stroke-width="0.7"/>';
    s += '<rect x="58" y="446" width="20" height="4" fill="' + INK + '"/><rect x="98" y="446" width="20" height="4" fill="' + INK + '"/>';
    s += L(58, 442, 58, 454, { sw: 0.7 }) + L(138, 442, 138, 454, { sw: 0.7 });
    s += '<text x="146" y="452" font-family="Martian Mono, ui-monospace, monospace" font-size="8.5" letter-spacing=".6" fill="' + INK2 + '">' + BARS[fam] + '</text>';
    s += '<text x="342" y="452" text-anchor="end" font-family="Martian Mono, ui-monospace, monospace" font-size="8.5" letter-spacing=".6" fill="' + INK2 + '">PL. ' + plateNo + '</text>';
    /* orientation mark */
    s += L(346, 66, 346, 46, { sw: 0.9 }) + P(D('M', 342, 51, 'L', 346, 44, 'L', 350, 51), { sw: 0.9 });
    s += '<text x="346" y="78" text-anchor="middle" font-family="Martian Mono, ui-monospace, monospace" font-size="8.5" letter-spacing=".6" fill="' + INK2 + '">ANT.</text>';
    return s;
  }

  function defs(seed) {
    return '<defs>' +
      '<pattern id="h1-@@" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3.2" stroke="' + INK + '" stroke-width="0.6"/></pattern>' +
      '<pattern id="h2-@@" width="5.4" height="5.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><line x1="0" y1="0" x2="0" y2="5.4" stroke="' + INK + '" stroke-width="0.5" opacity="0.8"/></pattern>' +
      '<filter id="wob-@@" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="' + (seed % 90 + 1) + '" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '</defs>';
  }

  /* returns svg markup with "@@" placeholders in ids; caller swaps in a layer id */
  function build(fam, seed, plateNo) {
    var gen = G[fam] || G.ammonite;
    var c = { r: rng(seed + 11), seed: seed, H1: 'url(#h1-@@)', H2: 'url(#h2-@@)' };
    var body = gen(c);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">' +
      defs(seed) +
      '<rect width="400" height="500" fill="' + PAPER + '"/>' +
      frame(fam, plateNo) +
      '<g class="spec">' + body + '</g></svg>';
  }

  window.HaldenPlates = { build: build, scales: SCALES };
})();
