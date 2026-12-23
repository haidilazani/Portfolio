// The footer's sky: three banks of cumulus drifting past each other, drawn as two plates for the halftone press:
//   ink  – the sky and the shaded sides of the clouds (the lit sides stay bare paper)
//   sun  – a low warm glow behind the banks and a blush in the deepest shadows
// Each bank is painted once (seeded, so it is the same on every visit) and wraps sideways; only time moves it.

const g = (v) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${n},${n},${n})`; };
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// value noise that repeats every W pixels across, so a bank has no seam; `billow` folds it into rounded lumps.
// Centred on zero.
function noise(W, H, cells, octaves, r, billow = false) {
  const out = new Float32Array(W * H);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const nx = cells << o, size = W / nx, ny = Math.ceil(H / size) + 2;
    const lat = Float32Array.from({ length: nx * ny }, r);
    for (let y = 0; y < H; y++) {
      const gy = y / size, j = gy | 0;
      let fy = gy - j; fy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < W; x++) {
        const gx = x / size, i = (gx | 0) % nx, i1 = (i + 1) % nx;
        let fx = gx - (gx | 0); fx = fx * fx * (3 - 2 * fx);
        const a = lat[j * nx + i], b = lat[j * nx + i1], c = lat[(j + 1) * nx + i], d = lat[(j + 1) * nx + i1];
        const v = a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
        out[y * W + x] += amp * (billow ? Math.abs(v - 0.5) * 2 : v);
      }
    }
    total += amp; amp *= 0.55;
  }
  let mean = 0;
  for (let i = 0; i < out.length; i++) mean += out[i] /= total;
  mean /= out.length;
  for (let i = 0; i < out.length; i++) out[i] -= mean;
  return out;
}

// One bank of clouds along a ridge line. Each cloud is a clump of round billows shaded as a single mass:
// bright on the crown facing the light (upper left), heavier toward its base, lumpy all over.
// top, swell and radius are fractions of H; shade is how dark the shadows get.
function bank(W, H, r, { top, swell, radius, shade, towers = [] }) {
  const R = H * radius;
  const cells = (size) => Math.max(3, Math.round(W / size));
  const lumps = noise(W, H, cells(R * 0.8), 4, r, true), mottle = noise(W, H, cells(H * 0.2), 3, r);
  const tone = new Float32Array(W * H), cover = new Float32Array(W * H); // tone is premultiplied by cover
  const p1 = r() * 6.28, p2 = r() * 6.28;
  const ridge = (x) => { const u = (x / W) * Math.PI * 2; return H * (top + swell * (0.6 * Math.sin(u * 2 + p1) + 0.4 * Math.sin(u * 5 + p2))); };

  // the solid body under the clouds
  for (let x = 0; x < W; x++) {
    const y0 = ridge(x);
    for (let y = Math.max(0, Math.floor(y0)); y < H; y++) {
      const a = smooth(y0 + R * 0.3, y0 + R * 1.2, y), i = y * W + x;
      cover[i] = a; tone[i] = a * shade * 0.35;
    }
  }

  const clouds = [];
  const cloud = (x, y, rad) => {
    const puffs = [{ x, y, r: rad }];
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI * (k / 5 * 0.9 + 0.05 + (r() - 0.5) * 0.12), pr = rad * (0.32 + r() * 0.28 + 0.14 * Math.sin((k / 5) * Math.PI));
      puffs.push({ x: x + Math.cos(a) * rad * 0.95, y: y + Math.sin(a) * rad * 0.7, r: pr });
    }
    clouds.push({ y, rad, puffs });
  };
  for (let x = 0; x < W; x += R * (1.5 + r())) { const rad = R * (0.7 + r() * 0.6); cloud(x, ridge(x) + rad * 0.5, rad); }
  for (let i = 0; i < (W / R) * 0.55; i++) { const x = r() * W; cloud(x, ridge(x) + R * (1.3 + r() * 1.6), R * (0.6 + r() * 0.5)); }
  for (const tw of towers) {
    let x = tw.x * W, y = ridge(x), rad = R * 1.15;
    while (y > H * tw.top) { cloud(x, y, rad); x += (r() - 0.5) * rad; y -= rad * 0.62; rad *= 0.8; }
  }
  clouds.sort((a, b) => a.y - b.y); // lower clouds are nearer

  const soft = Math.max(1.5, H * 0.008), pad = Math.ceil(R * 0.6);
  for (const cl of clouds) {
    const x0 = Math.floor(Math.min(...cl.puffs.map((p) => p.x - p.r))) - pad, x1 = Math.ceil(Math.max(...cl.puffs.map((p) => p.x + p.r))) + pad;
    const y0 = Math.max(0, Math.floor(Math.min(...cl.puffs.map((p) => p.y - p.r))) - pad), y1 = Math.min(H, Math.ceil(cl.y + cl.rad * 1.3));
    const bw = x1 - x0, bh = y1 - y0;
    if (bw <= 0 || bh <= 0) continue;
    const wrap = (x) => ((x % W) + W) % W;

    // signed distance to the clump, roughened by the lumps
    const sd = new Float32Array(bw * bh).fill(1e4);
    for (const p of cl.puffs) {
      const reach = p.r + pad;
      for (let y = Math.max(y0, Math.floor(p.y - reach)); y < Math.min(y1, p.y + reach); y++)
        for (let x = Math.max(x0, Math.floor(p.x - reach)); x < Math.min(x1, p.x + reach); x++) {
          const i = (y - y0) * bw + (x - x0), d = Math.hypot(x - p.x, y - p.y) - p.r;
          if (d < sd[i]) sd[i] = d;
        }
    }
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sd[(y - y0) * bw + (x - x0)] -= lumps[y * W + wrap(x)] * R * 0.75;

    const far = cl.rad * 0.55, fx = Math.round(-0.45 * far), fy = Math.round(-0.89 * far);
    const near = Math.max(2, Math.round(R * 0.1));
    for (let ly = 0; ly < bh; ly++) for (let lx = 0; lx < bw; lx++) {
      const d = sd[ly * bw + lx];
      if (d > soft) continue;
      const y = y0 + ly, xx = wrap(x0 + lx), i = y * W + xx;
      const a = smooth(soft, -soft, d) * (1 - 0.9 * smooth(cl.y, cl.y + cl.rad * 1.25, y)); // the base melts away
      if (a <= 0) continue;
      const qx = lx + fx, qy = ly + fy;
      const toward = qx >= 0 && qy >= 0 && qx < bw ? sd[qy * bw + qx] : far;
      const buried = smooth(far * 0.25, -far * 0.8, toward);              // how much cloud lies between here and the light
      const belly = smooth(cl.y - cl.rad * 0.5, cl.y + cl.rad * 0.8, y);  // heavier toward the base
      const emboss = lumps[i] - lumps[Math.max(0, y - near * 2) * W + wrap(xx - near)];
      const t = shade * clamp(0.05 + buried * 0.55 + belly * 0.7 - emboss * 0.9);
      tone[i] = t * a + tone[i] * (1 - a);
      cover[i] = a + cover[i] * (1 - a);
    }
  }

  const plate = (value) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d"), img = x.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const v = cover[i] ? clamp(value(tone[i] / cover[i] + mottle[i] * 0.25)) * 255 : 0;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = cover[i] * 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  };
  return { ink: plate((v) => v), sun: plate((v) => (v - 0.62) * 0.6) };
}

export function createScene(W, H) {
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return { c, x: c.getContext("2d") }; };
  const ink = mk(), sun = mk();
  const r = rng(11);
  const unit = H / 276;
  const banks = [ // far to near, the near ones drifting faster
    { speed: 2.5, ...bank(W, H, r, { top: 0.38, swell: 0.07, radius: 0.12, shade: 0.62 }) },
    { speed: 5, ...bank(W, H, r, { top: 0.6, swell: 0.07, radius: 0.21, shade: 0.9, towers: [{ x: 0.73, top: 0.3 }, { x: 0.17, top: 0.4 }] }) },
    { speed: 9, ...bank(W, H, r, { top: 0.84, swell: 0.05, radius: 0.25, shade: 1 }) },
  ];
  const gx = W * 0.69, gy = H * 0.42, gr = H * 0.62; // where the sun sits, behind the tallest cloud

  const glow = (x, v, a) => {
    const rg = x.createRadialGradient(gx, gy, 0, gx, gy, gr);
    const n = Math.round(v * 255);
    rg.addColorStop(0, `rgba(${n},${n},${n},${a})`);
    rg.addColorStop(1, `rgba(${n},${n},${n},0)`);
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
  };

  function draw(t) {
    const c = ink.x, s = sun.x;
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, g(0.55)); sky.addColorStop(0.4, g(0.82)); sky.addColorStop(1, g(0.9));
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    s.fillStyle = "#000"; s.fillRect(0, 0, W, H);
    glow(c, 0, 0.7); // thin the indigo where the light is
    glow(s, 0.68, 1);

    for (const b of banks) {
      const off = (t * b.speed * unit) % W;
      for (const x of [-off, W - off]) { c.drawImage(b.ink, x, 0); s.drawImage(b.sun, x, 0); }
    }
  }

  return { ink: ink.c, sun: sun.c, draw };
}
