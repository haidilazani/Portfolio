// The footer's moving landscape, drawn each frame as two plates for the halftone press:
//   ink  – a wooded mountain over a far range, a kampung on stilts, coconut palms, the river and a sampan
//   sun  – the low sun, its slow rings and its broken reflection on the water
// Everything is seeded so the scene is the same on every visit; only time moves it.

const g = (v) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${n},${n},${n})`; };
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const wave = (u, seed) => 0.55 * Math.sin(u * 5.1 + seed) + 0.3 * Math.sin(u * 11.7 + seed * 2.3) + 0.15 * Math.sin(u * 23.3 + seed * 0.7);

export function createScene(W, H) {
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.lineCap = "round"; x.lineJoin = "round"; return { c, x }; };
  const ink = mk(), sun = mk();
  const r = rng(7);
  const U = Math.min(W / 1000, H / 380); // unit for sizes
  const horizon = H * 0.72;
  const peakX = W * 0.46, peakY = H * 0.08, footL = W * 0.06, footR = W * 0.9;
  const sunX = W * 0.76, sunY = H * 0.3, sunR = H * 0.1;

  // mountain silhouette: two flanks with a little noise
  const flank = (x) => {
    const t = x < peakX ? (x - footL) / (peakX - footL) : (footR - x) / (footR - peakX);
    const base = Math.pow(Math.max(0, t), 0.85);
    return horizon - (horizon - peakY) * base + wave(x / W, 2.1) * H * 0.012 * Math.sin(Math.max(0, t) * Math.PI);
  };
  // tree canopies on the flanks, bigger toward the foot
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const x = footL + r() * (footR - footL);
    const top = flank(x);
    const y = top + r() * (horizon - top);
    const depth = (y - peakY) / (horizon - peakY);
    if (depth < 0.22) continue;
    trees.push({ x, y, rad: U * (3 + depth * 7) * (0.7 + r() * 0.6), tone: r() });
  }
  trees.sort((a, b) => a.y - b.y);
  const houses = [];
  for (let i = 0; i < 9; i++) houses.push({ x: W * (0.54 + i * 0.05 + r() * 0.02), w: U * (34 + r() * 20), h: U * (26 + r() * 12), d: r() });
  for (let i = 0; i < 4; i++) houses.push({ x: W * (0.1 + i * 0.07 + r() * 0.02), w: U * (30 + r() * 16), h: U * (24 + r() * 10), d: r() });
  const palms = [
    { x: W * 0.03, h: H * 0.5, lean: 0.12 }, { x: W * 0.085, h: H * 0.38, lean: -0.08 }, { x: W * 0.36, h: H * 0.3, lean: 0.06 },
    { x: W * 0.93, h: H * 0.56, lean: -0.14 }, { x: W * 0.975, h: H * 0.42, lean: 0.1 }, { x: W * 0.5, h: H * 0.26, lean: -0.05 },
  ].map((p) => ({ ...p, ph: r() * 6 }));
  const clouds = Array.from({ length: 5 }, () => ({ x: r() * W, y: H * (0.05 + r() * 0.2), w: W * (0.06 + r() * 0.08), v: (3 + r() * 6) * U }));

  function house(h, base) {
    const c = ink.x, top = base - h.h;
    c.strokeStyle = g(0.9); c.lineWidth = Math.max(1.2, U * 2.2);
    for (let k = 0; k <= 3; k++) { const sx = h.x + (h.w * k) / 3; c.beginPath(); c.moveTo(sx, base); c.lineTo(sx, top + h.h * 0.55); c.stroke(); }
    c.fillStyle = g(0.4 + h.d * 0.25); c.fillRect(h.x - 2, top + h.h * 0.15, h.w + 4, h.h * 0.42);
    c.fillStyle = g(0); c.fillRect(h.x + h.w * 0.18, top + h.h * 0.24, h.w * 0.2, h.h * 0.2);
    c.fillRect(h.x + h.w * 0.6, top + h.h * 0.24, h.w * 0.2, h.h * 0.2);
    c.fillStyle = g(0.95);
    c.beginPath(); c.moveTo(h.x - h.w * 0.16, top + h.h * 0.2); c.lineTo(h.x + h.w / 2, top - h.h * 0.42); c.lineTo(h.x + h.w * 1.16, top + h.h * 0.2); c.closePath(); c.fill();
    c.strokeStyle = g(0.95); c.lineWidth = Math.max(1.2, U * 1.8);
    c.beginPath(); c.moveTo(h.x + h.w * 0.36, top - h.h * 0.6); c.lineTo(h.x + h.w * 0.6, top - h.h * 0.28); c.moveTo(h.x + h.w * 0.64, top - h.h * 0.6); c.lineTo(h.x + h.w * 0.4, top - h.h * 0.28); c.stroke();
  }

  function palm(p, base, t) {
    const c = ink.x;
    const sway = Math.sin(t * 0.8 + p.ph) * 0.035 + p.lean;
    const topX = p.x + sway * p.h, topY = base - p.h;
    c.strokeStyle = g(0.95); c.lineWidth = Math.max(2, U * 5);
    c.beginPath(); c.moveTo(p.x, base); c.quadraticCurveTo(p.x + sway * p.h * 0.15, base - p.h * 0.6, topX, topY); c.stroke();
    // trunk rings, left in paper
    c.strokeStyle = g(0.4); c.lineWidth = Math.max(1, U * 1.2);
    for (let k = 1; k < 10; k++) { const tt = k / 10; const x = p.x + (topX - p.x) * tt * tt, y = base - p.h * tt; c.beginPath(); c.moveTo(x - U * 3, y); c.lineTo(x + U * 3, y); c.stroke(); }
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i - 4.5) * 0.36 + Math.sin(t * 1.2 + p.ph + i) * 0.05;
      const L = p.h * (0.38 + (i % 3) * 0.06);
      const ex = topX + Math.cos(a) * L, ey = topY + Math.sin(a) * L * 0.45 + L * 0.48;
      const mx = topX + Math.cos(a) * L * 0.55, my = topY + Math.sin(a) * L * 0.75 - L * 0.12;
      c.strokeStyle = g(1); c.lineWidth = Math.max(1.5, U * 3.5);
      c.beginPath(); c.moveTo(topX, topY); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
      c.lineWidth = Math.max(1, U * 1.6);
      for (let k = 1; k < 9; k++) {
        const tt = k / 9, it = 1 - tt;
        const lx = it * it * topX + 2 * it * tt * mx + tt * tt * ex, ly = it * it * topY + 2 * it * tt * my + tt * tt * ey;
        const len = L * 0.16 * Math.sin(tt * Math.PI * 0.9 + 0.2);
        c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx - len * 0.5, ly + len); c.moveTo(lx, ly); c.lineTo(lx + len * 0.5, ly + len); c.stroke();
      }
    }
    c.fillStyle = g(1); c.beginPath(); c.arc(topX, topY + U * 4, U * 5, 0, Math.PI * 2); c.fill();
  }

  // the still layers: far range and the wooded mountain, on a transparent canvas
  const still = document.createElement("canvas"); still.width = W; still.height = H;
  const m = new Path2D();
  m.moveTo(footL, horizon);
  for (let x = footL; x <= footR; x += 3) m.lineTo(x, flank(x));
  m.lineTo(footR, horizon); m.closePath();
  {
    const c = still.getContext("2d"); c.lineCap = "round";
    c.beginPath(); c.moveTo(0, horizon);
    for (let x = 0; x <= W; x += 4) c.lineTo(x, horizon - H * 0.24 + wave(x / W, 4.2) * H * 0.07);
    c.lineTo(W, horizon); c.closePath(); c.fillStyle = g(0.3); c.fill();
    const mg = c.createLinearGradient(footL, 0, footR, 0);
    mg.addColorStop(0, g(0.55)); mg.addColorStop(0.46, g(0.62)); mg.addColorStop(0.5, g(0.85)); mg.addColorStop(1, g(0.95));
    c.fillStyle = mg; c.fill(m);
    c.save(); c.clip(m);
    c.strokeStyle = g(0.15); c.lineWidth = Math.max(1, U * 1.4);
    for (let i = 0; i < 26; i++) {
      const sx = peakX + (i - 13) * U * 7;
      c.beginPath(); c.moveTo(sx, peakY + U * 6); c.quadraticCurveTo(sx + (i - 13) * U * 3, peakY + H * 0.12, sx + (i - 13) * U * 6, peakY + H * 0.2); c.stroke();
    }
    for (const tr of trees) {
      const lit = tr.x < peakX ? 0.45 : 0.75;
      c.fillStyle = g(lit + tr.tone * 0.2); c.beginPath(); c.arc(tr.x, tr.y, tr.rad, 0, Math.PI * 2); c.fill();
      c.fillStyle = g(lit - 0.3); c.beginPath(); c.arc(tr.x - tr.rad * 0.3, tr.y - tr.rad * 0.3, tr.rad * 0.45, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  function draw(t) {
    const c = ink.x, s = sun.x;
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    s.fillStyle = "#000"; s.fillRect(0, 0, W, H);

    // sky: a faint wash toward the horizon
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, g(0)); sky.addColorStop(1, g(0.14));
    c.fillStyle = sky; c.fillRect(0, 0, W, horizon);

    // sun with slow rings
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.5);
    for (let k = 4; k >= 1; k--) {
      s.beginPath(); s.arc(sunX, sunY, sunR * (1 + k * 0.38 + pulse * 0.08 * k), 0, Math.PI * 2);
      s.fillStyle = g(0.06 * (5 - k)); s.fill();
    }
    const sg = s.createRadialGradient(sunX - sunR * 0.35, sunY - sunR * 0.35, sunR * 0.1, sunX, sunY, sunR);
    sg.addColorStop(0, g(0.6)); sg.addColorStop(1, g(1));
    s.fillStyle = sg; s.beginPath(); s.arc(sunX, sunY, sunR, 0, Math.PI * 2); s.fill();
    c.fillStyle = g(0); c.beginPath(); c.arc(sunX, sunY, sunR * 1.05, 0, Math.PI * 2); c.fill(); // clear sky under the sun

    for (const cl of clouds) {
      const x = ((cl.x + t * cl.v) % (W + cl.w * 2)) - cl.w;
      for (const [dx, dy, k] of [[0, 0, 1], [cl.w * 0.35, -cl.w * 0.07, 0.5], [-cl.w * 0.3, cl.w * 0.02, 0.55]]) {
        c.fillStyle = g(0.2); c.beginPath(); c.ellipse(x + dx, cl.y + dy, cl.w * k, cl.w * 0.1 * (1 + k * 0.3), 0, 0, Math.PI * 2); c.fill();
        s.fillStyle = g(0); s.beginPath(); s.ellipse(x + dx, cl.y + dy, cl.w * k, cl.w * 0.1 * (1 + k * 0.3), 0, 0, Math.PI * 2); s.fill();
      }
    }

    // far range and the wooded mountain don't move: drawn once, stamped each frame
    c.drawImage(still, 0, 0);
    // hide the sun behind the hills
    s.save(); s.fillStyle = g(0); s.fill(m); s.restore();

    // bank, kampung and palms
    c.fillStyle = g(0.92); c.fillRect(0, horizon - U * 2, W, H * 0.035);
    for (const h of houses) house(h, horizon + U * 2);
    for (const p of palms) palm(p, horizon + H * 0.02, t);

    // the river: moving bands, the sun broken into streaks
    const top = horizon + H * 0.03;
    for (let y = top; y < H; y += 3) {
      const depth = (y - top) / (H - top);
      for (let x = 0; x < W; x += 6) {
        const w = Math.sin(x * 0.03 / U + t * 1.5 + y * 0.22) + Math.sin(x * 0.01 / U - t * 0.8 + y * 0.06);
        c.fillStyle = g(0.32 + depth * 0.5 + w * 0.13); c.fillRect(x, y, 6, 3);
        const near = Math.abs(x - sunX) / (sunR * (1.1 + depth * 1.8));
        if (near < 1 && w > -0.3) { s.fillStyle = g((1 - near) * (0.6 + w * 0.2) * (1 - depth * 0.4)); s.fillRect(x, y, 6, 2); }
      }
    }
    // reflection of the far bank
    c.fillStyle = g(0.9); c.fillRect(0, top, W, U * 3);

    // a sampan riding the swell
    const bx = W * 0.28 + Math.sin(t * 0.12) * W * 0.05, by = horizon + H * 0.15 + Math.sin(t * 1.3) * U * 3;
    c.save(); c.translate(bx, by); c.rotate(Math.sin(t * 1.3 + 1) * 0.03);
    c.fillStyle = g(1);
    c.beginPath(); c.moveTo(-U * 52, -U * 6); c.quadraticCurveTo(0, U * 14, U * 52, -U * 9); c.lineTo(U * 38, U * 3); c.quadraticCurveTo(0, U * 8, -U * 38, U * 2); c.closePath(); c.fill();
    c.fillRect(-U * 4, -U * 30, U * 3, U * 26);
    c.beginPath(); c.arc(-U * 2.5, -U * 34, U * 5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-U * 12, -U * 30); c.lineTo(U * 8, -U * 30); c.lineTo(-U * 2, -U * 40); c.closePath(); c.fill(); // terendak hat
    c.restore();
  }

  return { ink: ink.c, sun: sun.c, draw };
}
