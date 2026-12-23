/* vase.js — vase silhouettes, materials, wrap paper, floor */
(function (G) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const FLOOR = 932;
  const VS = 0.86;

  const SHAPES = {
    bulb:     { label: 'Round',    H: 300, spread: 0.3,  pts: [[0, 58], [34, 52], [84, 60], [128, 104], [178, 140], [232, 142], [272, 116], [292, 84], [300, 66]] },
    cylinder: { label: 'Cylinder', H: 310, spread: 0.34, pts: [[0, 96], [310, 92]] },
    urn:      { label: 'Urn',      H: 300, spread: 0.3,  pts: [[0, 84], [16, 66], [56, 60], [108, 98], [152, 128], [206, 124], [246, 96], [270, 70], [284, 74], [300, 92]] },
    bottle:   { label: 'Bottle',   H: 340, spread: 0.26, pts: [[0, 32], [110, 32], [150, 52], [200, 98], [255, 120], [310, 116], [340, 100]] },
    jar:      { label: 'Jar',      H: 240, spread: 0.36, pts: [[0, 118], [12, 124], [30, 116], [212, 116], [232, 108], [240, 100]] },
    wrap:     { label: 'Wrapped',  H: 250, spread: 0.42, pts: null },
  };
  const SHAPE_ORDER = ['bulb', 'cylinder', 'urn', 'bottle', 'jar', 'wrap'];

  const MATS = {
    glass:      { label: 'Glass',      glass: true, sw: 'hsl(200,70%,80%)' },
    ivory:      { label: 'Ivory',      h: 42,  s: 34, l: 86 },
    terracotta: { label: 'Terracotta', h: 16,  s: 56, l: 50 },
    sage:       { label: 'Sage',       h: 140, s: 22, l: 60 },
    indigo:     { label: 'Indigo',     h: 226, s: 48, l: 36 },
    rose:       { label: 'Rose',       h: 342, s: 52, l: 74 },
    onyx:       { label: 'Onyx',       h: 260, s: 10, l: 20 },
    gold:       { label: 'Gold',       h: 42,  s: 72, l: 52 },
  };
  const MAT_ORDER = ['glass', 'ivory', 'terracotta', 'sage', 'indigo', 'rose', 'onyx', 'gold'];
  const matCss = m => { const x = MATS[m]; return x.glass ? x.sw : `hsl(${x.h},${x.s}%,${x.l}%)`; };

  function catmull(pts, seg) {
    const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [p0, p1, p2, p3] = [P[i], P[i + 1], P[i + 2], P[i + 3]];
      for (let s = 0; s < seg; s++) {
        const t = s / seg, t2 = t * t, t3 = t2 * t;
        const f = k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  const profCache = {};
  function profile(shape) {
    if (profCache[shape]) return profCache[shape];
    const S = SHAPES[shape];
    let prof;
    if (S.pts) prof = (S.pts.length === 2 ? S.pts.slice() : catmull(S.pts, 8)).map(([y, w]) => [y * VS, w * VS]);
    else prof = [[0, 168 * VS], [S.H * VS, 16]];
    return (profCache[shape] = prof);
  }

  function metrics(shape) {
    const S = SHAPES[shape] || SHAPES.bulb, prof = profile(shape in SHAPES ? shape : 'bulb');
    const Hs = S.H * VS, mouthY = FLOOR - Hs;
    const mouthHW = prof[0][1];
    return { shape, cx: 500, mouthY, mouthHW, H: Hs, bottom: FLOOR, bottomInner: mouthY + Hs * 0.86, spread: S.spread, prof, maxHW: Math.max(...prof.map(p => p[1])) };
  }

  function bodyPath(ctx, V) {
    const { cx, mouthY, prof } = V;
    ctx.beginPath();
    prof.forEach(([y, hw], i) => (i ? ctx.lineTo(cx - hw, mouthY + y) : ctx.moveTo(cx - hw, mouthY + y)));
    for (let i = prof.length - 1; i >= 0; i--) ctx.lineTo(cx + prof[i][1], mouthY + prof[i][0]);
    ctx.closePath();
  }

  function floor(ctx, V) {
    const w = V.maxHW + 70;
    const g = ctx.createRadialGradient(V.cx, FLOOR + 4, 4, V.cx, FLOOR + 4, w * 1.1);
    g.addColorStop(0, 'rgba(255,240,230,.09)'); g.addColorStop(1, 'rgba(255,240,230,0)');
    ctx.save(); ctx.translate(0, 0);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(V.cx, FLOOR + 4, w * 1.1, 26, 0, 0, TAU); ctx.fill();
    const lg = ctx.createLinearGradient(60, 0, 940, 0);
    lg.addColorStop(0, 'rgba(255,230,230,0)'); lg.addColorStop(0.5, 'rgba(255,230,230,.14)'); lg.addColorStop(1, 'rgba(255,230,230,0)');
    ctx.fillStyle = lg; ctx.fillRect(60, FLOOR + 3, 880, 6);
    ctx.restore();
  }

  /* drawn BEFORE stems: floor + the dark opening of the vase */
  function drawBack(ctx, V, mat) {
    floor(ctx, V);
    const m = MATS[mat] || MATS.glass;
    if (V.shape === 'wrap') {
      ctx.beginPath(); ctx.ellipse(V.cx, V.mouthY, 168 * VS, 24, 0, 0, TAU);
      ctx.fillStyle = m.glass ? 'rgba(210,230,255,.16)' : `hsl(${m.h},${m.s}%,${m.l - 26}%)`; ctx.fill();
      return;
    }
    ctx.beginPath(); ctx.ellipse(V.cx, V.mouthY, V.mouthHW, 15, 0, 0, TAU);
    if (m.glass) { ctx.strokeStyle = 'rgba(200,230,255,.55)'; ctx.lineWidth = 4; ctx.stroke(); }
    else { ctx.fillStyle = `hsl(${m.h},${m.s}%,${Math.max(4, m.l - 38)}%)`; ctx.fill(); }
  }

  function drawWrap(ctx, V, m) {
    const { cx, mouthY } = V, rx = 168 * VS, bottom = FLOOR;
    const glass = !!m.glass;
    const base = glass ? { h: 40, s: 40, l: 82 } : m;
    const col = (dl, a = 1) => `hsla(${base.h},${base.s}%,${clamp(base.l + dl, 4, 97)}%,${a})`;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rx, mouthY);
    ctx.lineTo(cx - 16, bottom - 6); ctx.lineTo(cx + 16, bottom - 6);
    ctx.lineTo(cx + rx, mouthY);
    ctx.ellipse(cx, mouthY, rx, 24, 0, 0, PI, false);
    ctx.closePath();
    const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    const a = glass ? 0.5 : 1;
    g.addColorStop(0, col(-26, a)); g.addColorStop(0.28, col(10, a)); g.addColorStop(0.6, col(-4, a)); g.addColorStop(1, col(-30, a));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = col(-34, 0.8); ctx.lineWidth = 3.5; ctx.stroke();
    ctx.clip();
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 46, mouthY + 20);
      ctx.lineTo(cx + i * 4, bottom - 8);
      ctx.strokeStyle = col(i % 2 ? -30 : 24, 0.38); ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.restore();
    // ribbon
    const t = 0.46, y = mouthY + (bottom - mouthY) * t, hw = rx + (16 - rx) * t;
    const rib = m === MATS.rose ? 'hsl(40,80%,62%)' : 'hsl(350,72%,60%)', ribD = m === MATS.rose ? 'hsl(36,70%,40%)' : 'hsl(348,70%,38%)';
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx - hw, y - 12); ctx.quadraticCurveTo(cx, y + 6, cx + hw, y - 12); ctx.lineTo(cx + hw, y + 10); ctx.quadraticCurveTo(cx, y + 28, cx - hw, y + 10); ctx.closePath();
    ctx.fillStyle = rib; ctx.fill(); ctx.strokeStyle = ribD; ctx.lineWidth = 3; ctx.stroke();
    const by = y + 10;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(cx + s * 40, by, 40, 21, s * -0.35, 0, TAU); ctx.fillStyle = rib; ctx.fill(); ctx.strokeStyle = ribD; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx + s * 70, by + 52); ctx.lineTo(cx + s * 50, by + 62); ctx.lineTo(cx, by + 10); ctx.fillStyle = rib; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, by, 13, 0, TAU); ctx.fillStyle = ribD; ctx.fill();
    ctx.restore();
  }

  /* drawn AFTER stems, BEFORE flower heads: the vase body */
  function drawFront(ctx, V, mat, now) {
    const m = MATS[mat] || MATS.glass;
    if (V.shape === 'wrap') { drawWrap(ctx, V, m); return; }
    const { cx, mouthY, H, maxHW } = V;
    ctx.save();
    bodyPath(ctx, V);
    const g = ctx.createLinearGradient(cx - maxHW, 0, cx + maxHW, 0);
    if (m.glass) {
      g.addColorStop(0, 'rgba(190,225,255,.38)'); g.addColorStop(0.14, 'rgba(150,205,245,.13)'); g.addColorStop(0.5, 'rgba(200,230,255,.04)');
      g.addColorStop(0.82, 'rgba(150,205,245,.12)'); g.addColorStop(1, 'rgba(190,225,255,.34)');
    } else {
      const c = dl => `hsl(${m.h},${m.s}%,${clamp(m.l + dl, 3, 96)}%)`;
      g.addColorStop(0, c(-24)); g.addColorStop(0.26, c(14)); g.addColorStop(0.55, c(0)); g.addColorStop(1, c(-30));
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    if (m.glass) {
      const wy = mouthY + H * 0.3;
      const wg = ctx.createLinearGradient(0, wy, 0, FLOOR);
      wg.addColorStop(0, 'rgba(120,190,255,.16)'); wg.addColorStop(1, 'rgba(90,160,235,.26)');
      ctx.fillStyle = wg; ctx.fillRect(cx - maxHW - 4, wy, maxHW * 2 + 8, FLOOR - wy + 4);
      ctx.beginPath(); ctx.ellipse(cx, wy, maxHW, 11, 0, 0, TAU); ctx.fillStyle = 'rgba(210,235,255,.28)'; ctx.fill();
      // refraction streaks
      ctx.beginPath();
      V.prof.forEach(([y, hw], i) => { const x = cx - hw * 0.78, yy = mouthY + y; if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); });
      ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath();
      V.prof.forEach(([y, hw], i) => { const x = cx + hw * 0.8, yy = mouthY + y; if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); });
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 5; ctx.stroke();
    } else {
      const c = (dl, a) => `hsla(${m.h},${m.s}%,${clamp(m.l + dl, 3, 96)}%,${a})`;
      for (const t of [0.34, 0.4, 0.78]) { ctx.fillStyle = c(-30, 0.35); ctx.fillRect(cx - maxHW - 4, mouthY + H * t, maxHW * 2 + 8, 7); }
      ctx.beginPath();
      V.prof.forEach(([y, hw], i) => { const x = cx - hw * 0.7, yy = mouthY + y; if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); });
      ctx.strokeStyle = c(30, 0.35); ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
    bodyPath(ctx, V);
    ctx.strokeStyle = m.glass ? 'rgba(215,238,255,.5)' : `hsla(${m.h},${m.s}%,${clamp(m.l - 34, 3, 90)}%,.8)`; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
    // front rim
    ctx.beginPath(); ctx.ellipse(cx, mouthY, V.mouthHW, 15, 0, 0, PI);
    ctx.strokeStyle = m.glass ? 'rgba(225,242,255,.55)' : `hsl(${m.h},${m.s}%,${clamp(m.l + 14, 3, 98)}%)`; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }

  /* small SVG silhouette for the picker buttons */
  function svgPath(shape) {
    const V = metrics(shape);
    if (shape === 'wrap') return 'M4 8 L16 8 L11 40 L9 40 Z';
    const sc = 40 / V.H, hw = V.maxHW * sc;
    const left = V.prof.map(([y, w], i) => `${i ? 'L' : 'M'}${(22 - w * sc).toFixed(1)} ${(4 + y * sc).toFixed(1)}`).join(' ');
    const right = V.prof.slice().reverse().map(([y, w]) => `L${(22 + w * sc).toFixed(1)} ${(4 + y * sc).toFixed(1)}`).join(' ');
    return left + ' ' + right + ' Z';
  }

  G.Vase = { SHAPES, SHAPE_ORDER, MATS, MAT_ORDER, matCss, metrics, drawBack, drawFront, svgPath, FLOOR };
})(window);
