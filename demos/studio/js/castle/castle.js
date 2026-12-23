// The castle: owns the one pixel-art canvas behind the whole app. A night (or dawn, or noon) over
// a lake, drawn at a fixed 216 rows and scaled up with no smoothing, so every pixel is a real
// pixel of art. Pages talk to it through a small API (owls, fireworks, sparkles, focus, travel
// through the day) and never touch the canvas themselves.
//
//   back layer   sky + lake, dithered gradient, rebuilt only when the palette changes
//   sky extras   stars, aurora, sun, moon (real phase), clouds, drawn every frame
//   land layer   mountains, forest, cliff, castle, bridge, reflections, rebuilt with the palette
//   lights       windows, hut, chimney smoke, water glints, owls, rain, fireworks
//   owlery       an alternate interior (stone tower, arched windows) the Owlery page dives into
import { skyAt } from './astro.js';
import { tinyOwl } from './owl-sprites.js';
import { bus, clamp, reducedMotion } from '../lib.js';

export const H = 216;
const HORIZON = Math.round(H * 0.68);
const TAN = 0.5095;

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (t) => t * t * (3 - 2 * t);
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
const rnd = (seed) => {
  // small deterministic PRNG so the castle is the same castle every load
  let s = seed >>> 0;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9), (((s ^ (s >>> 13)) >>> 0) % 100000) / 100000);
};

// ------------------------------------------------------------------ palettes
const RAW = {
  night: { top: '#060a22', mid: '#121a4a', bot: '#2e4a88', mtnFar: '#1b2860', mtnNear: '#121b45', forest: '#0a1426', forestHi: '#142a40', stone: '#2c3260', stoneHi: '#5060a0', stoneLo: '#1c2048', roof: '#181c3e', roofHi: '#323a78', cliff: '#1f2348', cliffHi: '#37407a', lakeTop: '#2a4a88', lakeBot: '#080e2c', cloud: '#27316a', cloudHi: '#4e63a8', cloudLo: '#161d48', wall: '#2a2c4c', wallLo: '#1c1e38', wallHi: '#3c3f68' },
  dusk: { top: '#2c2570', mid: '#b2487a', bot: '#ffae6a', mtnFar: '#7a4a96', mtnNear: '#4a3472', forest: '#241c44', forestHi: '#42306a', stone: '#6a4a7c', stoneHi: '#e89078', stoneLo: '#3c2c5a', roof: '#3a2a5e', roofHi: '#9a5a86', cliff: '#503a6a', cliffHi: '#a8648a', lakeTop: '#f09a78', lakeBot: '#38307a', cloud: '#d06088', cloudHi: '#ffb078', cloudLo: '#6a3a8a', wall: '#4a3a58', wallLo: '#2e2440', wallHi: '#7a5a78' },
  day: { top: '#4a8cd8', mid: '#7cb8ec', bot: '#cfe8f6', mtnFar: '#8aa8d0', mtnNear: '#6a9c98', forest: '#2e6a44', forestHi: '#4a8c5a', stone: '#a8a6b8', stoneHi: '#dcdae6', stoneLo: '#7c7a90', roof: '#4a5a8c', roofHi: '#7488bc', cliff: '#8a7e78', cliffHi: '#b4a89c', lakeTop: '#8cc8e8', lakeBot: '#2c6a9c', cloud: '#f4f6fa', cloudHi: '#ffffff', cloudLo: '#b8c8dc', wall: '#6a6a82', wallLo: '#4c4c64', wallHi: '#8c8ca4' },
};
const PAL = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, h]) => [n, hex(h)]))]));
const KEYS = Object.keys(PAL.night);
const WINDOW = { lit: [255, 205, 108], hot: [255, 240, 186], dark: [14, 16, 38] };
const WOOD = [74, 52, 38];
const WOOD_HI = [112, 78, 54];
const HAY = [150, 124, 66];
const HAY_LO = [100, 82, 44];

/** Colours for this moment: night ↔ day by the sun, a dusk blend at the horizon, greyed by weather. */
function paletteFor(sky, weather) {
  const d = sky.day;
  const tw = Math.exp(-Math.pow(sky.sunAlt / 8, 2)) * (1 - 0.35 * weather.cloud);
  const grey = clamp(weather.cloud * 0.42 + weather.rain * 0.3, 0, 0.6);
  const pal = {};
  for (const k of KEYS) {
    let c = mix(PAL.night[k], PAL.day[k], d);
    c = mix(c, PAL.dusk[k], tw * 0.85);
    if (/^(top|mid|bot|lakeTop|mtn|cloud)/.test(k)) {
      const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
      c = mix(c, [l * 0.92, l * 0.96, l * 1.02], grey);
    }
    pal[k] = c;
  }
  pal.day = d;
  pal.night = 1 - smooth(0.2, 0.7, d);
  pal.twilight = tw;
  return pal;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Fill a region of ImageData with a vertical gradient through `stops`, dithered into `levels` bands. */
function gradient(img, w, y0, y1, stops, levels = 12) {
  const px = img.data;
  const ramp = Array.from({ length: levels }, (_, i) => {
    const t = i / (levels - 1);
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k];
    const [t1, c1] = stops[k + 1];
    return mix(c0, c1, clamp((t - t0) / (t1 - t0), 0, 1));
  });
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0 - 1)) * (levels - 1);
    const base = Math.floor(t);
    const frac = t - base;
    for (let x = 0; x < w; x++) {
      const thr = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      const c = ramp[Math.min(levels - 1, base + (frac > thr ? 1 : 0))];
      const i = (y * w + x) * 4;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      px[i + 3] = 255;
    }
  }
}

