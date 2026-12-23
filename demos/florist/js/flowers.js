/* ------------------------------------------------------------------
   flowers.js — procedural vector flowers, stems and leaves.
   Everything is drawn in "design space" (1000 x 1100) onto a canvas
   that ascii.js later converts to coloured glyphs.
------------------------------------------------------------------- */
(function (G) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeOutBack = t => { t = clamp(t); const c1 = 1.45, c3 = c1 + 1, u = t - 1; return 1 + c3 * u * u * u + c1 * u * u; };
  const hsl = (h, s, l, a = 1) => (a >= 1 ? `hsl(${h},${s}%,${l}%)` : `hsla(${h},${s}%,${l}%,${a})`);

  function rngFrom(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const makeRn = seed => { const r = rngFrom(Math.floor(seed * 9301 + 49297)); return Array.from({ length: 48 }, r); };

  /* ---------------------------------------------------------------- colours */
  const COLORS = {
    red:      { h: 354, s: 82, l: 46, label: 'Red' },
    burgundy: { h: 344, s: 66, l: 32, label: 'Burgundy' },
    coral:    { h: 9,   s: 88, l: 63, label: 'Coral' },
    orange:   { h: 25,  s: 95, l: 54, label: 'Orange' },
    peach:    { h: 21,  s: 92, l: 76, label: 'Peach' },
    yellow:   { h: 48,  s: 98, l: 56, label: 'Yellow' },
    gold:     { h: 41,  s: 92, l: 50, label: 'Gold' },
    cream:    { h: 46,  s: 72, l: 88, label: 'Cream' },
    white:    { h: 42,  s: 38, l: 96, label: 'White' },
    blush:    { h: 350, s: 78, l: 84, label: 'Blush' },
    pink:     { h: 335, s: 78, l: 66, label: 'Pink' },
    hotpink:  { h: 328, s: 90, l: 56, label: 'Hot pink' },
    magenta:  { h: 312, s: 80, l: 50, label: 'Magenta' },
    lilac:    { h: 272, s: 52, l: 77, label: 'Lilac' },
    purple:   { h: 280, s: 64, l: 47, label: 'Purple' },
    violet:   { h: 262, s: 66, l: 55, label: 'Violet' },
    blue:     { h: 216, s: 80, l: 57, label: 'Blue' },
    skyblue:  { h: 200, s: 88, l: 70, label: 'Sky blue' },
    black:    { h: 290, s: 45, l: 22, label: 'Midnight' },
    green:    { h: 122, s: 56, l: 40, label: 'Green' },
    sage:     { h: 140, s: 28, l: 52, label: 'Sage' },
    olive:    { h: 76,  s: 48, l: 40, label: 'Olive' },
  };
  const COLOR_ORDER = ['red', 'burgundy', 'coral', 'orange', 'peach', 'yellow', 'gold', 'cream', 'white', 'blush', 'pink', 'hotpink', 'magenta', 'lilac', 'purple', 'violet', 'blue', 'skyblue', 'black'];
  const FOLIAGE_COLORS = ['sage', 'green', 'olive'];

  const palCache = {};
  function palette(name) {
    let p = palCache[name];
    if (p) return p;
    const c = COLORS[name] || COLORS.pink;
    p = {
      name, h: c.h, s: c.s, l: c.l,
      col(dl = 0, ds = 0, a = 1) { return hsl(c.h, clamp(c.s + ds, 0, 100), clamp(c.l + dl, 2, 98), a); },
    };
    return (palCache[name] = p);
  }
  const cssColor = name => { const c = COLORS[name] || COLORS.pink; return hsl(c.h, c.s, c.l); };

  /* ------------------------------------------------------------- primitives */
  function petalPath(ctx, L, W, p, q, bend, notch) {
    const N = 9;
    const yb = t => bend * L * Math.sin(PI * t);
    const wAt = t => W * Math.pow(Math.max(0, Math.sin(PI * Math.pow(t, p))), q);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= N; i++) {
      const t = i / N;
      const w = notch && i === N ? W * 0.3 : wAt(t);
      ctx.lineTo(L * t, -w + yb(t));
    }
    if (notch) ctx.lineTo(L * (1 - 0.2 * notch), yb(0.92));
    for (let i = N; i >= 1; i--) {
      const t = i / N;
      const w = notch && i === N ? W * 0.3 : wAt(t);
      ctx.lineTo(L * t, w + yb(t));
    }
    ctx.closePath();
  }

  function petal(ctx, L, W, o) {
    if (L <= 0.5 || W <= 0.2) return;
    petalPath(ctx, L, W, o.p == null ? 1 : o.p, o.q == null ? 0.8 : o.q, o.bend || 0, o.notch || 0);
    const g = ctx.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, o.c0); g.addColorStop(0.5, o.c1); g.addColorStop(1, o.c2);
    ctx.fillStyle = g;
    ctx.fill();
    if (o.edge) { ctx.lineJoin = 'round'; ctx.strokeStyle = o.edge; ctx.lineWidth = o.ew || 3.2; ctx.stroke(); }
    if (o.vein) {
      const bd = (o.bend || 0) * L;
      ctx.beginPath();
      ctx.moveTo(L * 0.08, 0);
      ctx.quadraticCurveTo(L * 0.5, bd, L * (o.vl || 0.86), bd * 0.3);
      ctx.strokeStyle = o.vein; ctx.lineWidth = o.vw || 3; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  const dot = (ctx, x, y, r, fill) => { if (r <= 0) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); };
  const ell = (ctx, x, y, rx, ry, rot, fill) => { if (rx <= 0 || ry <= 0) return; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fillStyle = fill; ctx.fill(); };
  const line = (ctx, x1, y1, x2, y2, col, w) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); };
  const rpetal = (ctx, ang, L, W, st) => { ctx.save(); ctx.rotate(ang); petal(ctx, L, W, st); ctx.restore(); };

  /* The closed bud every flower starts as */
  function drawBud(ctx, F, scale = 1, dy = 0) {
    const k = 1 - smooth(0.12, 0.38, F.b);
    if (k < 0.02) return;
    const r = F.r * (0.5 + 0.3 * smooth(0, 0.3, F.b)) * scale;
    const pal = F.pal;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.translate(0, dy * F.r);
    const g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, pal.col(-18)); g.addColorStop(0.45, pal.col(10)); g.addColorStop(1, pal.col(-14));
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.55);
    ctx.bezierCurveTo(r * 0.95, -r * 0.7, r * 0.95, r * 0.45, 0, r * 0.5);
    ctx.bezierCurveTo(-r * 0.95, r * 0.45, -r * 0.95, -r * 0.7, 0, -r * 1.55);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = pal.col(-32, 0, 0.5); ctx.lineWidth = 3.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r * 1.5); ctx.quadraticCurveTo(r * 0.28, -r * 0.4, 0, r * 0.45); ctx.stroke();
    const gc = hsl(112, 46, 33);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, r * 0.5);
      ctx.quadraticCurveTo(s * r * 1.05, r * 0.2, s * r * 0.72, -r * 0.62);
      ctx.quadraticCurveTo(s * r * 0.35, -r * 0.05, 0, r * 0.5);
      ctx.fillStyle = gc; ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------------------------------------- layered flowers (rose…) */
  function layered(ctx, F, C) {
    const { r, b, pal, rn } = F;
    drawBud(ctx, F, C.budScale || 1);
    const m = C.rings.length;
    ctx.save();
    ctx.rotate(F.spin);
    for (let k = 0; k < m; k++) {
      const [n, lf, wf, off] = C.rings[k];
      const kk = k / (m - 1 || 1);
      const bk = easeOutBack(clamp((b - 0.13 - k * (C.stagger == null ? 0.07 : C.stagger)) / 0.55));
      if (bk <= 0.02) continue;
      const L = r * lf * bk, W = r * wf * bk;
      const dl = lerp(C.dlOuter == null ? 12 : C.dlOuter, C.dlInner == null ? -14 : C.dlInner, kk);
      const st = {
        p: C.p, q: C.q, bend: C.bend || 0, notch: C.notch || 0,
        c0: pal.col(dl - 20 + (C.baseLight || 0), C.baseSat || 0),
        c1: pal.col(dl),
        c2: pal.col(dl + (C.tip == null ? 14 : C.tip), C.tipSat || 0),
        edge: pal.col(dl - 36, 0, 0.62), ew: 4.4,
        vein: C.vein ? pal.col(dl - 30, 0, 0.3) : null, vw: 3,
      };
      for (let i = 0; i < n; i++) {
        const a = off * TAU + (i * TAU) / n + (rn(k * 5 + i) - 0.5) * (C.jitter == null ? 0.25 : C.jitter);
        rpetal(ctx, a, L * (1 + (rn(i + k * 3 + 9) - 0.5) * 0.12), W, st);
      }
    }
    ctx.restore();
    if (C.center) C.center(ctx, F);
  }

  function spiralCenter(ctx, F) {
    const { r, b, pal } = F;
    const k = smooth(0.5, 0.9, b);
    if (k < 0.02) return;
    ctx.save(); ctx.globalAlpha *= k;
    ctx.beginPath();
    const turns = TAU * 2.7;
    for (let a = 0; a <= turns; a += 0.25) {
      const rr = r * 0.3 * (a / turns);
      const x = Math.cos(a + F.spin) * rr, y = Math.sin(a + F.spin) * rr * 0.95;
      if (a) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = pal.col(-34, 0, 0.7); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  }
  function stamenCenter(ctx, F) {
    const { r, b, rn } = F;
    const k = smooth(0.55, 0.95, b);
    if (k < 0.02) return;
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + F.spin, rr = r * 0.16 * Math.sqrt((i + 0.5) / 16) * k;
      dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 4.2, hsl(46 + rn(i) * 8, 95, 58 - rn(i + 3) * 10));
    }
  }
  function seedPodCenter(ctx, F) {
    const { r, b } = F;
    const k = smooth(0.5, 0.9, b);
    if (k < 0.02) return;
    dot(ctx, 0, 0, r * 0.15 * k, hsl(72, 62, 54));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996, rr = r * 0.11 * Math.sqrt((i + 0.5) / 9) * k;
      dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 3, hsl(40, 50, 30));
    }
  }
  function dahliaCenter(ctx, F) {
    const { r, b, pal } = F;
    const k = smooth(0.6, 0.95, b);
    if (k < 0.02) return;
    dot(ctx, 0, 0, r * 0.1 * k, pal.col(-30));
  }

  const ROSE = { rings: [[5, 1.0, 0.6, 0], [5, 0.86, 0.56, 0.63 / TAU * 1], [4, 0.68, 0.52, 0.2 / TAU * 1], [4, 0.52, 0.48, 0.9 / TAU], [3, 0.36, 0.44, 0.4 / TAU]], p: 1.05, q: 0.55, center: spiralCenter, jitter: 0.3 };
  const PEONY = { rings: [[7, 1, 0.5, 0], [7, 0.9, 0.5, 0.3 / 7], [8, 0.78, 0.46, 0.15 / 8], [8, 0.66, 0.42, 0.5 / 8], [7, 0.54, 0.38, 0.2 / 7], [6, 0.42, 0.34, 0.7 / 6], [5, 0.3, 0.3, 0.1]], p: 0.95, q: 0.5, jitter: 0.4, center: stamenCenter, stagger: 0.06 };
  const LOTUS = { rings: [[8, 1, 0.33, 0], [8, 0.88, 0.32, 0.5 / 8], [7, 0.74, 0.3, 0.2 / 7], [6, 0.58, 0.28, 0.5 / 6], [5, 0.42, 0.26, 0.1]], p: 1.0, q: 1.05, bend: 0.03, center: seedPodCenter, baseLight: 26, baseSat: -22, tip: -4, tipSat: 10, dlOuter: 8, dlInner: -6, jitter: 0.12 };
  const DAHLIA = { rings: [[8, 1, 0.2, 0], [10, 0.92, 0.2, 0.2 / 10], [11, 0.82, 0.19, 0.1 / 11], [12, 0.72, 0.18, 0.25 / 12], [11, 0.62, 0.17, 0.05 / 11], [9, 0.5, 0.16, 0.2 / 9], [8, 0.38, 0.15, 0], [6, 0.26, 0.13, 0.3 / 6]], p: 0.85, q: 0.8, center: dahliaCenter, stagger: 0.05, dlOuter: 14, dlInner: -18, jitter: 0.18 };

  const drawRose = (ctx, F) => layered(ctx, F, ROSE);
  const drawPeony = (ctx, F) => layered(ctx, F, PEONY);
  const drawLotus = (ctx, F) => layered(ctx, F, LOTUS);
  const drawDahlia = (ctx, F) => layered(ctx, F, DAHLIA);

  /* ----------------------------------------------------------------- lily */
  function drawLily(ctx, F) {
    const { r, b, pal, rn } = F;
    drawBud(ctx, F, 0.95);
    const e = easeOutBack(clamp((b - 0.14) / 0.72));
    if (e < 0.03) return;
    ctx.save();
    ctx.rotate(F.spin);
    for (let ring = 0; ring < 2; ring++) {
      const L = r * (ring ? 0.93 : 1.0) * e, W = r * (ring ? 0.3 : 0.27) * (0.7 + 0.3 * e);
      const dl = ring ? 4 : -4;
      for (let i = 0; i < 3; i++) {
        const a = (ring * PI) / 3 + (i * TAU) / 3 + (rn(i + ring * 3) - 0.5) * 0.12;
        const st = {
          p: 1.0, q: 1.12, bend: i % 2 ? 0.05 : -0.05,
          c0: pal.col(-28, 6), c1: pal.col(dl), c2: pal.col(dl + 16, -8),
          edge: pal.col(-38, 0, 0.62), ew: 4.6, vein: pal.col(-36, 0, 0.7), vw: 5, vl: 0.9,
        };
        ctx.save();
        ctx.rotate(a);
        petal(ctx, L, W, st);
        for (let s = 0; s < 7; s++) {
          const sx = L * (0.14 + 0.5 * (s / 6)), sy = (rn(s * 3 + i + ring * 11) - 0.5) * W * 0.8;
          dot(ctx, sx, sy, 2.9, pal.col(-42, 0, 0.9));
        }
        ctx.restore();
      }
    }
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.3);
    rg.addColorStop(0, 'hsla(62,95%,60%,.95)'); rg.addColorStop(1, 'hsla(62,95%,60%,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.fill();
    const ks = smooth(0.4, 0.9, b);
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6 + 0.5 + rn(j) * 0.2, len = r * (0.5 + 0.12 * rn(j + 7)) * ks;
      const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
      line(ctx, 0, 0, ex, ey, hsl(62, 50, 72), 3.6);
      ell(ctx, ex, ey, 10, 4.8, a, hsl(18, 82, 34));
    }
    const pa = rn(20) * TAU, pl = r * 0.64 * ks;
    line(ctx, 0, 0, Math.cos(pa) * pl, Math.sin(pa) * pl, pal.col(26, -34), 4.6);
    dot(ctx, Math.cos(pa) * pl, Math.sin(pa) * pl, 5.4, hsl(96, 46, 72));
    ctx.restore();
  }

  /* ---------------------------------------------------------------- tulip */
  function drawTulip(ctx, F) {
    const { r, b, pal } = F;
    drawBud(ctx, F, 0.95, -0.35);
    const k = smooth(0.1, 0.45, b);
    if (k < 0.02) return;
    const open = 0.05 + 0.55 * smooth(0.3, 1, b);
    const L = r * 1.75 * (0.6 + 0.4 * k), W = r * 0.64 * (0.7 + 0.3 * k);
    const st = (dl, side) => ({
      p: 0.85, q: 0.72, bend: side * 0.07,
      c0: hsl(112, 40, 34), c1: pal.col(dl), c2: pal.col(dl + 16),
      edge: pal.col(dl - 34, 0, 0.5), ew: 3.4, vein: pal.col(dl - 26, 0, 0.3),
    });
    ctx.save(); ctx.globalAlpha *= k;
    rpetal(ctx, -PI / 2 - open * 1.15, L, W, st(-6, -1));
    rpetal(ctx, -PI / 2 + open * 1.15, L, W, st(-6, 1));
    rpetal(ctx, -PI / 2, L * 1.02, W, st(-16, 0));
    rpetal(ctx, -PI / 2 - open * 0.5, L * 0.97, W, st(2, -1));
    rpetal(ctx, -PI / 2 + open * 0.5, L * 0.97, W, st(8, 1));
    ctx.restore();
  }

  /* ------------------------------------------------------------ sunflower */
  function drawSunflower(ctx, F) {
    const { r, b, pal } = F;
    drawBud(ctx, F, 0.9);
    const e = easeOutBack(clamp((b - 0.14) / 0.7));
    if (e < 0.03) return;
    ctx.save(); ctx.rotate(F.spin);
    for (let ring = 0; ring < 2; ring++) {
      const n = 17, L = r * (ring ? 0.92 : 1) * e, W = r * 0.2 * e;
      const st = { p: 0.95, q: 0.9, c0: pal.col(-14, 4), c1: pal.col(ring ? 4 : -2), c2: pal.col(ring ? 14 : 8, -6), edge: pal.col(-34, 0, 0.45), ew: 3, vein: pal.col(-26, 0, 0.3), vw: 2.5 };
      for (let i = 0; i < n; i++) rpetal(ctx, (i + ring * 0.5) * (TAU / n) + ring * 0.18, L * (1 + 0.06 * Math.sin(i * 2.3)), W, st);
    }
    const dr = r * 0.5 * e;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, dr);
    g.addColorStop(0, hsl(80, 40, 20)); g.addColorStop(0.55, hsl(26, 58, 20)); g.addColorStop(1, hsl(36, 62, 30));
    dot(ctx, 0, 0, dr, g);
    const n = 78;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, rr = dr * Math.sqrt((i + 0.5) / n) * 0.96, t = i / n;
      dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 3.4 + t * 3, hsl(lerp(78, 34, t), 56, lerp(24, 40, t) + (i % 3 === 0 ? 9 : 0)));
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- daisy */
  function drawDaisy(ctx, F) {
    const { r, b, pal } = F;
    drawBud(ctx, F, 0.8);
    const e = easeOutBack(clamp((b - 0.14) / 0.7));
    if (e < 0.03) return;
    ctx.save(); ctx.rotate(F.spin);
    for (let ring = 0; ring < 2; ring++) {
      const n = 18, L = r * (ring ? 0.9 : 1) * e, W = r * 0.12 * e;
      const st = { p: 1.15, q: 0.5, c0: pal.col(-12, -6), c1: pal.col(ring ? -4 : 2), c2: pal.col(ring ? 6 : 10), edge: pal.col(-30, 0, 0.35), ew: 3, vein: pal.col(-22, 0, 0.25), vw: 2 };
      for (let i = 0; i < n; i++) rpetal(ctx, (i + ring * 0.5) * (TAU / n), L * (1 + 0.07 * Math.sin(i * 1.7 + ring)), W, st);
    }
    const dr = r * 0.26 * e;
    const g = ctx.createRadialGradient(-dr * 0.2, -dr * 0.2, 0, 0, 0, dr);
    g.addColorStop(0, hsl(50, 98, 62)); g.addColorStop(1, hsl(36, 92, 42));
    dot(ctx, 0, 0, dr, g);
    for (let i = 0; i < 10; i++) { const a = i * 2.39996, rr = dr * 0.75 * Math.sqrt(i / 10); dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 2.8, hsl(30, 80, 30)); }
    ctx.restore();
  }

  /* ------------------------------------------------------------- lavender */
  function drawLavender(ctx, F) {
    const { r, b, pal } = F;
    const Ls = r * 4.2, N = 22;
    const e = clamp((b - 0.05) / 0.9);
    line(ctx, 0, 0, 0, -Ls * (0.08 + 0.92 * e), hsl(104, 30, 38), 5);
    for (let k = N - 1; k >= 0; k--) {
      const t = (k + 1) / N;
      const sz = clamp((e * 1.12 - t * 0.98) * 6);
      if (sz <= 0.02) continue;
      const y = -t * Ls * 0.98;
      const w = r * 0.34 * (1 - 0.5 * t) * sz;
      const sway = Math.sin(F.t * 1.4 + k * 0.5) * 1.5;
      const dl = k % 2 ? 8 : -6;
      ell(ctx, -w * 0.75 + sway, y, w, w * 0.78, -0.5, pal.col(dl));
      ell(ctx, w * 0.75 + sway, y, w, w * 0.78, 0.5, pal.col(-dl));
      ell(ctx, sway, y - w * 0.55, w * 0.85, w * 0.72, 0, pal.col(dl + 10));
    }
  }

  /* --------------------------------------------------------------- sakura */
  function drawSakura(ctx, F) {
    const { r, b, pal, rn } = F;
    drawBud(ctx, F, 0.8);
    const e = easeOutBack(clamp((b - 0.14) / 0.7));
    if (e < 0.03) return;
    ctx.save(); ctx.rotate(F.spin);
    const st = { p: 1.4, q: 0.65, notch: 0.9, c0: pal.col(-22, 10), c1: pal.col(4), c2: pal.col(12, -12), edge: pal.col(-26, 0, 0.45), ew: 3, vein: pal.col(-30, 24, 0.55), vw: 3 };
    for (let i = 0; i < 5; i++) rpetal(ctx, (i * TAU) / 5 + rn(i) * 0.1, r * e, r * 0.52 * e, st);
    const ks = smooth(0.4, 0.9, b);
    for (let j = 0; j < 14; j++) {
      const a = (j * TAU) / 14 + rn(j) * 0.2, len = r * (0.26 + 0.12 * rn(j + 5)) * ks;
      const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
      line(ctx, 0, 0, ex, ey, hsl(346, 70, 52), 2.8);
      dot(ctx, ex, ey, 3.6, hsl(338, 78, 32));
    }
    dot(ctx, 0, 0, r * 0.07 * ks, hsl(345, 80, 38));
    ctx.restore();
  }

  /* ---------------------------------------------------------------- poppy */
  function drawPoppy(ctx, F) {
    const { r, b, pal, rn } = F;
    drawBud(ctx, F, 0.9);
    const e = easeOutBack(clamp((b - 0.14) / 0.7));
    if (e < 0.03) return;
    ctx.save(); ctx.rotate(F.spin);
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 2; i++) {
        const a = layer * (PI / 2) + i * PI + 0.35 + rn(i + layer * 2) * 0.2;
        const st = { p: 1.05 + rn(i + layer * 5) * 0.2, q: 0.5, c0: pal.col(-24, 4), c1: pal.col(layer ? 4 : -2), c2: pal.col(layer ? 14 : 8), edge: pal.col(-34, 0, 0.5), ew: 3.4, vein: pal.col(-30, 0, 0.3), vw: 3 };
        rpetal(ctx, a, r * (layer ? 0.9 : 1) * e, r * (layer ? 0.74 : 0.8) * e, st);
      }
    }
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.38 * e);
    rg.addColorStop(0, 'hsla(280,35%,8%,.95)'); rg.addColorStop(0.7, 'hsla(280,35%,8%,.7)'); rg.addColorStop(1, 'hsla(280,35%,8%,0)');
    dot(ctx, 0, 0, r * 0.38 * e, rg);
    const ks = smooth(0.5, 0.95, b);
    dot(ctx, 0, 0, r * 0.13 * ks, hsl(92, 28, 46));
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, rr = r * 0.26 * ks; dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 3.6, hsl(270, 30, 16)); }
    ctx.restore();
  }

  /* ------------------------------------------------------------ hydrangea */
  function drawHydrangea(ctx, F) {
    const { r, b, pal, rn } = F;
    drawBud(ctx, F, 0.85);
    const n = 30;
    ctx.save(); ctx.rotate(F.spin * 0.6);
    for (let i = n - 1; i >= 0; i--) {
      const vis = clamp((b * 1.35 - 0.12 - (i / n) * 0.8) / 0.25);
      if (vis <= 0.02) continue;
      const a = i * 2.39996, rr = r * 0.94 * Math.sqrt((i + 0.5) / n);
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.95;
      const fr = r * 0.27 * vis * (0.92 + rn(i) * 0.2);
      const h = pal.h + (rn(i + 8) - 0.5) * 16, l = pal.l + (rn(i + 17) - 0.5) * 16;
      for (let j = 0; j < 4; j++) {
        const pa = (j * TAU) / 4 + i;
        ell(ctx, px + Math.cos(pa) * fr * 0.5, py + Math.sin(pa) * fr * 0.5, fr * 0.58, fr * 0.42, pa, hsl(h, pal.s, clamp(l + (j % 2) * 6, 5, 96)));
      }
      dot(ctx, px, py, fr * 0.16, hsl(h, 25, 92));
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------- orchid */
  function drawOrchid(ctx, F) {
    const { r, b, pal } = F;
    drawBud(ctx, F, 0.8);
    const e = easeOutBack(clamp((b - 0.15) / 0.7));
    if (e < 0.03) return;
    ctx.save(); ctx.rotate(F.spin * 0.3);
    const mk = (dl, p, q) => ({ p, q, c0: pal.col(dl - 16), c1: pal.col(dl), c2: pal.col(dl + 14), edge: pal.col(dl - 34, 0, 0.5), ew: 3.2, vein: pal.col(dl - 24, 0, 0.3), vw: 3 });
    const sep = mk(2, 1, 0.8);
    rpetal(ctx, PI * 0.63, r * 0.98 * e, r * 0.3 * e, sep);
    rpetal(ctx, PI * 0.37, r * 0.98 * e, r * 0.3 * e, sep);
    rpetal(ctx, -PI / 2, r * 0.98 * e, r * 0.32 * e, sep);
    const big = mk(8, 1.15, 0.5);
    rpetal(ctx, PI + 0.18, r * 1.1 * e, r * 0.66 * e, big);
    rpetal(ctx, -0.18, r * 1.1 * e, r * 0.66 * e, big);
    const lip = { p: 1, q: 0.7, c0: hsl(330, 75, 34), c1: hsl(325, 72, 46), c2: hsl(40, 92, 62), edge: hsl(330, 70, 24, 0.6), ew: 3, vein: hsl(335, 80, 25, 0.5), vw: 3 };
    ctx.save(); ctx.translate(0, r * 0.06 * e); rpetal(ctx, PI / 2, r * 0.56 * e, r * 0.22 * e, lip); ctx.restore();
    dot(ctx, 0, 0, r * 0.1 * e, hsl(48, 80, 90));
    dot(ctx, 0, r * 0.02, r * 0.04 * e, hsl(30, 80, 50));
    ctx.restore();
  }

  /* ------------------------------------------------- baby's breath + greens */
  function drawBaby(ctx, F) {
    const { r, b, pal, rn } = F;
    const e = easeOutBack(clamp((b - 0.05) / 0.85));
    if (e < 0.03) return;
    const tw = hsl(108, 26, 38);
    for (let i = 0; i < 7; i++) {
      const a = -PI / 2 + (i - 3) * 0.4 + (rn(i) - 0.5) * 0.16;
      const len = r * (0.75 + 0.3 * rn(i + 9)) * e;
      const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
      line(ctx, 0, 0, ex, ey, tw, 3.2);
      const ends = [[ex, ey]];
      for (const f of [0.5, 0.78]) {
        const bx = Math.cos(a) * len * f, by = Math.sin(a) * len * f, sa = a + (f < 0.6 ? -0.65 : 0.65), sl = len * 0.34;
        line(ctx, bx, by, bx + Math.cos(sa) * sl, by + Math.sin(sa) * sl, tw, 2.6);
        ends.push([bx + Math.cos(sa) * sl, by + Math.sin(sa) * sl]);
      }
      ends.forEach(([x, y], k) => {
        const v = clamp((e - 0.3 - k * 0.1) / 0.4);
        if (v <= 0) return;
        for (let d = 0; d < 3; d++) dot(ctx, x + (rn(i * 3 + d + k) - 0.5) * 12, y + (rn(i * 5 + d + k * 2) - 0.5) * 12, 6.6 * v, pal.col(d === 1 ? 6 : 0));
        dot(ctx, x, y, 2.4 * v, hsl(50, 90, 60));
      });
    }
  }

  function drawEucalyptus(ctx, F) {
    const { r, b, pal, rn } = F;
    const e = easeOutCubic(clamp(b / 0.85));
    if (e < 0.03) return;
    const curve = rn(0) > 0.5 ? 1 : -1, len = r * 2.0;
    const at = t => [curve * Math.sin(t * 1.5) * r * 0.32, -t * len * 0.95 * Math.cos(t * 0.35)];
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) { const [x, y] = at((k / 16) * e); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.strokeStyle = hsl(30, 22, 36); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    for (let k = 1; k <= 9; k++) {
      const t = (k / 9) * e, [x, y] = at(t), [x2, y2] = at(t + 0.02);
      const ang = Math.atan2(y2 - y, x2 - x);
      const rx = r * 0.2 * (1 - 0.38 * (k / 9)), ry = rx * 0.78;
      for (const s of [-1, 1]) {
        const la = ang + s * 1.1, ox = Math.cos(la) * rx * 0.9, oy = Math.sin(la) * rx * 0.9;
        ell(ctx, x + ox, y + oy, rx, ry, la, pal.col(-6 + (k % 2) * 6, 0));
        ell(ctx, x + ox * 1.1, y + oy * 1.1, rx * 0.6, ry * 0.5, la, pal.col(14, -4, 0.7));
      }
    }
    const [tx, ty] = at(e);
    ell(ctx, tx, ty, r * 0.1, r * 0.13, 0, pal.col(4));
  }

  function drawFern(ctx, F) {
    const { r, b, pal, rn } = F;
    const e = easeOutCubic(clamp(b / 0.85));
    if (e < 0.03) return;
    const curve = rn(1) > 0.5 ? 1 : -1, len = r * 2.0;
    const at = t => [curve * Math.sin(t * 1.3) * r * 0.45, -t * len * 0.97];
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) { const [x, y] = at((k / 16) * e); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.strokeStyle = pal.col(-14); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
    for (let k = 1; k <= 13; k++) {
      const u = k / 13, t = u * e;
      if (t < 0.02) continue;
      const [x, y] = at(t), [x2, y2] = at(t + 0.02), ang = Math.atan2(y2 - y, x2 - x);
      const L = r * 0.62 * (1 - 0.82 * u) + 6, W = L * 0.2;
      const st = { p: 0.9, q: 0.9, c0: pal.col(-18), c1: pal.col(-2 + (k % 2) * 6), c2: pal.col(12), edge: null, vein: null };
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang + s * 1.05); petal(ctx, L, W, st); ctx.restore(); }
    }
  }

  /* ------------------------------------------------------------ definitions */
  const FLOWERS = {
    rose:        { name: "Rose",          role: 'focal',   r: 62, ay: 0,    hit: 1.0, stem: { h: 118, s: 44, l: 30 }, leaves: { u: [0.3, 0.52], len: 0.95, wid: 0.34 }, colors: ['red', 'pink', 'white', 'coral', 'yellow', 'peach', 'burgundy'], meaning: 'Love, passion & gratitude', season: 'Spring – Autumn', draw: drawRose },
    peony:       { name: "Peony",         role: 'focal',   r: 76, ay: 0,    hit: 1.0, stem: { h: 112, s: 40, l: 30 }, leaves: { u: [0.34, 0.56], len: 0.9, wid: 0.3 }, colors: ['pink', 'blush', 'white', 'coral', 'magenta'], meaning: 'Romance, prosperity & good fortune', season: 'Late spring', draw: drawPeony },
    lily:        { name: "Lily",          role: 'focal',   r: 86, ay: 0,    hit: 1.0, stem: { h: 104, s: 46, l: 32 }, leaves: { u: [0.2, 0.36, 0.52], len: 1.25, wid: 0.1 }, colors: ['pink', 'red', 'white', 'orange', 'yellow', 'purple'], meaning: 'Purity, renewal & devotion', season: 'Summer', draw: drawLily },
    tulip:       { name: "Tulip",         role: 'mid',     r: 50, ay: 0.95, hit: 1.0, stem: { h: 112, s: 42, l: 38 }, leaves: { u: [0.1, 0.22], len: 2.1, wid: 0.34 }, colors: ['red', 'pink', 'yellow', 'white', 'orange', 'purple'], meaning: 'Perfect love & cheerfulness', season: 'Spring', draw: drawTulip },
    sunflower:   { name: "Sunflower",     role: 'focal',   r: 86, ay: 0,    hit: 1.0, stem: { h: 100, s: 42, l: 30 }, leaves: { u: [0.26, 0.5], len: 0.85, wid: 0.45 }, colors: ['yellow', 'gold', 'orange'], meaning: 'Adoration, loyalty & warmth', season: 'Summer', draw: drawSunflower },
    daisy:       { name: "Daisy",         role: 'mid',     r: 56, ay: 0,    hit: 1.0, stem: { h: 114, s: 42, l: 36 }, leaves: { u: [0.4], len: 0.7, wid: 0.2 }, colors: ['white', 'pink', 'yellow'], meaning: 'Innocence & new beginnings', season: 'Spring – Summer', draw: drawDaisy },
    lavender:    { name: "Lavender",      role: 'spike',   r: 36, ay: 2.1,  hit: 1.5, stem: { h: 104, s: 26, l: 38 }, leaves: { u: [], len: 0, wid: 0 }, sw: 6, colors: ['purple', 'violet', 'lilac'], meaning: 'Calm, serenity & devotion', season: 'Summer', draw: drawLavender },
    sakura:      { name: "Cherry blossom", role: 'mid',    r: 54, ay: 0,    hit: 1.0, stem: { h: 24, s: 38, l: 30 }, leaves: { u: [], len: 0, wid: 0 }, sw: 7, colors: ['blush', 'pink', 'white'], meaning: 'Fleeting beauty & renewal', season: 'Early spring', draw: drawSakura },
    poppy:       { name: "Poppy",         role: 'mid',     r: 62, ay: 0,    hit: 1.0, stem: { h: 98, s: 30, l: 36 }, leaves: { u: [0.42], len: 0.8, wid: 0.24 }, colors: ['red', 'orange', 'pink', 'white'], meaning: 'Remembrance & imagination', season: 'Late spring', draw: drawPoppy },
    hydrangea:   { name: "Hydrangea",     role: 'focal',   r: 80, ay: 0,    hit: 1.0, stem: { h: 110, s: 36, l: 32 }, leaves: { u: [0.3, 0.52], len: 0.9, wid: 0.46 }, colors: ['blue', 'skyblue', 'lilac', 'pink', 'white'], meaning: 'Gratitude & heartfelt emotion', season: 'Summer', draw: drawHydrangea },
    lotus:       { name: "Lotus",         role: 'focal',   r: 78, ay: 0,    hit: 1.0, stem: { h: 130, s: 38, l: 32 }, leaves: { u: [0.3], len: 1.0, wid: 0.5 }, colors: ['pink', 'white', 'blush', 'magenta'], meaning: 'Enlightenment & rebirth', season: 'Summer', draw: drawLotus },
    dahlia:      { name: "Dahlia",        role: 'focal',   r: 70, ay: 0,    hit: 1.0, stem: { h: 108, s: 40, l: 30 }, leaves: { u: [0.4, 0.58], len: 0.8, wid: 0.3 }, colors: ['orange', 'burgundy', 'magenta', 'coral', 'purple', 'yellow'], meaning: 'Elegance & inner strength', season: 'Summer – Autumn', draw: drawDahlia },
    orchid:      { name: "Orchid",        role: 'mid',     r: 68, ay: 0,    hit: 1.0, stem: { h: 100, s: 32, l: 34 }, leaves: { u: [0.3], len: 1.1, wid: 0.28 }, colors: ['magenta', 'white', 'purple', 'pink', 'yellow'], meaning: 'Luxury, strength & refined beauty', season: 'All year', draw: drawOrchid },
    babysbreath: { name: "Baby's breath", role: 'filler',  r: 70, ay: 0.5,  hit: 1.0, stem: { h: 108, s: 26, l: 38 }, leaves: { u: [], len: 0, wid: 0 }, sw: 5.5, colors: ['white', 'blush', 'lilac'], meaning: 'Everlasting love & playful joy', season: 'Summer', draw: drawBaby },
    eucalyptus:  { name: "Eucalyptus",    role: 'foliage', r: 80, ay: 1.0,  hit: 1.0, stem: { h: 30, s: 22, l: 36 }, leaves: { u: [], len: 0, wid: 0 }, sw: 6, colors: ['sage', 'green', 'olive'], meaning: 'Protection & healing', season: 'All year', draw: drawEucalyptus },
    fern:        { name: "Fern",          role: 'foliage', r: 80, ay: 1.0,  hit: 1.0, stem: { h: 118, s: 36, l: 26 }, leaves: { u: [], len: 0, wid: 0 }, sw: 5, colors: ['green', 'olive', 'sage'], meaning: 'Sincerity & fresh starts', season: 'All year', draw: drawFern },
  };
  const ORDER = ['rose', 'peony', 'lily', 'tulip', 'sunflower', 'daisy', 'lavender', 'sakura', 'poppy', 'hydrangea', 'lotus', 'dahlia', 'orchid', 'babysbreath', 'eucalyptus', 'fern'];
  const ROLE_ORDER = { foliage: 0, filler: 1, spike: 2, mid: 3, focal: 4 };

  /* ---------------------------------------------------- stem runtime state */
  /* f: { type, color, x, y, scale, seed, t0, growDur, bloomDur, rn[] }
     V: vase metrics { cx, mouthY, mouthHW, bottomInner, spread }              */
  function prepare(f, V, now, o) {
    const def = FLOWERS[f.type];
    const R = def.r * f.scale;
    let g, b;
    if (f.force != null) { g = 1; b = f.force; }
    else {
      const age = Math.max(0, (now - f.t0) * o.speed);
      const gd = f.growDur || 1.5;
      g = easeOutCubic(age / gd);
      b = clamp((age - gd * 0.7) / (f.bloomDur || 2.2));
    }
    const Hx = f.x, Hy = f.y;
    const Mx = V.cx + clamp((Hx - V.cx) * V.spread, -V.mouthHW * 0.62, V.mouthHW * 0.62);
    const My = V.mouthY + 8;
    let tipx = Hx, tipy = Hy, tx = 0, ty = -1;
    for (let it = 0; it < 3; it++) {
      const cx = Mx + (tipx - Mx) * 0.3, cy = My + (tipy - My) * 0.62;
      tx = tipx - cx; ty = tipy - cy;
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      tipx = Hx - tx * def.ay * R; tipy = Hy - ty * def.ay * R;
    }
    const Cx = Mx + (tipx - Mx) * 0.3, Cy = My + (tipy - My) * 0.62;
    const Bx = V.cx - (Mx - V.cx) * 0.4, By = V.bottomInner;
    const pts = [[Bx, By], [lerp(Bx, Mx, 0.55), lerp(By, My, 0.55)], [Mx, My]];
    const N = 26, wind = f.force != null ? o.wind * 0.4 : o.wind, ph = f.seed * TAU;
    const sway = u => (Math.sin(now * 0.85 + ph + u * 1.8) + 0.45 * Math.sin(now * 1.9 + ph * 1.7)) * wind * 9 * u * u;
    for (let i = 1; i <= N; i++) {
      const u = i / N, v = 1 - u;
      pts.push([v * v * Mx + 2 * u * v * Cx + u * u * tipx + sway(u), v * v * My + 2 * u * v * Cy + u * u * tipy]);
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1], target = g * total;
    let k = 1; while (k < pts.length - 1 && cum[k] < target) k++;
    const vis = pts.slice(0, k);
    const seg = cum[k] - cum[k - 1] || 1, tt = clamp((target - cum[k - 1]) / seg);
    vis.push([lerp(pts[k - 1][0], pts[k][0], tt), lerp(pts[k - 1][1], pts[k][1], tt)]);
    const E = vis[vis.length - 1], Eprev = vis[vis.length - 2] || E;
    let etx = tx, ety = ty;
    const last = pts[pts.length - 1], last2 = pts[pts.length - 2];
    etx = last[0] - last2[0]; ety = last[1] - last2[1];
    const el = Math.hypot(etx, ety) || 1; etx /= el; ety /= el;
    const rot = Math.atan2(etx, -ety);
    const lean = def.ay > 0 ? rot : rot * 0.35;
    const hx = last[0] + etx * def.ay * R, hy = last[1] + ety * def.ay * R;
    f._st = { def, R, g, b, vis, pts, cum, target, E, rot: lean, hx, hy, N, Eprev, pal: palette(f.color) };
    f._hx = hx; f._hy = hy; f._hr = R * def.hit;
    return f._st;
  }

  function drawStem(ctx, f, alpha) {
    const S = f._st, def = S.def;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const sc = def.stem, w = def.sw || clamp(S.R * 0.13, 7.5, 12);
    ctx.beginPath();
    S.vis.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = hsl(sc.h, sc.s, sc.l - 9); ctx.lineWidth = w; ctx.stroke();
    ctx.strokeStyle = hsl(sc.h, sc.s + 6, sc.l + 12); ctx.lineWidth = w * 0.42; ctx.stroke();
    // leaves
    const lv = def.leaves;
    if (lv && lv.u.length) {
      lv.u.forEach((u, i) => {
        const idx = clamp(3 + Math.round(u * S.N), 4, S.pts.length - 2);
        const grown = clamp((S.target - S.cum[idx]) / 90);
        if (grown <= 0.02) return;
        const p = S.pts[idx], pa = S.pts[idx - 1], pn = S.pts[idx + 1];
        const ang = Math.atan2(pn[1] - pa[1], pn[0] - pa[0]);
        const side = i % 2 ? 1 : -1;
        const L = S.R * lv.len * (0.85 + 0.3 * f.rn[10 + i]) * grown, W = S.R * lv.wid * grown;
        const lh = sc.h + 4;
        ctx.save();
        ctx.translate(p[0], p[1]);
        ctx.rotate(ang + side * (0.72 + 0.12 * f.rn[20 + i]) + Math.sin(f.seed * 9 + i) * 0.05);
        petal(ctx, L, W, { p: 0.95, q: 0.85, bend: -side * 0.09, c0: hsl(lh, sc.s + 8, sc.l - 4), c1: hsl(lh, sc.s + 10, sc.l + 6), c2: hsl(lh, sc.s + 8, sc.l + 18), edge: hsl(lh, sc.s, sc.l - 14, 0.55), ew: 3, vein: hsl(lh, sc.s, sc.l - 14, 0.5), vw: 3 });
        ctx.restore();
      });
    }
    ctx.restore();
  }

  function drawHead(ctx, f, alpha, now) {
    const S = f._st, def = S.def;
    if (S.g < 0.5) return;
    const k = smooth(0.5, 1, S.g);
    const ph = f.seed * TAU;
    const breathe = f.force != null ? 1 : 1 + Math.sin(now * 1.3 + ph) * 0.015 * S.b;
    const rn = f.rn;
    const F = {
      r: S.R * k * breathe * (f._hover ? 1.04 : 1), b: S.b, pal: S.pal, t: now,
      spin: -(1 - easeOutCubic(S.b)) * 0.9 + (f.force != null ? 0 : Math.sin(now * 0.5 + ph) * 0.04),
      rn: i => rn[(i | 0) % 48],
    };
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(S.E[0], S.E[1]);
    ctx.rotate(S.rot);
    def.draw(ctx, F);
    ctx.restore();
  }

  /* Isolated thumbnail (shelf cards) — design space 260 x 300 */
  const THUMB_V = { cx: 130, mouthY: 294, mouthHW: 4, bottomInner: 306, spread: 0.1 };
  const thumbCache = {};
  function renderThumb(ctx, type, color, force, now) {
    const key = type + color;
    let f = thumbCache[key];
    if (!f) f = thumbCache[key] = { type, color, x: 130, y: type === 'lavender' ? 120 : 132, scale: type === 'lily' ? 1.0 : 1.05, seed: 0.37, t0: 0, rn: makeRn(7), force: 1 };
    f.force = force;
    prepare(f, THUMB_V, now, { wind: 0.3, speed: 1 });
    drawStem(ctx, f, 1);
    drawHead(ctx, f, 1, now);
  }

  G.Flowers = { FLOWERS, ORDER, ROLE_ORDER, COLORS, COLOR_ORDER, FOLIAGE_COLORS, palette, cssColor, makeRn, rngFrom, prepare, drawStem, drawHead, renderThumb, clamp, lerp, smooth, easeOutCubic, easeOutBack, hsl };
})(window);
