// Pixel owls, drawn from a few lines of text. Rows are the LEFT half of the owl; the right half is
// the mirror image, so every owl is symmetrical. Letters are palette slots (see `paint`).
// One perched pose plus three wing frames, cached as tiny canvases that callers scale up with
// image smoothing off.

const HALF = [
  '..oo...',
  '.obbo..',
  '.obbbbb',
  'obbbbbb',
  'obwwwbb',
  'obwkwba',
  'obwwwba',
  'obbbbbb',
  'ossssss',
  'obblllb',
  'obdlldl',
  'obdllld',
  '.obdlll',
  '.obblll',
  '..oaoaa',
];
const HEAD_ROWS = 9; // rows above the body: ears, face, scarf
const WING_SPAN = 8;

const mirror = (rows) => rows.map((r) => r + [...r].reverse().join(''));
const FULL = mirror(HALF);

/** Owl palettes by provider: body, dark feather, light belly. */
export const OWL_COLOURS = {
  claude: { b: '#d47850', d: '#96504a', l: '#f6c8a0' },
  codex: { b: '#6e96cd', d: '#405c96', l: '#cde1fa' },
  gemini: { b: '#e8be5a', d: '#aa7828', l: '#fcebb4' },
  night: { b: '#1c1630', d: '#120e22', l: '#241c3c' },
};
const BASE = { o: '#1c1420', w: '#fffae6', k: '#181010', a: '#ffa032', s: '#f3e3b0' };

function paint(g, grid, pal, ox = 0, oy = 0) {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      g.fillStyle = pal[ch] || BASE[ch] || '#f0f';
      g.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

/** The wing as a grid of letters, `up` is -1 (raised), 0 (level) or 1 (lowered). */
function wingGrid(up) {
  const w = WING_SPAN;
  const rows = HALF.length;
  const g = Array.from({ length: rows + 2 }, () => Array(w).fill('.'));
  const tip = 8 + up * 5; // row the wing tip reaches
  for (let i = 0; i < w; i++) {
    // i = 0 touches the body, i = w-1 is the tip
    const k = i / (w - 1);
    const yc = Math.round(9 + (tip - 9) * k * k);
    const half = Math.max(1, Math.round(2.4 - k * 1.6));
    for (let y = yc - half; y <= yc + half; y++) {
      if (y < 0 || y >= g.length) continue;
      g[y][i] = y === yc - half || (i === w - 1) ? 'o' : y === yc + half ? 'd' : 'b';
    }
  }
  // columns run tip → body for the left wing so that index 0 is the outer edge
  return g.map((r) => r.reverse());
}

const cache = new Map();

/** `owl('claude', 'perched' | 0 | 1 | 2, scarfHex?)` → a canvas (1 canvas px = 1 art px). */
export function owl(kind = 'claude', pose = 'perched', scarf = null) {
  const key = `${kind}|${pose}|${scarf}`;
  if (cache.has(key)) return cache.get(key);
  const pal = { ...(OWL_COLOURS[kind] || OWL_COLOURS.claude), ...(scarf ? { s: scarf } : {}) };
  const flying = pose !== 'perched';
  const pad = flying ? WING_SPAN : 0;
  const c = document.createElement('canvas');
  c.width = FULL[0].length + pad * 2;
  c.height = FULL.length + 2;
  const g = c.getContext('2d');
  if (flying) {
    const left = wingGrid(pose - 1);
    const right = left.map((r) => [...r].reverse());
    paint(g, left, pal, 0, 0);
    paint(g, right, pal, pad + FULL[0].length, 0);
    // flying owls tuck their feet: the body stops one row early
    paint(g, FULL.slice(0, FULL.length - 1), pal, pad, 0);
  } else {
    paint(g, FULL, pal, 0, 1);
  }
  c.anchor = { x: c.width / 2, y: c.height - 1 };
  cache.set(key, c);
  return c;
}

export const OWL_W = FULL[0].length;
export const OWL_H = FULL.length;
export { HEAD_ROWS };

const tiny = new Map();
/** A small owl for the grounds, seen from the front, wings up (0), level (1) or down (2). */
export function tinyOwl(kind = 'claude', frame = 1) {
  const key = `${kind}|${frame}`;
  if (tiny.has(key)) return tiny.get(key);
  const pal = OWL_COLOURS[kind] || OWL_COLOURS.claude;
  const c = document.createElement('canvas');
  c.width = 13;
  c.height = 9;
  const g = c.getContext('2d');
  const px = (x, y, w, h, col) => ((g.fillStyle = col), g.fillRect(x, y, w, h));
  for (let i = 0; i < 5; i++) {
    const dy = frame === 0 ? -i : frame === 2 ? i : 0;
    const y = Math.max(0, Math.min(7, 3 + dy));
    px(5 - i, y, 1, 2, i === 4 ? pal.b : pal.d);
    px(7 + i, y, 1, 2, i === 4 ? pal.b : pal.d);
  }
  px(5, 3, 3, 4, pal.b);
  px(6, 4, 1, 3, pal.l);
  px(5, 1, 3, 3, pal.b);
  px(5, 0, 1, 1, pal.d);
  px(7, 0, 1, 1, pal.d);
  px(5, 2, 1, 1, '#fffae6');
  px(7, 2, 1, 1, '#fffae6');
  px(6, 3, 1, 1, '#ffa032');
  px(5, 7, 1, 1, '#ffa032');
  px(7, 7, 1, 1, '#ffa032');
  tiny.set(key, c);
  return c;
}