// ------------------------------------------------------------------ geometry
/** All the fixed shapes of the castle scene as colour-keyed rectangles, built once per width. */
function buildScene(W) {
  const R = []; // [colourKey, x, y, w, h]
  const wins = []; // windows: { x, y, w, h, tower, k }
  const rect = (c, x, y, w, h) => w > 0 && h > 0 && R.push([c, Math.round(x), Math.round(y), Math.round(w), Math.round(h)]);
  const r = rnd(7);
  const cx = clamp(Math.round(W * 0.66), 120, W - 96);
  const y0 = Math.round(H * 0.47); // top of the cliff, base of the castle

  // far mountains, two-pixel columns
  for (let x = 0; x < W; x += 2) {
    const m = 30 + 17 * Math.sin(x * 0.012 + 1) + 10 * Math.sin(x * 0.029 + 2) + 5 * Math.sin(x * 0.083);
    const top = HORIZON - Math.round(m / 2) * 2;
    rect('mtnFar', x, top, 2, HORIZON - top);
  }
  for (let x = 0; x < W; x += 2) {
    const m = 14 + 9 * Math.sin(x * 0.02 + 4) + 6 * Math.sin(x * 0.051 + 1);
    const top = HORIZON - Math.round(m / 2) * 2;
    rect('mtnNear', x, top, 2, HORIZON - top);
  }

  // the cliff
  const topL = cx - 54;
  const topR = cx + 60;
  for (let y = y0; y < HORIZON; y++) {
    const k = (y - y0) / (HORIZON - y0);
    const jl = Math.round(Math.sin(y * 0.7) * 2 + (r() - 0.5) * 2);
    const jr = Math.round(Math.sin(y * 0.55 + 2) * 2 + (r() - 0.5) * 2);
    const l = topL - k * 12 + jl;
    const rr = topR + k * 16 + jr;
    rect('cliff', l, y, rr - l, 1);
    rect('cliffHi', l, y, 2 + (y % 5 === 0 ? 2 : 0), 1);
    if (y % 6 === 0) rect('stoneLo', l + 6 + ((y * 7) % 40), y, 3, 1);
    if (y % 9 === 0) rect('cliffHi', l + 14 + ((y * 5) % 70), y, 2, 1);
  }

  // castle pieces, back to front
  const parts = [
    { dx: -86, w: 30, up: 18, roof: 0, tower: 'wing' },
    { dx: -44, w: 96, up: 24, roof: 0, tower: 'hall' },
    { dx: -46, w: 9, up: 40, roof: 13, tower: 'turret' },
    { dx: 36, w: 9, up: 36, roof: 13, tower: 'turret' },
    { dx: 64, w: 11, up: 30, roof: 14, tower: 'turret' },
    { dx: -62, w: 15, up: 44, roof: 19, tower: 'tower' },
    { dx: 14, w: 16, up: 50, roof: 21, tower: 'tower' },
    { dx: -10, w: 13, up: 62, roof: 26, tower: 'astro' },
  ];
  for (const p of parts) {
    const x = cx + p.dx;
    const top = y0 - p.up;
    const bottom = y0 + 4;
    rect('stone', x, top, p.w, bottom - top);
    rect('stoneHi', x, top, 1, bottom - top);
    rect('stoneLo', x + p.w - 2, top, 2, bottom - top);
    for (let y = top + 3; y < bottom - 1; y += 4) {
      for (let bx = x + 1 + ((y >> 2) % 2) * 2; bx < x + p.w - 2; bx += 5) rect('stoneLo', bx, y, 3, 1);
    }
    // battlements
    for (let bx = x; bx < x + p.w; bx += 4) rect('stone', bx, top - 2, Math.min(2, x + p.w - bx), 2);
    rect('stoneLo', x, top, p.w, 1);
    // roof: a cone with an eave
    if (p.roof) {
      const rw = p.w + 4;
      for (let i = 0; i < p.roof; i++) {
        const w = Math.max(2, Math.round(rw * (1 - i / p.roof)));
        const rx = x + p.w / 2 - w / 2;
        rect('roof', rx, top - 2 - i, w, 1);
        if (w > 4) rect('roofHi', rx, top - 2 - i, 1, 1);
      }
      rect('stone', x + p.w / 2 - 0.5, top - 2 - p.roof - 4, 1, 5);
      rect('stoneHi', x + p.w / 2 + 0.5, top - 2 - p.roof - 4, 3, 2);
    }
    // windows
    const wide = p.w > 20;
    if (wide) {
      for (let wx = x + 5, i = 0; wx < x + p.w - 6; wx += 9, i++) wins.push({ x: wx, y: top + 8, w: 3, h: 5, tower: p.tower, k: i + wx });
      for (let wx = x + 9, i = 0; wx < x + p.w - 6; wx += 14, i++) wins.push({ x: wx, y: top + 17, w: 2, h: 3, tower: p.tower, k: i * 3 + wx });
    } else {
      const n = p.tower === 'astro' ? 5 : Math.max(1, Math.floor((p.up - 8) / 11));
      for (let i = 0; i < n; i++) wins.push({ x: x + Math.floor(p.w / 2) - 1, y: top + 6 + i * 10 + (p.tower === 'astro' ? 1 : 0), w: 2, h: 4, tower: p.tower, k: i + p.dx, idx: i });
    }
  }

  // the viaduct to the forest
  const bx0 = Math.round(W * 0.27);
  const bx1 = cx - 56;
  const deck = HORIZON - 24;
  rect('stone', bx0, deck, bx1 - bx0, 3);
  rect('stoneHi', bx0, deck, bx1 - bx0, 1);
  rect('stoneLo', bx0, deck - 2, bx1 - bx0, 2);
  for (let x = bx0; x < bx1; x += 4) rect('stone', x, deck - 4, 2, 2);
  for (let x = bx0 + 2; x < bx1; x += 18) {
    rect('stone', x, deck + 3, 4, HORIZON - deck - 3);
    rect('stoneHi', x, deck + 3, 1, HORIZON - deck - 3);
    for (let j = 0; j < 5; j++) {
      rect('stone', x + 4, deck + 3 + j, 5 - j, 1);
      rect('stone', x + 14 - (5 - j) + 4, deck + 3 + j, 5 - j, 1);
    }
  }
  // the covered gate where it meets the cliff
  rect('stone', bx1 - 2, deck - 12, 8, 14);
  rect('roof', bx1 - 3, deck - 14, 10, 2);
  rect('roofHi', bx1 - 3, deck - 14, 10, 1);

  // forest on the left shore
  const pine = (px, base, h, key = 'forest') => {
    const tiers = h > 18 ? 4 : 3;
    const th = h / tiers;
    for (let t = 0; t < tiers; t++) {
      const topY = base - h + t * (th * 0.72);
      const wMax = Math.round(h * (0.26 + t * 0.075));
      const rows = Math.round(th * 1.05);
      for (let i = 0; i < rows; i++) {
        const w = Math.max(1, Math.round((wMax * 2 * (i + 1)) / rows / 2) * 2 - 1);
        rect(key, px - Math.floor(w / 2), topY + i, w, 1);
      }
      if (t % 2 === 0) rect('forestHi', px - Math.floor(wMax / 2), topY + Math.round(rows * 0.7), 2, 1);
    }
    rect('forest', px, base, 2, 3);
  };
  const trees = [];
  for (let x = -6; x < W * 0.3; x += 5 + Math.floor(r() * 5)) trees.push([x, HORIZON - 2 - Math.floor(r() * 12), 18 + Math.floor(r() * 18)]);
  for (let x = cx + 76; x < W + 6; x += 7 + Math.floor(r() * 6)) trees.push([x, HORIZON - 2 - Math.floor(r() * 8), 12 + Math.floor(r() * 12)]);
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, b, h] of trees) pine(x, b, h);

  // the hut at the forest's edge
  const hx = Math.round(W * 0.22);
  const hy = HORIZON - 3;
  rect('stoneLo', hx, hy - 9, 16, 9);
  rect('stone', hx, hy - 9, 1, 9);
  for (let i = 0; i < 8; i++) rect('roof', hx - 2 + i, hy - 10 - i, 20 - 2 * i, 1);
  rect('roofHi', hx - 2, hy - 10, 20, 1);
  rect('stone', hx + 11, hy - 20, 3, 6);
  wins.push({ x: hx + 3, y: hy - 6, w: 3, h: 3, tower: 'hut', k: 99 });
  rect('wood', hx + 8, hy - 5, 4, 5); // door
  const hut = { x: hx + 12, y: hy - 21 };

  // a rocky shore at both ends of the lake
  for (let y = HORIZON; y < HORIZON + 6; y++) {
    rect('forest', -2, y, Math.round(W * 0.12 - (y - HORIZON) * 8), 1);
    rect('forest', W - Math.round(W * 0.08 - (y - HORIZON) * 7), y, W, 1);
  }

  return { R, wins, cx, y0, hut, deck, bx0, bx1 };
}

