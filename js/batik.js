// Original batik composition drawn as four print separations (white = full ink):
//   blue  – the indigo ground with a lattice of four-petal flowers in overlapping rings
//   green – broad leaves with hooked tips, shaded across the blade
//   red   – side-view blooms with curling petals
//   gold  – canting outlines, stems and veins (they print as dotted titik lines)
// Each object paints every plate at once, so later objects cover earlier ones like wax resist.

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const g = (v) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${n},${n},${n})`; };

function makePlates(W, H) {
  const out = {};
  for (const k of ["blue", "green", "red", "gold"]) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    x.lineCap = "round"; x.lineJoin = "round";
    out[k] = { c, x };
  }
  return out;
}

// ── ground ──────────────────────────────────────────────────────────────────
function ground(P, W, H, cell, r) {
  const x = P.blue.x;
  const gr = x.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, g(0.46)); gr.addColorStop(0.6, g(0.6)); gr.addColorStop(1, g(0.78));
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  // overlapping rings, dotted: the lighter "resist" lines of the lattice
  x.save();
  x.lineWidth = cell * 0.06;
  x.strokeStyle = g(0.18);
  x.setLineDash([cell * 0.05, cell * 0.07]);
  const rows = (fn) => {
    for (let j = -1; j * cell * 0.87 < H + cell; j++)
      for (let i = -1; i * cell < W + cell; i++) fn(i * cell + (j % 2 ? cell / 2 : 0), j * cell * 0.87);
  };
  rows((cx, cy) => { x.beginPath(); x.arc(cx, cy, cell * 0.55, 0, Math.PI * 2); x.stroke(); });
  x.setLineDash([]);
  // a four-petal flower in every cell: pale petals, paper outline, dark eye
  rows((cx, cy) => {
    const rot = Math.PI / 4 + (r() - 0.5) * 0.12;
    for (let k = 0; k < 4; k++) {
      x.save(); x.translate(cx, cy); x.rotate(rot + (k * Math.PI) / 2);
      x.beginPath();
      x.moveTo(0, 0);
      x.bezierCurveTo(cell * 0.02, -cell * 0.2, cell * 0.36, -cell * 0.24, cell * 0.37, 0);
      x.bezierCurveTo(cell * 0.36, cell * 0.24, cell * 0.02, cell * 0.2, 0, 0);
      x.fillStyle = g(0.3); x.fill();
      x.lineWidth = cell * 0.045; x.strokeStyle = g(0.02); x.stroke();
      // vein down the petal
      x.beginPath(); x.moveTo(cell * 0.06, 0); x.lineTo(cell * 0.26, 0); x.lineWidth = cell * 0.03; x.strokeStyle = g(0.75); x.stroke();
      x.restore();
    }
    x.beginPath(); x.arc(cx, cy, cell * 0.075, 0, Math.PI * 2); x.fillStyle = g(1); x.fill();
    x.beginPath(); x.arc(cx + cell / 2, cy, cell * 0.04, 0, Math.PI * 2); x.fillStyle = g(0.02); x.fill();
  });
  x.restore();
}

// ── shapes ──────────────────────────────────────────────────────────────────
function leafPath(len, w, hook) {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(len * 0.18, -w * 1.05, len * 0.62, -w * 1.1, len * 0.92, -w * 0.25 - hook * len * 0.12);
  p.quadraticCurveTo(len * 1.0, -hook * len * 0.22, len * 1.02, -hook * len * 0.3); // hooked tip
  p.quadraticCurveTo(len * 0.95, -hook * len * 0.05, len * 0.86, w * 0.18);
  p.bezierCurveTo(len * 0.6, w * 0.95, len * 0.2, w * 0.9, 0, 0);
  return p;
}

function leaf(P, { x, y, len, w, rot, hook = 0.6, flip = 1, s }) {
  const path = leafPath(len, w, hook);
  for (const k of ["blue", "green", "red", "gold"]) {
    const c = P[k].x;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, flip);
    if (k === "green") {
      // shaded across the blade: lit along the upper edge, deep along the lower
      const gr = c.createLinearGradient(0, -w, 0, w);
      gr.addColorStop(0, g(0.5)); gr.addColorStop(0.45, g(0.78)); gr.addColorStop(1, g(1));
      c.fillStyle = gr; c.fill(path);
      c.save(); c.clip(path);
      // tip lighter, base deeper
      const lg = c.createLinearGradient(0, 0, len, 0);
      lg.addColorStop(0, "rgba(255,255,255,.25)"); lg.addColorStop(1, "rgba(0,0,0,.25)");
      c.fillStyle = lg; c.fillRect(-10, -w * 2, len + 20, w * 4);
      c.restore();
    } else if (k === "blue") {
      c.fillStyle = g(0.38); c.fill(path);         // indigo under the green: near-black leaves
    } else {
      c.fillStyle = g(0); c.fill(path);
    }
    // midrib and curved veins
    const mid = new Path2D();
    mid.moveTo(len * 0.02, 0);
    mid.quadraticCurveTo(len * 0.55, -w * 0.12, len * 0.97, -hook * len * 0.26);
    const veins = new Path2D();
    for (let i = 1; i <= 6; i++) {
      const t = i / 7.4, vx = len * t, vy = -w * 0.12 * Math.sin(t * Math.PI) - hook * len * 0.26 * t * t;
      veins.moveTo(vx, vy); veins.quadraticCurveTo(vx + len * 0.1, vy - w * 0.45, vx + len * 0.2, vy - w * 0.78 * Math.sin(t * Math.PI * 0.95));
      veins.moveTo(vx, vy); veins.quadraticCurveTo(vx + len * 0.1, vy + w * 0.4, vx + len * 0.19, vy + w * 0.72 * Math.sin(t * Math.PI * 0.95));
    }
    if (k === "gold") {
      c.save(); c.clip(path);
      c.lineWidth = s * 0.008; c.strokeStyle = g(1); c.stroke(mid);
      c.lineWidth = s * 0.0045; c.strokeStyle = g(0.85); c.stroke(veins);
      c.restore();
      c.lineWidth = s * 0.011; c.strokeStyle = g(1); c.stroke(path);
    } else if (k === "green") {
      c.save(); c.clip(path);
      c.lineWidth = s * 0.012; c.strokeStyle = g(0.15); c.stroke(mid);
      c.lineWidth = s * 0.007; c.strokeStyle = g(0.35); c.stroke(veins);
      c.restore();
      c.lineWidth = s * 0.014; c.strokeStyle = g(0.15); c.stroke(path);
    } else if (k === "blue") {
      c.lineWidth = s * 0.012; c.strokeStyle = g(0); c.stroke(path);
    }
    c.restore();
  }
}

function petalPath(len, w, curl) {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(len * 0.25, -w, len * 0.85, -w * 1.15, len, -w * 0.2 + curl * w);
  p.quadraticCurveTo(len * 1.08, curl * w * 1.4, len * 0.82, w * 0.55);   // curled lip
  p.bezierCurveTo(len * 0.6, w * 0.9, len * 0.2, w * 0.7, 0, 0);
  return p;
}

function bloom(P, { x, y, size, rot = 0, r, s, open = 1 }) {
  // a side-view bloom: a fan of curling petals over a cupped base, centre in gold
  const petals = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = -Math.PI * 0.95 + t * Math.PI * 0.9 * open + (r() - 0.5) * 0.18;
    petals.push({ a, len: size * (0.72 + 0.35 * Math.sin(t * Math.PI)) * (0.9 + r() * 0.2), w: size * (0.28 + r() * 0.1), curl: (r() - 0.3) * 0.8, back: i % 2 });
  }
  // back petals first, then the front cup
  petals.sort((p, q) => p.back - q.back || Math.abs(q.a + 1.55) - Math.abs(p.a + 1.55));
  const cup = [
    { a: Math.PI * 0.62, len: size * 0.55, w: size * 0.3, curl: 0.4 },
    { a: Math.PI * 0.38, len: size * 0.55, w: size * 0.3, curl: -0.3 },
    { a: Math.PI * 0.5, len: size * 0.62, w: size * 0.34, curl: 0.1 },
  ];
  const draw = (pt, front) => {
    const path = petalPath(pt.len, pt.w, pt.curl);
    for (const k of ["blue", "green", "red", "gold"]) {
      const c = P[k].x;
      c.save(); c.translate(x, y); c.rotate(rot + pt.a);
      if (k === "red") {
        const gr = c.createLinearGradient(0, 0, pt.len, 0);
        gr.addColorStop(0, g(1)); gr.addColorStop(0.55, g(front ? 0.82 : 0.95)); gr.addColorStop(1, g(front ? 0.5 : 0.7));
        c.fillStyle = gr; c.fill(path);
        // paper-white rim and a dotted inner outline, like the cloth
        c.lineWidth = s * 0.011; c.strokeStyle = g(0); c.stroke(path);
        c.save(); c.translate(pt.len * 0.08, 0); c.scale(0.8, 0.7);
        c.setLineDash([s * 0.004, s * 0.012]); c.lineWidth = s * 0.006; c.strokeStyle = g(0.3); c.stroke(path);
        c.restore();
        // shadow where the petal folds
        c.save(); c.clip(path);
        c.fillStyle = "rgba(255,255,255,.35)";
        c.beginPath(); c.ellipse(pt.len * 0.25, pt.w * 0.35, pt.len * 0.35, pt.w * 0.3, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (k === "blue") {
        c.fillStyle = g(front ? 0 : 0.08); c.fill(path);
      } else if (k === "gold") {
        c.fillStyle = g(front ? 0.08 : 0.18); c.fill(path);   // a touch of warmth in the red
      } else {
        c.fillStyle = g(0); c.fill(path);
      }
      c.restore();
    }
  };
  petals.forEach((p) => draw(p, false));
  cup.forEach((p) => draw(p, true));
  // stamen spray
  const gc = P.gold.x;
  gc.save(); gc.translate(x, y); gc.rotate(rot);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7, L = size * (0.5 + r() * 0.35);
    gc.beginPath(); gc.moveTo(0, 0); gc.quadraticCurveTo(Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.6 - size * 0.05, Math.cos(a) * L, Math.sin(a) * L);
    gc.lineWidth = s * 0.004; gc.strokeStyle = g(0.9); gc.stroke();
    gc.beginPath(); gc.arc(Math.cos(a) * L, Math.sin(a) * L, s * 0.009, 0, Math.PI * 2); gc.fillStyle = g(1); gc.fill();
  }
  gc.beginPath(); gc.ellipse(0, size * 0.04, size * 0.08, size * 0.06, 0, 0, Math.PI * 2); gc.fillStyle = g(0.9); gc.fill();
  gc.restore();
}

function stem(P, pts, s, thick = 1) {
  // double-lined batik stem: gold edges, green core, with small thorn spurs
  const path = new Path2D();
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 3) path.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]);
  const b = P.blue.x, gr = P.green.x, go = P.gold.x, re = P.red.x;
  b.lineWidth = s * 0.03 * thick; b.strokeStyle = g(0.3); b.stroke(path);
  re.lineWidth = s * 0.03 * thick; re.strokeStyle = g(0); re.stroke(path);
  go.lineWidth = s * 0.026 * thick; go.strokeStyle = g(1); go.stroke(path);
  go.lineWidth = s * 0.012 * thick; go.strokeStyle = g(0.25); go.stroke(path);
  gr.lineWidth = s * 0.026 * thick; gr.strokeStyle = g(0); gr.stroke(path);
  gr.lineWidth = s * 0.012 * thick; gr.strokeStyle = g(0.85); gr.stroke(path);
}

// ── the composition ─────────────────────────────────────────────────────────
/**
 * @param {number} W canvas width (px)
 * @param {number} H canvas height (px)
 * @param {{cx:number, cy:number, s:number}} at  anchor and scale of the motif cluster
 */
export function drawBatik(W, H, at) {
  const P = makePlates(W, H);
  const r = rng(11);
  ground(P, W, H, Math.max(64, at.s * 0.2), r);
  const { cx, cy, s } = at;
  const X = (u) => cx + u * s, Y = (v) => cy + v * s;

  // main vine sweeping from lower left up through the cluster
  stem(P, [[X(-0.95), Y(0.62)], [X(-0.55), Y(0.4)], [X(-0.3), Y(0.42)], [X(-0.05), Y(0.12)], [X(0.12), Y(-0.1)], [X(0.12), Y(-0.28)], [X(0.2), Y(-0.38)]], s, 1);
  stem(P, [[X(-0.05), Y(0.12)], [X(0.15), Y(0.2)], [X(0.35), Y(0.3)], [X(0.5), Y(0.36)]], s, 0.8);
  stem(P, [[X(0.12), Y(-0.1)], [X(-0.05), Y(-0.3)], [X(-0.25), Y(-0.38)], [X(-0.34), Y(-0.33)]], s, 0.7);

  // leaves behind the blooms
  leaf(P, { x: X(-0.45), y: Y(0.42), len: s * 0.55, w: s * 0.13, rot: -2.65, hook: 0.7, flip: -1, s });
  leaf(P, { x: X(-0.12), y: Y(0.2), len: s * 0.6, w: s * 0.15, rot: -0.55, hook: 0.6, flip: 1, s });
  leaf(P, { x: X(0.06), y: Y(0.0), len: s * 0.5, w: s * 0.12, rot: 2.35, hook: 0.7, flip: 1, s });
  leaf(P, { x: X(0.2), y: Y(0.24), len: s * 0.48, w: s * 0.12, rot: 0.55, hook: 0.5, flip: -1, s });
  leaf(P, { x: X(-0.55), y: Y(0.5), len: s * 0.42, w: s * 0.1, rot: 1.2, hook: 0.6, flip: 1, s });
  leaf(P, { x: X(0.45), y: Y(0.35), len: s * 0.4, w: s * 0.1, rot: -0.9, hook: 0.6, flip: 1, s });

  // blooms
  bloom(P, { x: X(0.22), y: Y(-0.4), size: s * 0.27, rot: 0.25, r, s });
  bloom(P, { x: X(-0.36), y: Y(-0.32), size: s * 0.17, rot: -0.7, r, s, open: 0.8 });
  bloom(P, { x: X(0.55), y: Y(0.4), size: s * 0.3, rot: 0.9, r, s });

  // a foreground leaf crossing the big bloom's stem, for depth
  leaf(P, { x: X(-0.02), y: Y(0.5), len: s * 0.5, w: s * 0.13, rot: -1.25, hook: 0.6, flip: -1, s });

  return { blue: P.blue.c, green: P.green.c, red: P.red.c, gold: P.gold.c };
}