// ------------------------------------------------------------------ the castle object
class Castle {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.ok = false;
    this.W = 346;
    this.mode = 'full';
    this.fps = 30;
    this.weather = { cloud: 0.25, rain: 0, wind: 0.4, mist: 0.2 };
    this._w = { ...this.weather };
    this.tint = null;
    this._tint = [0.6, 0.5, 0.9];
    this._tintAmt = 0;
    this._tintTarget = 0;
    this.focus = { on: false, progress: 0 };
    this.diveTarget = 0;
    this.dive = 0;
    this.owls = [];
    this._owls = new Map();
    this.flash = 0;
    this.virtualHours = null;
    this.travelFrom = null;
    this.sky = skyAt();
    this.parts = [];
    this.rain = [];
    this.smoke = [];
    this.magic = [];
    this.fire = [];
    this.stars = [];
    this.clouds = [];
    this.fly = null;
    this._raf = 0;
    this._last = 0;
    this._t0 = performance.now();
    this._speed = reducedMotion() ? 0.25 : 1;
    this._palKey = '';
    this._skyAt = 0;
    this._nextFly = performance.now() + 9000;
  }

  start(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) return this._fallback();
    this.ok = true;
    this.back = document.createElement('canvas');
    this.land = document.createElement('canvas');
    this.inside = document.createElement('canvas');
    this.resize();
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => (document.hidden ? this._stop() : this._go()));
    this._go();
    return true;
  }
  _fallback() {
    this.ok = false;
    document.documentElement.dataset.sea = 'off';
    return false;
  }
  _go() {
    if (!this.ok || this._raf) return;
    this._last = performance.now();
    const loop = (now) => {
      this._raf = requestAnimationFrame(loop);
      this.frame(now);
    };
    this._raf = requestAnimationFrame(loop);
  }
  _stop() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  resize() {
    if (!this.canvas) return;
    const aspect = innerWidth / Math.max(1, innerHeight);
    this.W = Math.max(240, Math.round(H * aspect));
    this.scale = innerHeight / H;
    for (const c of [this.canvas, this.back, this.land, this.inside]) {
      c.width = this.W;
      c.height = H;
    }
    this.scene = buildScene(this.W);
    const r = rnd(3);
    this.stars = Array.from({ length: 150 }, () => ({ x: Math.floor(r() * this.W), y: Math.floor(Math.pow(r(), 1.5) * HORIZON * 0.9), b: r(), f: 0.4 + r() * 1.6, p: r() * 6 }));
    this.clouds = Array.from({ length: 11 }, (_, i) => this._cloud(i, r));
    this._palKey = '';
    this._insideKey = '';
    this.ctx.imageSmoothingEnabled = false;
  }

  /** A pixel cloud is a stack of rows: [offset, width] from the top, drawn in three tones. */
  _cloud(i, r) {
    const w = 26 + Math.floor(r() * 40);
    const rows = [];
    const h = 5 + Math.floor(r() * 4);
    for (let y = 0; y < h; y++) {
      const k = y / (h - 1);
      const rw = Math.round(w * (0.38 + 0.62 * Math.sin(Math.min(1, k * 1.25 + 0.15) * Math.PI * 0.5)) * (y === h - 1 ? 0.92 : 1));
      rows.push([Math.round((w - rw) / 2 + (r() - 0.5) * 3), rw]);
    }
    return { x: r() * (this.W + 80) - 40, y: 10 + r() * HORIZON * 0.55, z: 0.4 + r() * 0.8, w, rows, i, o: 0.5 + r() * 0.5 };
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
  }

  // ---------------------------------------------------------------- the world's knobs
  /** Slide to another time of day (hours 0..24, KL local). null returns to the real clock. */
  travel(hours, ms = 2600) {
    if (hours == null) {
      this.travelFrom = { from: this.virtualHours ?? this._clockHours(), to: this._clockHours(), t0: performance.now(), ms, release: true };
      return;
    }
    const from = this.virtualHours ?? this._clockHours();
    let to = hours;
    if (to < from) to += 24;
    this.travelFrom = { from, to, t0: performance.now(), ms };
  }
  _clockHours() {
    const d = new Date();
    return (d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + 8) % 24;
  }
  setWeather(w) {
    Object.assign(this.weather, w);
  }
  setTint(rgb, amt) {
    this.tint = rgb;
    this._tintTarget = amt;
  }
  setFocus(on, progress = 0) {
    this.focus = { on, progress };
  }
  setDive(v) {
    this.diveTarget = v ? 1 : 0;
  }
  /** Owls over the grounds: [{ id, x, y (client px), kind, working, waiting }] */
  setOwls(list) {
    this.owls = list.slice(0, 10);
  }
  /** Fireworks over the castle (an agent finished). */
  pulse(amount = 1) {
    this.flash = Math.max(this.flash, amount * 0.5);
    const n = amount > 0.5 ? 2 : 1;
    for (let k = 0; k < n; k++) this._firework(this.W * (0.3 + Math.random() * 0.5), H * (0.12 + Math.random() * 0.2));
  }
  /** A wand flick where the pointer touched the scene. */
  sparkle(clientX, clientY) {
    const x = (clientX / innerWidth) * this.W;
    const y = (clientY / innerHeight) * H;
    const cols = [[255, 226, 140], [255, 255, 255], [255, 170, 90], [150, 210, 255]];
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 12 + Math.random() * 34;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, life: 1, rate: 0.9 + Math.random() * 0.8, c: cols[i % cols.length], star: i % 3 === 0, g: 46 });
    }
    return true;
  }
  _firework(x, y) {
    const cols = [[255, 90, 80], [255, 210, 90], [120, 190, 255], [255, 255, 255], [190, 130, 255]];
    const c = cols[Math.floor(Math.random() * cols.length)];
    const n = 34;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const v = 26 + (i % 2) * 14;
      this.fire.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: i % 5 === 0 ? [255, 255, 255] : c });
    }
  }

  /** Where owls would perch inside the Owlery, in client px. */
  perches() {
    const s = this.scale;
    const out = [];
    for (const [y, n] of [[168, 7], [138, 6]]) {
      for (let i = 0; i < n; i++) out.push({ x: (this.W * (0.1 + (0.8 * (i + 0.5)) / n)) * s, y: y * s });
    }
    return out;
  }

  // ---------------------------------------------------------------- palette caches
  _refresh(pal) {
    const key = KEYS.map((k) => (pal[k][0] + pal[k][1] * 3 + pal[k][2] * 7) | 0).join(',');
    if (key === this._palKey) return;
    this._palKey = key;
    this.pal = pal;
    this._paintBack(pal);
    this._paintLand(pal);
    this._insideKey = '';
  }

  _paintBack(pal) {
    const g = this.back.getContext('2d');
    const img = g.createImageData(this.W, H);
    // sky: top → mid → horizon glow; lake: the sky's low colour fading to deep water
    gradient(img, this.W, 0, HORIZON, [[0, pal.top], [0.55, pal.mid], [1, pal.bot]], 16);
    const reflect = mix(pal.bot, pal.lakeTop, 0.55);
    gradient(img, this.W, HORIZON, H, [[0, reflect], [0.16, pal.lakeTop], [1, pal.lakeBot]], 14);
    g.putImageData(img, 0, 0);
  }

  _paintLand(pal) {
    const g = this.land.getContext('2d');
    g.clearRect(0, 0, this.W, H);
    const { R } = this.scene;
    const col = {};
    for (const k of KEYS) col[k] = css(pal[k]);
    col.wood = css(WOOD);
    // reflections first, so the real castle covers their top edge
    g.globalAlpha = 0.5;
    for (const [c, x, y, w, h] of R) {
      if (y + h > HORIZON + 1 || c === 'mtnFar') continue;
      const ry = 2 * HORIZON - (y + h) + 2;
      if (ry >= H) continue;
      g.fillStyle = css(mix(pal[c] || WOOD, pal.lakeBot, 0.45));
      g.fillRect(x, ry, w, Math.min(h, H - ry));
    }
    g.globalAlpha = 1;
    // scanlines through the reflection read as water
    for (let y = HORIZON + 3; y < H; y += 3) {
      const t = (y - HORIZON) / (H - HORIZON);
      g.fillStyle = css(mix(mix(pal.bot, pal.lakeTop, 0.5), pal.lakeBot, Math.min(1, t * 1.25)), 0.55);
      g.fillRect(0, y, this.W, 1);
    }
    for (const [c, x, y, w, h] of R) {
      g.fillStyle = col[c];
      g.fillRect(x, y, w, h);
    }
    // dark glass in every window; the light is added each frame
    g.fillStyle = css(WINDOW.dark);
    for (const w of this.scene.wins) this._winShape(g, w);
  }

  _winShape(g, w) {
    if (w.h >= 4 && w.w >= 2) {
      g.fillRect(w.x, w.y + 1, w.w, w.h - 1);
      g.fillRect(w.x + (w.w > 2 ? 1 : 0), w.y, w.w > 2 ? w.w - 2 : w.w, 1);
    } else g.fillRect(w.x, w.y, w.w, w.h);
  }

  // ---------------------------------------------------------------- the Owlery
  _paintInside(pal) {
    const key = `${this._palKey}|${this.W}`;
    if (key === this._insideKey) return;
    this._insideKey = key;
    const g = this.inside.getContext('2d');
    const W = this.W;
    const night = pal.night;
    const wall = mix(PAL.night.wall, PAL.day.wall, (1 - night) * 0.6);
    const wallLo = mix(PAL.night.wallLo, PAL.day.wallLo, (1 - night) * 0.6);
    const wallHi = mix(PAL.night.wallHi, PAL.day.wallHi, (1 - night) * 0.6);
    g.clearRect(0, 0, W, H);
    g.fillStyle = css(wall);
    g.fillRect(0, 0, W, H);
    const r = rnd(21);
    // bricks
    for (let y = 0, row = 0; y < H; y += 7, row++) {
      g.fillStyle = css(wallLo);
      g.fillRect(0, y, W, 1);
      for (let x = (row % 2) * 7; x < W; x += 14) {
        g.fillRect(x, y, 1, 7);
        const v = r();
        if (v < 0.25) {
          g.fillStyle = css(wallHi, 0.45);
          g.fillRect(x + 2, y + 2, 5 + Math.floor(r() * 5), 2);
          g.fillStyle = css(wallLo);
        } else if (v < 0.4) {
          g.fillStyle = css(wallLo, 0.7);
          g.fillRect(x + 3, y + 3, 6, 3);
          g.fillStyle = css(wallLo);
        }
      }
    }
    // arched windows: a lighter frame, then a hole to the sky
    const arch = (cx, top, w, h, hole) => {
      const rad = w / 2;
      for (let y = top; y < top + h; y++) {
        let half = rad;
        if (y < top + rad) half = Math.round(Math.sqrt(Math.max(0, rad * rad - (top + rad - y - 0.5) * (top + rad - y - 0.5))));
        if (hole) g.clearRect(cx - half, y, half * 2, 1);
        else (g.fillStyle = css(wallHi), g.fillRect(cx - half, y, half * 2, 1));
      }
    };
    const aw = 44;
    for (const fx of [0.2, 0.5, 0.8]) {
      const cx = Math.round(W * fx);
      arch(cx, 14, aw + 6, 108, false);
      arch(cx, 17, aw, 102, true);
      g.fillStyle = css(wallHi);
      g.fillRect(cx - aw / 2 - 5, 120, aw + 10, 3);
      g.fillStyle = css(wallLo);
      g.fillRect(cx - aw / 2 - 5, 123, aw + 10, 1);
      g.fillStyle = css(wallLo);
      g.fillRect(cx - 1, 17, 2, 102); // a stone mullion
      g.fillRect(cx - aw / 2, 62, aw, 2);
    }
    // floor of straw
    const floor = 184;
    g.fillStyle = css(mix(HAY_LO, [20, 16, 12], 0.35));
    g.fillRect(0, floor, W, H - floor);
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(r() * W);
      const y = floor + Math.floor(r() * (H - floor));
      g.fillStyle = css(r() < 0.5 ? HAY : HAY_LO);
      g.fillRect(x, y, 2 + Math.floor(r() * 4), 1);
    }
    g.fillStyle = css(HAY_LO);
    g.fillRect(0, floor, W, 1);
    // beams with perches
    for (const [y, th] of [[140, 3], [170, 3]]) {
      g.fillStyle = css(WOOD);
      g.fillRect(0, y, W, th);
      g.fillStyle = css(WOOD_HI);
      g.fillRect(0, y, W, 1);
      g.fillStyle = css(mix(WOOD, [0, 0, 0], 0.4));
      g.fillRect(0, y + th, W, 1);
      for (let x = 6; x < W; x += 31) {
        g.fillStyle = css(mix(WOOD, [0, 0, 0], 0.3));
        g.fillRect(x, y, 1, th);
      }
    }
    // posts
    for (const x of [4, W - 10]) {
      g.fillStyle = css(WOOD);
      g.fillRect(x, 0, 6, H);
      g.fillStyle = css(WOOD_HI);
      g.fillRect(x, 0, 1, H);
    }
  }

  // ---------------------------------------------------------------- celestial maths
  _where(dir) {
    const [x, y, z] = dir;
    if (z <= 0.01) return null;
    const aspect = this.W / H;
    // a little wider than true so the sun and moon spend their time in view, not behind the trees
    const sx = this.W / 2 + (x / z / (aspect * TAN)) * (this.W / 2) * 0.8;
    const sy = HORIZON - 10 - (y / z / TAN) * (H * 0.5) * 1.8;
    return [sx, Math.max(sy, y > 0 ? 18 : sy)];
  }

  // ---------------------------------------------------------------- frame
  frame(now) {
    const gap = this.mode === 'ambient' ? 66 : 1000 / this.fps;
    if (now - this._last < gap) return;
    const dt = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    const t = ((now - this._t0) / 1000) * this._speed;

    if (this.travelFrom) {
      const tf = this.travelFrom;
      const k = clamp((now - tf.t0) / tf.ms, 0, 1);
      this.virtualHours = lerp(tf.from, tf.to, ease(k));
      if (k >= 1) {
        this.travelFrom = null;
        this.virtualHours = tf.release ? null : tf.to % 24;
      }
    }
    if (!this._skyAt || now - this._skyAt > (this.travelFrom ? 0 : 1000)) {
      this._skyAt = now;
      this.sky = skyAt(new Date(), this.virtualHours == null ? null : this.virtualHours % 24);
      bus.emit('castle:sky', this.sky);
    }

    const a = 1 - Math.exp(-dt * 1.2);
    for (const k of Object.keys(this._w)) this._w[k] = lerp(this._w[k], this.weather[k], a);
    this.dive = lerp(this.dive, this.diveTarget, 1 - Math.exp(-dt * 3));
    if (Math.abs(this.dive - this.diveTarget) < 0.01) this.dive = this.diveTarget;
    if (this.tint) for (let i = 0; i < 3; i++) this._tint[i] = lerp(this._tint[i], this.tint[i], 1 - Math.exp(-dt * 1.5));
    this._tintAmt = lerp(this._tintAmt, this._tintTarget || 0, 1 - Math.exp(-dt * 0.9));
    this.flash *= Math.exp(-dt * 2.2);

    const pal = paletteFor(this.sky, this._w);
    this._refresh(pal);
    this._update(dt, t, now);
    this._draw(this.ctx, pal, t);
  }

  _update(dt, t, now) {
    const W = this.W;
    // wind-blown clouds
    for (const c of this.clouds) {
      c.x += dt * (1.5 + this._w.wind * 5) * c.z * this._speed;
      if (c.x > W + 40) c.x = -c.w - 20;
    }
    // rain
    const want = Math.round(this._w.rain * 160);
    while (this.rain.length < want) this.rain.push({ x: Math.random() * (W + 40), y: Math.random() * H, v: 120 + Math.random() * 80 });
    if (this.rain.length > want) this.rain.length = want;
    for (const d of this.rain) {
      d.y += d.v * dt;
      d.x -= d.v * dt * 0.28;
      if (d.y > H) (d.y = -4, (d.x = Math.random() * (W + 40)));
    }
    if (this._w.rain > 0.65 && Math.random() < dt * 0.12) this.flash = Math.max(this.flash, 0.55);
    // chimney smoke
    if (Math.random() < dt * 1.6) this.smoke.push({ x: this.scene.hut.x + 1, y: this.scene.hut.y, life: 1 });
    for (const s of this.smoke) {
      s.y -= dt * 7;
      s.x += dt * (2 + this._w.wind * 6);
      s.life -= dt * 0.28;
    }
    this.smoke = this.smoke.filter((s) => s.life > 0);
    // magic climbing the tower while the lamp is lit
    if (this.focus.on && Math.random() < dt * 14) {
      const s = this.scene;
      this.magic.push({ x: s.cx - 9 + Math.random() * 11, y: s.y0 - 62 - 26 + Math.random() * 8, vy: -(6 + Math.random() * 12), life: 1 });
    }
    for (const m of this.magic) {
      m.y += m.vy * dt;
      m.x += Math.sin(m.y * 0.4) * dt * 6;
      m.life -= dt * 0.7;
    }
    this.magic = this.magic.filter((m) => m.life > 0);
    // sparkles and fireworks
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
      p.life -= dt * p.rate;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const f of this.fire) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 1 - dt * 1.4;
      f.vy = f.vy * (1 - dt * 1.4) + 22 * dt;
      f.life -= dt * 0.7;
    }
    this.fire = this.fire.filter((f) => f.life > 0);
    // an owl crosses the moon now and then
    if (!this.fly && now > this._nextFly && this.sky.moonAlt > 4) {
      this.fly = { x: W + 12, y: H * (0.16 + Math.random() * 0.2), dir: -1 };
      this._nextFly = now + 40000 + Math.random() * 50000;
    }
    if (this.fly) {
      this.fly.x += this.fly.dir * dt * 26 * this._speed;
      this.fly.y += Math.sin(t * 0.9) * dt * 3;
      if (this.fly.x < -24) this.fly = null;
    }
    // owls over the grounds ease toward their anchors
    const live = new Set();
    for (const o of this.owls) {
      live.add(o.id);
      const ax = (o.x / innerWidth) * W;
      const ay = (o.y / innerHeight) * H;
      let s = this._owls.get(o.id);
      if (!s) (s = { x: W + 10, y: ay - 20, ph: Math.random() * 6 }, this._owls.set(o.id, s));
      const r = o.working ? 13 : 20;
      const sp = o.working ? 1.7 : 0.7;
      const tx = ax + Math.cos(t * sp + s.ph) * r;
      const ty = ay + Math.sin(t * sp * 1.3 + s.ph) * r * 0.45 - 6;
      const k = 1 - Math.exp(-dt * 1.6);
      s.face = tx > s.x ? 1 : -1;
      s.x += (tx - s.x) * k;
      s.y += (ty - s.y) * k;
      if (o.working && Math.random() < dt * 5) this.parts.push({ x: s.x, y: s.y + 4, vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 8, life: 1, rate: 1.6, c: OWL_SPARK[o.kind] || OWL_SPARK.claude, g: 6 });
    }
    for (const id of this._owls.keys()) if (!live.has(id)) this._owls.delete(id);
  }

  // ---------------------------------------------------------------- drawing
  _draw(g, pal, t) {
    const W = this.W;
    const inside = this.dive;
    g.globalAlpha = 1;
    g.drawImage(this.back, 0, 0);
    // everything in the sky is clipped to the sky
    g.save();
    g.beginPath();
    g.rect(0, 0, W, HORIZON);
    g.clip();
    this._skyThings(g, pal, t);
    g.restore();
    if (inside < 1) {
      g.drawImage(this.land, 0, 0);
      this._lights(g, pal, t);
      this._weatherFx(g, pal, t);
    }
    if (inside > 0) {
      // the Owlery is the inside of a tower; the sky shows through its arches
      this._paintInside(pal);
      g.globalAlpha = inside;
      g.drawImage(this.inside, 0, 0);
      this._insideLights(g, pal, t);
      g.globalAlpha = 1;
    }
    this._sparks(g, t);
    if (this.flash > 0.02) {
      g.fillStyle = `rgba(220,230,255,${Math.min(0.5, this.flash * 0.45)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  _skyThings(g, pal, t) {
    const W = this.W;
    const night = pal.night * (1 - this._w.cloud * 0.5);
    // stars
    if (night > 0.04) {
      for (const s of this.stars) {
        const tw = 0.55 + 0.45 * Math.sin(t * s.f + s.p);
        const a = night * (0.35 + s.b * 0.65) * tw;
        if (a < 0.12) continue;
        g.fillStyle = s.b > 0.85 ? `rgba(255,236,200,${a})` : s.b < 0.2 ? `rgba(170,200,255,${a})` : `rgba(235,240,255,${a})`;
        g.fillRect(s.x, s.y, 1, 1);
        if (s.b > 0.93 && tw > 0.8) {
          g.fillRect(s.x - 1, s.y, 3, 1);
          g.fillRect(s.x, s.y - 1, 1, 3);
        }
      }
    }
    // aurora in the colour of the song
    if (this._tintAmt > 0.03 && pal.night > 0.1) this._aurora(g, t, pal.night);
    // sun and moon
    const sun = this._where(this.sky.sun);
    if (sun && this.sky.sunAlt > -6) this._sun(g, sun[0], sun[1]);
    const moon = this._where(this.sky.moon);
    if (moon && this.sky.moonAlt > -3) this._moon(g, moon[0], moon[1], pal);
    // clouds
    const cover = this._w.cloud;
    for (const c of this.clouds) {
      if (c.i / this.clouds.length > cover * 1.1 + 0.08) continue;
      const hi = css(pal.cloudHi);
      const body = css(pal.cloud);
      const lo = css(pal.cloudLo);
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      c.rows.forEach(([off, w], y) => {
        g.fillStyle = y === 0 ? hi : y >= c.rows.length - 2 ? lo : body;
        g.fillRect(cx + off, cy + y, w, 1);
        if (y > 0 && y < c.rows.length - 2) {
          g.fillStyle = hi;
          g.fillRect(cx + off, cy + y, 1, 1);
        }
      });
    }
  }

  _aurora(g, t, night) {
    const W = this.W;
    const [r, gr, b] = this._tint;
    const amt = this._tintAmt * night;
    for (let ribbon = 0; ribbon < 3; ribbon++) {
      const base = 26 + ribbon * 15;
      for (let x = 0; x < W; x += 2) {
        const y = base + Math.sin(x * 0.03 + t * 0.35 + ribbon * 2) * 9 + Math.sin(x * 0.011 - t * 0.2) * 7;
        const hgt = 5 + Math.sin(x * 0.05 + t * 0.5 + ribbon) * 2;
        for (let k = 0; k < hgt; k += 2) {
          const dither = (x / 2 + k / 2) % 2 === 0;
          const f = 1 - k / hgt;
          g.fillStyle = `rgba(${(r * 255) | 0},${(gr * 255) | 0},${(b * 255) | 0},${(dither ? 0.5 : 0.22) * amt * f})`;
          g.fillRect(x, Math.round(y) + k, 2, 2);
        }
      }
    }
  }

  _disc(g, cx, cy, rad) {
    cx = Math.round(cx);
    cy = Math.round(cy);
    for (let dy = -rad; dy <= rad; dy++) {
      const hw = Math.round(Math.sqrt(rad * rad - dy * dy + 0.4));
      g.fillRect(cx - hw, cy + dy, hw * 2, 1);
    }
  }

  _sun(g, x, y) {
    const cover = 1 - this._w.cloud * 0.6;
    for (const [rad, a] of [[26, 0.05], [20, 0.07], [15, 0.1]]) {
      g.fillStyle = `rgba(255,214,140,${a * cover})`;
      this._disc(g, x, y, rad);
    }
    g.fillStyle = '#ffe9a6';
    this._disc(g, x, y, 8);
    g.fillStyle = '#fff6d0';
    this._disc(g, x - 1, y - 1, 5);
  }

  _moon(g, x, y, pal) {
    const rad = 8;
    const ph = this.sky.phase;
    const cx = Math.round(x);
    const cy = Math.round(y);
    const k = Math.cos(ph * Math.PI * 2);
    const cover = 1 - this._w.cloud * 0.5;
    const glow = pal.night * cover;
    for (const [rr, a] of [[22, 0.04], [17, 0.05], [13, 0.07]]) {
      g.fillStyle = `rgba(190,205,255,${a * glow * (0.3 + this.sky.illumination * 0.7)})`;
      this._disc(g, cx, cy, rr);
    }
    for (let dy = -rad; dy <= rad; dy++) {
      const hw = Math.round(Math.sqrt(rad * rad - dy * dy + 0.4));
      g.fillStyle = 'rgba(70,84,140,0.55)';
      g.fillRect(cx - hw, cy + dy, hw * 2, 1);
      const xt = Math.round(k * hw);
      g.fillStyle = '#f2efd6';
      if (ph < 0.5) g.fillRect(cx + xt, cy + dy, hw - xt, 1);
      else g.fillRect(cx - hw, cy + dy, hw - xt, 1);
    }
    // craters on the lit side
    g.fillStyle = 'rgba(160,160,150,0.55)';
    for (const [dx, dy, w] of [[-2, -3, 2], [2, 1, 3], [-3, 3, 2], [1, -5, 1]]) {
      const lit = ph < 0.5 ? dx >= Math.round(k * 6) : dx <= -Math.round(k * 6);
      if (lit) g.fillRect(cx + dx, cy + dy, w, 1);
    }
  }

  _lights(g, pal, t) {
    const W = this.W;
    const s = this.scene;
    const night = pal.night;
    // lit windows come on as the sun goes down, a few at a time
    const astro = s.wins.filter((w) => w.tower === 'astro');
    for (const w of s.wins) {
      let lit = night > ((w.k * 37) % 100) / 115 + 0.05;
      if (w.tower === 'hut') lit = night > 0.1 || this._w.rain > 0.4;
      if (w.tower === 'astro' && this.focus.on) lit = w.idx >= astro.length - Math.ceil(this.focus.progress * astro.length + 0.001);
      if (!lit) continue;
      const flick = ((Math.sin(t * 2.3 + w.k) + Math.sin(t * 5.1 + w.k * 2)) > 1.85) ? 0.6 : 1;
      g.fillStyle = css(WINDOW.lit, flick);
      this._winShape(g, w);
      if (w.w >= 3 && flick === 1) {
        g.fillStyle = css(WINDOW.hot);
        g.fillRect(w.x + 1, w.y + 2, 1, w.h - 2);
      }
      // a warm smear of light on the lake below
      const ry = 2 * HORIZON - w.y - 2;
      if (ry < H - 2 && night > 0.2) {
        g.fillStyle = `rgba(255,190,100,${0.28 * night * flick})`;
        g.fillRect(w.x, ry + Math.round(Math.sin(t * 1.6 + w.k) * 0.6), w.w, 1);
        g.fillRect(w.x, ry + 3, w.w, 1);
      }
    }
    // the lamp: while focus is running the tallest tower gets a gold beacon
    if (this.focus.on) {
      const tx = s.cx - 9;
      const ty = s.y0 - 96;
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.4);
      g.fillStyle = `rgba(255,220,130,${0.14 * pulse})`;
      this._disc(g, tx + 6, ty + 6, 14);
      g.fillStyle = `rgba(255,240,180,${0.5 + 0.4 * pulse})`;
      g.fillRect(tx + 5, ty + 4, 3, 3);
      g.fillRect(tx + 6, ty + 2, 1, 7);
      g.fillRect(tx + 3, ty + 5, 7, 1);
    }
    for (const m of this.magic) {
      g.fillStyle = `rgba(255,${200 + (m.life * 55) | 0},130,${m.life})`;
      g.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
      if (m.life > 0.6) g.fillRect(Math.round(m.x) - 1, Math.round(m.y), 3, 1);
    }
    // chimney smoke
    for (const sm of this.smoke) {
      g.fillStyle = css(mix(pal.cloud, pal.cloudHi, 0.4), sm.life * 0.55);
      const r = sm.life > 0.5 ? 1 : 2;
      g.fillRect(Math.round(sm.x), Math.round(sm.y), r + 1, r);
    }
    // glints on the water, and the long road of moonlight (or sunlight)
    const moon = this._where(this.sky.moon);
    const sun = this._where(this.sky.sun);
    const src = this.sky.sunAlt > 2 && sun ? [sun, [255, 236, 170], 1 - this._w.cloud * 0.6] : moon && this.sky.moonAlt > 0 ? [moon, [210, 222, 255], night * (0.4 + 0.6 * this.sky.illumination) * (1 - this._w.cloud * 0.5)] : null;
    for (let i = 0; i < 46; i++) {
      const row = HORIZON + 4 + ((i * 53) % (H - HORIZON - 6));
      const depth = (row - HORIZON) / (H - HORIZON);
      const ph = Math.sin(t * (0.6 + (i % 5) * 0.2) + i * 1.7);
      if (ph < 0.35) continue;
      const wlen = 3 + Math.round(depth * 9) + (i % 3);
      if (src) {
        const roadX = src[0][0] + Math.sin(t * 0.7 + i) * (3 + depth * 6) + ((i * 29) % 11) - 5;
        g.fillStyle = css(src[1], clamp(src[2] * (0.8 - depth * 0.3) * ph, 0, 0.9));
        g.fillRect(Math.round(roadX - wlen / 2), row, wlen, 1);
      }
      const gx = ((i * 97) % W) + Math.sin(t * 0.3 + i) * 3;
      g.fillStyle = css(mix(pal.lakeTop, pal.cloudHi, 0.55), 0.18 + 0.2 * ph);
      g.fillRect(Math.round(gx), row, 2 + (i % 4), 1);
    }
    // an owl crossing the sky
    if (this.fly) {
      const f = this.fly;
      const c = tinyOwl('night', Math.floor(t * 4) % 3);
      g.drawImage(c, Math.round(f.x - c.width / 2), Math.round(f.y));
    }
    // owls over the grounds
    for (const o of this.owls) {
      const s2 = this._owls.get(o.id);
      if (!s2) continue;
      const c = tinyOwl(o.kind || 'claude', Math.floor(t * (o.working ? 7 : 3.5) + s2.ph) % 3);
      const x = Math.round(s2.x - c.width / 2);
      const y = Math.round(s2.y);
      g.drawImage(c, x, y);
      if (o.waiting && Math.sin(t * 7) > 0) {
        g.fillStyle = '#ffd24a';
        g.fillRect(x + 5, y - 7, 2, 4);
        g.fillRect(x + 5, y - 2, 2, 2);
      }
    }
  }

  _insideLights(g, pal, t) {
    const W = this.W;
    const night = pal.night;
    // moonlight (or daylight) falling through the arches onto the straw
    for (const fx of [0.2, 0.5, 0.8]) {
      const cx = Math.round(W * fx);
      for (let y = 124; y < 184; y++) {
        const k = (y - 124) / 60;
        const shift = Math.round(k * 22);
        g.fillStyle = `rgba(190,208,255,${(0.07 - k * 0.03) * (0.4 + night * 0.6)})`;
        g.fillRect(cx - 20 + shift, y, 40 - Math.round(k * 8), 1);
      }
    }
    // hanging lanterns
    for (const [fx, y] of [[0.1, 126], [0.35, 132], [0.65, 130], [0.9, 128]]) {
      const x = Math.round(W * fx);
      const fl = 0.8 + 0.2 * Math.sin(t * 5 + fx * 20);
      for (const [rr, a] of [[18, 0.04], [13, 0.06], [9, 0.1]]) {
        g.fillStyle = `rgba(255,190,100,${a * fl})`;
        this._disc(g, x, y + 6, rr);
      }
      g.fillStyle = css(WOOD);
      g.fillRect(x, 0, 1, y - 2);
      g.fillRect(x - 3, y - 2, 7, 2);
      g.fillStyle = css(WINDOW.lit);
      g.fillRect(x - 2, y, 5, 7);
      g.fillStyle = css(WINDOW.hot);
      g.fillRect(x - 1, y + 2, 3, 4);
      g.fillStyle = css(WOOD);
      g.fillRect(x - 3, y + 7, 7, 1);
    }
  }

  _weatherFx(g, pal, t) {
    const W = this.W;
    // mist: a dithered band lying on the water
    const mist = this._w.mist;
    if (mist > 0.05) {
      if (!this._checker) {
        const c = document.createElement('canvas');
        c.width = c.height = 2;
        const cg = c.getContext('2d');
        cg.fillStyle = '#fff';
        cg.fillRect(0, 0, 1, 1);
        cg.fillRect(1, 1, 1, 1);
        this._checker = g.createPattern(c, 'repeat');
      }
      const fog = mix(pal.bot, [220, 230, 245], 0.4);
      g.save();
      g.globalAlpha = 0.5 * mist;
      g.fillStyle = css(fog);
      const drift = Math.round(Math.sin(t * 0.15) * 2);
      for (let y = HORIZON - 12; y < HORIZON + 10; y += 2) {
        const w = W * (0.55 + 0.45 * Math.sin(y * 0.9 + t * 0.2));
        g.fillRect(drift + ((y * 13) % 60) - 30, y, w, 1);
      }
      g.restore();
    }
    // rain
    if (this.rain.length) {
      g.fillStyle = css(mix(pal.cloudHi, [200, 220, 255], 0.5), 0.55);
      for (const d of this.rain) {
        g.fillRect(Math.round(d.x), Math.round(d.y), 1, 2);
        g.fillRect(Math.round(d.x) - 1, Math.round(d.y) + 2, 1, 1);
      }
    }
  }

  _sparks(g) {
    for (const p of this.parts) {
      g.fillStyle = css(p.c, clamp(p.life * 1.4, 0, 1));
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      g.fillRect(x, y, 1, 1);
      if (p.star && p.life > 0.4) {
        g.fillRect(x - 1, y, 3, 1);
        g.fillRect(x, y - 1, 1, 3);
      }
    }
    for (const f of this.fire) {
      g.fillStyle = css(f.c, clamp(f.life * 1.6, 0, 1));
      g.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
    }
  }
}

const OWL_SPARK = { claude: [255, 170, 120], codex: [150, 200, 255], gemini: [255, 224, 130] };

export const castle = new Castle();
